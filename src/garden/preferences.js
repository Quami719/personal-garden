export const GARDEN_LAYOUTS=['organic','traditional'];
export const GARDEN_APPEARANCES=['on-focus','always-visible','image-only'];
export function gardenPreferences(settings={}){return {layout:GARDEN_LAYOUTS.includes(settings.gardenLayout)?settings.gardenLayout:'organic',appearance:GARDEN_APPEARANCES.includes(settings.gardenAppearance)?settings.gardenAppearance:'on-focus'};}
export function preservedGardenPreferences(settings={}){return {...(GARDEN_LAYOUTS.includes(settings.gardenLayout)?{gardenLayout:settings.gardenLayout}:{}),...(GARDEN_APPEARANCES.includes(settings.gardenAppearance)?{gardenAppearance:settings.gardenAppearance}:{})};}
