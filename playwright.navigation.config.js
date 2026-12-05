import base from './playwright.stellar.config.js';
export default {...base,testMatch:/((atlas-deselection|thread-refresh)\.spec\.js)/,outputDir:'test-results/navigation-artifacts',reporter:[['list'],['json',{outputFile:'test-results/navigation-results.json'}]]};
