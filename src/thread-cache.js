import {textInput} from './spark-text.js';
import {buildThreads} from './engine.js';
import {embeddingSpace} from './embedding-metadata.js';
const arrayEqual=(a,b)=>a===b||((a?.length||0)===(b?.length||0)&&(!a?.length||a.every((value,index)=>value===b[index])));
function unchanged(spark,prior){return prior&&spark.created===prior.created&&spark.title===prior.title&&spark.body===prior.body&&textInput(spark)===prior.textInput&&embeddingSpace(spark,'text')===prior.textSpace&&embeddingSpace(spark,'visual')===prior.visualSpace&&arrayEqual(spark.visits,prior.visits)&&arrayEqual(spark.textVector,prior.textVector)&&arrayEqual(spark.imageVector,prior.imageVector)&&arrayEqual(spark.colors,prior.colors);}
const snapshot=spark=>({created:spark.created,title:spark.title,body:spark.body,textInput:textInput(spark),textSpace:embeddingSpace(spark,'text'),visualSpace:embeddingSpace(spark,'visual'),visits:spark.visits?.slice(),textVector:spark.textVector?.slice(),imageVector:spark.imageVector?.slice(),colors:spark.colors?.slice()});
// Cache only exact observable inputs. Position, settings, asset bytes and metadata
// outside the embedding space cannot affect the relationship engine.
export function createThreadCache(){
 let previousIds=[],inputs=new Map(),threads=[],manualThreads,dismissedThreads,initialized=false;
 return collection=>{
  if(!collection){previousIds=[];inputs.clear();threads=[];initialized=false;return threads;}
  const ids=collection.sparks.map(spark=>spark.id),indices=new Map(ids.map((id,index)=>[id,index])),surviving=previousIds.filter(id=>indices.has(id)),oldSet=new Set(previousIds),existing=ids.filter(id=>oldSet.has(id));
  const full=!initialized||!arrayEqual(surviving,existing)||!arrayEqual(manualThreads,collection.manualThreads)||!arrayEqual(dismissedThreads,collection.dismissedThreads),affected=new Set(collection.sparks.filter(spark=>!unchanged(spark,inputs.get(spark.id))).map(spark=>spark.id));
  if(full)threads=buildThreads(collection);
  else if(affected.size||ids.length!==previousIds.length){
   threads=threads.filter(thread=>indices.has(thread.source)&&indices.has(thread.target)&&!affected.has(thread.source)&&!affected.has(thread.target));
   threads=threads.concat(buildThreads(collection,{affectedIds:affected}));
   // Stable strength ties must retain the full engine's i/j iteration order.
   threads.sort((a,b)=>b.strength-a.strength||indices.get(a.source)-indices.get(b.source)||indices.get(a.target)-indices.get(b.target));
  }
  const next=new Map();for(const spark of collection.sparks)next.set(spark.id,affected.has(spark.id)?snapshot(spark):inputs.get(spark.id));inputs=next;
  previousIds=ids;manualThreads=collection.manualThreads?.slice();dismissedThreads=collection.dismissedThreads?.slice();initialized=true;return threads;
 };
}
