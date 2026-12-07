import {test,expect,chromium} from '@playwright/test';
import path from 'node:path';import fs from 'node:fs/promises';import os from 'node:os';
import http from 'node:http';
test('unpacked Chromium Chart delivers its durable queue through the real isolated content script',async()=>{
 const profile=await fs.mkdtemp(path.join(os.tmpdir(),'chart-profile-')),extension=path.resolve('extension/dist/chromium');let context;
 const launch=()=>chromium.launchPersistentContext(profile,{channel:'chromium',headless:true,args:[`--disable-extensions-except=${extension}`,`--load-extension=${extension}`]});
 const worker=async()=>context.serviceWorkers()[0]||await context.waitForEvent('serviceworker');
 const seed=async(sw,id)=>sw.evaluate(async id=>{
  const chart={version:2,id,kind:'text',url:'https://example.org/source',title:'Queued source',description:'',selection:'Durable isolated extension delivery',created:Date.now(),imageSourceURL:''};
  const db=await new Promise((resolve,reject)=>{const r=indexedDB.open("lumari-chart-queue",2);r.onupgradeneeded=()=>{for(const name of ['pending','meta'])if(!r.result.objectStoreNames.contains(name))r.result.createObjectStore(name);};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
  await new Promise((resolve,reject)=>{const tx=db.transaction('pending','readwrite');tx.objectStore('pending').put({chart,blob:null,attempts:0,error:'',nextAttempt:0},id);tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);});db.close();
 },id);
 try{
  context=await launch();let sw=await worker();await seed(sw,'extension-restart-chart-001');await context.close();
  context=await launch();sw=await worker();const page=await context.newPage();await page.goto('http://127.0.0.1:5187/');await expect(page.getByRole('button',{name:'Chart',exact:true})).toBeVisible();
  const kept=()=>page.evaluate(async()=>{const {readCollection}=await import('/src/storage.js');return (await readCollection()).sparks.filter(i=>i.chartId==='extension-restart-chart-001');});
  await expect.poll(kept,{timeout:30000}).toHaveLength(1);expect((await kept())[0].privacy).toEqual({version:1,visibility:'private',content:true,personalContext:false});expect((await kept())[0].sourceURL).toBe('https://example.org/source');
  const pending=()=>sw.evaluate(async()=>{const db=await new Promise(resolve=>{const r=indexedDB.open("lumari-chart-queue",2);r.onsuccess=()=>resolve(r.result);});const count=await new Promise(resolve=>{const tx=db.transaction('pending');const r=tx.objectStore('pending').count();r.onsuccess=()=>resolve(r.result);});db.close();return count;});
  await expect.poll(pending).toBe(0);
  // Simulate a chart whose acknowledgement was lost during browser closure.
  await seed(sw,'extension-restart-chart-001');await page.reload();await expect.poll(pending,{timeout:30000}).toBe(0);expect(await kept()).toHaveLength(1);
 }finally{await context?.close();await fs.rm(profile,{recursive:true,force:true});}
});

test('the installed browser action grants activeTab and captures page metadata from an otherwise unpermitted origin',async()=>{
 const profile=await fs.mkdtemp(path.join(os.tmpdir(),'chart-action-profile-')),extension=path.resolve('extension/dist/chromium');let context;
 const server=http.createServer((_request,response)=>{response.writeHead(200,{'Content-Type':'text/html'});response.end('<!doctype html><title>One-action source</title><meta name="description" content="Metadata read through the real activeTab grant"><p>Explicitly authorized chart fixture.</p>');});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const sourceURL=`http://127.0.0.1:${server.address().port}/page`;
 try{
  context=await chromium.launchPersistentContext(profile,{channel:'chromium',headless:!(process.env.CI&&process.platform==='linux'),args:['--enable-unsafe-extension-debugging',`--disable-extensions-except=${extension}`,`--load-extension=${extension}`]});
  const sw=context.serviceWorkers()[0]||await context.waitForEvent('serviceworker'),extensionID=new URL(sw.url()).host;
  const source=await context.newPage();await source.goto(sourceURL);await source.bringToFront();
  // A service-worker target can be reported before its module imports register
  // the action listener. Exercise the action only after the installed browser
  // has a live handler and the source really is its active, focused tab.
  await expect.poll(()=>sw.evaluate(()=>chrome.action.onClicked.hasListeners())).toBe(true);
  await expect.poll(()=>source.evaluate(()=>document.hasFocus())).toBe(true);
  const browserSession=await context.browser().newBrowserCDPSession(),{targetInfos}=await browserSession.send('Target.getTargets',{filter:[{type:'tab',exclude:false}]}),targetInfo=targetInfos.find(target=>target.url===sourceURL);expect(targetInfo,'The source must be a browser tab target').toBeTruthy();
  // Chromium dispatches the installed default action, including its user
  // gesture/activeTab grant. No chart function or queue entry is injected.
  await browserSession.send('Extensions.triggerAction',{id:extensionID,targetId:targetInfo.targetId});
  await expect(source.getByRole('status').filter({hasText:'Chart queued.'})).toBeVisible();await expect(source.getByText('Charted.',{exact:true})).toHaveCount(0);
  const collection=await context.newPage();await collection.goto('http://127.0.0.1:5187/');await collection.getByRole('button',{name:'Chart',exact:true}).waitFor();
  await expect(source.getByText('Charted.',{exact:true})).toBeVisible();
  const kept=()=>collection.evaluate(async url=>{const {readCollection}=await import('/src/storage.js');return (await readCollection()).sparks.filter(spark=>spark.url===url);},sourceURL);
  await expect.poll(kept,{timeout:20000}).toHaveLength(1);const spark=(await kept())[0];expect(spark.title).toBe('One-action source');expect(spark.body).toContain('Metadata read through the real activeTab grant');expect(spark.chartId).toBeTruthy();expect(spark.position.every(Number.isFinite)).toBe(true);
 }finally{await context?.close();await new Promise(resolve=>server.close(resolve));await fs.rm(profile,{recursive:true,force:true});}
});

test('a real browser alarm retries a deferred chart without reloading the open garden',async()=>{
 const profile=await fs.mkdtemp(path.join(os.tmpdir(),'chart-alarm-profile-')),extension=path.resolve('extension/dist/chromium');let context;
 try{
  context=await chromium.launchPersistentContext(profile,{channel:'chromium',headless:true,args:[`--disable-extensions-except=${extension}`,`--load-extension=${extension}`]});
  const sw=context.serviceWorkers()[0]||await context.waitForEvent('serviceworker'),page=await context.newPage();await page.goto('http://127.0.0.1:5187/');await page.getByRole('button',{name:'Chart',exact:true}).waitFor();
  const id='extension-alarm-chart-001';
  await sw.evaluate(async id=>{
   const chart={version:2,id,kind:'image',url:'https://example.org/alarm-source',title:'Deferred image',imageSourceURL:'http://127.0.0.1:5187/benchmarks/corpus/visual/architecture-0-0.jpg',created:Date.now()};
   const db=await new Promise((resolve,reject)=>{const r=indexedDB.open("lumari-chart-queue",2);r.onupgradeneeded=()=>{for(const name of ['pending','meta'])if(!r.result.objectStoreNames.contains(name))r.result.createObjectStore(name);};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
   await new Promise((resolve,reject)=>{const tx=db.transaction('pending','readwrite');tx.objectStore('pending').put({chart,blob:null,attempts:1,error:'Temporary image failure',nextAttempt:Date.now()+120000},id);tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);});db.close();
   globalThis.__alarmObserved=false;chrome.alarms.onAlarm.addListener(alarm=>{if(alarm.name==='lumari-chart-retry')globalThis.__alarmObserved=true;});
   // Unpacked test profile deliberately accelerates the production 60s minimum.
   await chrome.alarms.create('lumari-chart-retry',{when:Date.now()+1500});
  },id);
  // Wait for a completed production scheduling pass before accelerating the
  // deadline. This avoids racing the initial Garden-ready drain/clear.
  await expect.poll(()=>sw.evaluate(async()=>((await chrome.alarms.get('lumari-chart-retry'))?.scheduledTime||0)-Date.now()),{timeout:15000}).toBeGreaterThan(60000);
  await sw.evaluate(async id=>{
   const db=await new Promise(resolve=>{const r=indexedDB.open("lumari-chart-queue",2);r.onsuccess=()=>resolve(r.result);});
   await new Promise(resolve=>{const tx=db.transaction('pending','readwrite'),store=tx.objectStore('pending'),r=store.get(id);r.onsuccess=()=>store.put({...r.result,nextAttempt:0},id);tx.oncomplete=resolve;});db.close();
   globalThis.__alarmObserved=false;await chrome.alarms.create('lumari-chart-retry',{when:Date.now()+1500});
  },id);
  await expect.poll(()=>sw.evaluate(()=>globalThis.__alarmObserved),{timeout:15000}).toBe(true);
  await expect.poll(()=>page.evaluate(async id=>{const {readCollection}=await import('/src/storage.js');return (await readCollection()).sparks.filter(spark=>spark.chartId===id).length;},id),{timeout:15000}).toBe(1);
  await expect.poll(()=>sw.evaluate(async()=>{const db=await new Promise(resolve=>{const r=indexedDB.open("lumari-chart-queue",2);r.onsuccess=()=>resolve(r.result);});const count=await new Promise(resolve=>{const r=db.transaction('pending').objectStore('pending').count();r.onsuccess=()=>resolve(r.result);});db.close();return count;})).toBe(0);
 }finally{await context?.close();await fs.rm(profile,{recursive:true,force:true});}
});
