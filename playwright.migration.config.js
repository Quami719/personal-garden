import config from './playwright.config.js';
export default {...config,testMatch:'legacy-storage.spec.js',outputDir:'test-results/migration-artifacts',reporter:[['list'],['json',{outputFile:'test-results/migration-results.json'}]]};
