import test from 'node:test';
import assert from 'node:assert/strict';
import {analyzeImage,presentationMetric,titleShade} from '../src/garden/image-analysis.js';
import {chooseImageTreatment,imageEdgePalette} from '../src/garden/image-treatment.js';
import {layoutImageHeader} from '../src/garden/typography.js';
function pixels(width,height,background,object=null){const result=new Uint8ClampedArray(width*height*4);for(let y=0;y<height;y++)for(let x=0;x<width;x++)result.set(object&&x>=object.x&&x<object.x+object.width&&y>=object.y&&y<object.y+object.height?object.color:background,(y*width+x)*4);return result;}
const rect=(width,height)=>({width,height,area:width*height,points:[[0,0],[width,0],[width,height],[0,height]]});
const measure=(text,size)=>Array.from(text).length*size*.5;
test('bounded visual analysis identifies an off-centre subject and moves a reasonable natural crop to preserve it',()=>{
 for(const x of [4,68]){
  const source=pixels(96,64,[24,28,30,255],{x,y:12,width:24,height:44,color:[245,180,60,255]}),original=source.slice(),analysis=analyzeImage(source,96,64);assert.ok(analysis.subjects.length>0);assert.ok(analysis.grid.cells.length<=144);assert.deepEqual(source,original);
  const treatment=chooseImageTreatment(rect(80,64),{width:96,height:64,...analysis});assert.equal(treatment.kind,'natural');assert.ok(x===4?treatment.position.x<.2:treatment.position.x>.8);
  for(const s of analysis.subjects){assert.ok(treatment.primary.x+s.x*treatment.primary.width>=-.01);assert.ok(treatment.primary.x+(s.x+s.width)*treatment.primary.width<=80.01);}
 }
});
test('multiple separated important regions are retained; incompatible crops use the intact proportional image',()=>{
 const region=rect(80,64),subjects=[{x:.01,y:.2,width:.15,height:.6},{x:.84,y:.2,width:.15,height:.6}],treatment=chooseImageTreatment(region,{width:96,height:64,subjects});assert.equal(treatment.kind,'refracted');assert.equal(treatment.primary.width/treatment.primary.height,1.5);
});
test('whole-frame content stays uncropped and its focused header stays bounded at the card edge',()=>{
 const region=rect(400,300),subjects=[{x:0,y:0,width:1,height:1}],full=chooseImageTreatment(region,{width:800,height:600,subjects});assert.equal(full.kind,'natural');
 const cropped=chooseImageTreatment(rect(400,260),{width:800,height:600,subjects});assert.equal(cropped.kind,'refracted');assert.equal(cropped.feather,1);
 const source=pixels(96,72,[100,100,100,255]),info={...analyzeImage(source,96,72),subjects},header=layoutImageHeader(region,{title:'An uninterrupted moving image',measure,presentation:{info,treatment:full}});assert.equal(header.kind,'integrated');assert.ok(header.height<=region.height*.28);assert.ok(header.y<32||header.y+header.height>region.height-32);
});
test('focused headers prefer a quiet edge rather than covering a detected subject',()=>{
 const source=pixels(96,80,[24,24,24,255],{x:6,y:53,width:84,height:24,color:[245,190,60,255]}),info={width:96,height:80,...analyzeImage(source,96,80),palette:imageEdgePalette(source,96,80)},region=rect(480,400),treatment=chooseImageTreatment(region,info);
 assert.ok(info.subjects.length>0);const header=layoutImageHeader(region,{title:'Architecture and light',measure,presentation:{info,treatment}});assert.equal(header.kind,'integrated');assert.equal(header.edge,'top');assert.equal(presentationMetric(info,treatment,header).subjectOverlap,0);
});
test('flat content does not invent an object and white imagery receives enough localized backing for readable white text',()=>{
 const source=pixels(96,64,[255,255,255,255]),info={...analyzeImage(source,96,64),palette:imageEdgePalette(source,96,64)},treatment={primary:{x:0,y:0,width:96,height:64}},metric=presentationMetric(info,treatment,{x:0,y:0,width:96,height:20}),shade=titleShade(metric);
 assert.deepEqual(info.subjects,[]);const channel=1-shade,luminance=channel<=.04045?channel/12.92:((channel+.055)/1.055)**2.4;assert.ok(1.05/(luminance+.05)>=4.5);assert.ok(shade<=.7);
});
test('transparent artwork keeps its actual opaque extent and never mutates source alpha or color',()=>{
 const source=pixels(96,64,[0,0,0,0],{x:4,y:12,width:24,height:40,color:[100,100,100,255]}),original=source.slice(),analysis=analyzeImage(source,96,64);assert.equal(analysis.subjects.length,1);const s=analysis.subjects[0];assert.ok(s.x<=4/96&&s.x+s.width>=28/96);assert.ok(s.y<=12/64&&s.y+s.height>=52/64);assert.deepEqual(source,original);
 const empty=analyzeImage(new Uint8ClampedArray(96*64*4),96,64);assert.equal(empty.opacity,0);assert.deepEqual(empty.subjects,[]);assert.ok(empty.grid.cells.every(c=>Number.isFinite(c.luminance+c.detail+c.saliency)));
});
