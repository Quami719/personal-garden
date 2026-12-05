import config from './playwright.config.js';
export default {...config,testMatch:'idle-render.spec.js',outputDir:'test-results/idle-artifacts',reporter:[['list'],['json',{outputFile:'test-results/idle-render.json'}]]};
