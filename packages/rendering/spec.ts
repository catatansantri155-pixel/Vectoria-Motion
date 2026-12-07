import {frameCount,frameRates,isScene,retimeScene,validViewport,type Scene,type FrameRate} from '../motion-core';
export const formats=['mp4','webm','mov'] as const;
export type Format=typeof formats[number];
export const qualities=['draft','balanced','high'] as const;
export type Quality=typeof qualities[number];
export const renderResolutions=[
  {name:'HD 720p',width:1280,height:720},
  {name:'Full HD',width:1920,height:1080},
  {name:'2K DCI',width:2048,height:1080},
  {name:'QHD',width:2560,height:1440},
  {name:'4K UHD',width:3840,height:2160},
  {name:'4K DCI',width:4096,height:2160},
  {name:'4K 16:9',width:4096,height:2304},
  {name:'Vertical Full HD',width:1080,height:1920},
  {name:'Vertical 4K UHD',width:2160,height:3840},
  {name:'Vertical 4K DCI',width:2160,height:4096},
  {name:'Vertical 4K 16:9',width:2304,height:4096},
  {name:'Square Full HD',width:1080,height:1080},
  {name:'Square 4K',width:2160,height:2160}
] as const;
export interface RenderSettings{width:number;height:number;fps:FrameRate;duration:number;format:Format;quality:Quality;bitrateMbps:number|null;name:string;}
export interface RenderRequest{scene:Scene;settings:RenderSettings;}
export type RenderStatus='queued'|'preparing'|'rendering'|'encoding'|'validating'|'completed'|'failed'|'cancelled';
export interface VideoMetadata{codec:string;width:number;height:number;fps:number;duration:number;frames:number;bytes:number;bitrate:number|null;pixelFormat:string;container:string;audioStreams:number;}
export interface RenderJob{id:string;name:string;status:RenderStatus;progress:number;framesRendered:number;totalFrames:number;createdAt:number;settings:RenderSettings;batchId?:string;error?:string;metadata?:VideoMetadata;downloadUrl?:string;thumbnailUrl?:string;}
export interface Capabilities{available:boolean;reason?:string;formats:Format[];maxDuration:number;maxQueued:number;worker:string;}
export function defaultSettings(scene:Scene):RenderSettings{return {width:scene.width,height:scene.height,fps:scene.fps,duration:scene.duration,format:'mp4',quality:'high',bitrateMbps:null,name:scene.name||'vectoria-motion'};}
export function validSettings(value:unknown):value is RenderSettings {
  if(!value||typeof value!=='object')return false;
  const s=value as Partial<RenderSettings>;
  return validViewport(s.width,s.height)&&frameRates.includes(s.fps as FrameRate)&&typeof s.duration==='number'&&Number.isFinite(s.duration)&&s.duration>=1&&s.duration<=60&&Math.abs(s.duration*(s.fps??0)-Math.round(s.duration*(s.fps??0)))<1e-7&&formats.includes(s.format as Format)&&qualities.includes(s.quality as Quality)&&(s.bitrateMbps===null||(typeof s.bitrateMbps==='number'&&Number.isFinite(s.bitrateMbps)&&s.bitrateMbps>=1&&s.bitrateMbps<=150))&&typeof s.name==='string'&&s.name.length>0&&s.name.length<=120&&(s.format!=='mov'||s.bitrateMbps===null);
}
export function validRequest(value:unknown):value is RenderRequest{
  if(!value||typeof value!=='object')return false;
  const r=value as Partial<RenderRequest>;
  return isScene(r.scene)&&validSettings(r.settings);
}
export function renderScene(scene:Scene,settings:RenderSettings):Scene {
  return {...retimeScene(scene,settings.duration,settings.fps),width:settings.width,height:settings.height};
}
export function totalFrames(settings:RenderSettings){return frameCount(settings);}
export const codecFor=(format:Format)=>format==='mp4'?'h264':format==='webm'?'vp9':'prores';
export const mediaType=(format:Format)=>format==='mp4'?'video/mp4':format==='webm'?'video/webm':'video/quicktime';
export function stockChecks(settings:RenderSettings,metadata?:VideoMetadata){
  const sizes=['1920x1080','2048x1080','3840x2160','4096x2160','4096x2304','1080x1920','2160x3840','2160x4096','2304x4096','1080x1080','2160x2160'];
  return [
    {name:'Resolusi standar Adobe Stock',pass:sizes.includes(settings.width+'x'+settings.height)},
    {name:'Durasi 5–60 detik',pass:settings.duration>=5&&settings.duration<=60},
    {name:'MP4/H.264 atau MOV/ProRes',pass:settings.format==='mp4'||settings.format==='mov'},
    {name:'FPS standar',pass:frameRates.includes(settings.fps)},
    ...(metadata?[{name:'Ukuran file ≤ 3,9 GB',pass:metadata.bytes<=3900000000}]:[]),
  ];
}
export function stockPreset(scene:Scene,settings:RenderSettings,uhd:boolean):RenderSettings{
  const vertical=scene.height>scene.width,square=scene.height===scene.width;
  const width=uhd?(vertical||square?2160:3840):(vertical||square?1080:1920);
  const height=uhd?(vertical?3840:2160):(vertical?1920:1080);
  return {...settings,width,height,format:'mp4',quality:'high',bitrateMbps:null,duration:Math.max(5,Math.min(60,Math.round(settings.duration*settings.fps)/settings.fps))};
}
