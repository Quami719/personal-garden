import base from './playwright.stellar.config.js';
export default {...base,testMatch:/((rediscovery|context|stellar-activity)\.spec\.js)/,outputDir:'test-results/discovery-artifacts',reporter:[['list'],['json',{outputFile:'test-results/discovery-results.json'}]]};
