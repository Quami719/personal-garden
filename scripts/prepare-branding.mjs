import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
const root=path.resolve('branding'),manifest=JSON.parse(await fs.readFile(path.join(root,'provenance.json'),'utf8'));
for(const [name,checksum] of Object.entries(manifest.sha256)) {
 const value=await fs.readFile(path.join(root,name));
 if(createHash('sha256').update(value).digest('hex')!==checksum)throw Error('Supplied branding asset changed: '+name);
}
const output=path.resolve('public/branding');await fs.mkdir(output,{recursive:true});
for(const name of ['ascendant-arc-neutral.svg','chart-neutral.svg','chart-compact-neutral.svg','chart-saved-neutral.svg','app-icon-180.png','app-icon-192.png','app-icon-512.png'])await fs.copyFile(path.join(root,'icons',name),path.join(output,name));
await fs.copyFile(path.join(root,'icons/app-icon.svg'),'public/icon.svg');
const catalog=path.resolve('native/ios/Assets.xcassets');await fs.mkdir(path.join(catalog,'AppIcon.appiconset'),{recursive:true});
await fs.writeFile(path.join(catalog,'Contents.json'),JSON.stringify({info:{author:'xcode',version:1}},null,2));
await fs.copyFile(path.join(root,'icons/app-icon-1024.png'),path.join(catalog,'AppIcon.appiconset/app-icon-1024.png'));
await fs.writeFile(path.join(catalog,'AppIcon.appiconset/Contents.json'),JSON.stringify({images:[{filename:'app-icon-1024.png',idiom:'universal',platform:'ios',size:'1024x1024'}],info:{author:'xcode',version:1}},null,2));
console.log('Verified supplied artwork; prepared identical web/native icon files. Apple asset compilation is pending.');
