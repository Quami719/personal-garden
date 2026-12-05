// Soft four-point diffraction profile, generated once as a shared texture.
// Coordinates span -1..1. This is scene rendering, not a branding asset.
export function novaAlpha(x,y){
 const along=Math.max(Math.abs(x),Math.abs(y)),across=Math.min(Math.abs(x),Math.abs(y));
 if(along>=1)return 0;
 const width=.045+.32*(1-along)**2;
 return Math.exp(-2*(across/width)**2)*(1-along)**.7;
}
