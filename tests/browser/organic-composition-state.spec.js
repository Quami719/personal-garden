import {test,expect} from '@playwright/test';
import {openGarden,settleImages,stableState} from './organic-browser-helpers.js';

const dimensions=[['All Threads','all'],['Time','temporal'],['Visual','visual'],['Text','textual'],['Behavior','behavioral']];
async function expectedWeights(page,dimension,anchor=null){return page.evaluate(async({dimension,anchor})=>{
 const {readCollection}=await import('/src/storage.js'),{buildThreads}=await import('/src/engine.js'),{gardenWeights}=await import('/src/garden-composition.js'),c=await readCollection();return Object.fromEntries([...gardenWeights(c.sparks,buildThreads(c),{dimension,anchor})].map(([id,w])=>[id,w.score]));
 },{dimension,anchor});}
async function assertScores(page,expected){
 await expect.poll(()=>page.evaluate(expected=>{const p=window.__gardenProbe.plans.at(-1);return !!p?.rectangles.length&&p.rectangles.every(r=>Math.abs(r.score-expected[r.id])<1e-12);},expected)).toBe(true);
 const plan=await page.evaluate(()=>window.__gardenProbe.plans.at(-1));
 for(const r of plan.rectangles)expect(r.score,r.id).toBeCloseTo(expected[r.id],12);
 return plan;
}
test('all five Garden dimensions retain exact global and selected-Spark neighborhood weights',async({page})=>{
 await page.setViewportSize({width:1440,height:1000});await openGarden(page);const reports=[];
 for(const [label,dimension] of dimensions){await page.getByRole('button',{name:label,exact:true}).click();const expected=await expectedWeights(page,dimension),plan=await assertScores(page,expected);reports.push({dimension,scope:'global',count:plan.rectangles.length});}
 await page.getByRole('button',{name:'All Threads',exact:true}).click();await assertScores(page,await expectedWeights(page,'all'));await settleImages(page);
 const first=page.locator('.organic-spark').first(),id=await first.getAttribute('data-id');await first.evaluate(n=>n.click());await page.getByRole('button',{name:'Explore related content',exact:true}).click();await page.getByRole('button',{name:'Close Spark details',exact:true}).click();
 for(const [label,dimension] of dimensions){await page.getByRole('button',{name:label,exact:true}).click();const expected=await expectedWeights(page,dimension,id),plan=await assertScores(page,expected);expect(plan.rectangles.find(r=>r.id===id)?.score).toBe(1);reports.push({dimension,scope:id,count:plan.rectangles.length});}
 await test.info().attach('exact-garden-dimension-weights',{body:JSON.stringify(reports,null,2),contentType:'application/json'});
});
test('recording a visit preserves exact weights and reuses the original composition after closing details',async({page})=>{
 await openGarden(page);const baseline=await stableState(page),first=page.locator('.organic-spark').first();await first.evaluate(n=>n.click());await page.getByRole('complementary',{name:'Selected Spark'}).waitFor();await page.getByRole('button',{name:'Close Spark details',exact:true}).click();
 // Opening details deliberately narrows the Garden. Wait for its scrollport
 // to regain the original width before comparing the restored plan. This is
 // separate from focus, which must never resize/reframe/scroll the Garden.
 // Cache hits do not emit Worker messages. Inspect restored DOM geometry,
 // rather than mistaking the last (narrow details) Worker plan for the cache.
 await expect.poll(()=>page.locator('.organic-garden').evaluate(n=>n.clientWidth)).toBe(baseline.plan.width);
 const expected=Object.fromEntries(baseline.plan.rectangles.map(r=>[r.id,r]));
 await expect.poll(()=>page.locator('.organic-spark').evaluateAll((nodes,expected)=>nodes.length>0&&nodes.every(n=>{const r=expected[n.dataset.id];return r&&['left','top','width','height'].every((key,i)=>Math.abs(parseFloat(n.style[key])-[r.x,r.y,r.width,r.height][i])<.01)&&Math.abs(Number(n.dataset.score)-r.score)<1e-12;}),expected)).toBe(true);
});
test('a missing geometry Worker falls back to the same composition and ignores obsolete resize work',async({page})=>{
 await page.addInitScript(()=>{const Native=Worker;window.Worker=class extends Native{constructor(url,options){if(String(url).includes('geometry-worker'))throw new Error('Isolated worker-unavailable test');super(url,options);}};});
 await openGarden(page);for(const width of [390,1100,820,1440])await page.setViewportSize({width,height:1000});
 await expect.poll(()=>page.locator('.organic-garden').evaluate(n=>n.clientWidth)).toBe(1320);await settleImages(page);
 const comparison=await page.evaluate(async()=>{
  const {readCollection}=await import('/src/storage.js'),{buildThreads}=await import('/src/engine.js'),{gardenWeights}=await import('/src/garden-composition.js'),{composeOrganic}=await import('/src/garden/organic-geometry.js'),c=await readCollection(),threads=buildThreads(c),weights=gardenWeights(c.sparks,threads),sparks=[...c.sparks].sort((a,b)=>b.created-a.created),cards=sparks.map(s=>({id:s.id,type:s.type,image:!!s.image,aspect:s.imageWidth&&s.imageHeight?s.imageWidth/s.imageHeight:1.45,score:weights.get(s.id).score})),positions=new Map(cards.map((c,i)=>[c.id,i])),relationships=new Map();
  for(const t of threads)if(Math.abs(positions.get(t.source)-positions.get(t.target))<=18)relationships.set([t.source,t.target].sort().join('|'),t.strength||0);
  const host=document.querySelector('.organic-garden'),plan=composeOrganic(cards,{width:host.clientWidth,gap:12,relationships}),byId=new Map(plan.rectangles.map(r=>[r.id,r]));
  return [...host.querySelectorAll('.organic-spark')].map(n=>{const r=byId.get(n.dataset.id);return {id:n.dataset.id,actual:[n.style.left,n.style.top,n.style.width,n.style.height].map(parseFloat),expected:[r.x,r.y,r.width,r.height],clip:n.style.clipPath};});
 });
 expect(comparison.length).toBeGreaterThan(0);for(const item of comparison){expect(item.clip).toMatch(/^path\(/);for(let k=0;k<4;k++)expect(item.actual[k]).toBeCloseTo(item.expected[k],2);}
});
