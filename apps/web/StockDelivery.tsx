import {useEffect,useState} from 'react';
import type {RenderJob} from '../../packages/rendering/spec';
import type {StockMetadata} from '../../packages/motion-core/stock';
import {adobeCsv,stockFilename,videoChecks,type QualityReport} from '../../packages/motion-core/stock-export';
import {api} from './RenderStudio';

const reviewItems=['Hak sumber gambar dan aset','Izin lisensi komersial','Merek dagang dan hak cipta','Konten cukup berbeda','Ketentuan pengiriman','Banding, kompresi dan komposisi diperiksa pada ukuran asli'];
export function StockDelivery({metadata,onTrack}:{metadata:StockMetadata;onTrack:(job:RenderJob,passed:boolean)=>void}) {
  const [jobs,setJobs]=useState<RenderJob[]>([]);
  const [jobId,setJobId]=useState('');
  const [comparison,setComparison]=useState('');
  const [filename,setFilename]=useState('motion.mp4');
  const [category,setCategory]=useState('');
  const [report,setReport]=useState<QualityReport|null>(null);
  const [difference,setDifference]=useState<number|null>(null);
  const [ai,setAi]=useState('');
  const [review,setReview]=useState<string[]>([]);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  const job=jobs.find(item=>item.id===jobId);
  const checks=job?.metadata?videoChecks(job.metadata):[];
  const completedReview=reviewItems.every(item=>review.includes(item))&&!!ai;
  const refresh=()=>api<RenderJob[]>('/jobs').then(items=>setJobs(items.filter(item=>item.status==='completed'&&item.metadata))).catch(()=>setMessage('Daftar render lokal tidak dapat dimuat.'));
  useEffect(()=>{void refresh();},[]);
  const downloadCsv=()=>{
    try{
      const url=URL.createObjectURL(new Blob([adobeCsv(filename,metadata,category)],{type:'text/csv;charset=utf-8'}));
      const link=document.createElement('a');link.href=url;link.download='vectoria-adobe-stock.csv';link.click();
      setTimeout(()=>URL.revokeObjectURL(url),1000);
      setMessage('CSV siap diunduh.');
    }catch(error){setMessage((error as Error).message);}
  };
  const inspect=async()=>{
    setBusy(true);setMessage('');
    try{setReport(await api<QualityReport>('/jobs/'+jobId+'/quality',{method:'POST'}));}
    catch(error){setMessage((error as Error).message);}
    finally{setBusy(false);}
  };
  const compare=async()=>{
    setBusy(true);setMessage('');
    try{
      const result=await api<{difference:number}>('/quality/compare',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({ids:[jobId,comparison]})});
      setDifference(result.difference);
    }catch(error){setMessage((error as Error).message);}
    finally{setBusy(false);}
  };
  const track=()=>{
    if(!job)return;
    let metadataValid=true;
    try{adobeCsv(filename,metadata,category);}catch{metadataValid=false;}
    onTrack({...job,name:filename},!!report&&checks.length>0&&checks.every(check=>check.pass)&&completedReview&&metadataValid);
  };
  return <section className="properties batch-controls">
    <h2>Persiapan unggah Adobe Stock</h2>
    <label>Video hasil render<select disabled={busy} value={jobId} onChange={event=>{
      const next=jobs.find(item=>item.id===event.target.value);
      setJobId(event.target.value);setReport(null);setComparison('');setDifference(null);setReview([]);setAi('');
      if(next)setFilename(stockFilename(next.name,next.settings.format));
    }}><option value="">Pilih video yang sudah dirender</option>{jobs.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
    <button className="secondary compact" onClick={()=>void refresh()}>Muat ulang hasil render</button>
    <label>Nama file untuk unggahan<input value={filename} maxLength={30} onChange={event=>setFilename(event.target.value)}/></label>
    <label>Nomor kategori Adobe (opsional)<input inputMode="numeric" maxLength={2} value={category} onChange={event=>setCategory(event.target.value)}/></label>
    <button className="secondary compact" onClick={()=>setCategory('8')}>Gunakan kategori Graphic resources (8)</button>
    <div className="actions">
      <button className="secondary compact" onClick={downloadCsv}>Ekspor CSV Adobe Stock</button>
      <button className="secondary compact" onClick={()=>void navigator.clipboard.writeText([metadata.title,metadata.description,metadata.keywords.join(', ')].join('\n')).then(()=>setMessage('Metadata disalin.')).catch(()=>setMessage('Clipboard tidak tersedia.'))}>Salin metadata</button>
      {job?.downloadUrl&&<a className="secondary compact" href={job.downloadUrl+'?stockName='+encodeURIComponent(filename)}>Unduh video</a>}
    </div>
    {checks.map(check=><p key={check.label}>{check.pass?'Lulus':'Perlu perbaikan'} · {check.label}</p>)}
    <button className="secondary" disabled={!job||busy} onClick={()=>void inspect()}>Analisis file video</button>
    {report&&<div className="stock-checks"><p>{report.sampleCount} sampel · {report.blank} frame hampir seragam · perubahan luminans maksimum {(report.flicker*100).toFixed(1)}% · piksel mendekati hitam/putih {(report.clipping*100).toFixed(1)}%</p><p>Transisi loop {report.loopPass?'terlihat konsisten':'perlu ditinjau'} · perubahan {(report.loopBoundary*100).toFixed(2)}%</p><small>Periksa frame seragam, flicker, kompresi dan warna pada video asli.</small></div>}
    <label>Bandingkan dengan video lain<select disabled={!job||busy} value={comparison} onChange={event=>{setComparison(event.target.value);setDifference(null);}}><option value="">Pilih pembanding</option>{jobs.filter(item=>item.id!==jobId).map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
    <button className="secondary compact" disabled={!job||!comparison||busy} onClick={()=>void compare()}>Periksa kemiripan video</button>
    {difference!==null&&<p>Perbedaan tiga sampel {(difference*100).toFixed(2)}% · {difference<.025?'Tinjau kemungkinan duplikat':'Sampel tampak berbeda'}</p>}
    <label>Penggunaan AI generatif<select value={ai} onChange={event=>setAi(event.target.value)}><option value="">Belum diperiksa</option><option value="no">Tidak digunakan</option><option value="yes">Digunakan dan akan diberi label di portal</option></select></label>
    {reviewItems.map(item=><label className="check-label" key={item}><input type="checkbox" checked={review.includes(item)} onChange={()=>setReview(current=>current.includes(item)?current.filter(value=>value!==item):[...current,item])}/>{item}</label>)}
    <button className="primary" disabled={!job||busy} onClick={track}>Lacak video render</button>
    <small>Status lolos QC memerlukan pemeriksaan teknis dan konfirmasi checklist. Status pengiriman dicatat manual.</small>
    {message&&<p role="status">{message}</p>}
  </section>;
}
