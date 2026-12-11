import test from 'node:test';
import assert from 'node:assert/strict';
import {allowAssociatedControlActivation as allow} from '../src/garden/control-activation.js';
test('a touch compatibility click cannot activate a caption/menu action that appeared under the original Spark contact',()=>{
 const spark={},button={contains:node=>node===button};for(const state of [{pointerType:'touch'},{pointerType:'pen'},{firesTouchEvents:true},{modality:'touch'}])assert.equal(allow({detail:1,...state},button,spark),false);
});
test('a deliberate tap beginning on an existing action or its child remains immediately usable',()=>{
 const child={},button={contains:node=>node===button||node===child};for(const origin of [button,child])assert.equal(allow({detail:1,pointerType:'touch'},button,origin),true);
});
test('keyboard, assistive and actual mouse actions do not depend on a preceding touch or pointer origin',()=>{
 const button={contains:()=>false};assert.equal(allow({detail:0,modality:'touch'},button,null),true);assert.equal(allow({detail:1,pointerType:'mouse',modality:'mouse'},button,{}),true);assert.equal(allow({detail:1,pointerType:'touch'},button,null),false);
});
