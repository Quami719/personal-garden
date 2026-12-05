import {migrateLegacyScenario} from '../src/legacy/benchmark-fixture-v1.js';
import test from 'node:test';import assert from 'node:assert/strict';import {spatialLabel,spatialLabelVisibility} from '../src/spatial-labels.js';
const state=(depth,extra={})=>spatialLabel({depth,x:0,y:0,height:850,weight:1.8,...extra});
test('world-anchored typography scales continuously with perspective and fades before passing the camera',()=>{
 assert.ok(Math.abs(state(100).scale/state(200).scale-2)<1e-12);assert.ok(state(80).opacity>state(250).opacity);assert.ok(state(24).opacity<state(64).opacity);assert.deepEqual(state(-1),{scale:0,opacity:0});
 for(const depth of [14,24,64,90,105,150,250,300,380,420,510,760,850]){const a=state(depth-.001),b=state(depth+.001);assert.ok(Math.abs(a.opacity-b.opacity)<.001,`opacity at ${depth}`);assert.ok(Math.abs(a.scale-b.scale)<.01,`scale at ${depth}`);}
 assert.ok(state(100,{x:1.03}).opacity<state(100,{x:.8}).opacity);assert.equal(state(200,{x:1.05}).opacity,0);
});
test('spatial label hierarchy retains selected attention and fades distant clusters without screen pinning',()=>{
 assert.ok(state(100,{emphasis:true}).opacity>state(100).opacity);assert.ok(state(250,{constellation:true}).opacity>state(750,{constellation:true}).opacity);assert.ok(state(200,{height:1000}).scale>state(200,{height:500}).scale);assert.equal(state(14).opacity,0);assert.equal(state(900,{constellation:true}).opacity,0);
});

test('label occlusion fades overlapping lower-priority text without moving its anchor or flickering at equal depths',()=>{
 const anchor={id:'selected',x:0,y:0,width:100,height:25,opacity:1,priority:100},other={id:'other',x:20,y:0,width:100,height:25,opacity:1,priority:1},far={id:'far',x:300,y:100,width:100,height:25,opacity:.7,priority:1};const before=structuredClone([anchor,other,far]),result=spatialLabelVisibility(before,800,600);assert.equal(result.get('selected'),1);assert.equal(result.get('other'),0);assert.equal(result.get('far'),.7);assert.deepEqual(before,[anchor,other,far]);
 const a=spatialLabelVisibility([anchor,{...other,x:99}],800,600).get('other'),b=spatialLabelVisibility([anchor,{...other,x:99.001}],800,600).get('other');assert.ok(Math.abs(a-b)<.001);
});

import {placeSpark,layoutFreshCollection,buildThreads,buildConstellations} from '../src/engine.js';
import {readFileSync} from 'node:fs';
const fixture=migrateLegacyScenario(JSON.parse(readFileSync(new URL('../benchmarks/design/fixtures/unequal-growth.json',import.meta.url),'utf8'))).collection;
test('fresh uneven constellations are deterministic and genuinely volumetric without altering relationship data',()=>{
 const threads=buildThreads(fixture),before=structuredClone(fixture),positions=layoutFreshCollection(fixture.sparks,threads);assert.deepEqual(layoutFreshCollection(fixture.sparks,threads),positions);assert.deepEqual(fixture,before);assert.deepEqual(buildConstellations(fixture.sparks,threads).map(group=>group.ids.length),[23,6,15,9]);
 const points=[...positions.values()];for(const point of points)assert.ok(point.every(Number.isFinite));const center=[0,1,2].map(k=>points.reduce((sum,p)=>sum+p[k],0)/points.length),cov=Array.from({length:3},(_,a)=>Array.from({length:3},(_,b)=>points.reduce((sum,p)=>sum+(p[a]-center[a])*(p[b]-center[b]),0)/points.length)),det=cov[0][0]*(cov[1][1]*cov[2][2]-cov[1][2]*cov[2][1])-cov[0][1]*(cov[1][0]*cov[2][2]-cov[1][2]*cov[2][0])+cov[0][2]*(cov[1][0]*cov[2][1]-cov[1][1]*cov[2][0]);assert.ok(det>1000);assert.ok([0,1,2].every(k=>Math.max(...points.map(p=>p[k]))-Math.min(...points.map(p=>p[k]))>40));
});
test('a new memory uses genuine relationships and preserves every established coordinate',()=>{
 const original=structuredClone(fixture.sparks),a={id:'left',type:'note',title:'',body:'',created:0,position:[-50,0,0]},b={...a,id:'right',position:[50,0,0]},memory={...a,id:'transitional',position:[0,0,0]},links=[{source:'left',target:'transitional',strength:.9},{source:'right',target:'transitional',strength:.9}],position=placeSpark(memory,[a,b],links);assert.ok(Math.abs(position[0])<20);assert.deepEqual([a.position,b.position],[[-50,0,0],[50,0,0]]);assert.deepEqual(fixture.sparks,original);
 const isolated=placeSpark({...memory,id:'isolated'},[a,b],[]);assert.ok(Math.min(...[a,b].map(spark=>Math.hypot(...isolated.map((v,k)=>v-spark.position[k]))))>30);assert.deepEqual(placeSpark(memory,[a,b],links),position);
});

import {atlasOverviewDistance} from '../src/spatial-layout.js';
test('overview framing preserves the existing base zoom and only fits actual outlying positions on overview',()=>{
 assert.equal(atlasOverviewDistance([{position:[40,30,20]}],1.6),255);assert.ok(atlasOverviewDistance([{position:[0,180,80]}],1.6)>500);assert.ok(atlasOverviewDistance([{position:[80,0,0]}],.45)>=235/.45);
});

test('overview titles are completely absent, including prominent, hovered and selected nodes',()=>{for(const depth of [150,180,255,350,600])for(const weight of [1,1.8,2.6])for(const emphasis of [false,true])assert.equal(state(depth,{weight,emphasis}).opacity,0);assert.ok(state(100).opacity>0);assert.ok(state(255,{constellation:true}).opacity>0);assert.equal(state(14).opacity,0);});

import {nodeAppearance} from "../src/atlas-scene.js";
import {exampleCollection,refreshExampleLayout} from '../src/examples.js';
test('node rendering matches the original luminous cores, halos and world radii',()=>{
 const ordinary=nodeAppearance(2,true,false,true);assert.deepEqual(ordinary,{radius:.75,opacity:.88,glowVisible:true,glowScale:12,glowOpacity:.34});
 const selected=nodeAppearance(2,true,true,true);assert.equal(selected.radius,1.35);assert.equal(selected.glowScale,22);assert.equal(selected.glowOpacity,.9);
 const ink=nodeAppearance(2,false,false,true);assert.equal(ink.radius,1.7);assert.equal(ink.opacity,1);assert.equal(ink.glowVisible,false);assert.equal(nodeAppearance(2,true,false,false).opacity,.12);
});
test('only the untouched bundled example receives a one-time formation refresh',()=>{
 const old=exampleCollection();delete old.settings.exampleLayoutVersion;old.sparks=old.sparks.map((spark,n)=>({...spark,position:[n,0,0]}));const before=structuredClone(old),next=refreshExampleLayout(old);assert.notEqual(next,old);assert.equal(next.settings.exampleLayoutVersion,3);assert.deepEqual(old,before);assert.deepEqual(buildThreads(next),buildThreads(old));assert.equal(refreshExampleLayout(next),next);
 for(const collection of [{...old,example:false},{...old,sparks:[...old.sparks,{...old.sparks[0],id:'personal-capture'}]},{...old,manualThreads:['example-0-0|example-1-0']},{...old,sparks:old.sparks.map((spark,n)=>n===0?{...spark,body:'My edited memory'}:spark)}])assert.equal(refreshExampleLayout(collection),collection);
});
test('dense and sparse relationship groups occupy measurably different densities',()=>{
 const threads=buildThreads(fixture),positions=layoutFreshCollection(fixture.sparks,threads),groups=buildConstellations(fixture.sparks,threads),nearest=group=>{const points=group.ids.map(id=>positions.get(id));return points.reduce((sum,p,i)=>sum+Math.min(...points.filter((_,j)=>j!==i).map(q=>Math.hypot(...p.map((v,k)=>v-q[k])))),0)/points.length;};assert.ok(nearest(groups.find(group=>group.ids.length===23))<nearest(groups.find(group=>group.ids.length===6))*.7);
});

test('off-axis memories use actual spatial proximity for reveal, while font size follows projection depth',()=>{const near=state(100,{distance:100}),side=state(100,{distance:180});assert.ok(near.opacity>0);assert.equal(side.opacity,0);assert.equal(near.scale,side.scale);});
