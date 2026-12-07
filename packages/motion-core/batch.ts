import {isScene,migrateScene,retimeScene,seededRandom,type Scene} from './index';
import {repairParams} from './generation';
import {validColor} from './layers';
export const axes=['palette','speed','geometry','composition','seed'] as const;
export type Axis=typeof axes[number];
export const palettes=[['#38bdf8','#818cf8','#22d3ee'],['#fb923c','#ec4899','#fde047'],['#34d399','#14b8a6','#a3e635'],['#f472b6','#a78bfa','#6366f1'],['#f8fafc','#94a3b8','#475569']];
export interface VariantOptions{count:number;axes:Axis[];seed:number;palettes?:string[][]}
export function createVariants(source:Scene,opts:VariantOptions):Scene[]{
 if(!isScene(source)||!Number.isInteger(opts.count)||opts.count<1||opts.count>12||!opts.axes.length||opts.axes.some(a=>!axes.includes(a))||!Number.isInteger(opts.seed)||opts.seed<0||opts.seed>4294967295)throw Error('Pengaturan batch tidak valid.');
 const colors=opts.palettes??palettes;if(!colors.length||colors.length>12||colors.some(p=>!p.length||p.length>6||!p.every(validColor)))throw Error('Palet tidak valid.');
 return Array.from({length:opts.count},(_,i)=>{
   let scene=migrateScene(source)!;
   const has=(a:Axis)=>opts.axes.includes(a),r=(j:number)=>seededRandom(opts.seed,i*37+j);
   if(has('speed'))scene=retimeScene(scene,Math.max(1,Math.min(60,scene.duration*(.65+r(1)*.9))),scene.fps);
   scene={...scene,id:crypto.randomUUID(),name:(source.name.slice(0,105)+' · V'+String(i+1).padStart(2,'0')),layers:scene.layers.map((l,j)=>{
     const palette=colors[(i+j)%colors.length],color=palette[j%palette.length],params={...l.params};
     if(has('palette')){if('secondary' in params)params.secondary=palette[(j+1)%palette.length];if('tertiary' in params)params.tertiary=palette[(j+2)%palette.length];}
     if(has('speed')&&typeof params.cycles==='number')params.cycles=1+Math.floor(r(j+2)*4);
     if(has('geometry')){if(typeof params.count==='number')params.count=params.count*(.65+r(j+4)*.75);if(typeof params.size==='number')params.size=params.size*(.6+r(j+5)*.8);if(l.kind==='geometry')params.shape=['circle','triangle','hexagon','rectangle'][(i+j)%4];if(l.kind==='pattern')params.mode=['dots','grid','stripes','hexagon'][(i+j)%4];}
     const factor=.7+r(j+8)*.55;
     const transform=has('composition')?{...l.transform,x:Math.max(-200,Math.min(200,l.transform.x+(r(j+9)-.5)*45)),y:Math.max(-200,Math.min(200,l.transform.y+(r(j+10)-.5)*35)),scaleX:Math.max(1,Math.min(400,l.transform.scaleX*factor)),scaleY:Math.max(1,Math.min(400,l.transform.scaleY*factor))}:l.transform;
     return {...l,params:repairParams(l.kind,params),color:has('palette')?color:l.color,seed:has('seed')?Math.floor(r(j+11)*4294967296):l.seed,transform,keyframes:l.keyframes.map(k=>({...k,color:has('palette')?color:k.color,transform:has('composition')?{...k.transform,x:Math.max(-200,Math.min(200,k.transform.x+transform.x-l.transform.x)),y:Math.max(-200,Math.min(200,k.transform.y+transform.y-l.transform.y)),scaleX:Math.max(1,Math.min(400,k.transform.scaleX*factor)),scaleY:Math.max(1,Math.min(400,k.transform.scaleY*factor))}:k.transform}))};
   })};
   if(!isScene(scene))throw Error('Variasi tidak valid.');return scene;
 });
}
export function visualDifference(a:ArrayLike<number>[],b:ArrayLike<number>[]):number{
 if(!a.length||a.length!==b.length)throw Error('Sampel tidak valid.');
 let sum=0,n=0;for(let f=0;f<a.length;f++){if(a[f].length!==b[f].length||!a[f].length||a[f].length%4)throw Error('Dimensi sampel tidak sama.');for(let i=0;i<a[f].length;i++){if(i%4===3)continue;sum+=Math.abs(a[f][i]-b[f][i]);n++;}}
 return sum/(255*n);
}
export function similarPairs(samples:ArrayLike<number>[][],threshold=.025){const pairs:{a:number;b:number;difference:number}[]=[];for(let i=0;i<samples.length;i++)for(let j=i+1;j<samples.length;j++){const difference=visualDifference(samples[i],samples[j]);if(difference<threshold)pairs.push({a:i,b:j,difference});}return pairs;}
