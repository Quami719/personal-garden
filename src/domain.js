/** Lumari's canonical, persisted document version. */
export const COLLECTION_SCHEMA=3;
/**
 * @typedef {Object} Spark
 * @property {string} id Stable identity shared by Atlas and Garden.
 * @property {'note'|'link'|'image'} type
 * @property {string} title
 * @property {string} body Original observation, distinct from personal Context.
 * @property {Object} [stellarActivity] Durable event timestamp/identity, never animation frames.
 * @property {string} [context] Optional personal thoughts, separately preserved.
 * @property {Object} privacy Versioned visibility, Content and Personal Context permissions.
 * @property {number} created
 * @property {[number,number,number]} position
 * @property {number[]} visits
 * @property {string} [chartId] The committed Chart operation that created it.
 */
/**
 * @typedef {Object} Thread
 * @property {string} key
 * @property {string} source Source Spark ID.
 * @property {string} target Target Spark ID.
 * @property {number} strength
 * @property {number} temporal
 * @property {number} textual
 * @property {number} visual
 * @property {number} behavioral
 * @property {boolean} isManual
 * @property {string[]} evidence
 */
/**
 * @typedef {Object} Constellation
 * @property {string} id
 * @property {string} label
 * @property {string[]} ids Related Spark IDs.
 * @property {[number,number,number]} position
 */
/**
 * @typedef {Object} Collection
 * @property {3} schema
 * @property {Spark[]} sparks
 * @property {string[]} manualThreads Explicit Thread keys.
 * @property {string[]} dismissedThreads Dismissed Thread keys.
 * @property {Object} settings
 * @property {boolean} example
 */
