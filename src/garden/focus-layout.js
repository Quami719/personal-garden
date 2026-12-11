const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function focusBounds(viewport,screen,insets={}){
 const originX=screen.left||0,originY=screen.top||0,left=Math.max(originX,viewport.left,originX+(insets.left||0)),top=Math.max(originY,viewport.top,originY+(insets.top||0)),edge=Math.min(originX+screen.width,viewport.right,originX+screen.width-(insets.right||0)),base=Math.min(originY+screen.height,viewport.bottom,originY+screen.height-(insets.bottom||0));
 return {left,top,width:Math.max(0,edge-left),height:Math.max(0,base-top)};
}
export function titleScrollPosition(key,{top,height,viewport,lineHeight}){
 const maximum=Math.max(0,height-viewport);if(!maximum)return null;
 const step=key==='ArrowDown'?lineHeight:key==='ArrowUp'?-lineHeight:key==='PageDown'?Math.max(lineHeight,viewport-lineHeight):key==='PageUp'?-Math.max(lineHeight,viewport-lineHeight):null;
 if(key==='Home')return 0;if(key==='End')return maximum;return step===null?null:clamp(top+step,0,maximum);
}
