import config from './playwright.config.js';
export default {...config,testMatch:['continuity.spec.js','editorial.spec.js','model-image.spec.js','legacy-storage.spec.js'],outputDir:'test-results/parity-repair-artifacts',reporter:[['list'],['json',{outputFile:'test-results/parity-browser-repairs.json'}]]};
