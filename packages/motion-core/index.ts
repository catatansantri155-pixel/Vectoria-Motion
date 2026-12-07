import {defaultParams,generatorRegistry,kinds,validParams,type Kind,type Params} from './generators';
export {kinds,templateNames,type Kind} from './generators';
export const frameRates = [24,25,30,50,60] as const;
export type FrameRate = typeof frameRates[number];
export const viewportPresets = [{name:'Full HD · 16:9',width:1920,height:1080},{name:'4K UHD · 16:9',width:3840,height:2160},{name:'Vertical · 9:16',width:1080,height:1920},{name:'Square · 1:1',width:1080,height:1080}] as const;
export const easings = ['linear','smooth'] as const;
export type Easing = typeof easings[number];
export interface Scene { version: 3; id: string; name: string; kind: Kind; duration: number; color: string; background: string; intensity: number; fps:FrameRate; width:number; height:number; seed:number; easing:Easing; params:Params; }
interface LegacyScene { version:1; id:string; name:string; kind:Kind; duration:number; color:string; background:string; intensity:number }
type V2Scene=Omit<Scene,'version'|'params'>&{version:2};
export function createScene(kind: Kind, id: string = crypto.randomUUID()): Scene {
  return {version:3,id,name:generatorRegistry[kind].name,kind,duration:8,color:generatorRegistry[kind].color,background:'#101321',intensity:80,fps:30,width:1920,height:1080,seed:42,easing:'linear',params:defaultParams(kind)};
}
export function changeKind(scene:Scene,kind:Kind):Scene{return {...scene,kind,params:defaultParams(kind)};}
export function phase(time: number, duration: number) {
  if (!Number.isFinite(time)||!Number.isFinite(duration)||duration<=0) return 0;
  const wrapped=time%duration;
  return (wrapped<0?wrapped+duration:wrapped)/duration;
}
export function easedPhase(p:number,easing:Easing) {return easing==='smooth'?p*p*(3-2*p):p;}
export function frameCount(scene:Scene){return Math.max(1,Math.round(scene.duration*scene.fps));}
export function frameTime(scene:Scene,index:number){return Math.min(frameCount(scene)-1,Math.max(0,Math.round(Number.isFinite(index)?index:0)))/scene.fps;}
export function frameIndex(scene:Scene,time:number){return Math.min(frameCount(scene)-1,Math.max(0,Math.floor((Number.isFinite(time)?time:0)*scene.fps+1e-7)));}
export function nextFrame(scene:Scene,index:number,step:number){const count=frameCount(scene);return ((Math.round(index+step)%count)+count)%count;}
export function seededRandom(seed:number,index:number){
  let x=(seed+Math.imul(index+1,0x9e3779b9))|0;
  x=Math.imul(x^(x>>>16),0x21f0aaad);
  x=Math.imul(x^(x>>>15),0x735a2d97);
  return ((x^(x>>>15))>>>0)/4294967296;
}
export function frame(scene: Scene,time: number) {
  const a=easedPhase(phase(time,scene.duration),scene.easing)*Math.PI*2;
  return Array.from({length:24},(_,i)=>{
    const p=seededRandom(scene.seed,i)*Math.PI*2;
    const radius=12+seededRandom(scene.seed,i+24)*32;
    const angle=a+p;
    return {x:50+Math.cos(angle)*radius,y:50+Math.sin(angle)*radius,scale:0.75+0.25*Math.sin(a+p),rotation:angle*180/Math.PI};
  });
}
function validBase(s:Partial<Scene|LegacyScene|V2Scene>) {
  return typeof s.id==='string' && s.id.length>0&&s.id.length<=128 && typeof s.name==='string'&&s.name.length<=120 && kinds.includes(s.kind as Kind) && typeof s.duration==='number' && Number.isFinite(s.duration) && s.duration>=1 && s.duration<=60 && typeof s.color==='string' && /^#[0-9a-f]{6}$/i.test(s.color) && typeof s.background==='string' && /^#[0-9a-f]{6}$/i.test(s.background) && typeof s.intensity==='number' && Number.isFinite(s.intensity) && s.intensity>=0 && s.intensity<=100;
}
export function isScene(value: unknown): value is Scene {
  if (!value || typeof value !== 'object') return false;
  const s=value as Partial<Scene>;
  return s.version===3 && validMotion(s) && validParams(s.kind as Kind,s.params);
}
function validMotion(s:Partial<Scene|V2Scene>){
  return validBase(s) && frameRates.includes(s.fps as FrameRate) && viewportPresets.some(v=>v.width===s.width&&v.height===s.height) && typeof s.seed==='number' && Number.isInteger(s.seed)&&s.seed>=0&&s.seed<=4294967295 && easings.includes(s.easing as Easing) && Math.abs((s.duration??0)*(s.fps??0)-Math.round((s.duration??0)*(s.fps??0)))<1e-7;
}
export function migrateScene(value:unknown):Scene|null {
  if(!value||typeof value!=='object')return null;
  const s=value as Partial<Scene|LegacyScene|V2Scene>;
  if(s.version===1&&validBase(s)){
    const old=s as LegacyScene;
    const {id,name,kind,duration,color,background,intensity}=old;
    return {...createScene(kind,id),name,duration:Math.round(duration*30)/30,color,background,intensity};
  }
  if(s.version===2&&validMotion(s)){
    const {id,name,kind,duration,color,background,intensity,fps,width,height,seed,easing}=s as V2Scene;
    return {version:3,id,name,kind,duration,color,background,intensity,fps,width,height,seed,easing,params:defaultParams(kind)};
  }
  if(!isScene(value))return null;
  const {version,id,name,kind,duration,color,background,intensity,fps,width,height,seed,easing,params}=value;
  return {version,id,name,kind,duration,color,background,intensity,fps,width,height,seed,easing,params:{...params}};
}
export function parseScene(json:string):Scene {
  if(json.length>64*1024)throw new Error('Ukuran scene melebihi 64 KB.');
  let data:unknown;
  try{data=JSON.parse(json);}catch{throw new Error('Format JSON tidak valid.');}
  const scene=migrateScene(data);
  if(!scene)throw new Error('Schema scene tidak valid atau belum didukung.');
  return scene;
}
export function serializeScene(scene:Scene){if(!isScene(scene))throw new Error('Scene tidak valid.');return JSON.stringify(scene,null,2);}
