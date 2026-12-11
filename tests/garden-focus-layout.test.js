import test from 'node:test';
import assert from 'node:assert/strict';
import {focusBounds,titleScrollPosition} from '../src/garden/focus-layout.js';
import {layoutImageHeader} from '../src/garden/typography.js';
const measure=(text,size)=>Array.from(text).length*size*.5;
test('focus bounds respect all screen insets and the actual scroll viewport',()=>{
 assert.deepEqual(focusBounds({left:0,top:64,right:1000,bottom:900},{width:1000,height:900},{left:24,right:24,top:44,bottom:34}),{left:24,top:64,width:952,height:802});
 assert.deepEqual(focusBounds({left:0,top:64,right:1000,bottom:900},{left:90,top:100,width:420,height:500},{left:10,right:20,top:12,bottom:24}),{left:100,top:112,width:390,height:464});
});
test('keyboard reading stays within a complete caption and ignores unrelated keys',()=>{
 const reading={top:90,height:400,viewport:100,lineHeight:25};
 assert.equal(titleScrollPosition('ArrowDown',reading),115);assert.equal(titleScrollPosition('PageDown',reading),165);
 assert.equal(titleScrollPosition('ArrowUp',{...reading,top:0}),0);assert.equal(titleScrollPosition('PageDown',{...reading,top:280}),300);
 assert.equal(titleScrollPosition('Home',reading),0);assert.equal(titleScrollPosition('End',reading),300);
 assert.equal(titleScrollPosition('Enter',reading),null);assert.equal(titleScrollPosition('End',{...reading,height:80}),null);
});
test('Always Visible can keep a complete long title in a bounded integrated reading strip when one line fits safely',()=>{
 const region={width:340,height:120,points:[[0,0],[340,0],[340,120],[0,120]]},title='A very long complete title about architecture and light '.repeat(4),header=layoutImageHeader(region,{title,measure,appearance:'always-visible'});assert.equal(header.kind,'integrated');assert.equal(header.scrollable,true);assert.ok(header.height>=header.lineHeight);assert.ok(header.y+header.height<region.height);assert.equal(layoutImageHeader(region,{title,measure}).scrollable,true);
});
