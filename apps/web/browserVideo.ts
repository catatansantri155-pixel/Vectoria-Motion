import {frameTime,type Scene} from '../../packages/motion-core';
import {renderFrameSvg} from '../../packages/motion-core/render';
import {renderScene,type RenderSettings} from '../../packages/rendering/spec';

export const browserVideoFormats = () => {
  if(typeof MediaRecorder==='undefined' || typeof HTMLCanvasElement.prototype.captureStream!=='function')return [];
  return [
    {format:'mp4' as const,types:['video/mp4;codecs=avc1.420034','video/mp4']},
    {format:'webm' as const,types:['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm']},
  ].flatMap(({format,types})=>{
    const mimeType=types.find(type=>MediaRecorder.isTypeSupported(type));
    return mimeType?[{format,mimeType}]:[];
  });
};

async function drawFrame(context:CanvasRenderingContext2D,scene:Scene,frame:number){
  const svg=renderFrameSvg(frameTime(scene,frame),scene);
  const url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));
  try{
    const img=new Image();
    img.src=url;
    await img.decode();
    context.drawImage(img,0,0,scene.width,scene.height);
  }finally{URL.revokeObjectURL(url);}
}

function frameAtNextPaint(signal:AbortSignal):Promise<number>{
  return new Promise((resolve,reject)=>{
    signal.throwIfAborted();
    const onAbort=()=>{cancelAnimationFrame(raf);reject(signal.reason);};
    const raf=requestAnimationFrame(time=>{signal.removeEventListener('abort',onAbort);resolve(time);});
    signal.addEventListener('abort',onAbort,{once:true});
  });
}

export async function recordBrowserVideo(source:Scene,settings:RenderSettings,mimeType:string,signal:AbortSignal,onProgress:(value:number)=>void){
  const scene=renderScene(source,settings);
  return recordCanvasVideo(settings,mimeType,signal,onProgress,(context,frame)=>drawFrame(context,scene,frame));
}

export async function recordCanvasVideo(
  settings:Pick<RenderSettings,'width'|'height'|'fps'|'duration'>,
  mimeType:string,
  signal:AbortSignal,
  onProgress:(value:number)=>void,
  paint:(context:CanvasRenderingContext2D,frame:number)=>void|Promise<void>,
){
  const canvas=document.createElement('canvas');
  canvas.width=settings.width;
  canvas.height=settings.height;
  const ctx=canvas.getContext('2d',{alpha:false});
  if(!ctx)throw new Error('Kanvas video tidak tersedia di browser ini.');

  await paint(ctx,0);
  signal.throwIfAborted();
  const stream=canvas.captureStream(settings.fps);
  try{
    const pixels=settings.width*settings.height;
    const recorder=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:pixels>1_000_000?10_000_000:5_000_000});
    const chunks:Blob[]=[];
    const encoding=new AbortController();
    const stopping=AbortSignal.any([signal,encoding.signal]);
    const onVisibility=()=>{if(document.hidden)encoding.abort(new Error('Tab sempat ditutup atau dipindah. Buka kembali dan ulangi render.'));};
    let result:Blob|null=null;
    recorder.ondataavailable=event=>{if(event.data.size>0)chunks.push(event.data);};
    recorder.onerror=()=>encoding.abort(new Error('Browser gagal merekam video dengan format ini.'));
    recorder.onstop=()=>{
      result=new Blob(chunks,{type:recorder.mimeType||mimeType});
      if(result.size===0)encoding.abort(new Error('Video kosong. Coba format atau resolusi lain.'));
    };
    document.addEventListener('visibilitychange',onVisibility);
    try{
      onVisibility();
      stopping.throwIfAborted();
      await frameAtNextPaint(stopping);
      recorder.start(1000);
      const start=performance.now(),count=Math.round(settings.duration*settings.fps);
      const duration=settings.duration*1000;
      let lastIndex=0;
      while(true){
        const elapsed=Math.max(0,(await frameAtNextPaint(stopping))-start);
        if(elapsed>=duration)break;
        const index=Math.min(count-1,Math.floor(elapsed*settings.fps/1000));
        if(index!==lastIndex){
          await paint(ctx,index);
          stopping.throwIfAborted();
          lastIndex=index;
          onProgress(Math.floor(elapsed/duration*100));
        }
      }
      recorder.stop();
      while(!result)await frameAtNextPaint(stopping);
      stopping.throwIfAborted();
      onProgress(100);
      return result as Blob;
    }finally{
      document.removeEventListener('visibilitychange',onVisibility);
      if(recorder.state!=='inactive')recorder.stop();
      recorder.ondataavailable=null;
      recorder.onstop=null;
      recorder.onerror=null;
    }
  }finally{stream.getTracks().forEach(track=>track.stop());}
}
