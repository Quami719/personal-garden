// Established world radius/opacity treatment; spatial exclusion reads the same
// unselected Ink radii so changing theme never changes settled coordinates.
export function nodeAppearance(weight,dark,chosen,bright){return {radius:(dark?.75:.85*weight)*(chosen?1.8:1),opacity:bright?(dark?.62+weight*.13:1):.12,glowVisible:dark&&bright&&weight>1.3,glowScale:weight*(chosen?11:6),glowOpacity:chosen?.9:.34};}
