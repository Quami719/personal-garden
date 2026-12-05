import fs from 'node:fs/promises';import path from 'node:path';import {execFileSync} from 'node:child_process';
execFileSync(process.execPath,['scripts/prepare-branding.mjs'],{stdio:'inherit'});
// Source preparation only. This command does not claim an Xcode or device pass.
execFileSync(process.execPath,['node_modules/vite/bin/vite.js','build'],{stdio:'inherit'});
execFileSync(process.execPath,["scripts/build-chart.mjs"],{stdio:'inherit'});
const root=path.resolve('native/ios');
for(const [source,name] of [['dist','Web'],['extension/dist/safari','SafariResources']]){const target=path.resolve(root,name);if(!['Web','SafariResources'].includes(name)||path.dirname(target)!==root)throw Error('Unsafe generated resource target');await fs.rm(target,{recursive:true,force:true});await fs.mkdir(target,{recursive:true});await fs.cp(path.resolve(source),target,{recursive:true});}
console.log('Prepared bundled iOS web and Safari resources. Xcode generation, compilation, signing and physical verification remain PENDING.');
