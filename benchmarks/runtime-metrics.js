export function signedCosine(a,b){
 if(!a?.length||a.length!==b?.length||a.some(value=>!Number.isFinite(value))||b.some(value=>!Number.isFinite(value)))throw Error('Incompatible or nonfinite runtime vectors');
 let dot=0,aa=0,bb=0;for(let n=0;n<a.length;n++){dot+=a[n]*b[n];aa+=a[n]*a[n];bb+=b[n]*b[n];}
 if(!aa||!bb)throw Error('Zero runtime vector');return Math.max(-1,Math.min(1,dot/Math.sqrt(aa*bb)));
}
export function runtimeAgreement(reference,candidate,queries,items){
 const ids=items.map(item=>item.id);for(const id of ids)if(!reference[id]||!candidate[id])throw Error('Incomplete runtime vector coverage: '+id);
 const perItem=ids.map(id=>({id,cosine:signedCosine(reference[id],candidate[id]),referenceNorm:Math.hypot(...reference[id]),candidateNorm:Math.hypot(...candidate[id])}));
 const rank=(vectors,anchor,ids)=>ids.map(id=>({id,score:signedCosine(vectors[anchor],vectors[id])})).sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id));
 const perQuery=queries.map(query=>{const eligible=items.filter(item=>item.split===query.split&&item.id!==query.anchor).map(item=>item.id),expected=rank(reference,query.anchor,eligible),actual=rank(candidate,query.anchor,eligible),top=new Set(expected.slice(0,5).map(item=>item.id));return {queryId:query.id,split:query.split,category:query.category,top5Overlap:actual.slice(0,5).filter(item=>top.has(item.id)).length/5,referenceRanking:expected,candidateRanking:actual};});
 return {samples:perItem.length,queries:perQuery.length,meanCosineAgreement:perItem.reduce((sum,item)=>sum+item.cosine,0)/perItem.length,minimumCosineAgreement:Math.min(...perItem.map(item=>item.cosine)),meanTop5Overlap:perQuery.reduce((sum,item)=>sum+item.top5Overlap,0)/perQuery.length,maximumUnitNormError:Math.max(...perItem.flatMap(item=>[Math.abs(item.referenceNorm-1),Math.abs(item.candidateNorm-1)])),perItem,perQuery};
}
