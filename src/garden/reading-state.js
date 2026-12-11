const same=(a,b)=>a.length===b.length&&a.every((value,index)=>value===b[index]);
const sameRows=(a,b)=>a.length===b.length&&a.every((row,index)=>same(row,b[index]));

// The live exact graph continues updating independently. A Garden reading
// session adopts it on deliberate navigation/content decisions, so background
// enrichment cannot change the filtered working set underneath the reader.
// Keep string references, rather than concatenating large bodies/images into
// signatures; equal-length image edits and separator characters stay distinct.
export function createGardenReadingState(){
 let previous,result;
 return ({collection,threads,view,dimension,scope,from,to,query})=>{
  const controls=[view,dimension,scope,from,to,query],manual=collection?.manualThreads||[],dismissed=collection?.dismissedThreads||[],rows=(collection?.sparks||[]).map(s=>[s.id,s.type,s.created,s.title,s.body,s.context,s.source,s.sourceURL,s.url,s.image,s.thumbnail,s.imageWidth,s.imageHeight,s.animated,JSON.stringify(s.privacy)]);
  if(previous&&same(controls,previous.controls)&&same(manual,previous.manual)&&same(dismissed,previous.dismissed)&&sameRows(rows,previous.rows))return result;
  previous={controls,rows,manual:[...manual],dismissed:[...dismissed]};result={key:{},threads};return result;
 };
}
