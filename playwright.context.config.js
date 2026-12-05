import base from './playwright.stellar.config.js';
export default {...base,testMatch:/context\.spec\.js/,outputDir:'test-results/context-artifacts',reporter:[['list'],['json',{outputFile:'test-results/context-results.json'}]]};
