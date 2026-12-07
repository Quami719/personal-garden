import test from 'node:test';
import assert from 'node:assert/strict';
import {modelVector} from '../src/model-output.js';
import {MODELS} from '../src/model-registry.js';

test('DINO uses the normalized image CLS token, excluding patch tokens',()=>{
  const data=new Float32Array(257*384);data[0]=3;data[1]=4;data[384]=100;
  const vector=modelVector({data,dims:[1,257,384]},MODELS.dino);
  assert.equal(vector.length,384);assert.equal(vector[0],.6);assert.equal(vector[1],.8);
  assert.ok(Math.abs(Math.hypot(...vector)-1)<1e-12);
});
test('invalid batches, token shapes and nonfinite vectors fail before persistence',()=>{
  for(const dims of [[2,257,384],[1,384],[1,257,512],[1,0,384]])
    assert.throws(()=>modelVector({data:new Float32Array(257*384),dims},MODELS.dino),/token sequence/);
  const data=new Float32Array(384);data[0]=NaN;
  assert.throws(()=>modelVector({data,dims:[1,1,384]},MODELS.dino),/invalid embeddings/);
  assert.throws(()=>modelVector({data:new Float32Array(384),dims:[1,1,384]},MODELS.dino),/invalid embeddings/);
});
