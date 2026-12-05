import {migrateLegacyCollection} from './personal-garden-v1.js';
// Frozen benchmark documents retain their original signed bytes. Adapt them at
// this boundary; runtime fixtures use the same Collection/Spark/Thread model.
export function migrateLegacyScenario(scenario) {
 const {garden,expected,...rest}=scenario;
 const {manual,edgeCount,...evidence}=expected||{};
 return {...rest,collection:migrateLegacyCollection(garden),...(expected?{expected:{...evidence,...(manual===undefined?{}:{isManual:manual}),...(edgeCount===undefined?{}:{threadCount:edgeCount})}}:{})};
}
