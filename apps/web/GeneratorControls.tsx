import {RotateCcw,SlidersHorizontal} from 'lucide-react';
import {defaultParams,fieldsFor,generatorRegistry,type ParamValue} from '../../packages/motion-core/generators';
import type {Layer} from '../../packages/motion-core/layers';
export function GeneratorControls({scene,change}:{scene:Layer;change:(scene:Layer)=>void}){
  const spec=generatorRegistry[scene.kind];
  const update=(key:string,value:ParamValue)=>change({...scene,params:{...scene.params,[key]:value}});
  return <div className="generator-controls">
    <div className="generator-heading"><span><SlidersHorizontal size={17}/> {spec.name}</span><button className="secondary compact" onClick={()=>change({...scene,params:defaultParams(scene.kind)})}><RotateCcw size={14}/> Reset</button></div>
    <p>{spec.description}</p>
    {Object.entries(fieldsFor(scene.kind)).filter(([key])=>!(scene.kind==='pattern'&&scene.params.mode==='dots'&&key==='thickness')).map(([key,field])=>{
      const value=scene.params[key];
      return <label key={key}>{field.label}{field.type==='range'&&<span className="param-value">{value}{field.unit??''}</span>}
      {field.type==='range'?<input aria-label={field.label} type="range" min={field.min} max={field.max} step={field.step} value={value} onChange={e=>update(key,+e.target.value)}/>:field.type==='select'?<select aria-label={field.label} value={value} onChange={e=>update(key,e.target.value)}>{field.options.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select>:<input aria-label={field.label} type="color" value={value} onChange={e=>update(key,e.target.value)}/>}</label>;
    })}
    <small className="muted">Jumlah siklus berupa bilangan bulat agar awal dan akhir loop tetap sinkron.</small>
  </div>;
}
