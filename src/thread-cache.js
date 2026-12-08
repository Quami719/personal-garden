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
 const select=collection=>{
  if(!collection){previousIds=[];inputs.clear();threads=[];initialized=false;return threads;}
  const ids=collection.sparks.map(spark=>spark.id),indices=new Map(ids.map((id,index)=>[id,index])),surviving=previousIds.filter(id=>indices.has(id)),oldSet=new Set(previousIds),existing=ids.filter(id=>oldSet.has(id));
  const full=!initialized||!arrayEqual(surviving,existing),affected=new Set(collection.sparks.filter(spark=>!unchanged(spark,inputs.get(spark.id))).map(spark=>spark.id));
  const changedPairs=new Set();
  for(const [before,after] of [[manualThreads,collection.manualThreads],[dismissedThreads,collection.dismissedThreads]]){
   const old=new Set(before||[]),next=new Set(after||[]);for(const key of old)if(!next.has(key))changedPairs.add(key);for(const key of next)if(!old.has(key))changedPairs.add(key);
  }
  if(full)threads=buildThreads(collection);
  else if(affected.size||ids.length!==previousIds.length||changedPairs.size){
   threads=threads.filter(thread=>indices.has(thread.source)&&indices.has(thread.target)&&!affected.has(thread.source)&&!affected.has(thread.target)&&!changedPairs.has(thread.key));
   const replacements=affected.size?buildThreads(collection,{affectedIds:affected}):[];
   const byId=new Map(collection.sparks.map(spark=>[spark.id,spark]));
   for(const key of changedPairs){const pair=key.split('|');if(pair.some(id=>affected.has(id)||!byId.has(id)))continue;pair.sort((a,b)=>indices.get(a)-indices.get(b));for(const thread of buildThreads({...collection,sparks:pair.map(id=>byId.get(id))}))replacements.push(thread);}
   threads=threads.concat(replacements);
   // Stable strength ties must retain the full engine's i/j iteration order.
   threads.sort((a,b)=>b.strength-a.strength||indices.get(a.source)-indices.get(b.source)||indices.get(a.target)-indices.get(b.target));
  }
  const next=new Map();for(const spark of collection.sparks)next.set(spark.id,affected.has(spark.id)?snapshot(spark):inputs.get(spark.id));inputs=next;
  previousIds=ids;manualThreads=collection.manualThreads?.slice();dismissedThreads=collection.dismissedThreads?.slice();initialized=true;return threads;
 };
 // Only the validated private derived-cache reader supplies restored rows.
 // Seed snapshots as well as edges, so the first render does not solve again.
 select.restore=(collection,restored)=>{previousIds=collection.sparks.map(s=>s.id);inputs=new Map(collection.sparks.map(s=>[s.id,snapshot(s)]));threads=restored;manualThreads=collection.manualThreads.slice();dismissedThreads=collection.dismissedThreads.slice();initialized=true;return threads;};
 return select;
}
