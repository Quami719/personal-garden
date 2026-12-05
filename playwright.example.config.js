import base from './playwright.stellar.config.js';
export default {...base,testMatch:/((example-activity|stellar-activity|stellar-visibility|stellar-nova|atlas-deselection|thread-refresh)\.spec\.js)/,outputDir:'test-results/example-artifacts',reporter:[['list'],['json',{outputFile:'test-results/example-results.json'}]]};
