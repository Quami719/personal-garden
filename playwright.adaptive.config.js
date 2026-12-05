import base from './playwright.stellar.config.js';
export default {...base,testMatch:/((stellar-adaptive|stellar-activity|stellar-nova|stellar-visibility|example-activity|idle-render|atlas-deselection|context|discovery)\.spec\.js)/,outputDir:'test-results/adaptive-artifacts',reporter:[['list'],['json',{outputFile:'test-results/adaptive-results.json'}]]};
