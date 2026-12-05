import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import sharp from 'sharp';
test('approved artwork and prepared installation icons preserve supplied bytes, dimensions and opacity',async()=>{
 const provenance=JSON.parse(await fs.readFile('branding/provenance.json','utf8'));
 for(const [name,checksum] of Object.entries(provenance.sha256))assert.equal(createHash('sha256').update(await fs.readFile('branding/'+name)).digest('hex'),checksum,name);
 for(const size of [180,192,512])assert.deepEqual(await fs.readFile(`public/branding/app-icon-${size}.png`),await fs.readFile(`branding/icons/app-icon-${size}.png`));
 assert.deepEqual(await fs.readFile('public/icon.svg'),await fs.readFile('branding/icons/app-icon.svg'));
 const native=await fs.readFile('native/ios/Assets.xcassets/AppIcon.appiconset/app-icon-1024.png');assert.deepEqual(native,await fs.readFile('branding/icons/app-icon-1024.png'));const meta=await sharp(native).metadata();assert.equal(meta.width,1024);assert.equal(meta.height,1024);assert.equal(meta.hasAlpha,false);
 const manifest=JSON.parse(await fs.readFile('public/manifest.webmanifest','utf8'));assert.equal(manifest.name,'Lumari');assert.deepEqual(manifest.icons.map(i=>i.sizes),['192x192','512x512']);
});
