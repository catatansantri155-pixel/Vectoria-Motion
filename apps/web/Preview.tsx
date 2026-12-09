import {useCallback,useEffect,useId,useRef,useState} from 'react';
import {frameCount,frameIndex,frameTime,type Scene} from '../../packages/motion-core';
import {fillReference,renderFrame} from '../../packages/motion-core/render';
import {gradientVector} from '../../packages/motion-core/primitives';
export function useClock(playing:boolean,scene:Scene){
  const [index,setIndex]=useState(0);
  const ref=useRef(0),anchor=useRef({frame:0,time:0});
  const count=frameCount(scene);
  const seek=useCallback((time:number)=>{
    const i=frameIndex(scene,time);
    ref.current=i;anchor.current={frame:i,time:performance.now()};setIndex(i);
  },[scene]);
  useEffect(()=>{
    ref.current=Math.min(count-1,ref.current);
    setIndex(ref.current);
    if(!playing)return;
    anchor.current={frame:ref.current,time:performance.now()};
    let raf=0;
    const tick=(now:number)=>{
      const next=(anchor.current.frame+Math.floor(Math.max(0,now-anchor.current.time)*scene.fps/1000))%count;
      if(next!==ref.current){ref.current=next;setIndex(next);}
      raf=requestAnimationFrame(tick);
    };
    raf=requestAnimationFrame(tick);
    return()=>cancelAnimationFrame(raf);
  },[playing,count,scene.fps]);
  return [frameTime(scene,index),seek] as const;
}
export function Preview({scene,time,onLayerSelect}: {scene:Scene;time:number;onLayerSelect?:(id:string)=>void}) {
  const id=useId()+'-';const f=renderFrame(time,scene);
  return <svg viewBox={`0 0 ${f.width} ${f.height}`} role="img" aria-label={scene.name+' preview'} className="motion-preview" preserveAspectRatio="xMidYMid meet" style={{isolation:'isolate'}}>
    <defs>{f.gradients.map(g=>{
      const stops=g.stops.map((s,i)=><stop key={i} offset={s.offset} stopColor={s.color} stopOpacity={s.opacity}/>);
      return g.type==='radial'?<radialGradient key={g.id} id={id+g.id}>{stops}</radialGradient>:<linearGradient key={g.id} id={id+g.id} {...gradientVector(g.angle??0)}>{stops}</linearGradient>;
    })}</defs>
    <rect width={f.width} height={f.height} fill={f.background}/>
    {f.groups.map(g=><g key={g.id} data-layer-id={g.id} transform={g.transform} opacity={g.opacity} onClick={onLayerSelect?()=>onLayerSelect(g.id):undefined} style={{mixBlendMode:g.blend as React.CSSProperties['mixBlendMode'],cursor:onLayerSelect?'pointer':undefined}}>{g.primitives.map((v,i)=>{
      const props={fill:fillReference(v.fill,id),opacity:v.opacity,stroke:v.stroke,strokeWidth:v.strokeWidth};
      switch(v.type){
        case 'circle':return <circle key={i} {...props} cx={v.cx} cy={v.cy} r={v.r}/>;
        case 'ellipse':return <ellipse key={i} {...props} cx={v.cx} cy={v.cy} rx={v.rx} ry={v.ry}/>;
        case 'rect':return <rect key={i} {...props} x={v.x} y={v.y} width={v.width} height={v.height} rx={v.rx} transform={v.rotation===undefined?undefined:`rotate(${v.rotation} ${v.x+v.width/2} ${v.y+v.height/2})`}/>;
        case 'image':return <image key={i} href={v.src} x={v.x} y={v.y} width={v.width} height={v.height} opacity={v.opacity}/>;
        case 'path':return <path key={i} {...props} d={v.d} transform={v.transform} pathLength={v.draw===undefined?undefined:1} strokeDasharray={v.draw===undefined?undefined:1} strokeDashoffset={v.draw===undefined?undefined:1-v.draw}/>;
      }
    })}</g>)}
  </svg>;
}
