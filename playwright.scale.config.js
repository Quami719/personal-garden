import config from './playwright.config.js';
export default {...config,testMatch:'scale.spec.js',outputDir:'test-results/scale-artifacts',reporter:[['list'],['json',{outputFile:'test-results/scale-results.json'}]]};
