import {useState} from 'react';
import {Download,Save,Pause,Play,RotateCcw,SkipBack,SkipForward,Image,Undo2,Redo2,Film} from 'lucide-react';
import {frameCount,frameIndex,frameTime,nextFrame,frameRates,viewportPresets,retimeScene,sourceFrameAt,type Scene,type FrameRate} from '../../packages/motion-core';
import type {Layer} from '../../packages/motion-core/layers';
import {LayerPanel} from './LayerPanel';
import {LayerProperties} from './LayerProperties';
import {KeyframePanel} from './KeyframePanel';
import {CanvasViewport} from './CanvasViewport';
interface Props {scene:Scene;time:number;playing:boolean;setPlaying:(value:boolean)=>void;seek:(time:number)=>void;change:(next:Scene)=>void;onSave:()=>void;onDownload:()=>void;onFrame:()=>void;onRender?:()=>void;onLoop?:()=>void;notice:string;undo?:()=>void;redo?:()=>void;canUndo?:boolean;canRedo?:boolean;autosaveStatus?:string;}
export function Editor({scene,time,playing,setPlaying,seek,change,onSave,onDownload,onFrame,onRender,onLoop,notice,undo,redo,canUndo,canRedo,autosaveStatus}:Props){
  const [selection,setSelection]=useState<string[]>(()=>scene.layers.length?[scene.layers[0].id]:[]);
  const index=frameIndex(scene,time),count=frameCount(scene),sourceIndex=Math.min(count-1,Math.max(0,Math.round(sourceFrameAt(scene,time))));
  const selected=selection.filter(id=>scene.layers.some(l=>l.id===id));
  const layer=scene.layers.find(l=>l.id===selected.at(-1));
  const update=<K extends keyof Scene>(key:K,value:Scene[K])=>change({...scene,[key]:value});
  const changeLayer=(l:Layer)=>{setPlaying(false);change({...scene,layers:scene.layers.map(old=>old.id===l.id&&!old.locked?l:old)});};
  const seekFrame=(i:number)=>{setPlaying(false);seek(frameTime(scene,i));};
  const fps=(value:FrameRate)=>change(retimeScene(scene,scene.duration,value));
  const pick=(id:string)=>{const l=scene.layers.find(l=>l.id===id);if(l)setSelection(l.groupId?scene.layers.filter(x=>x.groupId===l.groupId).map(x=>x.id):[id]);};
  return <>
    <div className="row-heading editor-heading"><div><h1>{scene.name||'Motion tanpa judul'}</h1><small className="autosave-label">{autosaveStatus??'Penyimpanan lokal'}</small></div><div className="actions"><button className="secondary" disabled={!canUndo} aria-label="Undo" onClick={undo}><Undo2 size={16}/></button><button className="secondary" disabled={!canRedo} aria-label="Redo" onClick={redo}><Redo2 size={16}/></button>{onRender&&<button className="primary" onClick={onRender}><Film size={16}/> Render video</button>}<button className="secondary" onClick={onSave}><Save size={16}/> Simpan</button></div></div>
    <details className="studio-options editor-options"><summary>Alat editor</summary><div className="actions">
      <button className="secondary compact" onClick={onFrame}><Image size={16}/> Frame SVG</button>
      <button className="secondary compact" onClick={onDownload}><Download size={16}/> Scene JSON</button>
      {onLoop&&<button className="secondary compact" onClick={onLoop}>Periksa loop</button>}
    </div></details>
    {notice&&<p role="status" className="notice">{notice}</p>}
    <div className="editor-layout"><LayerPanel scene={scene} selected={selected} select={setSelection} change={change}/>
      <div className="editor-center"><div className="editor-canvas"><div className="canvas-meta"><span>PREVIEW · {scene.width} × {scene.height}</span><span>{scene.fps} FPS</span></div>
        <CanvasViewport scene={scene} time={time} select={pick}/>
        <div className="timeline"><button className="icon" aria-label={playing?'Jeda':'Putar'} onClick={()=>setPlaying(!playing)}>{playing?<Pause/>:<Play/>}</button><button className="icon" aria-label="Ulang dari awal" onClick={()=>seekFrame(0)}><RotateCcw size={18}/></button><button className="icon" aria-label="Frame sebelumnya" onClick={()=>seekFrame(nextFrame(scene,index,-1))}><SkipBack size={18}/></button><button className="icon" aria-label="Frame berikutnya" onClick={()=>seekFrame(nextFrame(scene,index,1))}><SkipForward size={18}/></button><input aria-label="Timeline frame" type="range" min="0" max={count-1} step="1" value={index} onChange={e=>seekFrame(+e.target.value)}/></div>
        <div className="timeline-meta"><span>{time.toFixed(3)} / {scene.duration.toFixed(2)} s</span><span>Frame {index+1} / {count}</span><label>Ke frame <input aria-label="Nomor frame" type="number" min={1} max={count} value={index+1} onChange={e=>seekFrame(+e.target.value-1)}/></label></div></div>
        <KeyframePanel layer={layer} index={sourceIndex} count={count} onSeek={i=>seekFrame(scene.loopMode==='pingpong'?Math.round(i/(count-1)*count/2):i)} change={changeLayer}/>
      </div>
      <div className="properties v4-properties"><h3>Komposisi</h3>{scene.loopMode==='pingpong'&&<small>Ping-pong: keyframe mengikuti frame sumber, timeline mengikuti output.</small>}
        <label>Nama proyek<input maxLength={120} value={scene.name} onChange={e=>update('name',e.target.value)}/></label>
        <label>Resolusi<select value={scene.width+'x'+scene.height} onChange={e=>{const p=viewportPresets.find(v=>v.width+'x'+v.height===e.target.value);if(p)change({...scene,width:p.width,height:p.height});}}>{!viewportPresets.some(v=>v.width===scene.width&&v.height===scene.height)&&<option value={scene.width+'x'+scene.height}>Custom · {scene.width}×{scene.height}</option>}{viewportPresets.map(v=><option key={v.width+'x'+v.height} value={v.width+'x'+v.height}>{v.name}</option>)}</select></label>
        <div className="property-row"><label>FPS<select value={scene.fps} onChange={e=>fps(+e.target.value as FrameRate)}>{frameRates.map(f=><option key={f}>{f}</option>)}</select></label><label>Background<input type="color" value={scene.background} onChange={e=>update('background',e.target.value)}/></label></div>
        <label>Durasi · {scene.duration.toFixed(2)} detik<input type="range" min="1" max="60" step="1" value={scene.duration} onChange={e=>{change(retimeScene(scene,+e.target.value,scene.fps));seekFrame(0);}}/></label>
        {layer?<LayerProperties key={layer.id} layer={layer} frame={sourceIndex} frameCount={count} change={changeLayer}/>:<p className="muted">Pilih atau tambahkan layer.</p>}
      </div>
    </div>
  </>;
}
