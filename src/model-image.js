// Transformers.js image transforms require OffscreenCanvas even on the main
// thread. A local RawImage subclass uses the ordinary canvas API instead.
// Keep it scoped to our inputs; do not polyfill browser capability globals.
const classes=new WeakMap();
export function modelImageFromCanvas(RawImage,canvas){
  let ImageClass=classes.get(RawImage);
  if(!ImageClass){
    ImageClass=class extends RawImage {
      toCanvas(){
        const canvas=document.createElement('canvas');canvas.width=this.width;canvas.height=this.height;
        canvas.getContext('2d').putImageData(new ImageData(this.clone().rgba().data,this.width,this.height),0,0);return canvas;
      }
      async resize(width,height){
        if(width===this.width&&height===this.height)return this;
        if(width==null||width===-1)width=this.width*height/this.height;
        if(height==null||height===-1)height=this.height*width/this.width;
        const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
        canvas.getContext('2d').drawImage(this.toCanvas(),0,0,canvas.width,canvas.height);
        return modelImageFromCanvas(RawImage,canvas).convert(this.channels);
      }
      async center_crop(width,height){
        if(width===this.width&&height===this.height)return this;
        const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
        const dx=(this.width-width)/2,dy=(this.height-height)/2;
        canvas.getContext('2d').drawImage(this.toCanvas(),Math.max(0,dx),Math.max(0,dy),width,height,Math.max(0,-dx),Math.max(0,-dy),width,height);
        return modelImageFromCanvas(RawImage,canvas).convert(this.channels);
      }
    };classes.set(RawImage,ImageClass);
  }
  return new ImageClass(canvas.getContext('2d',{willReadFrequently:true}).getImageData(0,0,canvas.width,canvas.height).data,canvas.width,canvas.height,4);
}
export async function rasterModelImage(source,RawImage){
  const image=new Image();image.src=source;await image.decode();
  const scale=Math.min(1,768/Math.max(image.naturalWidth,image.naturalHeight));
  const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
  const context=canvas.getContext('2d');context.fillStyle='#fff';context.fillRect(0,0,canvas.width,canvas.height);context.drawImage(image,0,0,canvas.width,canvas.height);
  return modelImageFromCanvas(RawImage,canvas);
}
