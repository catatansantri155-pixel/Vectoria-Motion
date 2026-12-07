import {Download,Save,Pause,Play,RotateCcw,SkipBack,SkipForward,Image,Shuffle} from 'lucide-react';
import {changeKind,frameCount,frameIndex,frameTime,nextFrame,frameRates,kinds,templateNames,viewportPresets,type Scene,type FrameRate,type Easing} from '../../packages/motion-core';
import {Preview} from './Preview';
import {GeneratorControls} from './GeneratorControls';
interface Props {scene:Scene;time:number;playing:boolean;setPlaying:(value:boolean)=>void;seek:(time:number)=>void;change:(next:Scene)=>void;onSave:()=>void;onDownload:()=>void;onFrame:()=>void;notice:string;}
export function Editor({scene,time,playing,setPlaying,seek,change,onSave,onDownload,onFrame,notice}:Props){
  const index=frameIndex(scene,time),count=frameCount(scene);
  const update=<K extends keyof Scene>(key:K,value:Scene[K])=>change({...scene,[key]:value});
  const seekFrame=(i:number)=>{setPlaying(false);seek(frameTime(scene,i));};
  const fps=(value:FrameRate)=>change({...scene,fps:value,duration:Math.round(scene.duration*value)/value});
  return <>
    <div className="row-heading editor-heading"><div><span className="eyebrow">MOTION EDITOR · V3</span><h1>{scene.name||'Motion tanpa judul'}</h1></div><div className="actions"><button className="secondary" onClick={onFrame}><Image size={16}/> Frame SVG</button><button className="secondary" onClick={onDownload}><Download size={16}/> Scene JSON</button><button className="primary" onClick={onSave}><Save size={16}/> Simpan</button></div></div>
    {notice&&<p role="status" className="notice">{notice}</p>}
    <div className="editor-grid"><div className="editor-canvas">
      <div className="canvas-meta"><span>PREVIEW · {scene.width} × {scene.height}</span><span>{scene.fps} FPS</span></div>
      <div className="canvas-fit"><Preview scene={scene} time={time}/></div>
      <div className="timeline"><button className="icon" aria-label={playing?'Jeda':'Putar'} onClick={()=>setPlaying(!playing)}>{playing?<Pause/>:<Play/>}</button><button className="icon" aria-label="Ulang dari awal" onClick={()=>seekFrame(0)}><RotateCcw size={18}/></button><button className="icon" aria-label="Frame sebelumnya" onClick={()=>seekFrame(nextFrame(scene,index,-1))}><SkipBack size={18}/></button><button className="icon" aria-label="Frame berikutnya" onClick={()=>seekFrame(nextFrame(scene,index,1))}><SkipForward size={18}/></button><input aria-label="Timeline frame" type="range" min="0" max={count-1} step="1" value={index} onChange={e=>seekFrame(+e.target.value)}/></div>
      <div className="timeline-meta"><span>{time.toFixed(3)} / {scene.duration.toFixed(2)} s</span><span>Frame {index+1} / {count}</span><label>Ke frame <input aria-label="Nomor frame" type="number" min={1} max={count} value={index+1} onChange={e=>seekFrame(+e.target.value-1)}/></label></div>
    </div><div className="properties"><h3>Properti motion</h3>
      <label>Nama proyek<input maxLength={120} value={scene.name} onChange={e=>update('name',e.target.value)}/></label>
      <label>Template<select value={scene.kind} onChange={e=>change(changeKind(scene,e.target.value as Scene['kind']))}>{kinds.map(k=><option key={k} value={k}>{templateNames[k]}</option>)}</select></label>
      <GeneratorControls scene={scene} change={change}/>
      <label>Resolusi<select value={scene.width+'x'+scene.height} onChange={e=>{const preset=viewportPresets.find(v=>v.width+'x'+v.height===e.target.value);if(preset)change({...scene,width:preset.width,height:preset.height});}}>{viewportPresets.map(v=><option key={v.width+'x'+v.height} value={v.width+'x'+v.height}>{v.name}</option>)}</select></label>
      <div className="property-row"><label>FPS<select value={scene.fps} onChange={e=>fps(+e.target.value as FrameRate)}>{frameRates.map(f=><option key={f}>{f}</option>)}</select></label><label>Easing<select value={scene.easing} onChange={e=>update('easing',e.target.value as Easing)}><option value="linear">Linear</option><option value="smooth">Smooth</option></select></label></div>
      <div className="property-row"><label>Foreground<input type="color" value={scene.color} onChange={e=>update('color',e.target.value)}/></label><label>Background<input type="color" value={scene.background} onChange={e=>update('background',e.target.value)}/></label></div>
      <label>Durasi · {scene.duration.toFixed(2)} detik<input type="range" min="1" max="60" step="1" value={scene.duration} onChange={e=>{update('duration',+e.target.value);seek(0);}}/></label>
      <label>Intensitas · {scene.intensity}%<input type="range" min="0" max="100" value={scene.intensity} onChange={e=>update('intensity',+e.target.value)}/></label>
      {(scene.kind==='orbit'||scene.kind==='particles')&&<><label>Random seed <span className="seed-control"><input type="number" min="0" max="4294967295" step="1" value={scene.seed} onChange={e=>update('seed',Math.max(0,Math.min(4294967295,Math.trunc(+e.target.value)||0)))}/><button className="secondary compact" aria-label="Seed baru" onClick={()=>update('seed',crypto.getRandomValues(new Uint32Array(1))[0])}><Shuffle size={16}/></button></span></label><small className="muted">Seed mengubah variasi pola secara deterministik.</small></>}
    </div></div>
    <p className="muted">Frame SVG mengikuti resolusi proyek. Ekspor video, AI, dan editor multi-layer masih dalam roadmap.</p>
  </>;
}
