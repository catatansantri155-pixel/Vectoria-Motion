import {useEffect,useRef,useState} from 'react';
import {Download,Film,MonitorCheck} from 'lucide-react';
import type {Scene} from '../../packages/motion-core';
import {defaultSettings,renderScene,type Format} from '../../packages/rendering/spec';
import {browserVideoFormats,recordBrowserVideo} from './browserVideo';
import {Preview} from './Preview';

const presets=[{width:1280,height:720,name:'HD · 16:9'},{width:1920,height:1080,name:'Full HD · 16:9'},
  {width:720,height:1280,name:'HD · 9:16'},{width:1080,height:1920,name:'Full HD · 9:16'},{width:1080,height:1080,name:'Full HD · 1:1'}];
const preferredSize=(scene:Scene)=>scene.width===scene.height?4:scene.width>scene.height?0:2;

export function BrowserRender({scene,projects}:{scene:Scene;projects:Scene[]}){
  const [formats]=useState(browserVideoFormats);
  const [source,setSource]=useState(scene);
  const [resolution,setResolution]=useState(()=>preferredSize(scene));
  const [duration,setDuration]=useState(Math.min(scene.duration,30));
  const [format,setFormat]=useState(formats[0]?.format??'webm');
  const [busy,setBusy]=useState(false),[progress,setProgress]=useState(0),[error,setError]=useState('');
  const [download,setDownload]=useState<{url:string;name:string}|null>(null);
  const current=useRef<AbortController|null>(null);
  const options=[scene,...projects.filter(project=>project.id!==scene.id)];
  const settings={...defaultSettings(source),...presets[resolution],fps:30 as const,
    duration:Math.round(duration*30)/30,format};
  const supported=formats.find(item=>item.format===format);
  const valid=Number.isFinite(duration)&&duration>=1&&duration<=30;

  useEffect(()=>()=>current.current?.abort(),[]);
  useEffect(()=>()=>{if(download)URL.revokeObjectURL(download.url);},[download]);

  async function start(){
    if(!supported || !valid || current.current)return;
    const controller=new AbortController();
    current.current=controller;
    setBusy(true);setProgress(0);setDownload(null);setError('');
    try{
      const blob=await recordBrowserVideo(source,settings,supported.mimeType,controller.signal,setProgress);
      if(controller.signal.aborted)return;
      const extension=blob.type.includes('mp4')?'mp4':'webm';
      const name=(source.name.replace(/[^a-z0-9-]+/gi,'-').replace(/^-|-$/g,'')||'vectoria-motion')+'.'+extension;
      setDownload({url:URL.createObjectURL(blob),name});
    }catch(cause){
      if(!controller.signal.aborted)setError(cause instanceof Error?cause.message:'Browser gagal mengekspor video.');
    }finally{
      current.current=null;
      if(!controller.signal.aborted)setBusy(false);
    }
  }

  function cancel(){
    current.current?.abort();
    setBusy(false);
  }

  return <>
    <div className="dash-title"><div><h1>Render Studio</h1><p>Ekspor proyek motion langsung dari browser.</p></div></div>
    <div className={'render-capability '+(formats.length?'online':'offline')}><MonitorCheck size={20}/><div>
      <strong>{formats.length?'Render di perangkat':'Perekaman video belum didukung'}</strong>
      <p>{formats.length?'Biarkan halaman ini tetap terbuka sampai video siap diunduh.':'Buka Vectoria di browser Chrome, Edge, atau Safari versi terbaru.'}</p>
    </div></div>
    {error&&<p className="render-error" role="alert">{error}</p>}
    <div className="render-layout">
      <section className="properties render-settings"><h2>Pengaturan output</h2>
        <label>Proyek sumber<select disabled={busy} value={source.id} onChange={event=>{
          const project=options.find(item=>item.id===event.target.value);
          if(project){setSource(project);setResolution(preferredSize(project));setDuration(Math.min(project.duration,30));}
        }}>{options.map(project=><option key={project.id} value={project.id}>{project.name||'Motion tanpa judul'}</option>)}</select></label>
        <label>Resolusi output<select disabled={busy} value={resolution} onChange={event=>setResolution(+event.target.value)}>
          {presets.map((preset,index)=><option key={preset.name} value={index}>{preset.name} · {preset.width} × {preset.height}</option>)}
        </select></label>
        <div className="property-row"><label>Format output<select disabled={busy||!formats.length} value={format} onChange={event=>setFormat(event.target.value as Extract<Format,'mp4'|'webm'>)}>
          {!formats.length&&<option value="webm">Tidak tersedia</option>}
          {formats.map(item=><option key={item.format} value={item.format}>{item.format.toUpperCase()}</option>)}
        </select></label><label>Durasi (detik)<input disabled={busy} type="number" min={1} max={30} step={0.1} value={duration} onChange={event=>setDuration(+event.target.value)}/></label></div>
        <small>Hingga Full HD · target 30 FPS · maksimal 30 detik.</small>
        <button className="primary" disabled={busy||!supported||!valid} onClick={()=>void start()}><Film size={17}/> {busy?'Sedang merender…':'Mulai render'}</button>
        {busy&&<><progress aria-label="Progress render" value={progress} max={100}/><button className="secondary compact" onClick={cancel}>Batalkan</button></>}
        {download&&<a className="secondary" download={download.name} href={download.url}><Download size={17}/> Unduh video</a>}
      </section>
      <section className="render-preview-card"><h2>Pratinjau output</h2>{valid&&<Preview scene={renderScene(source,settings)} time={0}/>}</section>
    </div>
  </>;
}
