from pathlib import Path
import json,hashlib,html,re,urllib.request,urllib.parse,io,math,argparse
P=Path(__file__).resolve().parents[2]
parser=argparse.ArgumentParser(description='Generate a NEW corpus version. Existing corpus/labels are never overwritten. Font changes change image bytes.')
parser.add_argument('--output-root',type=Path,required=True,help='Fresh output directory containing corpus/ and ground-truth/.')
parser.add_argument('--version',required=True,help='New semantic corpus version; 1.0.0 is the frozen baseline.')
parser.add_argument('--sans-font',type=Path,default=Path('C:/Windows/Fonts/arial.ttf'))
parser.add_argument('--serif-font',type=Path,default=Path('C:/Windows/Fonts/georgia.ttf'))
args=parser.parse_args()
if not re.fullmatch(r'\d+\.\d+\.\d+',args.version) or args.version=='1.0.0':parser.error('Use a new semantic version; frozen 1.0.0 cannot be regenerated.')
ROOT=args.output_root.resolve()
if ROOT.exists() and any(ROOT.iterdir()):parser.error('Output directory must be empty; refusing to overwrite corpus or relevance labels.')
for font_path in [args.sans_font,args.serif_font]:
 if not font_path.is_file():parser.error('Font unavailable: '+str(font_path)+'. Supply --sans-font and --serif-font explicitly on this platform.')
from PIL import Image,ImageDraw,ImageFont,ImageEnhance
for folder in ['corpus/visual','corpus/text','corpus/scenarios','ground-truth']:(ROOT/folder).mkdir(parents=True,exist_ok=True)
CACHE=P/'.test-data/benchmark-source-cache';CACHE.mkdir(parents=True,exist_ok=True)
def dump(path,data):path.write_text(json.dumps(data,indent=2,ensure_ascii=False)+'\n',encoding='utf-8',newline='\n')
def sha(data):return hashlib.sha256(data).hexdigest()
def fetch(url):return urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'PersonalGarden-Corpus/1.0 (local reproducible model evaluation)'}),timeout=30).read()
photos={('architecture',0):'Building Facade in Hong Kong.jpg',('architecture',3):'Building +.jpg',('interiors',0):'Museum room.jpg',('interiors',3):'Design Museum interior (31233527540).jpg',('dashboards',0):'Car dashboard drive CC0 b2.png',('dashboards',3):'Car dashboard (22954713844).jpg',('landscapes',0):'Mountain-image.jpg',('landscapes',3):'Mountain trail landscape in the United States (1990s).jpg'}
source_records={}
for key,title in photos.items():
 cache=CACHE/(sha(title.encode())[:12]+'.json')
 if cache.exists():record=json.loads(cache.read_text(encoding='utf-8'));content=(CACHE/record['cacheFile']).read_bytes()
 else:
  url='https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode({'action':'query','format':'json','titles':'File:'+title,'prop':'imageinfo','iiprop':'url|extmetadata','iiurlwidth':'640'})
  data=json.loads(fetch(url));info=next(iter(data['query']['pages'].values()))['imageinfo'][0];meta=info['extmetadata'];license=meta['LicenseShortName']['value']
  if license!='CC0':raise ValueError('License requires separate review: '+title+' '+license)
  content=fetch(info.get('thumburl',info['url']).split('?')[0]);name=sha(content)+'.source';(CACHE/name).write_bytes(content)
  record={'title':title,'page':info['descriptionurl'],'download':info.get('thumburl',info['url']),'author':html.unescape(re.sub('<[^>]+>','',meta.get('Artist',{}).get('value','Unknown'))),'license':'CC0-1.0','licenseURL':'https://creativecommons.org/publicdomain/zero/1.0/','sourceSha256':sha(content),'cacheFile':name};dump(cache,record)
 source_records[key]=(record,content)
font=lambda n:ImageFont.truetype(str(args.sans_font),n)
serif=lambda n:ImageFont.truetype(str(args.serif_font),n)
categories=['architecture','interiors','dashboards','interfaces','typography','landscapes','paintings','cinematic','abstract','representations']
items=[]
for category in categories:
 for family in range(5):
  for variant in range(2):
   identity=f'{category}-{family}-{variant}';split='calibration' if family<2 else 'held-out';path=ROOT/'corpus/visual'/f'{identity}.jpg'
   source=source_records.get((category,family));palette=[('#e5ded0','#344e5f','#b46d4a'),('#e2e8df','#315a47','#b3b895'),('#efe4e1','#6d3f42','#cb9e7f'),('#e3e1ec','#4b506c','#d4bf85'),('#e4e4df','#363738','#9caaa3')][family]
   bg,fg,accent=palette
   if source:
    record,content=source;im=Image.open(io.BytesIO(content)).convert('RGB');im.thumbnail((640,640));canvas=Image.new('RGB',(640,480),'#dedbd5');
    if variant:im=ImageEnhance.Color(im).enhance(.85);im=ImageEnhance.Contrast(im).enhance(1.06)
    canvas.paste(im,((640-im.width)//2,(480-im.height)//2));im=canvas;medium='photograph'
   else:
    im=Image.new('RGB',(640,480),bg);d=ImageDraw.Draw(im);shift=variant*8
    if category=='architecture':
     d.polygon([(60,400),(60,100),(350+family*25,50),(570,170),(570,400)],fill=fg)
     for row in range(3):
      for col in range(5):d.rectangle((100+col*80,130+row*75,135+col*80,175+row*75),fill=bg)
     d.line((50,410,600,410),fill=accent,width=6)
    elif category=='interiors':
     d.polygon([(0,0),(100,75),(100,355),(0,480)],fill=fg);d.polygon([(640,0),(540,75),(540,355),(640,480)],fill=accent);d.rectangle((180,100,440,260),outline=fg,width=5)
     d.rectangle((150,310,490,380),fill=fg);d.rectangle((190,280,290,330),fill=accent);d.ellipse((430,280,520,350),fill=accent)
    elif category=='dashboards':
     d.rounded_rectangle((25,100,615,430),30,fill=fg);d.ellipse((60,150,270,360),outline=bg,width=8);d.ellipse((370,150,580,360),outline=bg,width=8)
     for cx in [165,475]:d.line((cx,255,cx+int(75*math.cos(family)),255-int(75*math.sin(family))),fill=accent,width=6)
     d.text((290,220),'72',font=font(35),fill=bg)
    elif category=='interfaces':
     d.rounded_rectangle((35,35,605,445),15,fill='#fafaf8',outline=fg,width=3);d.rectangle((35,35,160,445),fill=fg);d.text((55,65),'FIELD',font=font(22),fill=bg)
     for i in range(4):d.rounded_rectangle((190+(i%2)*190,95+(i//2)*145,355+(i%2)*190,210+(i//2)*145),8,fill=bg);d.line((210+(i%2)*190,180+(i//2)*145,325+(i%2)*190,150+(i//2)*145),fill=accent,width=5)
    elif category=='typography':
     word=['QUIET','FORM','SPACE','LIGHT','THREAD'][family];d.text((55,80+shift),word,font=serif(76),fill=fg);d.text((58,220),'A study in rhythm',font=font(25),fill=accent)
     for i in range(4):d.line((60,310+i*25,570-i*55,310+i*25),fill=fg,width=2)
    elif category=='landscapes':
     d.rectangle((0,280,640,480),fill=accent);d.polygon([(0,340),(160,100+family*12),(300,340),(460,150),(640,350)],fill=fg);d.ellipse((480,55,550,125),fill=accent)
    elif category=='paintings':
     for i in range(12):
      x=40+(i*43)%530;y=40+(i*61+family*17)%340;d.ellipse((x,y,x+95,y+80),fill=[fg,accent,bg][i%3],outline=fg,width=3)
     d.rectangle((20,20,620,460),outline=accent,width=9)
    elif category=='cinematic':
     d.rectangle((0,0,640,70),fill='#171717');d.rectangle((0,410,640,480),fill='#171717');d.rectangle((0,280,640,410),fill=fg)
     d.polygon([(70+family*60,70),(200+family*60,70),(420,400),(220,400)],fill=accent);d.ellipse((290,170,335,215),fill=fg);d.rectangle((290,210,338,330),fill=fg)
    elif category=='abstract':
     if family%2:
      for i in range(8):d.rectangle((50+i*40,70+i*22,560-i*20,400-i*18),outline=[fg,accent][i%2],width=5)
     else:
      for i in range(8):d.ellipse((80+i*20,40+i*20,560-i*20,440-i*20),outline=[fg,accent][i%2],width=6)
    else:
     # Structural counterparts for cross-representation comparison, without category text.
     for i in range(7):
      x=70+i*75;y=260-int(100*math.sin(i+family));d.line((x,420,x,y),fill=fg,width=5);d.ellipse((x-20,y-20,x+20,y+20),fill=accent)
    if variant:im=im.rotate(1.5,resample=Image.Resampling.BICUBIC,fillcolor=bg)
    medium='original procedural illustration';record={'author':'Personal Garden benchmark contributors (AI-assisted original fixture code)','license':'CC0-1.0','licenseURL':'https://creativecommons.org/publicdomain/zero/1.0/','source':'benchmarks/tools/generate-corpus.py'}
   leakageGroup=f'{category}-{family}' if source else category+'-procedural-template'
   if not source:split='calibration' if categories.index(category)%2==0 else 'held-out'
   im.save(path,quality=92,subsampling=0)
   items.append({'id':identity,'kind':'image','category':category,'medium':medium,'leakageGroup':leakageGroup,'group':f'{category}-{family}','split':split,'path':'visual/'+path.name,'sha256':sha(path.read_bytes()),'license':record,'description':f'{category} study {family+1}, variation {variant+1}; '+medium})
texts={
 'attention':['I want tools that leave room for thought rather than demanding constant decisions.','A cursor rests. / The page grows quiet. / One clear choice is enough.','Reduce interaction cost by presenting only controls needed for the current task.','An essay about calm interfaces and reducing unnecessary cognitive load.','Good software lets me concentrate on my work instead of managing its controls.','The new interface should demand constant attention and interrupt every quiet moment.'],
 'memory':['An old ticket brings back the rain and the person I used to be.','In a drawer / the faded paper / still remembers the journey.','Physical artifacts can act as cues for episodic autobiographical recall.','A collection of personal reflections on keepsakes, memory, and changing identity.','Small objects recover moments I thought I had forgotten.','Increase the computer memory allocation so the server can hold a larger cache.'],
 'coast':['The house should make space for salt air and the changing horizon.','Concrete holds the shadow / while the sea keeps moving.','Coastal structures require materials that tolerate moisture and saline exposure.','An architecture journal covering seaside buildings and weathered materials.','I admire rooms that frame the ocean rather than shutting it outside.','The coast is irrelevant: seal every view and design only for the inland desert.'],
 'plants':['The fern opens slowly toward the window after a week of rain.','Green fingers / uncurl / where morning enters.','Leaf arrangement and phototropic growth affect how a plant captures light.','A field notebook documenting fern growth and botanical structures.','Plants lean toward a source of daylight as their leaves unfold.','The industrial plant opened a new assembly line for manufacturing steel.'],
 'privacy':['My notebook should stay on my own device without an account.','A closed book / keeps its weather / beneath the cover.','Local processing reduces the need to transmit private content to remote services.','A practical guide to private offline software with user-controlled data.','I want my collected thoughts stored locally, with no tracking or login.','Upload every private note to a public server and track each visitor by default.'],
 'light':['Afternoon sun turns the empty room into a changing composition.','On the bare wall / a square of gold / moves without a sound.','Daylight direction and window geometry determine interior shadow patterns.','Photographic studies of natural illumination in restrained interiors.','The room becomes interesting when sunlight crosses its walls.','Make the box light enough to carry; its weight matters more than illumination.'],
 'durability':['A collection is useful only if I can still open it years later.','The page remains / after the lamp goes out / and morning starts again.','Atomic transactions prevent partial state from replacing a previously committed record.','A technical article on durable local storage and verified recovery checkpoints.','Saving should finish safely and recover cleanly after a sudden shutdown.','Discard the previous database before verifying that its replacement was written.'],
 'slowness':['Reading a poem twice lets the spaces between lines become visible.','Wait beside the sentence. / Let its silence / answer first.','Repeated deliberate reading can reveal rhythm, ambiguity, and subtle imagery.','Notes on poetry, attentive reading, and taking time with language.','I understand a verse better when I slow down and return to it.','The processor should run at maximum speed; literary interpretation is not relevant.'],
 'mobility':['A useful notebook should work on the train without reception.','Beyond the tunnel / the page is waiting / without a signal.','Offline-capable mobile applications retain local assets and resume unfinished work.','A mobile software guide about reliable use during travel and intermittent connectivity.','I need my collection available while traveling where the network disappears.','The network is mandatory; the application must stop whenever reception is lost.'],
 'structure':['The dashboard and the room both organize attention through repeated geometry.','A circle answers a window. / The same rhythm / in another material.','Spatial hierarchy can recur across architectural plans and interface compositions.','A visual essay comparing layout, rhythm, and structural patterns across media.','Similar arrangements can connect a building, a painting, and a digital interface.','The structure of a legal company determines tax filing, not spatial composition.']}
text_items=[]
for category,rows in texts.items():
 split='calibration' if category in ['attention','memory','coast','plants'] else 'held-out'
 for n,body in enumerate(rows):
  identity=f'{category}-{n}';path=ROOT/'corpus/text'/f'{identity}.txt';path.write_text(body+'\n',encoding='utf-8',newline='\n')
  text_items.append({'id':identity,'kind':'text','category':category,'leakageGroup':category,'style':['note','poetry','technical','website','paraphrase','hard-negative'][n],'group':category,'split':split,'path':'text/'+path.name,'sha256':sha(path.read_bytes()),'license':{'author':'Personal Garden benchmark contributors (AI-assisted original text)','license':'CC0-1.0'},'text':body})
manifest={'version':args.version,'generatorFonts':{role:{'file':font_path.name,'sha256':sha(font_path.read_bytes())} for role,font_path in [('sans',args.sans_font),('serif',args.serif_font)]},'licensePolicy':'CC0 originals and individually verified CC0 photographic derivatives; source records include attribution and checksums.','limitations':['Only 16 of 100 images are photographs; expand photographic coverage before making a broad production-quality claim.','All relevance proposals require human review before acceptance metrics.','Procedural templates stay in one split; report category sample counts.'],'items':items+text_items}
manifest['checksum']=sha(json.dumps(manifest,sort_keys=True,separators=(',',':'),ensure_ascii=False).encode());dump(ROOT/'corpus/manifest.json',manifest)
for kind,data in [('visual',items),('text',text_items)]:
 queries=[]
 anchors=[i for i in data if i['id'].endswith('-0')] if kind=='visual' else [i for i in data if int(i['id'].rsplit('-',1)[1]) in [0,2,4]]
 for anchor in anchors:
  candidates=[i for i in data if i['split']==anchor['split'] and i['id']!=anchor['id']]
  judgments={i['id']:3 if i['group']==anchor['group'] and i.get('style')!='hard-negative' else 0 for i in candidates}
  negatives=[i['id'] for i in candidates if (i.get('style')=='hard-negative' and i['category']==anchor['category']) or (kind=='visual' and i['category']!=anchor['category'] and i['id'].rsplit('-',2)[1:]==anchor['id'].rsplit('-',2)[1:])][:5]
  queries.append({'id':'query-'+anchor['id'],'anchor':anchor['id'],'split':anchor['split'],'category':anchor['category'],'relationshipTypes':['subject','composition'] if kind=='visual' else ['meaning','theme'],'judgments':judgments,'hardNegatives':negatives,'rationale':'DRAFT: same-source variants or same-theme statements proposed as positives; palette-only and conflicting-meaning examples proposed as negatives. Review all grades and relationship types without seeing model rankings.','reviewed':False})
 dump(ROOT/'ground-truth'/f'{kind}-relevance.json',{'version':args.version+'-draft','status':'draft-ai-assisted','reviewedBy':None,'reviewedAt':None,'corpusVersion':manifest['version'],'corpusChecksum':manifest['checksum'],'queries':queries})
# Twenty independent deterministic temporal/behavioral fixtures, with explicit observed expectations.
scenarios=[]
def row(id,created=0,visits=None,**extra):return dict(id=id,type='note',title=id,body='',created=created,visits=visits or [],position=[0,0,0],**extra)
for n in range(20):
 mode=n%10;g={'schema':1,'items':[row('a'),row('b')],'manual':[],'dismissed':[],'settings':{'theme':'dark','reducedMotion':False},'example':False};expected={}
 if mode==0: g['items'][1]['created']=1800000;expected={'dimension':'temporal','min':.95,'thematic':False}
 elif mode==1:g['items'][1]['created']=86400000*180;expected={'edgeCount':0}
 elif mode==2:
  for i in g['items']:i['visits']=[t*86400000 for t in range(4)]
  g['items'][1]['created']=86400000*100;expected={'dimension':'behavioral','equals':.8,'thematic':False}
 elif mode==3:
  for i in g['items']:i['visits']=[0,1,2]
  g['items'][1]['created']=86400000*100;expected={'dimension':'behavioral','equals':.2,'thematic':False}
 elif mode==4:g['manual']=['a|b'];g['items'][1]['created']=86400000*100;expected={'manual':True,'strength':1}
 elif mode==5:g['manual']=['a|b'];g['dismissed']=['a|b'];expected={'edgeCount':0}
 elif mode==6:
  for i in g['items']:i['colors']=[1,0,0,1]
  g['items'][1]['created']=86400000*100;expected={'dimension':'visual','equals':1,'maxTemporal':.001}
 elif mode==7:
  for i in g['items']:i['body']='fern leaves botanical study'
  expected={'dimension':'textual','equals':1}
 elif mode==8:g['items'][0]['textVector']=[1,0];g['items'][1]['body']='unrelated';g['items'][1]['created']=86400000*100;expected={'edgeCount':0}
 else:
  for i in g['items']:i['visits']=[t*86400000 for t in range(5)]
  expected={'dimension':'behavioral','equals':1}
 if n>=10:
  g=json.loads(json.dumps(g))
  for i in g['items']:i['position']=[11,22,33]
 scenarios.append({'id':f'scenario-{n:02}','mode':mode,'roundtrip':n>=10,'garden':g,'expected':expected})
dump(ROOT/'corpus/scenarios/relationships.json',{'version':1,'scenarios':scenarios})
print(json.dumps({'images':len(items),'photos':sum(i['medium']=='photograph' for i in items),'texts':len(text_items),'visualQueries':50,'textQueries':30,'scenarios':20,'checksum':manifest['checksum']}))

