import test from 'node:test';import assert from 'node:assert/strict';
import {bodyExcerpt,wrapCompleteText,layoutTextContent,layoutImageHeader} from '../src/garden/typography.js';
const measure=(text,size=16)=>Array.from(text).length*size*.5;
test('body overflow ends in an ellipsis on a complete fitted line; fitting content stays complete',()=>{const source='Every small observation is a way of noticing something new.',result=bodyExcerpt(source,120,2,t=>measure(t));assert.equal(result.truncated,true);assert.ok(result.text.endsWith('…'));assert.equal(result.lines.length,2);assert.ok(result.lines.every(line=>measure(line)<=120));assert.equal(source,'Every small observation is a way of noticing something new.');assert.equal(bodyExcerpt('A quiet room.',200,2,t=>measure(t)).truncated,false);});
test('complete headers wrap long words and multilingual scripts without replacing content with ellipses',()=>{for(const title of ['Supercalifragilisticexpialidocious repeated','海のそばの建築と記憶','نافذة تطل على البحر','A window 👩🏽‍💻 beside the sea']){const lines=wrapCompleteText(title,70,t=>measure(t));assert.equal(lines.join('').replaceAll(' ',''),title.replaceAll(' ',''));assert.ok(!lines.join('').includes('…'));}});
test('a title that cannot fit requests external presentation while its body remains an explicit excerpt',()=>{const region={width:120,height:90,points:[[0,0],[120,0],[120,90],[0,90]]},plan=layoutTextContent(region,{title:'A complete and exceptionally long title '.repeat(10),body:'The entire poem remains stored and available when the Spark is opened. '.repeat(5),measure});assert.equal(plan.external,true);assert.equal(plan.header,null);assert.ok(plan.body.text.endsWith('…'));assert.equal(layoutImageHeader(region,{title:'A complete long title '.repeat(20),measure}).kind,'external');});
test('focused image titles occupy a compact edge strip, with whole words and most imagery unobstructed',()=>{
 const region={width:480,height:400,points:[[0,0],[480,0],[480,400],[0,400]]},title='A corner of the city, held in afternoon light',header=layoutImageHeader(region,{title,measure});
 assert.equal(header.kind,'integrated');assert.ok(header.fontSize<=22);assert.ok(header.lines.length<=3);assert.ok(header.height<=region.height*.28);assert.ok(header.y+header.height>region.height-40||header.y<40);assert.equal(header.lines.join(' '),title);
});
test('a narrow text ribbon never breaks ordinary header words into a vertical stack of fragments',()=>{
 const region={width:115,height:600,points:[[0,0],[115,0],[115,600],[0,600]]};
 const text=layoutTextContent(region,{title:'Light moving through an unfinished thought',body:'We keep a little of the light that crossed the room before the rain.',measure});
 assert.equal(text.header,null);assert.equal(text.external,true);assert.equal(layoutImageHeader(region,{title:'The architecture of a pause',measure}).kind,'external');
});
