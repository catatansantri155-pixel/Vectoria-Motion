import {execFile,spawn} from 'node:child_process';
import {promisify} from 'node:util';
import {stat,access} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {renderFrameSvg} from '../../packages/motion-core/render';
import {codecFor,renderScene,totalFrames,type Capabilities,type Format,type RenderRequest,type RenderSettings,type RenderStatus,type VideoMetadata} from '../../packages/rendering/spec';
const exec=promisify(execFile);
const ffmpeg=()=>process.env.FFMPEG_PATH||'ffmpeg',ffprobe=()=>process.env.FFPROBE_PATH||'ffprobe';
const browserPath=()=>process.env.CHROMIUM_PATH||chromium.executablePath();
const maxFileBytes=3900000000;
export async function detectCapabilities():Promise<Capabilities>{
  const base={maxDuration:60,maxQueued:4,worker:'Chromium + FFmpeg'};
  try {
    const [{stdout}]=await Promise.all([exec(ffmpeg(),['-hide_banner','-encoders'],{timeout:10000,maxBuffer:2*1024*1024}),exec(ffprobe(),['-version'],{timeout:10000}),access(browserPath())]);
    const enabled:Format[]=[];
    if(/\blibx264\b/.test(stdout))enabled.push('mp4');
    if(/\blibvpx-vp9\b/.test(stdout))enabled.push('webm');
    if(/\bprores_ks\b/.test(stdout))enabled.push('mov');
    if(enabled.length){const browser=await chromium.launch({headless:true,executablePath:browserPath(),timeout:10000});await browser.close();}
    return {...base,available:enabled.length>0,formats:enabled,reason:enabled.length?undefined:'Tidak ada encoder video yang didukung.'};
  }catch{return {...base,available:false,formats:[],reason:'Worker tidak dapat menjalankan FFmpeg, ffprobe, atau Chromium Playwright. Instal dependensi dan pastikan Chromium dapat berjalan di perangkat.'};}
}
export function encodingArgs(settings:RenderSettings,path:string):string[]{
  const q=settings.quality,custom=settings.bitrateMbps;
  const args=['-hide_banner','-loglevel','error','-nostdin','-y','-f','image2pipe','-framerate',String(settings.fps),'-vcodec','png','-i','pipe:0','-an','-filter_threads','2','-threads','4','-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709,setsar=1','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-color_range','tv'];
  if(settings.format==='mp4'){
    args.push('-c:v','libx264','-pix_fmt','yuv420p','-preset',q==='draft'?'veryfast':q==='balanced'?'fast':'medium','-movflags','+faststart');
    if(custom)args.push('-b:v',custom+'M','-maxrate',custom*1.5+'M','-bufsize',custom*2+'M');else args.push('-crf',q==='draft'?'24':q==='balanced'?'20':'16');
  }else if(settings.format==='webm'){
    args.push('-c:v','libvpx-vp9','-pix_fmt','yuv420p','-deadline','good','-cpu-used',q==='draft'?'5':q==='balanced'?'3':'2','-row-mt','1');
    if(custom)args.push('-b:v',custom+'M');else args.push('-b:v','0','-crf',q==='draft'?'35':q==='balanced'?'28':'20');
  }else args.push('-c:v','prores_ks','-profile:v',q==='draft'?'0':q==='balanced'?'2':'3','-pix_fmt','yuv422p10le');
  return [...args,'-frames:v',String(totalFrames(settings)),'-fs',String(maxFileBytes),path];
}
const rational=(text:unknown)=>{
  if(typeof text!=='string')return NaN;
  const [n,d]=text.split('/').map(Number);return d?n/d:NaN;
};
export async function probeVideo(path:string,settings:RenderSettings,signal?:AbortSignal):Promise<VideoMetadata>{
  const {stdout,stderr}=await exec(ffprobe(),['-v','error','-count_frames','-show_streams','-show_format','-of','json',path],{timeout:300000,maxBuffer:4*1024*1024,signal});
  if(stderr.trim())throw new Error('ffprobe menemukan error saat membaca video.');
  const data=JSON.parse(stdout) as {streams?:Array<Record<string,unknown>>;format?:Record<string,unknown>};
  const streams=data.streams??[],videos=streams.filter(s=>s.codec_type==='video'),audio=streams.filter(s=>s.codec_type==='audio').length;
  if(videos.length!==1||audio!==0)throw new Error('Jumlah stream video/audio tidak sesuai.');
  const v=videos[0],f=data.format??{},bytes=(await stat(path)).size;
  const duration=Number(f.duration??v.duration),fps=rational(v.avg_frame_rate),frames=Number(v.nb_read_frames??v.nb_frames),bitrate=Number(f.bit_rate??v.bit_rate);
  const metadata={codec:String(v.codec_name),width:Number(v.width),height:Number(v.height),fps,duration,frames,bytes,bitrate:Number.isFinite(bitrate)&&bitrate>0?bitrate:null,pixelFormat:String(v.pix_fmt),container:String(f.format_name),audioStreams:audio};
  if(metadata.codec!==codecFor(settings.format)||metadata.width!==settings.width||metadata.height!==settings.height||!Number.isFinite(fps)||Math.abs(fps-settings.fps)>.001||frames!==totalFrames(settings)||!Number.isFinite(duration)||Math.abs(duration-settings.duration)>1/settings.fps+.01||bytes<=0||bytes>maxFileBytes||metadata.pixelFormat!==(settings.format==='mov'?'yuv422p10le':'yuv420p')||!(settings.format==='webm'?metadata.container.includes('webm'):metadata.container.includes('mov')))throw new Error('Hasil ffprobe tidak cocok dengan codec, resolusi, FPS, durasi, jumlah frame, container, pixel format, atau batas ukuran.');
  return metadata;
}
export interface WorkerResult{path:string;thumbnail:string;metadata:VideoMetadata}
export type Progress=(status:RenderStatus,progress:number,frames:number)=>void;
export type Worker=(request:RenderRequest,dir:string,progress:Progress,signal:AbortSignal)=>Promise<WorkerResult>;
export const renderVideo:Worker=async(request,dir,progress,signal)=>{
  const {settings}=request,scene=renderScene(request.scene,settings),count=totalFrames(settings);
  const path=join(dir,'video.'+settings.format),thumbnail=join(dir,'thumbnail.png');
  const check=()=>{if(signal.aborted)throw new Error('Render dibatalkan.');};
  check();progress('preparing',2,0);
  const browser=await chromium.launch({headless:true,executablePath:browserPath(),timeout:30000});
  const closeBrowser=()=>{void browser.close().catch(()=>{});};
  signal.addEventListener('abort',closeBrowser,{once:true});
  let encoder:ReturnType<typeof spawn>|undefined,abortEncoder:(()=>void)|undefined,encoderDone:Promise<{code:number|null;error?:Error}>|undefined;
  try{
    check();
    const context=await browser.newContext({viewport:{width:settings.width,height:settings.height},deviceScaleFactor:1,javaScriptEnabled:true});
    await context.route('**/*',route=>route.abort());
    const page=await context.newPage();
    await page.setContent('<!doctype html><html><head><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; img-src data:"><style>html,body,#frame{margin:0;width:100%;height:100%;overflow:hidden;background:#000}svg{display:block;isolation:isolate}</style></head><body><div id="frame"></div></body></html>');
    check();
    const child=spawn(ffmpeg(),encodingArgs(settings,path),{stdio:['pipe','ignore','pipe']});encoder=child;
    let diagnostic='';
    child.stderr?.on('data',chunk=>{diagnostic=(diagnostic+String(chunk)).slice(-2000);});
    // Observe all process errors immediately, including FFmpeg closing the pipe early.
    child.stdin?.on('error',()=>{});
    const done=new Promise<{code:number|null;error?:Error}>(resolve=>{
      child.once('error',error=>resolve({code:null,error}));
      child.once('close',code=>resolve({code}));
    });
    encoderDone=done;
    abortEncoder=()=>{child.stdin?.destroy();child.kill('SIGTERM');};
    signal.addEventListener('abort',abortEncoder,{once:true});
    for(let i=0;i<count;i++){
      check();
      const svg=renderFrameSvg(i/settings.fps,scene);
      await page.evaluate(async markup=>{
        const frame=document.getElementById('frame')!;
        frame.innerHTML=markup;
        await Promise.all([...frame.querySelectorAll('image')].map(async element=>{
          const image=new Image();
          image.src=element.getAttribute('href')!;
          await image.decode();
        }));
      },svg);
      const png=await page.screenshot({type:'png',animations:'disabled',timeout:30000});
      if(png.length<24||png.readUInt32BE(16)!==settings.width||png.readUInt32BE(20)!==settings.height)throw new Error('Ukuran tangkapan frame tidak sesuai dengan resolusi output.');
      check();
      await new Promise<void>((resolve,reject)=>{
        if(!child.stdin||child.stdin.destroyed){reject(new Error('Encoder berhenti sebelum seluruh frame selesai. '+diagnostic));return;}
        child.stdin.write(png,error=>error?reject(new Error('Gagal menulis frame ke encoder. '+diagnostic)):resolve());
      });
      progress('rendering',5+Math.round((i+1)/count*80),i+1);
    }
    progress('encoding',90,count);child.stdin?.end();
    const result=await done;check();
    if(result.code!==0)throw new Error('FFmpeg gagal mengenkode video. '+(result.error?.message??diagnostic));
    encoder=undefined;
    await browser.close();
    progress('validating',96,count);
    const metadata=await probeVideo(path,settings,signal);check();
    await exec(ffmpeg(),['-hide_banner','-loglevel','error','-y','-i',path,'-frames:v','1','-vf','scale=320:-2','-threads','1',thumbnail],{timeout:30000,signal});
    check();
    return {path,thumbnail,metadata};
  }finally{
    signal.removeEventListener('abort',closeBrowser);
    if(abortEncoder)signal.removeEventListener('abort',abortEncoder);
    if(encoder){encoder.stdin?.destroy();encoder.kill('SIGTERM');const kill=setTimeout(()=>encoder?.kill('SIGKILL'),5000);await encoderDone;clearTimeout(kill);}
    await browser.close().catch(()=>{});
  }
};
