import test from 'node:test';import assert from 'node:assert/strict';import {composeEditorial,editorialColumns} from '../src/editorial-layout.js';import {gardenWeights} from "../src/garden-composition.js";
function cards(count,width){const columns=editorialColumns(width),gap=width<520?14:20,unit=(width-gap*(columns-1))/columns;return Array.from({length:count},(_,i)=>{const score=(i*17%101)/100,tier=score>=.75?4:score>=.5?3:score>=.25?2:1,type=i%4===0?'image':'note',aspect=[.65,1,1.7][i%3],sizes={};for(let span=1;span<=columns;span++){const w=unit*span+gap*(span-1),h=type==='image'?Math.min(420,w/aspect)+90:110+35*tier+(i%5)*15+(span===1?40:0);sizes[span]={height:h,minHeight:type==='image'?170:110,imageHeight:type==='image'?Math.min(420,w/aspect):0};}return {id:'card-'+i,type,aspect,score,tier,sizes};});}
for(const width of [350,650,900,1320])for(const count of [1,2,3,7,28,101])test(`editorial geometry ${count} cards at ${width}px is deterministic, readable and overlap-free`,()=>{
 const input=cards(count,width),before=structuredClone(input),result=composeEditorial(input,{width,gap:width<520?14:20,strategy:'compact'});assert.deepEqual(composeEditorial(input,{width,gap:width<520?14:20,strategy:'compact'}),result);assert.deepEqual(input,before);assert.deepEqual(result.rectangles.map(rect=>rect.id),input.map(card=>card.id));
 for(let i=0;i<count;i++){const a=result.rectangles[i];assert.ok(a.x>=-.001&&a.x+a.width<=width+.001);assert.ok(a.width>=160||width<160);assert.ok(a.height>100);for(const b of result.rectangles.slice(i+1))assert.equal(a.x<b.x+b.width-.01&&a.x+a.width>b.x+.01&&a.y<b.y+b.height-.01&&a.y+a.height>b.y+.01,false);}
 assert.ok(result.height>=Math.max(...result.rectangles.map(rect=>rect.y+rect.height))-.01);
});
test('nearly identical evidence does not expand into extreme internal significance tiers',()=>{
 const sparks=Array.from({length:5},(_,i)=>({id:String(i),created:0,visits:[]})),threads=sparks.slice(1).map((spark,n)=>({source:'0',target:spark.id,strength:.47+n*.012,textual:.47+n*.012}));const weights=gardenWeights(sparks,threads,{dimension:'textual',anchor:'0'});assert.equal(new Set(sparks.slice(1).map(spark=>weights.get(spark.id).tier)).size,1);assert.notEqual(weights.get('1').score,weights.get('4').score);
 const equal=gardenWeights(sparks,[],{dimension:'temporal',time:0});assert.equal(new Set([...equal.values()].map(value=>value.tier)).size,1);
});

test('All Threads uses the same visual hierarchy as Behavior for equal scores',()=>{
 const sparks=Array.from({length:6},(_,n)=>({id:String(n),created:0,visits:[]}));
 const threads=[.2,.6,.9].map((behavioral,n)=>({source:String(n*2),target:String(n*2+1),behavioral,strength:behavioral*.75/.7125}));
 const all=gardenWeights(sparks,threads),behavior=gardenWeights(sparks,threads,{dimension:'behavioral'});
 for(const spark of sparks){assert.ok(Math.abs(all.get(spark.id).score-behavior.get(spark.id).score)<1e-10);assert.equal(all.get(spark.id).tier,behavior.get(spark.id).tier);}
});
test('approved compact text cards avoid two-row whitespace while keeping weights and media roles',()=>{
 const input=Array.from({length:12},(_,i)=>({id:'compact-'+i,type:i%5===0?'image':'note',tier:4,score:.85,aspect:1.45,sizes:{1:{height:130,minHeight:110},2:{height:110,minHeight:90}}})),before=structuredClone(input),result=composeEditorial(input,{width:1320,columns:4,gap:20});assert.deepEqual(input,before);assert.deepEqual(result.rectangles.map(r=>r.id),input.map(r=>r.id));const text=result.rectangles.filter(r=>input.find(c=>c.id===r.id).type==='note');assert.ok(text.every(r=>r.height<300));assert.ok(result.rectangles.some(r=>input.find(c=>c.id===r.id).type==='image'&&r.height>300));
});

import {layoutMetrics} from '../benchmarks/design/layout-metrics.js';
test('layout evidence distinguishes internal holes from gutters and deliberate incomplete tails',()=>{
 const metrics=layoutMetrics([{x:0,y:0,width:100,height:100,type:'note',score:.8},{x:120,y:0,width:100,height:40,type:'note',score:.2},{x:0,y:120,width:100,height:100,type:'note',score:.5}],{width:220,height:220,gap:20});assert.equal(metrics.overlapCount,0);assert.ok(metrics.internalUnusedArea>1000);assert.ok(metrics.largestInternalPocket.area>1000);
 const complete=layoutMetrics([{x:0,y:0,width:100,height:100},{x:120,y:0,width:100,height:100},{x:0,y:120,width:100,height:100}],{width:220,height:220,gap:20});assert.equal(complete.internalUnusedArea,0);assert.equal(complete.largestInternalPocket.area,0);
});
