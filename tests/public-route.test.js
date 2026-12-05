import test from 'node:test';
import assert from 'node:assert/strict';
import {showPublicHome} from '../src/public-route.js';
test('public Pages introduces Lumari while explicit app links and normal app builds retain the collection entry',()=>{
 assert.equal(showPublicHome('',false),false);
 assert.equal(showPublicHome('?about=1',false),true);
 assert.equal(showPublicHome('',true),true);
 for(const publicBuild of [true,false])for(const search of ['?app=1','?app=1&about=1','?about=1&app=1'])assert.equal(showPublicHome(search,publicBuild),false);
 assert.equal(showPublicHome('?application=1',true),true);
});
