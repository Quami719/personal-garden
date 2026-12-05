import base from './playwright.stellar.config.js';
export default {...base,testMatch:/((privacy|atlas-deselection|context|chart)\.spec\.js)/,outputDir:'test-results/privacy-artifacts',reporter:[['list'],['json',{outputFile:'test-results/privacy-results.json'}]]};
