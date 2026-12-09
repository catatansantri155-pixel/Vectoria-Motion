import {defaultParams,generatorRegistry,kinds,validParams,type Kind,type Params} from './generators';
import {validSvgAsset,copyAsset,type SvgAsset} from './svg-asset';
import {validImageAsset,type ImageAsset} from './image-asset';
export type Easing='linear'|'smooth';
export type KeyEasing=Easing|'hold';
export type Blend='normal'|'multiply'|'screen'|'overlay';
export const maxLayers=12,maxKeyframes=48;
export interface Transform{x:number;y:number;scaleX:number;scaleY:number;rotation:number;opacity:number;anchorX:number;anchorY:number}
export interface Keyframe{frame:number;transform:Transform;color:string;easing:KeyEasing}
export interface GeneratorData{kind:Kind;color:string;intensity:number;seed:number;easing:Easing;params:Params}
export interface Layer extends GeneratorData{ id:string;name:string;visible:boolean;locked:boolean;groupId:string|null;transform:Transform;blend:Blend;delayFrames:number;keyframes:Keyframe[];svg?:SvgAsset;image?:ImageAsset; }
export const defaultTransform=():Transform=>({x:0,y:0,scaleX:100,scaleY:100,rotation:0,opacity:100,anchorX:50,anchorY:50});
export const validColor=(value:unknown):value is string=>typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value);
const inRange=(v:unknown,min:number,max:number)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
export const validId=(v:unknown):v is string=>typeof v==='string'&&/^[a-zA-Z0-9_-]{1,128}$/.test(v);
export function createLayer(kind:Kind,id:string=crypto.randomUUID()):Layer{
  return {id,name:generatorRegistry[kind].name,kind,color:generatorRegistry[kind].color,intensity:80,seed:42,easing:'linear',params:defaultParams(kind),visible:true,locked:false,groupId:null,transform:defaultTransform(),blend:'normal',delayFrames:0,keyframes:[]};
}
export function validGenerator(value:Partial<GeneratorData>){
  return kinds.includes(value.kind as Kind)&&validColor(value.color)&&inRange(value.intensity,0,100)&&Number.isInteger(value.seed)&&inRange(value.seed,0,4294967295)&&(value.easing==='linear'||value.easing==='smooth')&&validParams(value.kind as Kind,value.params);
}
export function validTransform(value:unknown):value is Transform{
  if(!value||typeof value!=='object')return false;
  const t=value as Partial<Transform>;
  return inRange(t.x,-200,200)&&inRange(t.y,-200,200)&&inRange(t.scaleX,1,400)&&inRange(t.scaleY,1,400)&&inRange(t.rotation,-720,720)&&inRange(t.opacity,0,100)&&inRange(t.anchorX,0,100)&&inRange(t.anchorY,0,100);
}
export function validLayer(value:unknown,count:number):value is Layer{
  if(!value||typeof value!=='object')return false;
  const l=value as Partial<Layer>;
  if(!validId(l.id)||typeof l.name!=='string'||l.name.length>120||!validGenerator(l)||typeof l.visible!=='boolean'||typeof l.locked!=='boolean'||!(l.groupId===null||validId(l.groupId))||!validTransform(l.transform)||!['normal','multiply','screen','overlay'].includes(l.blend??'')||!Number.isInteger(l.delayFrames)||!inRange(l.delayFrames,0,count-1)||!Array.isArray(l.keyframes)||l.keyframes.length>maxKeyframes)return false;
  return !(l.svg&&l.image)&&(l.image===undefined||validImageAsset(l.image))&&(l.svg===undefined||validSvgAsset(l.svg))&&l.keyframes.every((k,i)=>!!k&&Number.isInteger(k.frame)&&inRange(k.frame,0,count-1)&&(i===0||k.frame>l.keyframes![i-1].frame)&&validTransform(k.transform)&&validColor(k.color)&&['linear','smooth','hold'].includes(k.easing));
}
export function layerKind(layer:Layer,kind:Kind):Layer{const result={...layer,kind,params:defaultParams(kind)};delete result.svg;delete result.image;return result;}
export function cloneLayer(layer:Layer,id:string=crypto.randomUUID()):Layer{
  return {...layer,id,name:(layer.name+' copy').slice(0,120),groupId:null,params:{...layer.params},transform:{...layer.transform},keyframes:layer.keyframes.map(k=>({...k,transform:{...k.transform}})),...(layer.svg?{svg:copyAsset(layer.svg)}:{}),...(layer.image?{image:{...layer.image}}:{})};
}
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;
function blendColor(a:string,b:string,t:number){
  const x=parseInt(a.slice(1),16),y=parseInt(b.slice(1),16);
  return '#'+[16,8,0].map(s=>Math.round(lerp((x>>s)&255,(y>>s)&255,t)).toString(16).padStart(2,'0')).join('');
}
export function layerAtFrame(layer:Layer,frame:number):{transform:Transform;color:string}{
  const keys=layer.keyframes;
  if(!keys.length)return {transform:layer.transform,color:layer.color};
  const next=keys.findIndex(k=>k.frame>=frame);
  if(next===0){
    const k=keys[0];
    if(k.frame===0||frame===k.frame)return {transform:k.transform,color:k.color};
    return interpolate({frame:0,transform:layer.transform,color:layer.color,easing:'linear'},k,frame);
  }
  if(next===-1){const k=keys[keys.length-1];return {transform:k.transform,color:k.color};}
  return interpolate(keys[next-1],keys[next],frame);
}
function interpolate(a:Keyframe,b:Keyframe,frame:number){
  let t=Math.min(1,Math.max(0,(frame-a.frame)/(b.frame-a.frame)));
  if(a.easing==='hold')t=t===1?1:0;
  if(a.easing==='smooth')t=t*t*(3-2*t);
  const transform=Object.fromEntries(Object.keys(a.transform).map(k=>[k,lerp(a.transform[k as keyof Transform],b.transform[k as keyof Transform],t)])) as unknown as Transform;
  return {transform,color:blendColor(a.color,b.color,t)};
}
export function setKeyframe(layer:Layer,frame:number,transform:Transform,color:string,easing:KeyEasing='linear'):Layer{
  const existing=layer.keyframes.find(k=>k.frame===frame);
  if(!existing&&layer.keyframes.length>=maxKeyframes)return layer;
  return {...layer,keyframes:[...layer.keyframes.filter(k=>k.frame!==frame),{frame,transform:{...transform},color,easing}].sort((a,b)=>a.frame-b.frame)};
}
export function moveKeyframe(layer:Layer,from:number,to:number):Layer{
  const key=layer.keyframes.find(k=>k.frame===from);
  if(!key||from===to)return layer;
  return {...layer,keyframes:[...layer.keyframes.filter(k=>k.frame!==from&&k.frame!==to),{...key,frame:to}].sort((a,b)=>a.frame-b.frame)};
}
export function retimeLayer(layer:Layer,oldCount:number,newCount:number):Layer{
  const map=(f:number)=>Math.min(newCount-1,Math.max(0,Math.round(f*Math.max(1,newCount-1)/Math.max(1,oldCount-1))));
  const byFrame=new Map<number,Keyframe>();
  for(const key of layer.keyframes){const frame=map(key.frame);byFrame.set(frame,{...key,frame});}
  return {...layer,delayFrames:map(layer.delayFrames),keyframes:[...byFrame.values()].sort((a,b)=>a.frame-b.frame)};
}
