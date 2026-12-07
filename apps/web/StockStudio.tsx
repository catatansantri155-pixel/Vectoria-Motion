import {useState} from 'react';
import {BadgeCheck,ClipboardList,Download,Plus,Tags,Trash2,Upload} from 'lucide-react';
import type {Scene} from '../../packages/motion-core';
import {generateMetadata,qualityCheck,suggestKeywords,stockCategories,validateMetadata,assetFormats,assetStatuses,assetTransitions,assetStats,createAsset,addAsset,removeAsset,transitionAsset,filterAssets,readAssets,saveAssets,readMetadata,saveMetadata,serializeAssets,parseAssets,type AssetFormat,type AssetStatus,type StockMetadata} from '../../packages/motion-core/stock';
import {Preview,useClock} from './Preview';
const statusLabels:Record<AssetStatus,string>={draft:'Draft','rendered':'Sudah render','qc-passed':'Lolos QC',submitted:'Terkirim',approved:'Disetujui',rejected:'Ditolak'};
export function StockStudio({scene,projects}:{scene:Scene;projects:Scene[]}){
 const options=[scene,...projects.filter(p=>p.id!==scene.id)];
 const [source,setSource]=useState(scene);
 const [savedMeta]=useState(()=>readMetadata(localStorage));
 const [meta,setMeta]=useState<StockMetadata>(()=>savedMeta.find(m=>m.projectId===scene.id)??generateMetadata(scene,'meta-'+scene.id));
 const [keywordText,setKeywordText]=useState(meta.keywords.join(', '));
 const [assets,setAssets]=useState(()=>readAssets(localStorage));
 const [filter,setFilter]=useState<AssetStatus|'all'>('all');
 const [format,setFormat]=useState<AssetFormat>('mp4');
 const [notice,setNotice]=useState('');
 const [time]=useClock(true,source);
 const issues=validateMetadata(meta),errors=issues.filter(i=>i.severity==='error');
 const suggestions=suggestKeywords(source).filter(k=>!meta.keywords.includes(k));
 const report=qualityCheck({scene:source,metadata:meta});
 const stats=assetStats(assets),visible=filterAssets(assets,filter);
 const persistAssets=(next:typeof assets)=>{setAssets(next);try{saveAssets(localStorage,next);}catch{setNotice('Katalog aset gagal disimpan.');}};
 const applyMeta=(next:StockMetadata)=>{setMeta(next);try{saveMetadata(localStorage,[next,...readMetadata(localStorage).filter(m=>m.projectId!==next.projectId)]);}catch{/* penyimpanan penuh */}};
 const pickSource=(s:Scene)=>{setSource(s);const existing=readMetadata(localStorage).find(m=>m.projectId===s.id)??generateMetadata(s,'meta-'+s.id);setMeta(existing);setKeywordText(existing.keywords.join(', '));};
 const commitKeywords=(text:string)=>{setKeywordText(text);applyMeta({...meta,keywords:[...new Set(text.split(',').map(k=>k.trim().toLowerCase()).filter(Boolean))]});};
 const track=()=>{try{const asset=createAsset({fileName:(source.name.replace(/[^a-z0-9-]+/gi,'-').toLowerCase()||'motion')+'.'+format,projectId:source.id,format,width:source.width,height:source.height,metadataId:meta.id});persistAssets(addAsset(assets,asset));setNotice('Aset ditambahkan ke tracker sebagai draft.');}catch(e){setNotice(String(e));}};
 const exportJson=()=>{const url=URL.createObjectURL(new Blob([serializeAssets(assets)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='vectoria-stock-assets.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
 const importJson=async(file?:File)=>{if(!file)return;try{persistAssets(parseAssets(await file.text()));setNotice('Katalog aset berhasil diimpor.');}catch(e){setNotice(e instanceof Error?e.message:'Impor gagal.');}};
 return <><div className="dash-title"><div><span className="eyebrow">V9 · STOCK CREATOR STUDIO</span><h1>Stock Creator Studio</h1><p>Siapkan metadata, periksa kualitas, dan lacak aset stok dari satu tempat.</p></div></div>
 {notice&&<p role="status" className="notice">{notice}</p>}
 <div className="render-layout"><section className="properties"><h3>Metadata aset</h3>
 <label>Proyek<select value={source.id} onChange={e=>{const s=options.find(p=>p.id===e.target.value);if(s)pickSource(s);}}>{options.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
 <div className="actions"><button className="secondary compact" onClick={()=>{const next=generateMetadata(source,meta.id);applyMeta(next);setKeywordText(next.keywords.join(', '));}}><Tags size={15}/> Buat ulang saran</button><span className="pill">{meta.status==='ready'?'Siap submit':'Draft'}</span></div>
 <label>Judul<input value={meta.title} maxLength={220} onChange={e=>applyMeta({...meta,title:e.target.value})}/></label>
 <label>Deskripsi<textarea rows={4} value={meta.description} maxLength={1100} onChange={e=>applyMeta({...meta,description:e.target.value})}/></label>
 <label>Kategori<select value={meta.category} onChange={e=>applyMeta({...meta,category:e.target.value as StockMetadata['category']})}><option value="">— Pilih kategori —</option>{stockCategories.map(c=><option key={c}>{c}</option>)}</select></label>
 <label>Keyword (pisahkan koma, maks 49)<textarea rows={3} value={keywordText} onChange={e=>commitKeywords(e.target.value)}/></label>
 <div><small>Saran keyword — klik untuk menambah:</small><div className="swatches">{suggestions.slice(0,18).map(k=><button key={k} className="chip" onClick={()=>commitKeywords([...meta.keywords,k].join(', '))}>{k}</button>)}</div></div>
 <label>Releases (satu nama dokumen per baris)<textarea rows={2} value={meta.releases.join('\n')} onChange={e=>applyMeta({...meta,releases:e.target.value.split('\n').map(r=>r.trim()).filter(Boolean)})} placeholder="model-release-nama.pdf"/></label>
 {issues.length?<div className="stock-checks"><h3>Validasi metadata</h3>{issues.map((i,x)=><div key={x}><BadgeCheck size={15} className={i.severity==='error'?'not-pass':''}/><span><strong>{i.field}</strong> — {i.message}</span></div>)}</div>:<p className="verified"><BadgeCheck size={16}/> Metadata lolos validasi.</p>}
 <button className="primary" disabled={errors.length>0} onClick={()=>applyMeta({...meta,status:errors.length?'draft':'ready'})}>Tandai siap submit</button>
 </section>
 <section className="render-right"><div className="render-preview-card"><Preview scene={source} time={time}/><p>{source.name} · {source.width}×{source.height} · {source.duration} detik · {source.fps} fps</p><small>Preview mengikuti proyek yang dipilih.</small></div>
 <div className="stock-checks"><div className="panel-title"><ClipboardList size={16}/><h3>Quality check — Skor {report.score} ({report.grade})</h3></div>
 {report.checks.map(c=><div key={c.name}><BadgeCheck size={15} className={c.status==='pass'?'':'not-pass'}/><span><strong>{c.name}:</strong> {c.detail}</span></div>)}
 <small>{report.passed?'Tidak ada kegagalan QC. Peringatan tetap layak ditinjau sebelum submit.':'Ada pemeriksaan yang gagal; perbaiki sebelum submit ke marketplace stok.'} Skor adalah heuristik lokal, bukan penilaian kurator Adobe Stock.</small>
 <div className="property-row"><label>Format aset<select value={format} onChange={e=>setFormat(e.target.value as AssetFormat)}>{assetFormats.map(f=><option key={f}>{f}</option>)}</select></label></div>
 <button className="primary" onClick={track}><Plus size={16}/> Lacak aset ini</button>
 </div></section></div>
 <div className="row-heading render-queue-heading"><h2>Asset tracker</h2><div className="actions"><label className="secondary compact"><Upload size={14}/> Impor<input hidden type="file" accept=".json,application/json" onChange={e=>void importJson(e.target.files?.[0])}/></label><button className="secondary compact" onClick={exportJson}><Download size={14}/> Ekspor JSON</button></div></div>
 <div className="stats"><div><ClipboardList/><span><strong>{stats.total}</strong> Total aset terlacak</span></div><div><BadgeCheck/><span><strong>{stats.approved}</strong> Disetujui marketplace</span></div><div><Tags/><span><strong>{stats.inReview}</strong> Menunggu peninjauan (submitted)</span></div></div>
 <label>Filter status<select value={filter} onChange={e=>setFilter(e.target.value as typeof filter)}><option value="all">Semua status</option>{assetStatuses.map(s=><option key={s} value={s}>{statusLabels[s]}</option>)}</select></label>
 {visible.length===0?<div className="empty"><ClipboardList size={30}/>Belum ada aset pada filter ini.</div>:<div className="render-jobs">{visible.map(a=><article className="render-job" key={a.id}><div className="job-heading"><strong>{a.fileName}</strong><span className={'job-status '+(a.status==='approved'?'completed':a.status==='rejected'?'failed':'')}>{statusLabels[a.status]}</span></div><p>{a.format.toUpperCase()} · {a.width}×{a.height} · proyek {options.find(p=>p.id===a.projectId)?.name??a.projectId}</p><small className="muted">Diperbarui {new Date(a.updatedAt).toLocaleString('id-ID')}</small><label>Ubah status<select value={a.status} onChange={e=>{try{persistAssets(transitionAsset(assets,a.id,e.target.value as AssetStatus));}catch(err){setNotice(String(err));}}}><option value={a.status}>{statusLabels[a.status]} (sekarang)</option>{assetTransitions[a.status].map(s=><option key={s} value={s}>{statusLabels[s]}</option>)}</select></label><div className="actions"><button className="secondary compact" onClick={()=>persistAssets(removeAsset(assets,a.id))}><Trash2 size={14}/> Hapus</button></div></article>)}</div>}
 <p className="muted">Tracker bersifat lokal di perangkat ini. Status mengikuti alur draft → rendered → qc-passed → submitted → approved/rejected; transisi di luar alur ditolak. Tidak ada pengiriman otomatis ke Adobe Stock.</p></>;
}
