import React,{useCallback,useLayoutEffect,useReducer,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {ArrowUpRight,ArrowRight,AudioWaveform,Play,Pause,Layers,Plus,LayoutDashboard,FolderOpen,Film,Palette,Sparkles,Settings,Ellipsis,Trash2,Upload,Clock,Grid2X2,Check,Box,ChevronRight,BadgeCheck,ShieldCheck} from 'lucide-react';
import {createScene,parseScene,serializeScene,maxSceneBytes,type Scene,type Kind} from '../../packages/motion-core';
import {readProjects,saveProjects} from '../../packages/motion-core/storage';
import {Preview,useClock} from './Preview';
import {Editor} from './Editor';
import {RenderStudio} from './RenderStudio';
import {GenerateStudio} from './GenerateStudio';
import {CodeMotion} from './CodeMotion';
import {BatchStudio} from './BatchStudio';
import {StockStudio} from './StockStudio';
import {AdminDashboard} from './AdminDashboard';
import {SvgStudio,LoopStudio} from './SvgLoopStudio';
import {TemplateGallery} from './TemplateGallery';
import {createPreset,presets} from '../../packages/motion-core/presets';
import {renderFrameSvg} from '../../packages/motion-core/render';
import {historyReducer,initialHistory} from './history';
import {InstallApp} from './InstallApp';
import './style.css';
const featured=createPreset('pesawat-awan','featured')!;
const dashboardMotion=createPreset('sepeda-ontel','dashboard-motion')!;
const iconSize=18;
const highlights=[
 {icon:Layers,label:'SVG Motion'},
 {icon:Palette,label:'Visual Editor'},
 {icon:AudioWaveform,label:'Loop Engine'},
 {icon:BadgeCheck,label:'Stock Workflow'},
 {icon:Grid2X2,label:'Template Animasi'},
 {icon:Film,label:'Ekspor Video'},
 {icon:Box,label:'Render Batch'},
];
function FeatureTicker(){
 const [paused,setPaused]=useState(false);
 return <section className="feature-ticker" aria-label="Fitur Vectoria">
   <div className="ticker-viewport"><div className={'ticker-track'+(paused?' paused':'')}>
     {[false,true].map(duplicate=><ul key={String(duplicate)} aria-hidden={duplicate||undefined}>
       {highlights.map(({icon:Icon,label})=><li key={label}><Icon size={18} aria-hidden="true"/>{label}</li>)}
     </ul>)}
   </div></div>
   <button className="secondary compact ticker-toggle" aria-label={paused?'Putar pergerakan fitur':'Jeda pergerakan fitur'} onClick={()=>setPaused(!paused)}>{paused?<Play size={15}/>:<Pause size={15}/>}</button>
 </section>;
}
function Brand(){return <a href="/" className="brand"><img className="brandmark" src="/icons/vectoria.svg" alt="" width={36} height={36}/><span>vectoria<span className="brandthin">motion</span></span></a>}
function pathRoute(){return location.pathname==='/admin'?'admin':location.pathname.startsWith('/app')?(location.pathname.split('/')[2]||'dashboard'):'landing';}
function pathProject(){try{return decodeURIComponent(location.pathname.split('/')[3]??'');}catch{return '';}}
function App(){
 const [route,setRoute]=useState(pathRoute);
 const [projects,setProjects]=useState(()=>readProjects(localStorage));
 const [historyState,dispatch]=useReducer(historyReducer,undefined,()=>initialHistory(projects.find(p=>p.id===pathProject())??createScene('orbit')));
 const scene=historyState.present;
 const setScene=(next:Scene)=>dispatch({type:'edit',scene:next});
 const projectsRef=useRef(projects),sceneRef=useRef(scene),routeRef=useRef(route),savedRef=useRef(scene);
 sceneRef.current=scene;routeRef.current=route;projectsRef.current=projects;
 const [autosaveStatus,setAutosaveStatus]=useState('Belum ada perubahan');
 const [playing,setPlaying]=useState(!matchMedia('(prefers-reduced-motion: reduce)').matches);
 const [time,setTime]=useClock(playing&&['landing','dashboard','templates','projects','editor'].includes(route),route==='editor'?scene:route==='dashboard'?dashboardMotion:featured);
 const [notice,setNotice]=useState('');
 const importInput=useRef<HTMLInputElement>(null);
 const scrollOnRoute=useRef(false);
 useLayoutEffect(()=>{
   if(!scrollOnRoute.current)return;
   scrollOnRoute.current=false;
   window.scrollTo({top:0,left:0,behavior:'instant'});
 },[route]);
 const persist=useCallback((current:Scene,manual=false)=>{
   const next=[current,...projectsRef.current.filter(p=>p.id!==current.id)];
   try{saveProjects(localStorage,next);projectsRef.current=next;setProjects(next);savedRef.current=current;setAutosaveStatus('Tersimpan otomatis di perangkat');if(manual)setNotice('Proyek berhasil disimpan.');}
   catch{setAutosaveStatus('Penyimpanan gagal');setNotice('Penyimpanan gagal. Ruang perangkat mungkin penuh.');}
 },[]);
 const flush=()=>{if(routeRef.current==='editor'&&sceneRef.current!==savedRef.current)persist(sceneRef.current);};
 const go=(r:string,id=scene.id)=>{if(r!=='editor')flush();
   if(r!==route)scrollOnRoute.current=true;
   else window.scrollTo({top:0,left:0,behavior:'instant'});
   setRoute(r);window.history.pushState({},'',r==='landing'?'/':'/app'+(r==='dashboard'?'':'/'+r)+(r==='editor'?'/'+encodeURIComponent(id):''));};
 const open=(s:Scene)=>{flush();dispatch({type:'replace',scene:s});savedRef.current=s;setAutosaveStatus(projectsRef.current.some(p=>p.id===s.id)?'Tersimpan di perangkat':'Belum disimpan');setNotice('');setTime(0);go('editor',s.id);};
 const select=(k:Kind)=>open(createScene(k));
 const selectPreset=(id:string)=>{const preset=createPreset(id);if(preset)open(preset);};
 const save=()=>persist(scene,true);
 const deleteProject=(project:Scene)=>{
   if(!window.confirm('Hapus proyek «'+(project.name||'Tanpa judul')+'» dari perangkat ini?'))return;
   try{
     const next=readProjects(localStorage).filter(item=>item.id!==project.id);
     saveProjects(localStorage,next);projectsRef.current=next;setProjects(next);
     if(sceneRef.current.id===project.id){
       const fresh=createScene('orbit');
       dispatch({type:'replace',scene:fresh});savedRef.current=fresh;
       setAutosaveStatus('Belum disimpan');
     }
     setNotice('Proyek berhasil dihapus.');
   }catch{setNotice('Proyek gagal dihapus. Coba lagi.');}
 };
 React.useEffect(()=>{if(route!=='editor'||scene===savedRef.current)return;setAutosaveStatus('Menyimpan perubahan…');const timer=window.setTimeout(()=>persist(scene),650);return()=>window.clearTimeout(timer);},[scene,route,persist]);
 React.useEffect(()=>{const flushOnHide=()=>{if(routeRef.current==='editor'&&sceneRef.current!==savedRef.current)persist(sceneRef.current);};window.addEventListener('pagehide',flushOnHide);return()=>window.removeEventListener('pagehide',flushOnHide);},[persist]);
 React.useEffect(()=>{const key=(e:KeyboardEvent)=>{if(routeRef.current!=='editor'||!(e.ctrlKey||e.metaKey)||['INPUT','TEXTAREA','SELECT'].includes((e.target as HTMLElement)?.tagName))return;if(e.key.toLowerCase()==='z'){e.preventDefault();dispatch({type:e.shiftKey?'redo':'undo'});}else if(e.key.toLowerCase()==='y'){e.preventDefault();dispatch({type:'redo'});}};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);},[]);
 const downloadFile=(content:string,type:string,extension:string)=>{const a=document.createElement('a');const url=URL.createObjectURL(new Blob([content],{type}));a.href=url;a.download=(scene.name.replace(/[^a-z0-9-]+/gi,'-')||'motion')+'.'+extension;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
 const download=()=>{try{downloadFile(serializeScene(scene),'application/json','json');}catch{setNotice('Scene tidak valid.');}};
 const downloadFrame=()=>{try{downloadFile(renderFrameSvg(time,scene),'image/svg+xml','svg');}catch{setNotice('Frame tidak dapat dibuat.');}};
 const importProject=async(file:File|undefined)=>{if(!file)return;try{if(file.size>maxSceneBytes)throw new Error('Ukuran scene melebihi 1 MB.');const imported=parseScene(await file.text());open({...imported,id:crypto.randomUUID()});setNotice('Scene berhasil diimpor. Simpan untuk menambahkannya ke proyek.');}catch(error){setNotice(error instanceof Error?error.message:'Impor gagal.');}finally{if(importInput.current)importInput.current.value='';}};
 React.useEffect(()=>{const listener=()=>{if(routeRef.current==='editor'&&sceneRef.current!==savedRef.current)persist(sceneRef.current);const nextRoute=pathRoute(),id=pathProject();if(nextRoute==='editor'&&id&&id!==sceneRef.current.id){const stored=projectsRef.current.find(p=>p.id===id);if(stored){dispatch({type:'replace',scene:stored});savedRef.current=stored;setAutosaveStatus('Tersimpan di perangkat');}}setRoute(nextRoute);};window.addEventListener('popstate',listener);return()=>window.removeEventListener('popstate',listener);},[persist]);
 if(route==='landing')return <><header className="landing-header"><Brand/><div className="header-actions"><InstallApp/><button className="primary header-cta" onClick={()=>go('dashboard')}>Buka Studio <ArrowUpRight size={16}/></button></div></header>
 <main><section className="hero"><div className="hero-copy"><span className="eyebrow"><span className="status-dot"/> THE CREATIVE MOTION WORKSPACE</span><h1>Create motion.<br/><span>Render possibilities.</span></h1><p>Ubah ide dan kode menjadi motion graphics profesional. Buat, edit, dan hidupkan karya visual dalam satu studio.</p><div className="actions"><button className="primary" onClick={()=>go('dashboard')}>Mulai berkarya <ArrowRight size={18}/></button><a className="secondary" href="#gallery"><Play size={16}/> Lihat animasi</a></div><div className="hero-note"><Check size={15}/> Tanpa instalasi <Check size={15}/> Mobile friendly</div></div><div className="hero-art"><div className="art-top"><span><i/> LIVE MOTION PREVIEW</span><AudioWaveform size={19}/></div><Preview scene={featured} time={time}/><div className="art-bottom"><span><i/> Pesawat terbang di awan</span><button aria-label={playing?'Jeda animasi':'Putar animasi'} onClick={()=>setPlaying(!playing)}>{playing?<Pause size={16}/>:<Play size={16}/>}</button><span>SVG · 16:9</span></div></div></section>
 <FeatureTicker/>
 <section id="features" className="section"><div className="section-heading"><span className="eyebrow">CREATIVE TOOLKIT</span><h2>Satu studio. Banyak kemungkinan.</h2><p>Mulai dari animasi sederhana dan kembangkan menjadi karya visualmu sendiri.</p></div><div className="features">{[{icon:AudioWaveform,name:'Motion Generator',desc:'Template kendaraan, ikon dan perangkat dengan layer yang dapat disesuaikan.',kind:'orbit'},{icon:Palette,name:'Visual Editor',desc:'Atur komposisi, palet warna, intensitas, dan waktu secara langsung.',kind:'gradient'},{icon:Clock,name:'Seamless Loop',desc:'Gerakan berulang dari motion engine deterministik.',kind:'rings'}].map(({icon:Icon,name,desc,kind})=><button className="feature" key={name} onClick={()=>select(kind as Kind)}><span className="feature-icon"><Icon/></span><h3>{name}</h3><p>{desc}</p><span className="text-link">Coba sekarang <ArrowRight size={15}/></span></button>)}</div></section>
 <section id="gallery" className="section gallery"><div className="section-heading"><span className="eyebrow">MOTION GALLERY</span><h2>Temukan inspirasimu.</h2><p>Preview animasi aktif, siap disesuaikan di editor.</p></div><TemplateGallery onSelect={selectPreset} time={time}/></section>
 <section id="workflow" className="section"><div className="section-heading"><span className="eyebrow">WORKFLOW</span><h2>Dari ide menjadi motion.</h2></div><div className="features">{['Pilih template','Sesuaikan motion','Simpan proyek'].map((x,i)=><div className="feature" key={x}><span className="step">0{i+1}</span><h3>{x}</h3><p>{['Mulai dari salah satu animasi siap pakai.','Atur warna, durasi dan preview secara real time.','Simpan secara lokal atau unduh data scene.'][i]}</p></div>)}</div></section><section id="pricing" className="cta"><h2>Studio dalam tahap pengembangan.</h2><p>Akses studio secara lokal, buat animasi dan render video. Harga layanan produksi akan diumumkan kemudian.</p><button className="primary" onClick={()=>go('dashboard')}>Buka Studio <ArrowRight size={18}/></button></section></main><footer><Brand/><span>© Vectoria Motion Studio · V10 Final Release 1.0.1</span></footer></>;
 const nav=[{id:'dashboard',label:'Beranda',icon:LayoutDashboard},{id:'generate',label:'Buat',icon:Sparkles},{id:'templates',label:'Template',icon:Grid2X2},{id:'projects',label:'Proyek',icon:FolderOpen},{id:'tools',label:'Lainnya',icon:Ellipsis}];
 const tools=[{id:'editor',label:'Editor',icon:Layers,description:'Edit komposisi dan keyframe'},{id:'render',label:'Render',icon:Film,description:'Ekspor video'},{id:'image-motion',label:'Image to Motion',icon:Palette,description:'Ambil palet dari gambar'},{id:'svg',label:'SVG Studio',icon:AudioWaveform,description:'Impor dan animasikan path'},{id:'loop',label:'Loop Studio',icon:Clock,description:'Periksa transisi loop'},{id:'batch',label:'Batch Studio',icon:Box,description:'Buat variasi dan render batch'},{id:'stock',label:'Stock Studio',icon:BadgeCheck,description:'Periksa video dan metadata'},{id:'settings',label:'Pengaturan',icon:Settings,description:'Preferensi dan aktivasi lisensi'},{id:'admin',label:'Admin',icon:ShieldCheck,description:'Kelola lisensi'}];
 const listedTools=tools.filter(tool=>['render','batch','stock','settings'].includes(tool.id));
 const activeNav=nav.some(item=>item.id===route)?route:['image-motion','generate-instant','svg'].includes(route)?'generate':route==='editor'?'projects':'tools';
 const navigation=(mobile=false)=>nav.map(({id,label,icon:Icon})=><button key={id} className={(mobile?'':'nav ')+(activeNav===id?'active':'')} aria-current={activeNav===id?'page':undefined} onClick={()=>go(id)}><Icon size={mobile?19:iconSize} aria-hidden="true"/><span>{label}</span></button>);
 return <div className="app-shell"><aside className="sidebar"><Brand/><small>WORKSPACE</small><nav aria-label="Navigasi utama">{navigation()}</nav><div className="sidebar-bottom"><span className="pill">V10 · Final Release 1.0.1</span><p>Proyek tersimpan di perangkat.</p></div></aside><div className="workspace"><header className="app-top"><div className="mobile-brand"><Brand/></div><span className="breadcrumb">Workspace <ChevronRight size={14}/> {[...nav,...tools].find(n=>n.id===route)?.label||'Studio'}</span><div className="header-actions"><InstallApp/><button className="secondary compact" onClick={()=>go('landing')}>Website <ArrowUpRight size={14}/></button></div></header><main className="app-main">
 {route==='dashboard'&&<><div className="dash-title"><div><h1>Halo, kreator.</h1><p>Buat animasi dari ide, kode SVG, atau template siap edit.</p></div><div className="actions"><button className="primary" onClick={()=>select('orbit')}><Plus size={18}/> Proyek baru</button></div></div><div className="dash-banner"><div><h2>Mulai dari satu gerakan</h2><p>Tulis ide animasimu atau buka sepeda ontel ini di editor.</p><div className="actions"><button className="primary" onClick={()=>go('generate')}>Buat animasi <ArrowRight size={16}/></button><button className="secondary" onClick={()=>selectPreset('sepeda-ontel')}>Edit sepeda ontel</button></div></div><Preview scene={dashboardMotion} time={time}/></div><div className="stats"><div><Box/><span><strong>{projects.length}</strong> Proyek tersimpan</span></div><div><Grid2X2/><span><strong>{presets.length}</strong> Template aktif</span></div><div><Film/><span><strong>Ekspor video</strong> Render proyek studio</span></div></div><div className="row-heading"><h2>Template populer</h2><button className="text-link" onClick={()=>go('templates')}>Lihat semua <ArrowRight size={16}/></button></div><TemplateGallery onSelect={selectPreset} time={time}/></>}
 {route==='tools'&&<><div className="dash-title"><div><h1>Alat studio</h1><p>Pilih alat sesuai pekerjaanmu.</p></div></div><div className="features tool-grid">{listedTools.map(({id,label,icon:Icon,description})=><button key={id} className="feature" onClick={()=>go(id)}><span className="feature-icon"><Icon size={20} aria-hidden="true"/></span><h3>{label}</h3><p>{description}</p></button>)}</div></>}
 {route==='templates'&&<><h1>Motion gallery</h1><p className="muted">Pilih kendaraan, ikon, sosmed, atau perangkat yang bisa kamu edit.</p><TemplateGallery onSelect={selectPreset} time={time} full/></>}
 {route==='projects'&&<><div className="row-heading"><h1>Proyek saya</h1><div className="actions"><input hidden ref={importInput} type="file" accept=".json,application/json" onChange={e=>void importProject(e.target.files?.[0])}/><button className="secondary" onClick={()=>importInput.current?.click()}><Upload size={16}/> Impor JSON</button><button className="primary" onClick={()=>select('orbit')}><Plus size={17}/> Baru</button></div></div>{notice&&<p role="status" className="notice">{notice}</p>}{projects.length===0?<div className="empty"><FolderOpen size={38}/><h3>Belum ada proyek</h3><p>Mulai berkarya dan simpan hasilmu di editor.</p><button className="primary" onClick={()=>go('templates')}>Pilih template</button></div>:<div className="template-grid project-grid">{projects.map(s=><article className="template project-card" key={s.id}>
   <button className="project-open" onClick={()=>open(s)} aria-label={'Buka '+(s.name||'Tanpa judul')}><Preview scene={s} time={time}/><span className="project-title"><strong>{s.name||'Tanpa judul'}</strong><ArrowUpRight size={16} aria-hidden="true"/></span><small>{s.duration} detik · Lokal</small></button>
   <button className="secondary compact project-delete" aria-label={'Hapus '+(s.name||'Tanpa judul')} onClick={()=>deleteProject(s)}><Trash2 size={15} aria-hidden="true"/> Hapus</button>
 </article>)}</div>}</>}
 {route==='editor'&&<Editor key={scene.id} scene={scene} time={time} playing={playing} setPlaying={setPlaying} seek={setTime} change={setScene} onSave={save} onDownload={download} onFrame={downloadFrame} onRender={()=>go('render')} onLoop={()=>go('loop')} notice={notice} undo={()=>{setPlaying(false);dispatch({type:'undo'});}} redo={()=>{setPlaying(false);dispatch({type:'redo'});}} canUndo={historyState.past.length>0} canRedo={historyState.future.length>0} autosaveStatus={autosaveStatus}/>}
 {route==='generate'&&<><CodeMotion instant={()=>go('generate-instant')}/><details className="properties studio-options create-options"><summary>Alat impor</summary><div className="actions"><button className="secondary compact" onClick={()=>go('image-motion')}>Palet dari gambar</button><button className="secondary compact" onClick={()=>go('svg')}>Impor SVG ke editor</button></div></details></>}
 {route==='generate-instant'&&<><button className="secondary compact" onClick={()=>go('generate')}>Kembali ke kode animasi</button><GenerateStudio open={open}/></>}
 {route==='image-motion'&&<GenerateStudio open={open} imageMode/>}
 {route==='svg'&&<SvgStudio open={open}/>}
 {route==='loop'&&<LoopStudio scene={scene} projects={projects} open={open}/>}
 {route==='batch'&&<BatchStudio scene={scene} projects={projects} open={open}/>}
 {route==='render'&&<RenderStudio key={scene.id} scene={scene} projects={projects}/>}
 {route==='stock'&&<StockStudio scene={scene} projects={projects}/>}
 {route==='admin'&&<AdminDashboard projects={projects}/>}
 {route==='settings'&&<><h1>Pengaturan</h1><div className="properties"><h3>Preferensi preview</h3><label className="check-label"><input type="checkbox" checked={playing} onChange={e=>setPlaying(e.target.checked)}/> Putar animasi otomatis</label><p className="muted">Semua proyek disimpan lokal. Aktivasi lisensi tersedia melalui server lokal.</p></div><AdminDashboard projects={projects} activationOnly/><a className="secondary compact" href="/admin"><ShieldCheck size={16}/> Kelola lisensi</a></>}
 </main></div><nav className="bottom-nav" aria-label="Navigasi utama mobile">{navigation(true)}</nav></div>;
}
createRoot(document.getElementById('root')!).render(<App/>);

if(import.meta.env.PROD && 'serviceWorker' in navigator){
 window.addEventListener('load',()=>{void navigator.serviceWorker.register('/sw.js').catch(()=>{});},{once:true});
}
