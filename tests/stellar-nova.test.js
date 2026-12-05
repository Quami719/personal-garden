import test from 'node:test';import assert from 'node:assert/strict';import {novaAlpha} from '../src/stellar-nova.js';
test('nova profile has four soft tapered rays and a clear diagonal separation',()=>{
 assert.equal(novaAlpha(0,0),1);assert.equal(novaAlpha(1,0),0);assert.equal(novaAlpha(0,-1),0);
 assert.ok(novaAlpha(.55,0)>novaAlpha(.55,.55)*100);assert.ok(novaAlpha(.8,0)<novaAlpha(.4,0));
 for(const [x,y] of [[.2,.1],[.6,.04],[.9,.02]]){assert.equal(novaAlpha(x,y),novaAlpha(-x,y));assert.equal(novaAlpha(x,y),novaAlpha(y,x));assert.ok(novaAlpha(x,y)>0&&novaAlpha(x,y)<1);}
});
