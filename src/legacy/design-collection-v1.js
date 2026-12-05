// Frozen design fixtures retain their historical wrapper and schema.
import {importCollection} from '../collection-import.js';
export const designCollection=value=>importCollection(value.garden||value);
