import {createScene,type Scene} from './index';
import {generatorRegistry,kinds,type Kind,type Params} from './generators';
import {illustrated} from './illustrated';
import type {Layer} from './layers';
export interface Preset{ category?:string;layers?:()=>Layer[]; id:string;kind:Kind;name:string;description:string;color?:string;background?:string;params?:Params;}
const originals:Preset[]=kinds.map(kind=>({id:kind,kind,name:generatorRegistry[kind].name,description:generatorRegistry[kind].description}));
const variations:Preset[]=[
  {id:'orbit-nebula',kind:'orbit',name:'Nebula orbits',description:'Orbit miring berwarna ungu.',color:'#c084fc',params:{count:36,ellipse:45,cycles:2,size:3}},
  {id:'orbit-atomic',kind:'orbit',name:'Atomic drift',description:'Lintasan elips bernuansa mint.',color:'#2dd4bf',params:{count:12,ellipse:65,direction:'counterclockwise',phase:90,size:6}},
  {id:'wave-ocean',kind:'wave',name:'Ocean currents',description:'Gelombang biru lembut.',color:'#0284c7',params:{count:6,frequency:3,amplitude:20,secondary:'#22d3ee'}},
  {id:'wave-sunset',kind:'wave',name:'Sunset silk',description:'Gelombang oranye dan merah muda.',color:'#fb923c',params:{count:12,frequency:1,amplitude:35,secondary:'#ec4899',thickness:3}},
  {id:'gradient-mesh',kind:'gradient',name:'Chromatic mesh',description:'Mesh tiga warna yang berpindah.',color:'#8b5cf6',params:{mode:'mesh',secondary:'#fb7185',tertiary:'#38bdf8',movement:24}},
  {id:'gradient-radial',kind:'gradient',name:'Solar radial',description:'Gradien radial hangat.',color:'#fde047',background:'#431407',params:{mode:'radial',secondary:'#f97316',tertiary:'#7c2d12',movement:10,spread:100}},
  {id:'particles-burst',kind:'particles',name:'Solar particles',description:'Partikel menyebar dari pusat.',color:'#fbbf24',params:{count:45,direction:'burst',trail:2,glow:40}},
  {id:'particles-drift',kind:'particles',name:'Snow drift',description:'Partikel terang yang melintas.',color:'#e0f2fe',params:{count:56,direction:'drift',size:1.5,trail:0,glow:10}},
  {id:'geometry-triangle',kind:'geometry',name:'Prismatic triangles',description:'Segitiga berlapis dengan rotasi.',color:'#f472b6',params:{shape:'triangle',count:7,pulse:20,phase:25}},
  {id:'geometry-hex',kind:'geometry',name:'Hexa bloom',description:'Heksagon konsentris berkilau.',color:'#22d3ee',params:{shape:'hexagon',count:10,cycles:2,pulse:5}},
  {id:'rings-sonar',kind:'rings',name:'Sonar scan',description:'Ring radar menyebar berulang.',color:'#22c55e',params:{count:5,radius:75,cycles:2,thickness:2}},
  {id:'rings-inward',kind:'rings',name:'Inward pulse',description:'Ring bergerak ke pusat.',color:'#a78bfa',params:{direction:'contract',count:10,radius:45,thickness:1}},
  {id:'pattern-hex',kind:'pattern',name:'Hexagonal field',description:'Jaringan heksagon bergerak.',color:'#818cf8',params:{mode:'hexagon',spacing:15,size:85,thickness:1.5}},
  {id:'pattern-stripes',kind:'pattern',name:'Diagonal ribbons',description:'Pita diagonal dengan loop teratur.',color:'#38bdf8',params:{mode:'stripes',spacing:12,size:70,thickness:3}},
  {id:'light-streak',kind:'light',name:'Neon streaks',description:'Sapuan cahaya biru dan ungu.',color:'#a78bfa',params:{mode:'streak',count:6,size:50,secondary:'#06b6d4'}},
  {id:'light-pulse',kind:'light',name:'Bokeh pulse',description:'Bola cahaya berdenyut.',color:'#f9a8d4',params:{mode:'pulse',count:5,size:60,secondary:'#fbbf24'}},
];
export const presets:Preset[]=[...illustrated.map(item=>({...item,kind:'geometry' as const})),...originals,...variations];
export const presetCategory=(preset:Preset)=>preset.category??generatorRegistry[preset.kind].category;
export function createPreset(id:string,projectId?:string):Scene|null{
  const preset=presets.find(p=>p.id===id);
  if(!preset)return null;
  const scene=createScene(preset.kind,projectId);
  if(preset.layers)return {...scene,name:preset.name,background:'#e8f2fc',duration:6,layers:preset.layers()};
  const layer=scene.layers[0];
  return {...scene,name:preset.name,background:preset.background??scene.background,layers:[{...layer,name:preset.name,color:preset.color??layer.color,params:{...layer.params,...preset.params}}]};
}
