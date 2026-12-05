import config from './playwright.config.js';
export default {...config,webServer:{...config.webServer,command:'node scripts/model-test-server.mjs'},outputDir:'test-results/model-artifacts',testDir:'./tests/models-browser',timeout:180000,projects:config.projects,reporter:[['list'],['json',{outputFile:'test-results/model-smoke.json'}]]};
