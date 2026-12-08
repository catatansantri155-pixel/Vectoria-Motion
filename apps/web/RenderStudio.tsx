import {useEffect,useState} from 'react';
import {Film,Download,RefreshCw,CheckCircle2,XCircle,AlertCircle,Clock,ShieldCheck,ChevronRight} from 'lucide-react';
import {frameRates,type Scene,type FrameRate} from '../../packages/motion-core';
import {defaultSettings,formats,renderResolutions,renderScene,stockChecks,stockPreset,totalFrames,validSettings,type Capabilities,type Format,type RenderJob,type RenderSettings,type Quality} from '../../packages/rendering/spec';
import {Preview} from './Preview';
import {BrowserRender} from './BrowserRender';
const labels={queued:'Antrean',preparing:'Persiapan',rendering:'Rendering frame',encoding:'Encoding',validating:'Validasi video',completed:'Selesai',failed:'Gagal',cancelled:'Dibatalkan'};
const formatLabels={mp4:'MP4 · H.264',webm:'WebM · VP9',mov:'MOV · ProRes'};
const terminal=(j:RenderJob)=>['completed','failed','cancelled'].includes(j.status);
class RenderApiMissing extends Error {}
export async function api<T>(path:string,init?:RequestInit):Promise<T>{
  const response=await fetch('/api/render'+path,init);
  const contentType=response.headers.get('content-type')??'';
  if(response.status===404 || (response.ok && contentType.includes('text/html'))){
    throw new RenderApiMissing('Worker render lanjutan belum tersedia di situs ini.');
  }
  let data:unknown;
  try{data=await response.json();}catch{throw new Error('Layanan render tidak merespons dengan benar. Coba lagi.');}
  if(!response.ok)throw new Error((data as {error?:string})?.error??'Request render gagal.');
  return data as T;
}
export function JobCard({job,act,busy}:{job:RenderJob;act:(id:string,action:'cancel'|'retry')=>void;busy:boolean}){
  const meta=job.metadata;
  return <article className="render-job"><div className="job-heading"><span className={'job-status '+job.status}>{labels[job.status]}</span><small>{new Date(job.createdAt).toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'})}</small></div>
    <h3>{job.name}</h3><p>{job.settings.width} × {job.settings.height} · {job.settings.fps} FPS · {formatLabels[job.settings.format]}</p>
    {job.thumbnailUrl&&<img className="job-thumbnail" src={job.thumbnailUrl} alt={'Thumbnail '+job.name}/>}
    {!terminal(job)&&<><progress aria-label={'Progress '+job.name} value={job.progress} max="100"/><div className="job-progress"><span>{job.framesRendered}/{job.totalFrames} frame</span><strong>{job.progress}%</strong></div></>}
    {job.error&&<div className="job-error"><AlertCircle size={16}/><span>{job.error}</span></div>}
    {meta&&<div className="job-meta"><span>Codec <strong>{meta.codec.toUpperCase()}</strong></span><span>Durasi <strong>{meta.duration.toFixed(2)} s</strong></span><span>Frame <strong>{meta.frames}</strong></span><span>Ukuran <strong>{(meta.bytes/1024/1024).toFixed(2)} MB</strong></span><span>Bitrate <strong>{meta.bitrate?(meta.bitrate/1000000).toFixed(2)+' Mbps':'—'}</strong></span><span>Audio <strong>{meta.audioStreams?'Ada':'Tidak ada'}</strong></span></div>}
    {meta&&<p className="verified"><CheckCircle2 size={15}/> Validasi ffprobe lulus</p>}
    {meta&&<p className="muted">Checklist teknis Adobe Stock: {stockChecks(job.settings,meta).filter(c=>c.pass).length}/{stockChecks(job.settings,meta).length} sesuai.</p>}
    <div className="actions">{job.downloadUrl&&<a className="primary compact" href={job.downloadUrl}><Download size={16}/> Unduh video</a>}{!terminal(job)&&<button className="secondary compact" disabled={busy} onClick={()=>act(job.id,'cancel')}>Batalkan</button>}{['failed','cancelled'].includes(job.status)&&<button className="secondary compact" disabled={busy} onClick={()=>act(job.id,'retry')}><RefreshCw size={15}/> Coba ulang</button>}</div>
  </article>;
}
export function RenderStudio({scene,projects}:{scene:Scene;projects:Scene[]}){
  const [source,setSource]=useState(scene),[settings,setSettings]=useState(()=>defaultSettings(scene)),[caps,setCaps]=useState<Capabilities|null>(null),[jobs,setJobs]=useState<RenderJob[]>([]),[error,setError]=useState(''),[busy,setBusy]=useState(false);
  const [useBrowser,setUseBrowser]=useState(false);
  const [custom,setCustom]=useState(()=>!renderResolutions.some(r=>r.width===scene.width&&r.height===scene.height));
  const options=[scene,...projects.filter(p=>p.id!==scene.id)];
  const refresh=async()=>{try{const [c,j]=await Promise.all([api<Capabilities>('/capabilities'),api<RenderJob[]>('/jobs')]);setCaps(c);setJobs(j);setError('');if(c.available&&!c.formats.includes(settings.format))setSettings(s=>({...s,format:c.formats[0],bitrateMbps:null}));}catch(e){setCaps(null);setError(e instanceof Error?e.message:'Worker belum tersedia.');}};
  useEffect(()=>{
    let mounted=true;
    void api<Capabilities>('/capabilities').then(async c=>{
      if(!mounted)return;
      setCaps(c);
      if(c.available&&!c.formats.includes('mp4'))setSettings(s=>({...s,format:c.formats[0],bitrateMbps:null}));
      const list=await api<RenderJob[]>('/jobs');
      if(mounted)setJobs(list);
    },cause=>{
      if(!mounted)return;
      if(cause instanceof RenderApiMissing)setUseBrowser(true);
      else setError(cause instanceof Error?cause.message:'Worker belum tersedia.');
    }).catch(cause=>{if(mounted)setError(cause instanceof Error?cause.message:'Antrean render belum tersedia.');});
    return()=>{mounted=false;};
  },[]);
  const workerAvailable=caps?.available===true;
  useEffect(()=>{
    if(!workerAvailable)return;
    let mounted=true;
    const interval=setInterval(()=>void api<RenderJob[]>('/jobs').then(j=>{if(mounted)setJobs(j);}).catch(()=>{}),1500);
    return()=>{mounted=false;clearInterval(interval);};
  },[workerAvailable]);
  if(useBrowser)return <BrowserRender scene={scene} projects={projects}/>;
  const update=<K extends keyof RenderSettings>(key:K,value:RenderSettings[K])=>setSettings(s=>({...s,[key]:value}));
  const submit=async()=>{if(!validSettings(settings)||!caps?.available||!caps.formats.includes(settings.format))return;setBusy(true);setError('');try{const job=await api<RenderJob>('/jobs',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({scene:source,settings})});setJobs(old=>[job,...old]);}catch(e){setError(e instanceof Error?e.message:'Gagal membuat pekerjaan.');}finally{setBusy(false);}};
  const act=async(id:string,action:'cancel'|'retry')=>{setBusy(true);try{await api('/jobs/'+id+'/'+action,{method:'POST'});setJobs(await api<RenderJob[]>('/jobs'));}catch(e){setError(e instanceof Error?e.message:'Gagal.');}finally{setBusy(false);}};
  const valid=validSettings(settings),checks=stockChecks(settings);
  return <><div className="dash-title"><div><span className="eyebrow">VIDEO PRODUCTION · V5</span><h1>Render Studio</h1><p>Render frame akurat dari komposisi, lalu encode menjadi video asli.</p></div><button className="secondary compact" onClick={()=>void refresh()}><RefreshCw size={16}/> Refresh</button></div>
    <div className={'render-capability '+(caps?.available?'online':'offline')}><span>{caps?.available?<CheckCircle2 size={20}/>:<AlertCircle size={20}/>}</span><div><strong>{caps?.available?'Worker lokal tersedia':caps?'Worker belum tersedia':'Memeriksa worker'}</strong><p>{caps?.available?caps.worker+' · '+caps.formats.map(f=>formatLabels[f]).join(' / '):caps?.reason??'Pastikan aplikasi dijalankan dengan FFmpeg dan Chromium terinstal.'}</p></div></div>
    {error&&<p className="render-error" role="alert">{error}</p>}
    <div className="render-layout"><section className="properties render-settings"><div className="panel-title"><Film size={18}/><h3>Pengaturan output</h3></div>
      <label>Proyek sumber<select aria-label="Proyek sumber" value={source.id} onChange={e=>{const s=options.find(p=>p.id===e.target.value);if(s){setSource(s);setSettings(defaultSettings(s));setCustom(!renderResolutions.some(r=>r.width===s.width&&r.height===s.height));}}}>{options.map(p=><option key={p.id} value={p.id}>{p.name||'Motion tanpa judul'}</option>)}</select></label>
      <label>Nama file<input aria-label="Nama file" value={settings.name} maxLength={120} onChange={e=>update('name',e.target.value)}/></label>
      <div className="stock-preset"><span><ShieldCheck size={16}/> Preset Adobe Stock</span><div className="actions"><button className="secondary compact" onClick={()=>{setSettings(stockPreset(source,settings,false));setCustom(false);}}>Full HD <ChevronRight size={14}/></button><button className="secondary compact" onClick={()=>{setSettings(stockPreset(source,settings,true));setCustom(false);}}>4K <ChevronRight size={14}/></button></div></div>
      <label>Resolusi output<select aria-label="Resolusi output" value={custom?'custom':settings.width+'x'+settings.height} onChange={e=>{if(e.target.value==='custom'){setCustom(true);return;}const r=renderResolutions.find(p=>p.width+'x'+p.height===e.target.value);if(r){setCustom(false);setSettings(s=>({...s,width:r.width,height:r.height}));}}}>{renderResolutions.map(r=><option key={r.width+'x'+r.height} value={r.width+'x'+r.height}>{r.name} · {r.width}×{r.height}</option>)}<option value="custom">Custom</option></select></label>
      {custom&&<div className="property-row"><label>Lebar (px)<input aria-label="Lebar output" type="number" min="240" max="4096" step="2" value={settings.width} onChange={e=>update('width',+e.target.value)}/></label><label>Tinggi (px)<input aria-label="Tinggi output" type="number" min="240" max="4096" step="2" value={settings.height} onChange={e=>update('height',+e.target.value)}/></label></div>}
      <div className="property-row"><label>Frame rate<select aria-label="FPS output" value={settings.fps} onChange={e=>{const fps=+e.target.value as FrameRate;setSettings(s=>({...s,fps,duration:Math.round(s.duration*fps)/fps}));}}>{frameRates.map(f=><option key={f}>{f}</option>)}</select></label><label>Durasi (detik)<input aria-label="Durasi output" type="number" min="1" max="60" step="1" value={settings.duration} onChange={e=>update('duration',+e.target.value)}/></label></div>
      <label>Format & codec<select aria-label="Format output" value={settings.format} onChange={e=>setSettings(s=>({...s,format:e.target.value as Format,bitrateMbps:null}))}>{formats.map(f=><option key={f} value={f} disabled={!!caps&&!caps.formats.includes(f)}>{formatLabels[f]}{caps&&!caps.formats.includes(f)?' · tidak tersedia':''}</option>)}</select></label>
      <label>Kualitas<select aria-label="Kualitas output" value={settings.quality} onChange={e=>update('quality',e.target.value as Quality)}><option value="draft">Draft · cepat</option><option value="balanced">Balanced</option><option value="high">High · detail</option></select></label>
      {settings.format!=='mov'&&<><label>Bitrate<select value={settings.bitrateMbps===null?'auto':'custom'} onChange={e=>update('bitrateMbps',e.target.value==='auto'?null:settings.width>=3840?45:12)}><option value="auto">Otomatis (kualitas)</option><option value="custom">Target custom</option></select></label>{settings.bitrateMbps!==null&&<label>Target Mbps<input aria-label="Target bitrate" type="number" min="1" max="150" value={settings.bitrateMbps} onChange={e=>update('bitrateMbps',+e.target.value)}/></label>}</>}
      <small className="muted">Background mengikuti komposisi, audio tidak disertakan. Transparansi video belum didukung.</small>
      {!valid&&<p className="render-error">Periksa resolusi genap (240–4096 px, batas 9,44 MP), durasi 1–60 detik dan nama file.</p>}
      <button className="primary" disabled={!valid||!caps?.available||!caps.formats.includes(settings.format)||busy} onClick={()=>void submit()}><Film size={18}/> Mulai render {valid?'· '+totalFrames(settings)+' frame':''}</button>
    </section><div className="render-right"><div className="render-preview-card"><div className="panel-title"><h3>Pratinjau output</h3><small>Frame pertama</small></div>{valid&&<Preview scene={renderScene(source,settings)} time={0}/>}<p>{settings.width} × {settings.height} · {settings.fps} FPS · {settings.duration.toFixed(2)} detik</p><small className="muted">Resolusi dirender ulang secara native, bukan upscale video hasil export.</small></div>
      <div className="stock-checks"><div className="panel-title"><ShieldCheck size={18}/><h3>Checklist teknis stock</h3></div>{checks.map(c=><div key={c.name}>{c.pass?<CheckCircle2 size={17}/>:<XCircle size={17} className="not-pass"/>}<span>{c.name}</span></div>)}<small className="muted">Checklist bukan jaminan penerimaan. Periksa hak komersial, kualitas visual dan kebijakan Adobe Stock sebelum mengirim.</small><a className="text-link" href="https://helpx.adobe.com/stock/contributor/submit-your-content/submit-videos/technical-requirements-for-video-submissions.html" target="_blank" rel="noreferrer">Persyaratan resmi Adobe Stock</a></div>
    </div></div>
    <div className="row-heading render-queue-heading"><h2>Antrean rendering</h2><span className="pill">{jobs.filter(j=>!terminal(j)).length} aktif</span></div>
    {jobs.length?<div className="render-jobs">{jobs.map(j=><JobCard key={j.id} job={j} act={(id,action)=>void act(id,action)} busy={busy}/>)}</div>:<div className="empty"><Clock size={32}/><h3>Belum ada pekerjaan render</h3><p>Mulai rendering dari pengaturan di atas.</p></div>}<p className="muted">Worker memproses satu job pada satu waktu; hasil tersimpan sementara hingga 1 jam atau 6 job terakhir. Unduh hasil segera.</p>
  </>;
}
