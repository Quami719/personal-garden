import config from './playwright.config.js';
export default {...config,testMatch:'native-backup.spec.js',outputDir:'test-results/native-backup-artifacts',reporter:[['list'],['json',{outputFile:'test-results/native-backup.json'}]]};
