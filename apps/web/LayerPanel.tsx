import {useState} from 'react';
import {Plus,Eye,EyeOff,Lock,Unlock,Copy,Trash2,ArrowUp,ArrowDown,Layers,Group,Ungroup} from 'lucide-react';
import {kinds,templateNames,type Scene,type Kind} from '../../packages/motion-core';
import {cloneLayer,createLayer,maxLayers,type Layer} from '../../packages/motion-core/layers';
interface Props{scene:Scene;selected:string[];select:(ids:string[])=>void;change:(scene:Scene)=>void}
export function LayerPanel({scene,selected,select,change}:Props){
  const [kind,setKind]=useState<Kind>('wave');
  const update=(layers:Layer[])=>change({...scene,layers});
  const individual=(id:string,patch:Partial<Layer>)=>update(scene.layers.map(l=>l.id===id?{...l,...patch}:l));
  const add=()=>{if(scene.layers.length>=maxLayers)return;const layer=createLayer(kind);update([...scene.layers,layer]);select([layer.id]);};
  const duplicate=()=>{const enabled=scene.layers.filter(l=>selected.includes(l.id)&&!l.locked);if(!enabled.length||scene.layers.length+enabled.length>maxLayers)return;const clones=enabled.map(l=>cloneLayer(l));update([...scene.layers,...clones]);select(clones.map(l=>l.id));};
  const remove=()=>{const remaining=scene.layers.filter(l=>!selected.includes(l.id)||l.locked);update(remaining);select(remaining.length?[remaining[remaining.length-1].id]:[]);};
  const reorder=(id:string,step:number)=>{const index=scene.layers.findIndex(l=>l.id===id),target=index+step;if(index<0||target<0||target>=scene.layers.length||scene.layers[index].locked)return;const layers=[...scene.layers];[layers[index],layers[target]]=[layers[target],layers[index]];update(layers);};
  const pick=(layer:Layer)=>select(layer.groupId?scene.layers.filter(l=>l.groupId===layer.groupId).map(l=>l.id):[layer.id]);
  const toggle=(id:string)=>select(selected.includes(id)?selected.filter(s=>s!==id):[...selected,id]);
  const group=()=>{const id=crypto.randomUUID();update(scene.layers.map(l=>selected.includes(l.id)&&!l.locked?{...l,groupId:id}:l));};
  const ungroup=()=>{const groupIds=new Set(scene.layers.filter(l=>selected.includes(l.id)).map(l=>l.groupId).filter(Boolean));update(scene.layers.map(l=>l.groupId&&groupIds.has(l.groupId)&&!l.locked?{...l,groupId:null}:l));};
  const canEdit=scene.layers.some(l=>selected.includes(l.id)&&!l.locked);
  return <section className="layer-panel"><div className="panel-title"><Layers size={17}/><h3>Layer</h3><small>{scene.layers.length}/{maxLayers}</small></div>
    <div className="layer-add"><select aria-label="Jenis layer baru" value={kind} onChange={e=>setKind(e.target.value as Kind)}>{kinds.map(k=><option key={k} value={k}>{templateNames[k]}</option>)}</select><button className="primary compact" onClick={add} disabled={scene.layers.length>=maxLayers} aria-label="Tambah layer"><Plus size={16}/></button></div>
    <div className="layer-actions"><button className="secondary compact" onClick={duplicate} disabled={!canEdit} aria-label="Duplikat layer"><Copy size={15}/></button><button className="secondary compact" onClick={remove} disabled={!canEdit} aria-label="Hapus layer"><Trash2 size={15}/></button><button className="secondary compact" onClick={group} disabled={scene.layers.filter(l=>selected.includes(l.id)&&!l.locked).length<2} aria-label="Grup layer"><Group size={15}/></button><button className="secondary compact" onClick={ungroup} disabled={!scene.layers.some(l=>selected.includes(l.id)&&l.groupId&&!l.locked)} aria-label="Pisahkan grup"><Ungroup size={15}/></button></div>
    <div className="layer-list">{[...scene.layers].reverse().map(l=><div key={l.id} className={'layer-item '+(selected.includes(l.id)?'chosen':'')}><div className="layer-top"><input type="checkbox" aria-label={'Pilih '+l.name} checked={selected.includes(l.id)} onChange={()=>toggle(l.id)}/><button className="layer-name" onClick={()=>pick(l)}><span className="layer-swatch" style={{background:l.color}}/>{l.name||'Layer tanpa nama'}</button>{l.groupId&&<Group size={13}/>}</div><div className="layer-row"><button className="icon" aria-label={(l.visible?'Sembunyikan ':'Tampilkan ')+l.name} onClick={()=>individual(l.id,{visible:!l.visible})}>{l.visible?<Eye size={15}/>:<EyeOff size={15}/>}</button><button className="icon" aria-label={(l.locked?'Buka kunci ':'Kunci ')+l.name} onClick={()=>individual(l.id,{locked:!l.locked})}>{l.locked?<Lock size={15}/>:<Unlock size={15}/>}</button><button className="icon" aria-label={'Naikkan '+l.name} onClick={()=>reorder(l.id,1)} disabled={l.locked||scene.layers.at(-1)?.id===l.id}><ArrowUp size={14}/></button><button className="icon" aria-label={'Turunkan '+l.name} onClick={()=>reorder(l.id,-1)} disabled={l.locked||scene.layers[0]?.id===l.id}><ArrowDown size={14}/></button></div></div>)}</div>
    {!scene.layers.length&&<p className="muted">Tambahkan generator untuk memulai komposisi.</p>}<small className="muted">Layer paling atas digambar terakhir. Centang beberapa layer untuk tindakan grup.</small>
  </section>;
}
