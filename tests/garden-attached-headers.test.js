import test from 'node:test';import assert from 'node:assert/strict';
import {attachedHeaderLayout,layoutImageHeader} from '../src/garden/typography.js';
const measure=(text,size)=>Array.from(text).length*size*.46;
test('small image titles stay on their own thumbnail instead of requesting viewport placement',()=>{
 const region={width:344,height:124,points:[[0,0],[344,0],[344,124],[0,124]]},h=layoutImageHeader(region,{title:'A corner of the city, held in afternoon light',measure});assert.equal(h.kind,'integrated');assert.ok(h.y>=0&&h.y+h.height<=124);assert.ok(h.fontSize>=16);assert.ok(h.height<=50);
});
test('long focused titles use an on-card reading strip in the default appearance',()=>{
 const region={width:344,height:124,points:[[0,0],[344,0],[344,124],[0,124]]},h=layoutImageHeader(region,{title:'A complete reflection on coastal architecture and afternoon light. '.repeat(4),measure});assert.equal(h.kind,'integrated');assert.equal(h.scrollable,true);assert.ok(h.height<40);assert.ok(h.lines.length>2);
});
test('an unusually narrow or partly visible Spark keeps its fallback over its own visible edge',()=>{
 for(const anchor of [{left:100,top:580,right:180,bottom:710,width:80,height:130},{left:40,top:10,right:140,bottom:160,width:100,height:150}]){const region={width:anchor.width,height:anchor.height,points:[[0,0],[anchor.width,0],[anchor.width,anchor.height],[0,anchor.height]]},viewport={left:0,top:70,width:390,height:720},h=attachedHeaderLayout({title:'Light moving through an unfinished thought',region,anchor,viewport,measure});assert.ok(h.x<anchor.right&&h.x+h.width>anchor.left);assert.ok(h.y<anchor.bottom&&h.y+h.height>Math.max(anchor.top,viewport.top));assert.ok(h.x>=viewport.left&&h.y>=viewport.top);assert.ok(h.x+h.width<=390);assert.equal(h.hasAction,false);}
});
test('attached reading areas use complete lines and respect a compressed visual viewport',()=>{
 const title='A complete title about architecture and the changing light '.repeat(3),region={width:344,height:180,points:[[0,0],[344,0],[344,180],[0,180]]},h=attachedHeaderLayout({title,region,anchor:{left:0,top:100,width:344,height:180,bottom:280},viewport:{left:0,top:70,width:390,height:720},measure});assert.equal((h.height-h.padding*2)%h.lineHeight,0);
 const tiny=attachedHeaderLayout({title,region,anchor:{left:0,top:0,width:80,height:180,bottom:180},viewport:{left:0,top:0,width:320,height:48},measure,scale:2});assert.ok(tiny.y>=0);assert.ok(tiny.y+tiny.height<=48);assert.equal(tiny.height-tiny.padding*2,tiny.lineHeight);
});
