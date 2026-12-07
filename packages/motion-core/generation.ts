import {createScene,isScene,retimeScene,validViewport,frameRates,type Scene,type FrameRate} from './index';
import {createLayer,validColor} from './layers';
import {kinds,fieldsFor,defaultParams,type Kind,type Params} from './generators';
export interface GenerationInput{prompt:string;negative:string;style:Kind|'auto';width:number;height:number;duration:number;fps:FrameRate;intensity:number;complexity:number;seed:number;background:string;palette:string[]}
export interface MotionPlan{title:string;layers:{kind:Kind;color:string;params:Params}[]}
export const defaults:GenerationInput={prompt:'',negative:'',style:'auto',width:1920,height:1080,duration:8,fps:30,intensity:70,complexity:2,seed:42,background:'#101321',palette:[]};
export function validInput(v:unknown):v is GenerationInput{
  if(!v||typeof v!=='object')return false;const x=v as GenerationInput;
  return typeof x.prompt==='string'&&x.prompt.trim().length>=3&&x.prompt.length<=1600&&typeof x.negative==='string'&&x.negative.length<=500&&(x.style==='auto'||kinds.includes(x.style))&&validViewport(x.width,x.height)&&Number.isInteger(x.duration)&&x.duration>=1&&x.duration<=60&&frameRates.includes(x.fps)&&Number.isInteger(x.intensity)&&x.intensity>=0&&x.intensity<=100&&Number.isInteger(x.complexity)&&x.complexity>=1&&x.complexity<=4&&Number.isInteger(x.seed)&&x.seed>=0&&x.seed<=4294967295&&validColor(x.background)&&Array.isArray(x.palette)&&x.palette.length<=6&&x.palette.every(validColor);
}
const terms:Record<Kind,RegExp>={wave:/wave|gelombang|liquid|cair|ombak|ocean/,gradient:/gradient|gradasi|aurora|mesh|soft/,particles:/particle|partikel|debu|bintang|snow|spark/,geometry:/geometri|geometric|triangle|segitiga|kotak|polygon|hexagon/,orbit:/orbit|planet|ellipse/,rings:/ring|lingkaran|radar|pulse/,pattern:/pattern|pola|grid|stripes|dots|garis/,light:/light|cahaya|neon|glow|bokeh/};
const words:Record<string,string>={biru:'#38bdf8',blue:'#38bdf8',merah:'#ef4444',red:'#ef4444',hijau:'#34d399',green:'#34d399',emas:'#fbbf24',gold:'#fbbf24',ungu:'#a78bfa',purple:'#a78bfa',pink:'#ec4899',putih:'#ffffff',white:'#ffffff',orange:'#fb923c',oranye:'#fb923c'};
export function promptColors(prompt:string){return [...new Set([...(prompt.match(/#[0-9a-f]{6}\b/gi)??[]),...Object.entries(words).filter(([w])=>new RegExp('\\b'+w+'\\b','i').test(prompt)).map(([,v])=>v)])].slice(0,6);}
export function repairParams(kind:Kind,value:unknown):Params {
  const src=value&&typeof value==='object'?value as Record<string,unknown>:{};
  return Object.fromEntries(Object.entries(fieldsFor(kind)).map(([key,spec])=>{
    const v=src[key];if(spec.type==='range')return [key,typeof v==='number'&&Number.isFinite(v)?Math.min(spec.max,Math.max(spec.min,spec.min+Math.round((v-spec.min)/spec.step)*spec.step)):spec.default];
    if(spec.type==='select')return [key,typeof v==='string'&&spec.options.some(o=>o.value===v)?v:spec.default];
    return [key,validColor(v)?v:spec.default];
  }));
}
export function parsePlan(value:unknown):MotionPlan{
  if(!value||typeof value!=='object')throw Error('Output plan tidak valid.');
  const p=value as MotionPlan;
  if(typeof p.title!=='string'||!Array.isArray(p.layers)||p.layers.length<1||p.layers.length>4)throw Error('Plan harus berisi 1–4 layer.');
  return {title:p.title.slice(0,120)||'Motion',layers:p.layers.map(l=>{if(!l||!kinds.includes(l.kind)||!validColor(l.color))throw Error('Generator atau warna tidak didukung.');return {kind:l.kind,color:l.color,params:repairParams(l.kind,l.params)};})};
}
export function localPlan(input:GenerationInput):MotionPlan{
  if(!validInput(input))throw Error('Periksa pengaturan generator.');
  const prompt=input.prompt.toLowerCase(),negative=input.negative.toLowerCase(),allowed=kinds.filter(k=>!terms[k].test(negative));
  const choices=allowed.filter(k=>terms[k].test(prompt));if(input.style!=='auto'&&allowed.includes(input.style))choices.unshift(input.style);
  const order=[...new Set([...choices,...allowed])];if(!order.length)throw Error('Semua generator dikecualikan.');
  const colors=input.palette.length?input.palette:promptColors(input.prompt);
  return {title:input.prompt.trim().slice(0,80),layers:Array.from({length:Math.min(input.complexity,order.length)},(_,i)=>{
    const kind=order[i],layer=createLayer(kind,'preview'),params=defaultParams(kind);
    if('cycles' in params)params.cycles=/slow|pelan|lembut|smooth/.test(prompt)?1:/fast|cepat|energetic/.test(prompt)?3:1;
    if(kind==='geometry'){if(/triangle|segitiga/.test(prompt))params.shape='triangle';else if(/hexagon/.test(prompt))params.shape='hexagon';else if(/circle|lingkaran/.test(prompt))params.shape='circle';}
    if(kind==='gradient'&&/mesh/.test(prompt))params.mode='mesh';
    if(kind==='pattern'&&/grid/.test(prompt))params.mode='grid';
    if(kind==='light'&&/streak/.test(prompt))params.mode='streak';
    if('secondary' in params&&colors.length>1)params.secondary=colors[(i+1)%colors.length];
    if('tertiary' in params&&colors.length>2)params.tertiary=colors[(i+2)%colors.length];
    return {kind,color:colors.length?colors[i%colors.length]:layer.color,params};
  })};
}
export function buildScene(input:GenerationInput,plan:MotionPlan,id:string=crypto.randomUUID()):Scene{
  if(!validInput(input))throw Error('Input tidak valid.');
  const p=parsePlan(plan),scene=createScene(p.layers[0].kind,id);
  const result:Scene={...scene,name:p.title,width:input.width,height:input.height,fps:input.fps,duration:input.duration,background:input.background,layers:p.layers.slice(0,input.complexity).map((l,i)=>({...createLayer(l.kind,'gen-'+i),color:l.color,params:l.params,seed:(input.seed+i)>>>0,intensity:input.intensity,transform:{...createLayer(l.kind,'gen-'+i).transform,opacity:i===0?100:70}}))};
  if(!isScene(result))throw Error('Scene hasil tidak valid.');return result;
}
export function refineScene(scene:Scene,mode:'color'|'movement'|'duration'|'simplify',prompt:string):Scene{
  if(mode==='duration'){const value=Number(prompt.match(/\d+/)?.[0]);if(!Number.isInteger(value)||value<1||value>60)throw Error('Masukkan durasi 1–60 detik.');return retimeScene(scene,value,scene.fps);}
  if(mode==='simplify')return {...scene,layers:scene.layers.slice(0,1)};
  const colors=promptColors(prompt);
  if(mode==='color'&&!colors.length)throw Error('Masukkan nama warna atau HEX.');
  return {...scene,layers:scene.layers.map((l,i)=>mode==='color'?{...l,color:colors[i%colors.length],keyframes:l.keyframes.map(k=>({...k,color:colors[i%colors.length]}))}:{...l,params:repairParams(l.kind,{...l.params,cycles:/fast|cepat/i.test(prompt)?3:1}),easing:'smooth'})};
}
export function extractPalette(rgba:ArrayLike<number>):string[]{
  const bins=new Map<string,number>();
  for(let i=0;i+3<rgba.length;i+=4){if(rgba[i+3]<128)continue;const key='#'+[rgba[i],rgba[i+1],rgba[i+2]].map(v=>Math.min(255,Math.round(v/32)*32).toString(16).padStart(2,'0')).join('');bins.set(key,(bins.get(key)??0)+1);}
  return [...bins.entries()].sort((a,b)=>b[1]-a[1]).slice(0,6).map(([color])=>color);
}
