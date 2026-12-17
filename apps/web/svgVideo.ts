import {recordCanvasVideo} from './browserVideo';

const types=['video/mp4;codecs=avc1.420028','video/mp4;codecs=avc1.420034','video/mp4;codecs=avc1','video/mp4'];

export function svgMp4MimeType(){
  if(typeof MediaRecorder==='undefined'||typeof HTMLCanvasElement.prototype.captureStream!=='function')return undefined;
  return types.find(type=>MediaRecorder.isTypeSupported(type));
}

export async function recordSvgMp4(svg:string,signal:AbortSignal,onProgress:(value:number)=>void){
  const mimeType=svgMp4MimeType();
  if(!mimeType)throw Error('Browser ini belum mendukung perekaman MP4. Coba Chrome atau Edge versi terbaru.');

  // The source has already passed readMotionCode. Keep it in image mode.
  const root=new DOMParser().parseFromString(svg,'image/svg+xml').documentElement;
  const [,,viewWidth,viewHeight]=root.getAttribute('viewBox')!.trim().split(/[\s,]+/).map(Number);
  const landscape=viewWidth>=viewHeight;
  const scale=Math.min((landscape?1920:1080)/viewWidth,(landscape?1080:1920)/viewHeight);
  const even=(length:number)=>Math.max(2,Math.round(length*scale/2)*2);
  const settings={width:even(viewWidth),height:even(viewHeight),fps:30 as const,duration:6};
  root.setAttribute('width',String(settings.width));
  root.setAttribute('height',String(settings.height));

  const source=new XMLSerializer().serializeToString(root);
  const url=URL.createObjectURL(new Blob([source],{type:'image/svg+xml'}));
  const image=new Image();
  image.alt='';
  image.setAttribute('aria-hidden','true');
  // Keep the image in the viewport so the browser advances its SVG timeline.
  image.style.cssText='position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;pointer-events:none';
  image.src=url;
  try{
    await image.decode();
    signal.throwIfAborted();
    document.body.append(image);
    return await recordCanvasVideo(settings,mimeType,signal,onProgress,context=>{
      context.fillStyle='#ffffff';
      context.fillRect(0,0,settings.width,settings.height);
      context.drawImage(image,0,0,settings.width,settings.height);
    });
  }finally{
    image.remove();
    URL.revokeObjectURL(url);
  }
}
