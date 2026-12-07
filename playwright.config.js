import {defineConfig,devices} from '@playwright/test';
export default defineConfig({
 testDir:'./tests/browser',outputDir:'test-results/browser-artifacts',timeout:60000,expect:{timeout:15000},fullyParallel:false,workers:1,
 reporter:[['list'],['json',{outputFile:'test-results/browser-results.json'}],['html',{open:'never'}]],
 use:{baseURL:'http://127.0.0.1:5187',trace:'retain-on-failure',screenshot:'only-on-failure'},
 // Linux's headless Firefox can refuse WebGL 2 entirely. The hosted suite uses
 // Xvfb and Mesa software rendering so GPU assertions exercise a real context.
 projects:[{name:'chromium',use:{...devices['Desktop Chrome']}},{name:'firefox',use:{...devices['Desktop Firefox'],...(process.env.CI&&process.platform==='linux'?{headless:false,launchOptions:{firefoxUserPrefs:{'webgl.force-enabled':true}}}:{})}},{name:'webkit',use:{...devices['Desktop Safari']}}],
 webServer:{command:'node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5187 --strictPort',env:{LUMARI_VITE_CACHE:'node_modules/.vite-lumari-tests'},url:'http://127.0.0.1:5187',reuseExistingServer:!process.env.CI},
});
