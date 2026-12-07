import {useEffect,useId,useState} from 'react';
import {frame,phase,type Scene} from '../../packages/motion-core';
export function useClock(playing: boolean,duration:number) {
  const [time,setTime]=useState(0);
  useEffect(()=>{if(!playing)return; let raf=0;let last=performance.now();const tick=(now:number)=>{const delta=(now-last)/1000;last=now;setTime(t=>(t+delta)%duration);raf=requestAnimationFrame(tick);};raf=requestAnimationFrame(tick);return()=>cancelAnimationFrame(raf);},[playing,duration]);
  return [time,setTime] as const;
}
export function Preview({scene,time}: {scene:Scene;time:number}) {
  const id=useId();const p=phase(time,scene.duration);const points=frame(scene,time);const angle=p*360;const color=scene.color;
  return <svg viewBox="0 0 300 168.75" role="img" aria-label={scene.name+' preview'} className="motion-preview">
    <defs><radialGradient id={id}><stop stopColor={color}/><stop offset="1" stopColor={scene.background} stopOpacity="0"/></radialGradient></defs>
    <rect width="300" height="169" fill={scene.background}/>
    {scene.kind==='gradient'&&<><ellipse cx={150+Math.sin(p*2*Math.PI)*85} cy="70" rx="130" ry="88" fill={'url(#'+id+')'}/><ellipse cx={150-Math.sin(p*2*Math.PI)*85} cy="110" rx="110" ry="60" fill="#6366f1" opacity=".28"/></>}
    {scene.kind==='orbit'&&points.map((v,i)=><circle key={i} cx={v.x*3} cy={v.y*1.6875} r={(2+i*.18)*v.scale} fill={color} opacity={.25+i*.03}/>)}
    {scene.kind==='particles'&&points.map((v,i)=><circle key={i} cx={v.x*3} cy={v.y*1.6875} r={1+v.scale*3} fill={color} opacity={.4+v.scale*.5}/>)}
    {scene.kind==='wave'&&Array.from({length:10},(_,i)=><path key={i} d={'M 0 '+(30+i*11)+' Q 75 '+(30+i*11+Math.sin((p+i*.07)*Math.PI*2)*50)+' 150 '+(30+i*11)+' T 300 '+(30+i*11)} fill="none" stroke={color} opacity={.25+i*.06} strokeWidth="2"/>)}
    {scene.kind==='geometry'&&Array.from({length:9},(_,i)=><rect key={i} x={150-(12+i*6)} y={84-(12+i*6)} width={24+i*12} height={24+i*12} rx="4" fill="none" stroke={color} opacity={.3+i*.07} transform={'rotate('+(angle+i*13)+' 150 84)'}/>)}
    {scene.kind==='rings'&&Array.from({length:7},(_,i)=>{const r=((p+i/7)%1);return <circle key={i} cx="150" cy="84" r={r*100} fill="none" stroke={color} opacity={1-r} strokeWidth="1.5"/>;})}
    <rect width="300" height="169" fill={scene.background} opacity={(100-scene.intensity)/200}/>
  </svg>;
}
