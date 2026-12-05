// Context stays separate from the original observation. Only its normalized
// meaning is appended to the existing model input; empty Context changes nothing.
export function textInput(spark){
 const context=typeof spark.context==='string'?spark.context.trim().replace(/\s+/g,' '):'';
 return context?`${spark.title||''}\n${context}\n${spark.body||''}`:`${spark.title||''}\n${spark.body||''}`;
}
export const hasSparkText=spark=>!!textInput(spark).trim();
export function validateContext(value){
 if(typeof value!=='string'||value.length>20000)throw Error('Context must be text of at most 20,000 characters.');
 return value;
}
export function withContext(spark,value){
 const context=validateContext(value);if(context===(spark.context||''))return spark;
 const next={...spark,context};
 if(textInput(next)!==textInput(spark))for(const key of ['textVector','textEmbedding','textEmbeddingKey','pendingTextEmbedding'])delete next[key];
 return next;
}
