export function retrievalMetrics(ranking,judgments,{threshold=.5,hardNegatives=[]}={}) {
  const grade=id=>judgments[id]??0,positive=id=>grade(id)>=2;
  const relevant=Object.keys(judgments).filter(positive),top=ranking.slice(0,5),found=top.filter(r=>positive(r.id)).length;
  const gain=g=>2**g-1,dcg=ranking.slice(0,10).reduce((n,r,i)=>n+gain(grade(r.id))/Math.log2(i+2),0);
  const ideal=Object.values(judgments).sort((a,b)=>b-a).slice(0,10).reduce((n,g,i)=>n+gain(g)/Math.log2(i+2),0);
  const first=ranking.findIndex(r=>positive(r.id)),exposed=ranking.filter(r=>r.score>=threshold),tp=exposed.filter(r=>positive(r.id)).length;
  const negativeSet=new Set(hardNegatives),falseHard=exposed.filter(r=>negativeSet.has(r.id)).length;
  return {precision5:found/5,recall5:relevant.length?found/relevant.length:null,ndcg10:ideal?dcg/ideal:null,mrr:first<0?0:1/(first+1),
    hardNegativeFPR:negativeSet.size?falseHard/negativeSet.size:null,thresholdPrecision:exposed.length?tp/exposed.length:null,
    thresholdRecall:relevant.length?tp/relevant.length:null,exposed:exposed.length,relevant:relevant.length};
}
export function aggregate(rows){
  const keys=['precision5','recall5','ndcg10','mrr','hardNegativeFPR','thresholdPrecision','thresholdRecall'];
  return Object.fromEntries(keys.map(key=>{const values=rows.map(r=>r[key]).filter(Number.isFinite);return [key,values.length?values.reduce((a,b)=>a+b,0)/values.length:null];}));
}
export function topFiveAgreement(a,b){const selected=new Set(a.slice(0,5).map(r=>r.id));return b.slice(0,5).filter(r=>selected.has(r.id)).length/5;}
export function pairedInterval(baseline,candidate,key,{samples=2000,seed=17}={}) {
  const pairs=baseline.map(a=>[a,candidate.find(b=>b.queryId===a.queryId)]).filter(([a,b])=>b&&Number.isFinite(a[key])&&Number.isFinite(b[key]));
  if(pairs.length<20)return {available:false,reason:'Fewer than 20 paired, judged queries.'};
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;},values=[];
  for(let n=0;n<samples;n++){let sum=0;for(let i=0;i<pairs.length;i++){const [a,b]=pairs[Math.floor(random()*pairs.length)];sum+=b[key]-a[key];}values.push(sum/pairs.length);}
  values.sort((a,b)=>a-b);return {available:true,method:'paired percentile bootstrap',pairs:pairs.length,samples,lower:values[Math.floor(samples*.025)],upper:values[Math.floor(samples*.975)]};
}
export function approvedGroundTruth(labels,manifest) {
  if(labels.corpusVersion!==manifest.version || labels.corpusChecksum!==manifest.checksum)throw new Error('Ground truth does not match this corpus version/checksum.');
  if(labels.status!=='human-reviewed' || !labels.reviewedBy?.trim() || !labels.reviewedAt || labels.queries.some(q=>q.reviewed!==true))
    throw new Error('Human relevance review is pending. Draft AI-assisted labels cannot produce acceptance metrics.');
  if(!Array.isArray(manifest.items)||!Array.isArray(labels.queries)||!labels.queries.length)throw new Error('Reviewed queries and corpus items are required.');
  const items=new Map(manifest.items.map(i=>[i.id,i])),seen=new Set();
  for(const query of labels.queries){
    const anchor=items.get(query.anchor);
    if(!anchor||seen.has(query.id)||query.split!==anchor.split||!query.reviewedBy?.trim()||!Number.isFinite(Date.parse(query.reviewedAt)))throw new Error('Invalid or incomplete per-query human review.');seen.add(query.id);
    const candidates=manifest.items.filter(i=>i.kind===anchor.kind&&i.split===query.split&&i.id!==anchor.id),judgments=query.judgments;
    if(!judgments||Object.keys(judgments).length!==candidates.length||candidates.some(i=>![0,1,2,3].includes(judgments[i.id])))throw new Error('Every eligible candidate needs a valid human-reviewed grade.');
    if(!Array.isArray(query.hardNegatives)||query.hardNegatives.some(id=>!(id in judgments)||judgments[id]>=2))throw new Error('Hard negatives must be judged non-relevant candidates.');
  }
  return true;
}
