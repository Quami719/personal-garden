import test from 'node:test';import assert from 'node:assert/strict';import {assertDeploymentPrivacy,PRIVATE_TEST_CANARIES} from '../scripts/privacy-artifact-policy.mjs';
test('deployment allowlist excludes backups, diagnostics, fixtures, source maps and private-data canaries',()=>{
 const app=[{name:'index.html',text:'App'},{name:'assets/index-abcd.js',text:'Compiled application'},{name:'branding/app-icon-192.png'}];assert.equal(assertDeploymentPrivacy(app).passed,true);
 for(const name of ['lumari-A.json','private-export.txt','tests/fixture.json','.test-data/output.json','assets/index-abcd.js.map','branding/portrait.png'])assert.throws(()=>assertDeploymentPrivacy([...app,{name,text:'SYNTHETIC ONLY'}]),/unexpected file/);
 for(const text of PRIVATE_TEST_CANARIES)assert.throws(()=>assertDeploymentPrivacy([{name:'assets/index-abcd.js',text}]),/canary/);
 assert.throws(()=>assertDeploymentPrivacy([{name:'manifest.webmanifest',text:'{"sparks":[]}'}]),/collection document/);
});
