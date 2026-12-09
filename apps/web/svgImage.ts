import {motionSelector} from './svgCode';

// Callers pass SVG already checked by readMotionCode.
export async function loadStaticSvgImage(source:string,maxSide:number,maxPixels:number,upscale=false){
 const doc=new DOMParser().parseFromString(source,'image/svg+xml');
 const root=doc.documentElement;
 root.querySelectorAll(motionSelector).forEach(node=>node.remove());
 const [,,viewWidth,viewHeight]=root.getAttribute('viewBox')!.trim().split(/[\s,]+/).map(Number);
 const scale=Math.min(upscale?Infinity:1,maxSide/Math.max(viewWidth,viewHeight),Math.sqrt(maxPixels/viewWidth/viewHeight));
 const width=Math.max(1,Math.round(viewWidth*scale)),height=Math.max(1,Math.round(viewHeight*scale));
 root.setAttribute('width',String(width));
 root.setAttribute('height',String(height));
 const svg=new XMLSerializer().serializeToString(root);
 const url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));
 try{
   const image=new Image();
   image.src=url;
   await image.decode();
   return {image,width,height};
 }finally{URL.revokeObjectURL(url);}
}
