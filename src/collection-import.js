import {migrateLumariV2} from './legacy/lumari-v2.js';
import {validateCollection} from './engine.js';
import {LEGACY_COLLECTION_SCHEMA,migrateLegacyCollection} from './legacy/personal-garden-v1.js';
// Imports are the deliberate format boundary. Ordinary reads and writes accept
// only canonical Collection documents and cannot silently prefer old aliases.
export function importCollection(document) {
 return validateCollection(document?.schema===LEGACY_COLLECTION_SCHEMA?migrateLegacyCollection(document):document?.schema===2?migrateLumariV2(document):document);
}
