import {useRef,useState} from 'react';
import {Grid2X2,Scan,Maximize,Minimize,Minus,Plus,Hand,RotateCcw} from 'lucide-react';
import type {Scene} from '../../packages/motion-core';
import {Preview} from './Preview';
export function CanvasViewport({scene,time,select}:{scene:Scene;time:number;select:(id:string)=>void}){
  const [zoom,setZoom]=useState(100),[pan,setPan]=useState({x:0,y:0}),[panning,setPanning]=useState(false),[grid,setGrid]=useState(false),[safe,setSafe]=useState(false),[full,setFull]=useState(false);
  const origin=useRef<{x:number;y:number;panX:number;panY:number}|null>(null),content=useRef<HTMLDivElement>(null);
  const fit=()=>{setZoom(100);setPan({x:0,y:0});};
  return <div className={'canvas-viewport '+(full?'canvas-full':'')}>
    <div className="canvas-toolbar"><button className="icon" aria-label="Zoom keluar" disabled={zoom<=50} onClick={()=>setZoom(z=>Math.max(50,z-25))}><Minus size={16}/></button><span>{Math.round(zoom)}%</span><button className="icon" aria-label="Zoom masuk" disabled={zoom>=400} onClick={()=>setZoom(z=>Math.min(400,z+25))}><Plus size={16}/></button><button className="icon" aria-label="Fit canvas" onClick={fit}><RotateCcw size={16}/></button><button className="icon" aria-label="Ukuran aktual" onClick={()=>{const w=content.current?.clientWidth;if(w){setZoom(scene.width/w*100);setPan({x:0,y:0});setPanning(true);}}}>1:1</button><button className={'icon '+(panning?'tool-active':'')} aria-label="Pan canvas" aria-pressed={panning} onClick={()=>setPanning(v=>!v)}><Hand size={16}/></button><button className={'icon '+(grid?'tool-active':'')} aria-label="Grid canvas" aria-pressed={grid} onClick={()=>setGrid(v=>!v)}><Grid2X2 size={16}/></button><button className={'icon '+(safe?'tool-active':'')} aria-label="Safe area" aria-pressed={safe} onClick={()=>setSafe(v=>!v)}><Scan size={16}/></button><button className="icon" aria-label={full?'Tutup layar penuh':'Layar penuh'} onClick={()=>setFull(v=>!v)}>{full?<Minimize size={16}/>:<Maximize size={16}/>}</button></div>
    <div className={'canvas-fit v4-canvas-fit '+(panning?'pan-mode':'')} onPointerDown={e=>{if(!panning)return;origin.current={x:e.clientX,y:e.clientY,panX:pan.x,panY:pan.y};e.currentTarget.setPointerCapture(e.pointerId);}} onPointerMove={e=>{const o=origin.current;if(o)setPan({x:o.panX+e.clientX-o.x,y:o.panY+e.clientY-o.y});}} onPointerUp={()=>origin.current=null} onPointerCancel={()=>origin.current=null}>
      <div ref={content} className="canvas-content" style={{transform:`translate(${pan.x}px,${pan.y}px) scale(${zoom/100})`,aspectRatio:scene.width+'/'+scene.height,width:`min(100%, ${scene.width/scene.height*(full?76:48)}vh)`}}>
        <Preview scene={scene} time={time} onLayerSelect={panning?undefined:select}/>
        {grid&&<div className="canvas-grid-guide"/>}{safe&&<div className="canvas-safe-guide"/>}
      </div>
    </div>
  </div>;
}
