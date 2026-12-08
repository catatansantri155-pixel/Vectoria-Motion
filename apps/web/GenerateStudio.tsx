import {useEffect,useState,useRef} from 'react';
import {Sparkles,ImagePlus,ArrowRight,RefreshCw} from 'lucide-react';
import {frameRates,viewportPresets,kinds,templateNames,type Scene} from '../../packages/motion-core';
import {defaults,validInput,localPlan,buildScene,parsePlan,refineScene,extractPalette,type GenerationInput} from '../../packages/motion-core/generation';
import {Preview,useClock} from './Preview';
export function GenerateStudio({open,imageMode=false}:{open:(scene:Scene)=>void;imageMode?:boolean}){
 const [input,setInput]=useState<GenerationInput>({...defaults,prompt:imageMode?'Animasi berdasarkan palet gambar':''});
 const [configured,setConfigured]=useState(false),[provider,setProvider]=useState<'local'|'ai'>('local'),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const [results,setResults]=useState<{scene:Scene;prompt:string;mode:string}[]>([]),[selected,setSelected]=useState(0),[refine,setRefine]=useState(''),[mode,setMode]=useState<'color'|'movement'|'duration'|'simplify'>('color');
 const [image,setImage]=useState(''),[analysis,setAnalysis]=useState(''),[playing,setPlaying]=useState(()=>!matchMedia('(prefers-reduced-motion: reduce)').matches);
 const imageRef=useRef('');
 useEffect(()=>{let active=true;void fetch('/api/ai/status').then(r=>r.json()).then(r=>{if(active)setConfigured(r.configured===true);}).catch(()=>{});return()=>{active=false;if(imageRef.current)URL.revokeObjectURL(imageRef.current);};},[]);
 const current=results[selected]?.scene;
 const [time,seek]=useClock(playing&&!!current,current??{duration:8,fps:30} as Scene);
 const update=<K extends keyof GenerationInput>(key:K,value:GenerationInput[K])=>setInput(i=>({...i,[key]:value}));
 const add=(scene:Scene,prompt:string,mode:string)=>{seek(0);setResults(old=>[{scene,prompt,mode},...old].slice(0,12));setSelected(0);};
 const generate=async(variation=false)=>{
   const next={...input,seed:variation?(input.seed+1)>>>0:input.seed,palette:variation&&input.palette.length>1?[...input.palette.slice(1),input.palette[0]]:input.palette};if(!validInput(next)||busy)return;
   setBusy(true);setError('');try{let plan;
     if(provider==='ai'){const r=await fetch('/api/ai/generate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(next)});const data=await r.json();if(!r.ok)throw Error(data.error??'AI gagal.');plan=parsePlan(data);}
     else plan=localPlan(next);
     const scene=buildScene(next,plan);
     if(variation&&provider==='local'){
       scene.layers=scene.layers.map((layer,index)=>({...layer,transform:{...layer.transform,rotation:((next.seed%24)+index)*15}}));
     }
     add(scene,next.prompt,provider==='ai'?'AI API':'Template lokal');setInput(next);
   }catch(e){setError(e instanceof Error?e.message:'Gagal membuat motion.');}finally{setBusy(false);}
 };
 const upload=async(file?:File)=>{if(!file)return;setError('');try{
   if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>10*1024*1024)throw Error('Gunakan PNG/JPG/WebP maksimal 10 MB.');
   const bitmap=await createImageBitmap(file);try{const c=document.createElement('canvas');c.width=64;c.height=64;const ctx=c.getContext('2d');if(!ctx)throw Error('Canvas tidak tersedia.');ctx.drawImage(bitmap,0,0,64,64);const palette=extractPalette(ctx.getImageData(0,0,64,64).data);if(!palette.length)throw Error('Gambar tidak memiliki warna opaque.');
   update('palette',palette);update('background',palette[0]);setAnalysis(bitmap.width+' × '+bitmap.height+' · '+(bitmap.width>bitmap.height?'Landscape':bitmap.width<bitmap.height?'Portrait':'Square')+' · '+palette.length+' warna dominan. Saran: gradient, geometry atau particle.');
   if(imageRef.current)URL.revokeObjectURL(imageRef.current);imageRef.current=URL.createObjectURL(file);setImage(imageRef.current);
   }finally{bitmap.close();}
 }catch(e){setError(e instanceof Error?e.message:'Gambar tidak dapat dibaca.');}};
 return <><div className="dash-title"><div><h1>{imageMode?'Image to Motion':'Buat animasi'}</h1><p>{imageMode?'Ambil palet dari gambar untuk komposisi baru.':'Tulis ide, pilih gaya, dan lihat hasilnya.'}</p></div></div>
 {error&&<p role="alert" className="render-error">{error}</p>}
 <div className="render-layout generator-layout"><section className="properties generator-form">
 <label>Ide animasi<textarea aria-label="Prompt motion" rows={3} maxLength={1600} value={input.prompt} onChange={e=>update('prompt',e.target.value)} placeholder="Gelombang biru yang bergerak lembut"/></label>
 {!imageMode&&<div className="prompt-samples" aria-label="Contoh prompt">{['Gelombang biru lembut','Partikel emas','Gradasi ungu'].map(prompt=><button type="button" className="secondary compact" key={prompt} onClick={()=>update('prompt',prompt)}>{prompt}</button>)}</div>}
 <div className="property-row">
 <label>Gaya<select value={input.style} onChange={e=>update('style',e.target.value as GenerationInput['style'])}><option value="auto">Otomatis</option>{kinds.map(k=><option key={k} value={k}>{templateNames[k]}</option>)}</select></label>
 <label>Rasio<select value={input.width+'x'+input.height} onChange={e=>{const [width,height]=e.target.value.split('x').map(Number);setInput(i=>({...i,width,height}));}}>{viewportPresets.map(p=><option key={p.name} value={p.width+'x'+p.height}>{p.name}</option>)}</select></label>
 </div>
 {imageMode&&<label>Referensi gambar<input aria-label="Referensi gambar" type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>void upload(e.target.files?.[0])}/></label>}
 {image&&<><img src={image} alt="Referensi asli" className="job-thumbnail"/><small>{analysis}</small></>}
 <button className="primary" disabled={!validInput(input)||busy} onClick={()=>void generate()}><Sparkles size={16}/> {busy?'Memproses…':'Generate motion'}</button>
 <details className="generator-options"><summary>Pengaturan lanjutan</summary><div>
 <label>Mode<select aria-label="Mode generator" value={provider} onChange={e=>setProvider(e.target.value as typeof provider)}><option value="local">Template lokal</option><option value="ai" disabled={!configured}>AI API OpenAI</option></select></label>
 <small>{configured?'Mode AI mengirim prompt dan palet ke provider.':'API AI belum terhubung. Template lokal siap dipakai.'}</small>
 <label>Negative prompt<input maxLength={500} value={input.negative} onChange={e=>update('negative',e.target.value)} placeholder="Contoh: particles"/></label>
 <div className="property-row"><label>Durasi<input type="number" min="1" max="60" value={input.duration} onChange={e=>update('duration',+e.target.value)}/></label><label>FPS<select value={input.fps} onChange={e=>update('fps',+e.target.value as GenerationInput['fps'])}>{frameRates.map(f=><option key={f}>{f}</option>)}</select></label></div>
 <div className="property-row"><label>Intensitas · {input.intensity}<input type="range" min="0" max="100" value={input.intensity} onChange={e=>update('intensity',+e.target.value)}/></label><label>Jumlah layer<select value={input.complexity} onChange={e=>update('complexity',+e.target.value)}>{[1,2,3,4].map(n=><option key={n}>{n}</option>)}</select></label></div>
 <div className="property-row"><label>Seed<input type="number" min="0" max="4294967295" value={input.seed} onChange={e=>update('seed',+e.target.value)}/></label><label>Background<input type="color" value={input.background} onChange={e=>update('background',e.target.value)}/></label></div>
 {!imageMode&&<label><span><ImagePlus size={16}/> Referensi gambar</span><input aria-label="Referensi gambar" type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>void upload(e.target.files?.[0])}/></label>}
 <div className="swatches">{input.palette.map(c=><button key={c} className="swatch" aria-label={'Hapus warna '+c} style={{background:c}} onClick={()=>update('palette',input.palette.filter(p=>p!==c))}/>)}<input aria-label="Tambah warna palet" type="color" onChange={e=>update('palette',[...new Set([...input.palette,e.target.value])].slice(0,6))}/></div>
 </div></details>
 </section><section className="render-right"><div className="render-preview-card"><div className="panel-title"><h3>Preview hasil</h3><small>{results[selected]?.mode??'Belum dibuat'}</small></div>{current?<><Preview scene={current} time={time}/><p>{current.name} · {current.layers.length} layer</p><div className="actions"><button className="primary compact" onClick={()=>open({...current,id:crypto.randomUUID()})}>Buka editor <ArrowRight size={16}/></button><button className="secondary compact" onClick={()=>setPlaying(p=>!p)}>{playing?'Jeda':'Putar'}</button><button className="secondary compact" disabled={busy} onClick={()=>void generate(true)}><RefreshCw size={16}/> Variasi</button></div></>:<div className="empty"><Sparkles size={30}/>Masukkan prompt untuk memulai.</div>}</div>
 {current&&<details className="properties generator-options"><summary>Sesuaikan hasil</summary><div><label>Jenis revisi<select value={mode} onChange={e=>setMode(e.target.value as typeof mode)}><option value="color">Warna saja</option><option value="movement">Gerakan saja</option><option value="duration">Durasi saja</option><option value="simplify">Sederhanakan</option></select></label><label>Instruksi<input value={refine} onChange={e=>setRefine(e.target.value)} placeholder="Contoh: biru, 10 detik, pelan"/></label><button className="secondary" onClick={()=>{try{add(refineScene(current,mode,refine),refine,'Refine lokal');setError('');}catch(e){setError(String(e));}}}>Terapkan revisi</button></div></details>}
 {results.length>0&&<details className="properties generator-options"><summary>Riwayat sesi · {results.length}</summary><div>{results.map((r,i)=><button key={i} className={'secondary '+(selected===i?'selected':'')} onClick={()=>setSelected(i)}>{r.mode} · {r.prompt.slice(0,55)}</button>)}</div></details>}</section></div></>;
}
