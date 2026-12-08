import {useState} from 'react';
import {ArrowUpRight,Search} from 'lucide-react';
import {categories} from '../../packages/motion-core/generators';
import {createPreset,presetCategory,presets} from '../../packages/motion-core/presets';
import {Preview} from './Preview';
const filters=[...new Set(['All',...presets.filter(p=>p.category).map(presetCategory),...categories])];
const scenes=presets.map(p=>({preset:p,scene:createPreset(p.id,p.id)!}));
export function TemplateGallery({time,onSelect,full=false}:{time:number;onSelect:(id:string)=>void;full?:boolean}){
  const [category,setCategory]=useState<string>('All'),[query,setQuery]=useState(''),[page,setPage]=useState(0);
  const matching=scenes.filter(({preset})=>(category==='All'||presetCategory(preset)===category)&&(preset.name+' '+preset.description+' '+presetCategory(preset)+' '+preset.kind).toLowerCase().includes(query.trim().toLowerCase()));
  const pageSize=8,maxPage=Math.max(0,Math.ceil(matching.length/pageSize)-1),currentPage=Math.min(page,maxPage);
  const visible=matching.slice(currentPage*pageSize,(currentPage+1)*pageSize);
  return <>
    {full&&<><div className="gallery-toolbar"><label className="gallery-search"><Search size={17}/><input aria-label="Cari template" placeholder="Cari motion template..." value={query} onChange={e=>{setQuery(e.target.value);setPage(0);}}/></label><div className="filter-chips">{filters.map(c=><button key={c} className={category===c?'chip selected':'chip'} aria-pressed={category===c} onClick={()=>{setCategory(c);setPage(0);}}>{c==='All'?'Semua':c}</button>)}</div></div><p className="muted">{matching.length} template ditemukan</p></>}
    <div className="template-grid gallery-grid">{visible.map(({preset,scene})=><button className="template" key={preset.id} onClick={()=>onSelect(preset.id)}><Preview scene={scene} time={time}/><div><strong>{preset.name}</strong><ArrowUpRight size={16}/></div><small>{presetCategory(preset)} · {preset.description}</small></button>)}</div>
    {visible.length===0&&<div className="empty"><Search size={30}/><h3>Template tidak ditemukan</h3><p>Coba kata kunci atau kategori lain.</p></div>}
    {full&&matching.length>pageSize&&<div className="gallery-pages"><button className="secondary compact" disabled={currentPage===0} onClick={()=>setPage(currentPage-1)}>Sebelumnya</button><span>{currentPage+1} / {maxPage+1}</span><button className="secondary compact" disabled={currentPage>=maxPage} onClick={()=>setPage(currentPage+1)}>Selanjutnya</button></div>}
  </>;
}
