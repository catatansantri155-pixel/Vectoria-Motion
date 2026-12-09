import {defaultParams,generatorRegistry,kinds,type Kind,type Params} from './generators';
import {createLayer,layerKind,maxLayers,retimeLayer,validColor,validGenerator,validLayer,type Easing,type Layer} from './layers';
import {copyAsset} from './svg-asset';
export {kinds,templateNames,type Kind} from './generators';
export type {Easing,Layer} from './layers';
export const frameRates = [24,25,30,50,60] as const;
export type FrameRate = typeof frameRates[number];
export const viewportPresets = [{name:'Full HD · 16:9',width:1920,height:1080},{name:'4K UHD · 16:9',width:3840,height:2160},{name:'Vertical · 9:16',width:1080,height:1920},{name:'Square · 1:1',width:1080,height:1080}] as const;
export function validViewport(width:unknown,height:unknown):boolean {
  return typeof width==='number'&&typeof height==='number'&&Number.isInteger(width)&&Number.isInteger(height)&&width>=240&&height>=240&&width<=4096&&height<=4096&&width%2===0&&height%2===0&&width*height<=4096*2304;
}
export const easings = ['linear','smooth'] as const;
export interface Scene {version:4;id:string;name:string;duration:number;background:string;fps:FrameRate;width:number;height:number;layers:Layer[];loopMode?:'repeat'|'pingpong'}
type LegacyScene={version:1|2|3;id:string;name:string;kind:Kind;duration:number;color:string;background:string;intensity:number;fps?:FrameRate;width?:number;height?:number;seed?:number;easing?:Easing;params?:Params};
type Timing=Pick<Scene,'duration'|'fps'>;
export const maxSceneBytes=1024*1024;
export function createScene(kind:Kind,id:string=crypto.randomUUID()):Scene{
  return {version:4,id,name:generatorRegistry[kind].name,duration:8,background:'#101321',fps:30,width:1920,height:1080,layers:[createLayer(kind,'layer-base')]};
}
export function changeKind(scene:Scene,kind:Kind):Scene{return {...scene,layers:scene.layers.map((l,i)=>i===0?layerKind(l,kind):l)};}
export function phase(time:number,duration:number){
  if(!Number.isFinite(time)||!Number.isFinite(duration)||duration<=0)return 0;
  const wrapped=time%duration;return (wrapped<0?wrapped+duration:wrapped)/duration;
}
export function easedPhase(p:number,easing:Easing){return easing==='smooth'?p*p*(3-2*p):p;}
export function frameCount(scene:Timing){return Math.max(1,Math.round(scene.duration*scene.fps));}
export function sourceFrameAt(scene:Scene,time:number){
  const p=phase(time,scene.duration),count=frameCount(scene);
  return scene.loopMode==='pingpong'?(1-Math.abs(2*p-1))*(count-1):p*count;
}
export function frameTime(scene:Timing,index:number){return Math.min(frameCount(scene)-1,Math.max(0,Math.round(Number.isFinite(index)?index:0)))/scene.fps;}
export function frameIndex(scene:Timing,time:number){return Math.min(frameCount(scene)-1,Math.max(0,Math.floor((Number.isFinite(time)?time:0)*scene.fps+1e-7)));}
export function nextFrame(scene:Timing,index:number,step:number){const count=frameCount(scene);return ((Math.round(index+step)%count)+count)%count;}
export function retimeScene(scene:Scene,duration:number,fps:FrameRate){
  const next={...scene,duration:Math.round(duration*fps)/fps,fps};
  return {...next,layers:scene.layers.map(l=>retimeLayer(l,frameCount(scene),frameCount(next)))};
}
export function seededRandom(seed:number,index:number){
  let x=(seed+Math.imul(index+1,0x9e3779b9))|0;
  x=Math.imul(x^(x>>>16),0x21f0aaad);x=Math.imul(x^(x>>>15),0x735a2d97);
  return ((x^(x>>>15))>>>0)/4294967296;
}
export function frame(scene:Scene,time:number){
  const layer=scene.layers[0]??createLayer('orbit','layer-base');
  const a=easedPhase(phase(time,scene.duration),layer.easing)*Math.PI*2;
  return Array.from({length:24},(_,i)=>{
    const p=seededRandom(layer.seed,i)*Math.PI*2,radius=12+seededRandom(layer.seed,i+24)*32,angle=a+p;
    return {x:50+Math.cos(angle)*radius,y:50+Math.sin(angle)*radius,scale:0.75+0.25*Math.sin(a+p),rotation:angle*180/Math.PI};
  });
}
function validBase(s:Partial<Scene|LegacyScene>){
  return typeof s.id==='string'&&s.id.length>0&&s.id.length<=128&&typeof s.name==='string'&&s.name.length<=120&&typeof s.duration==='number'&&Number.isFinite(s.duration)&&s.duration>=1&&s.duration<=60&&validColor(s.background);
}
function validTiming(s:Partial<Scene|LegacyScene>){
  return frameRates.includes(s.fps as FrameRate)&&validViewport(s.width,s.height)&&Math.abs((s.duration??0)*(s.fps??0)-Math.round((s.duration??0)*(s.fps??0)))<1e-7;
}
export function isScene(value:unknown):value is Scene{
  if(!value||typeof value!=='object')return false;
  const s=value as Partial<Scene>;
  return s.version===4&&validBase(s)&&validTiming(s)&&(s.loopMode===undefined||s.loopMode==='repeat'||s.loopMode==='pingpong')&&Array.isArray(s.layers)&&s.layers.length<=maxLayers&&s.layers.every(l=>validLayer(l,frameCount(s as Scene)))&&new Set(s.layers.map(l=>l.id)).size===s.layers.length;
}
export function migrateScene(value:unknown):Scene|null{
  if(!value||typeof value!=='object')return null;
  const s=value as Partial<Scene|LegacyScene>;
  if(s.version===1||s.version===2||s.version===3){
    const legacy=s as LegacyScene;
    if(!validBase(legacy)||!kinds.includes(legacy.kind)||!validColor(legacy.color)||typeof legacy.intensity!=='number'||!Number.isFinite(legacy.intensity)||legacy.intensity<0||legacy.intensity>100)return null;
    if(legacy.version!==1&&!validTiming(legacy))return null;
    const fps=legacy.version===1?30:legacy.fps!,width=legacy.version===1?1920:legacy.width!,height=legacy.version===1?1080:legacy.height!;
    const layer={...createLayer(legacy.kind,'layer-base'),name:legacy.name,color:legacy.color,intensity:legacy.intensity,seed:legacy.version===1?42:legacy.seed!,easing:legacy.version===1?'linear' as const:legacy.easing!,params:legacy.version===3?legacy.params!:defaultParams(legacy.kind)};
    if(!validGenerator(layer))return null;
    return {version:4,id:legacy.id,name:legacy.name,duration:Math.round(legacy.duration*fps)/fps,background:legacy.background,fps,width,height,layers:[layer]};
  }
  if(!isScene(value))return null;
  const {version,id,name,duration,background,fps,width,height,layers}=value;
  // Explicitly copy only known fields to keep stored data bounded.
  return {version,id,name,duration,background,fps,width,height,...(value.loopMode?{loopMode:value.loopMode}:{}),layers:layers.map(l=>{
    const {id,name,kind,color,intensity,seed,easing,params,visible,locked,groupId,transform,blend,delayFrames,keyframes}=l;
    const copyTransform=(t:Layer['transform'])=>({x:t.x,y:t.y,scaleX:t.scaleX,scaleY:t.scaleY,rotation:t.rotation,opacity:t.opacity,anchorX:t.anchorX,anchorY:t.anchorY});
    return {id,name,kind,color,intensity,seed,easing,params:{...params},visible,locked,groupId,transform:copyTransform(transform),blend,delayFrames,keyframes:keyframes.map(k=>({frame:k.frame,transform:copyTransform(k.transform),color:k.color,easing:k.easing})),...(l.svg?{svg:copyAsset(l.svg)}:{}),...(l.image?{image:{src:l.image.src,width:l.image.width,height:l.image.height}}:{})};
  })};
}
export function parseScene(json:string):Scene{
  if(json.length>maxSceneBytes)throw new Error('Ukuran scene melebihi 1 MB.');
  let data:unknown;
  try{data=JSON.parse(json);}catch{throw new Error('Format JSON tidak valid.');}
  const scene=migrateScene(data);
  if(!scene)throw new Error('Schema scene tidak valid atau belum didukung.');
  return scene;
}
export function serializeScene(scene:Scene){if(!isScene(scene))throw new Error('Scene tidak valid.');return JSON.stringify(scene,null,2);}
