import fs from 'node:fs/promises';import path from 'node:path';import {build} from 'esbuild';import sharp from 'sharp';
const dev=process.argv.includes('--development'),allowed=dev?['http://127.0.0.1:5173/','http://127.0.0.1:5187/','https://quami719.github.io/personal-garden/']:['https://quami719.github.io/personal-garden/'];
for(const platform of ['chromium','firefox','safari']){
 const out=path.resolve('extension/dist',platform);await fs.mkdir(out,{recursive:true});for(const name of await fs.readdir(out))if(/^sprout-\d+\.png$/.test(name))await fs.rm(path.join(out,name));
 for(const entry of ['background','content','options'])await build({entryPoints:[`extension/src/${entry}.js`],bundle:true,format:'iife',platform:'browser',target:'es2022',outfile:path.join(out,entry+'.js'),define:{LUMARI_URLS:JSON.stringify(allowed),NATIVE_CHART:JSON.stringify(platform==='safari')}});
 const icons={};for(const size of [16,20,24,32,48,128]){for(const state of ['chart','chart-saved']){const name=`${state}-${size}.png`;const master=state==='chart'&&size<=20?'chart-compact-neutral.svg':state+'-neutral.svg';const svg=(await fs.readFile('branding/icons/'+master,'utf8')).replace('color="currentColor"','color="#767676"');await sharp(Buffer.from(svg)).resize(size,size).png().toFile(path.join(out,name));}icons[size]=`chart-${size}.png`;}
 // Dark/light masters are supplied. Compact neutral preserves native chrome
 // contrast at tiny sizes; default PNGs tint the supplied neutral geometry gray
 // for unknown browser chrome. Explicit theme states retain supplied PNG bytes.
 for(const state of ['chart','chart-saved'])for(const theme of ['dark','light'])for(const size of [16,32])await fs.copyFile(`branding/icons/${state}-${theme}-${size}.png`,path.join(out,`${state}-${theme}-${size}.png`));
 const manifest={manifest_version:3,name:'Chart',version:'0.2.0',description:'Chart a page, image or selected thought in your local Lumari.',permissions:['activeTab','scripting','contextMenus','storage','alarms'],host_permissions:allowed.map(url=>new URL(url).origin+'/*'),action:{default_title:'Chart this page',default_icon:{16:icons[16],32:icons[32]}},icons:{48:icons[48],128:icons[128]},content_scripts:[{matches:allowed,js:['content.js'],run_at:'document_idle'}],options_ui:{page:'options.html',open_in_tab:true},background:platform==='firefox'?{scripts:['background.js']}:{service_worker:'background.js'}};
 if(platform==='safari')manifest.permissions.push('nativeMessaging');
 if(platform==='firefox')manifest.browser_specific_settings={gecko:{id:'chart@lumari.local',strict_min_version:'128.0',data_collection_permissions:{required:['none']}}};
 await fs.writeFile(path.join(out,'manifest.json'),JSON.stringify(manifest,null,2));await fs.copyFile('extension/options.html',path.join(out,'options.html'));
}console.log('Built Chart for Chromium, Firefox and Safari. '+(dev?'Development origins enabled.':'Production garden origin only.'));
