import base from './playwright.stellar.config.js';
export default {...base,testMatch:/((stellar-activity|idle-render|chart)\.spec\.js)/,outputDir:'test-results/activity-artifacts',reporter:[['list'],['json',{outputFile:'test-results/activity-results.json'}]]};
