import {test,expect} from '@playwright/test';
import {openGarden,settleImages,stableState} from './organic-browser-helpers.js';

// Controlled vectors test presentation/session behavior only. This route does
// not change production models and makes no inference-quality/timing claim.
test('completed background enrichment keeps the current filtered Garden stable until deliberate navigation',async({page})=>{
 await page.route('**/src/models.js',route=>route.fulfill({contentType:'text/javascript',body:`
  export function releaseModels(){}
  export async function enrich(sparks,kind,status,signal,{onResult}){
   await new Promise(resolve=>window.__finishGardenEnrichment=resolve);
   const {PRODUCTION_MODELS}=await import('/src/model-registry.js'),{descriptorMetadata}=await import('/src/embedding-metadata.js'),{embeddingKey}=await import('/src/embedding-state.js'),model=PRODUCTION_MODELS[kind],result=new Map();
   for(const spark of sparks){if(!spark.image)continue;const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(spark.image)),fingerprint=[...new Uint8Array(digest)].map(n=>n.toString(16).padStart(2,'0')).join(''),vector=Array(model.dimension).fill(0);vector[0]=1;await onResult(spark.id,embeddingKey(spark,kind),vector,descriptorMetadata(model,fingerprint),spark.image);result.set(spark.id,vector);}
   window.__gardenEnrichmentFinished=true;return result;
  }`}));
 await openGarden(page);await page.evaluate(async()=>{const {createCollectionStorage}=await import('/src/preservation.js'),storage=createCollectionStorage();try{const c=await storage.read();c.sparks=c.sparks.filter(s=>s.image).slice(0,4).map((s,i)=>({...s,colors:i<2?[1,0,0]:i===2?[0,1,0]:[0,0,1]}));c.manualThreads=[];c.dismissedThreads=[];c.settings.visualModelEnabled=false;await storage.write(c);}finally{await storage.close();}});
 await page.reload();await page.getByRole('button',{name:'Garden',exact:true}).click();await page.getByRole('button',{name:'Visual',exact:true}).click();await expect(page.locator('.organic-garden')).toHaveAttribute('data-spark-count','2');await settleImages(page);
 await page.getByRole('button',{name:'Lumari settings',exact:true}).click();await page.getByRole('button',{name:'Download & run visual model',exact:true}).click();await page.waitForFunction(()=>window.__finishGardenEnrichment);await page.getByRole('button',{name:'Close dialog',exact:true}).click();const baseline=await stableState(page);
 await page.evaluate(()=>window.__finishGardenEnrichment());await page.waitForFunction(()=>window.__gardenEnrichmentFinished);
 const understood=await page.evaluate(async()=>{const {readCollection}=await import('/src/storage.js'),{buildThreads}=await import('/src/engine.js'),c=await readCollection();return {ids:[...new Set(buildThreads(c).filter(t=>t.visual>.18).flatMap(t=>[t.source,t.target]))],embedded:c.sparks.every(s=>s.imageVector?.length)};});expect(understood.embedded).toBe(true);expect(understood.ids).toHaveLength(4);
 await expect(page.locator('.organic-garden')).toHaveAttribute('data-spark-count','2');expect(await stableState(page)).toEqual(baseline);
 await page.getByRole('button',{name:'All Threads',exact:true}).click();await page.getByRole('button',{name:'Visual',exact:true}).click();await expect(page.locator('.organic-garden')).toHaveAttribute('data-spark-count','4');await expect.poll(()=>page.evaluate(()=>window.__gardenProbe.plans.at(-1)?.rectangles.length)).toBe(4);
});
