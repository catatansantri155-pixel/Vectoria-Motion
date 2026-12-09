import {Shuffle,RotateCcw} from 'lucide-react';
import {kinds,templateNames,type Kind} from '../../packages/motion-core';
import {defaultTransform,layerAtFrame,layerKind,setKeyframe,type Layer,type Transform,type KeyEasing,type Blend} from '../../packages/motion-core/layers';
import {GeneratorControls} from './GeneratorControls';
import {ColorControl} from './ColorControl';
import {useState} from 'react';
import {compatibleMorph} from '../../packages/motion-core/svg-asset';
const transformFields:{key:keyof Transform;label:string;min:number;max:number;step:number}[]=[
  {key:'x',label:'Posisi X (%)',min:-200,max:200,step:1},{key:'y',label:'Posisi Y (%)',min:-200,max:200,step:1},
  {key:'scaleX',label:'Skala X (%)',min:1,max:400,step:1},{key:'scaleY',label:'Skala Y (%)',min:1,max:400,step:1},
  {key:'rotation',label:'Rotasi (°)',min:-720,max:720,step:1},{key:'opacity',label:'Opacity (%)',min:0,max:100,step:1},
  {key:'anchorX',label:'Anchor X (%)',min:0,max:100,step:1},{key:'anchorY',label:'Anchor Y (%)',min:0,max:100,step:1},
];
export function LayerProperties({layer,frame,frameCount,change}:{layer:Layer;frame:number;frameCount:number;change:(l:Layer)=>void}){
  const [target,setTarget]=useState(layer.svg?.target??'');
  const current=layerAtFrame(layer,frame),key=layer.keyframes.find(k=>k.frame===frame);
  const edit=<K extends keyof Layer>(k:K,value:Layer[K])=>change({...layer,[k]:value});
  const transform=(value:Transform,color=current.color,easing:KeyEasing=key?.easing??'linear')=>{
    if(layer.keyframes.length)change(setKeyframe(layer,frame,value,color,easing));else change({...layer,transform:value,color});
  };
  return <fieldset className="layer-properties" disabled={layer.locked}>
    <div className="panel-title"><h3>Properti layer</h3>{layer.locked&&<small>Terkunci</small>}</div>
    <label>Nama layer<input value={layer.name} maxLength={120} onChange={e=>edit('name',e.target.value)}/></label>
    {!layer.svg&&!layer.image&&<label>Template<select value={layer.kind} onChange={e=>change(layerKind(layer,e.target.value as Kind))}>{kinds.map(k=><option key={k} value={k}>{templateNames[k]}</option>)}</select></label>}
    <div className="property-section"><div className="generator-heading"><span>Transformasi</span><button className="secondary compact" onClick={()=>transform(defaultTransform())} aria-label="Reset transformasi"><RotateCcw size={14}/></button></div>
      <div className="property-row">{transformFields.slice(0,6).map(f=><label key={f.key}>{f.label}<input aria-label={f.label} type="number" min={f.min} max={f.max} step={f.step} value={+current.transform[f.key].toFixed(2)} onChange={e=>transform({...current.transform,[f.key]:Math.max(f.min,Math.min(f.max,+e.target.value||0))})}/></label>)}</div>
      <details className="studio-options"><summary>Transformasi lanjutan</summary>
      <div className="property-row">{transformFields.slice(6).map(f=><label key={f.key}>{f.label}<input type="number" min={f.min} max={f.max} step={f.step} value={+current.transform[f.key].toFixed(2)} onChange={e=>transform({...current.transform,[f.key]:Math.max(f.min,Math.min(f.max,+e.target.value||0))})}/></label>)}</div>
      <label>Blend mode<select value={layer.blend} onChange={e=>edit('blend',e.target.value as Blend)}>{['normal','multiply','screen','overlay'].map(b=><option key={b}>{b}</option>)}</select></label>
      <label>Offset motion (frame)<input type="number" min="0" max={frameCount-1} value={layer.delayFrames} onChange={e=>edit('delayFrames',Math.max(0,Math.min(frameCount-1,Math.round(+e.target.value||0))))}/></label>
      <small>{layer.keyframes.length?'Edit transformasi dan warna membuat atau memperbarui keyframe pada playhead.':'Tambahkan keyframe untuk mengatur perubahan transformasi dan warna.'}</small></details>
    </div>
    {!layer.image&&<ColorControl color={current.color} change={c=>transform(current.transform,c)}/>}
    {layer.image?<small>Ilustrasi SVG disimpan sebagai satu layer gambar. Gerakkan lewat transformasi dan keyframe.</small>:layer.svg?<div className="property-section"><h3>SVG Path</h3><label>Mode path<select value={layer.svg.mode} onChange={e=>edit('svg',{...layer.svg!,mode:e.target.value as 'static'|'draw'|'morph'})}><option value="static">Statis</option><option value="draw">Draw / reveal</option><option value="morph" disabled={!layer.svg.target}>Morph</option></select></label><label>Target morph (path d)<textarea rows={3} maxLength={8000} value={target} onChange={e=>setTarget(e.target.value)}/></label><button className="secondary compact" disabled={!compatibleMorph(layer.svg.d,target)} onClick={()=>edit('svg',{...layer.svg!,target,mode:'morph'})}>Terapkan morph</button><small>Target harus memiliki struktur M/L/C/Q/Z absolut yang sama.</small></div>:<GeneratorControls scene={layer} change={change}/>}
    {!layer.image&&<label>Easing generator<select value={layer.easing} onChange={e=>edit('easing',e.target.value as Layer['easing'])}><option value="linear">Linear</option><option value="smooth">Smooth</option></select></label>}
    <label>Intensitas · {layer.intensity}%<input type="range" min="0" max="100" value={layer.intensity} onChange={e=>edit('intensity',+e.target.value)}/></label>
    {(layer.kind==='orbit'||layer.kind==='particles')&&<label>Random seed <span className="seed-control"><input type="number" min="0" max="4294967295" step="1" value={layer.seed} onChange={e=>edit('seed',Math.max(0,Math.min(4294967295,Math.trunc(+e.target.value)||0)))}/><button className="secondary compact" aria-label="Seed baru" onClick={()=>edit('seed',crypto.getRandomValues(new Uint32Array(1))[0])}><Shuffle size={16}/></button></span></label>}
  </fieldset>;
}
