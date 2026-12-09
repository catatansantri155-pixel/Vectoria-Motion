import {useEffect,useState} from 'react';
import {hasSvgMotion,readMotionCode} from './svgCode';
import {importSvg,importSvgIllustration} from './svgImport';
import {Preview,useClock} from './Preview';
import {frameCount,frameTime,retimeScene,type Scene} from '../../packages/motion-core';
import {renderFrameSvg} from '../../packages/motion-core/render';
import {compareLoop,type LoopMetrics} from '../../packages/motion-core/loop';
const example='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path fill="#6366f1" d="M 10 10 L 90 10 L 50 90 Z"/><circle fill="#ec4899" cx="50" cy="45" r="15"/></svg>';
function originalSvg(source:string){
 try{return source.trim()?readMotionCode(source):'';}catch{return '';}
}
export function SvgStudio({initialSource,open,back}:{initialSource:string;open:(s:Scene)=>void;back:()=>void}){
 const [text,setText]=useState(initialSource),[scene,setScene]=useState<Scene|null>(null),[error,setError]=useState('');
 const [clean,setClean]=useState(()=>originalSvg(initialSource)),[previewUrl,setPreviewUrl]=useState('');
 const [busy,setBusy]=useState(false);
 const [mode,setMode]=useState<'static'|'draw'>('static');
 const hasMotion=hasSvgMotion(clean);
 const [time]=useClock(mode==='draw',scene??{duration:8,fps:30} as Scene);
 useEffect(()=>{
   if(!clean){setPreviewUrl('');return;}
   const url=URL.createObjectURL(new Blob([clean],{type:'image/svg+xml'}));
   setPreviewUrl(url);
   return()=>URL.revokeObjectURL(url);
 },[clean]);
 function changeSource(value:string){
   setText(value);setScene(null);setMode('static');setError('');setClean(originalSvg(value));
 }
 async function run(value:string,baseOnly=false){
   setScene(null);setMode('static');setError('');setBusy(true);
   try{
     try{setScene(importSvg(value,'SVG motion',baseOnly));}
     catch{setScene(await importSvgIllustration(value));}
   }catch(cause){setError(cause instanceof Error?cause.message:'SVG tidak dapat diimpor.');}
   finally{setBusy(false);}
 }
 const isIllustration=!!scene?.layers[0]?.image;
 const draft=scene&&!isIllustration&&mode==='draw'?{...scene,layers:scene.layers.map(layer=>({...layer,svg:{...layer.svg!,mode:'draw' as const}}))}:scene;

 return <>
   <div className="dash-title"><div><h1>Impor SVG ke editor</h1><p>Impor SVG sebagai layer vektor atau satu layer ilustrasi.</p></div><button className="secondary compact" onClick={back}>Kembali ke Buat</button></div>
   <div className="render-layout">
     <section className="properties svg-import-form">
       <label>File SVG<input disabled={busy} type="file" accept=".svg,image/svg+xml" onChange={async event=>{
         const file=event.target.files?.[0];
         if(!file)return;
         if(file.size>200000){setError('SVG maksimal 200 KB.');return;}
         try{changeSource(await file.text());}
         catch{setError('File SVG tidak dapat dibaca.');}
       }}/></label>
       <label>SVG sumber<textarea disabled={busy} rows={7} maxLength={201000} spellCheck={false} placeholder="Tempel kode SVG" value={text} onChange={event=>{
         setText(event.target.value);setClean('');setScene(null);setMode('static');setError('');
       }}/></label>
       {hasMotion&&<p className="notice">Pratinjau asli tetap menampilkan animasi. Editor mengimpor bentuk dasar SVG sebagai layer statis.</p>}
       <div className="actions">
         <button className="primary" disabled={busy||!text.trim()} onClick={()=>{
           const current=originalSvg(text);
           setClean(current);
           if(hasSvgMotion(current)&&!hasMotion){
             setError('');return;
           }
           void run(current||text,hasMotion);
         }}>{busy?'Mengimpor…':hasMotion?'Impor bentuk dasar':'Impor SVG'}</button>
         {!text&&<button className="secondary compact" onClick={()=>changeSource(example)}>Pakai contoh</button>}
       </div>
       {error&&<p role="alert" className="render-error">{error}</p>}
     </section>
     <section className="render-preview-card svg-import-preview">
       {draft?<><h2>Pratinjau editor</h2><Preview scene={draft} time={time}/><small>{isIllustration?'1 layer ilustrasi':draft.layers.length+' layer vektor'}</small>
         {isIllustration?<p className="notice">Detail dan opasitas ilustrasi dipertahankan dalam satu layer. Atur posisi, ukuran, dan gerak layer di editor.</p>:
         <div className="svg-mode" role="group" aria-label="Animasi path">
           <button className="secondary compact" aria-pressed={mode==='static'} onClick={()=>setMode('static')}>Statis</button>
           <button className="secondary compact" aria-pressed={mode==='draw'} onClick={()=>setMode('draw')}>Garis muncul</button>
         </div>}
         <button className="primary" onClick={()=>open(draft)}>Buka editor</button>
         {previewUrl&&<details className="studio-options"><summary>Bandingkan SVG asli</summary><img src={previewUrl} alt="Pratinjau SVG asli"/></details>}
       </>:<><h2>Pratinjau SVG asli</h2>{previewUrl?<img src={previewUrl} alt="Pratinjau SVG asli"/>:<div className="empty">Tempel kode atau pilih file SVG untuk memulai.</div>}</>}
     </section>
   </div>
 </>;
}
async function raster(scene:Scene,frame:number):Promise<Uint8ClampedArray>{
 const width=160,height=Math.max(32,Math.round(width*scene.height/scene.width)),canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
 const svg=renderFrameSvg(frameTime(scene,frame),scene),url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));
 try{const img=new Image();img.src=url;await img.decode();const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas tidak tersedia.');ctx.drawImage(img,0,0,width,height);return ctx.getImageData(0,0,width,height).data;}finally{URL.revokeObjectURL(url);}
}
export function LoopStudio({scene,open,projects}:{scene:Scene;open:(s:Scene)=>void;projects:Scene[]}){
 const [source,setSource]=useState(scene),[mode,setMode]=useState<'repeat'|'pingpong'>(scene.loopMode??'repeat'),[result,setResult]=useState<LoopMetrics|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const [duration,setDuration]=useState(source.duration);
 const draft:Scene={...retimeScene(source,duration,source.fps),loopMode:mode},[time]=useClock(true,draft);
 const download=(frame:number)=>{const url=URL.createObjectURL(new Blob([renderFrameSvg(frameTime(draft,frame),draft)],{type:'image/svg+xml'}));const a=document.createElement('a');a.href=url;a.download='loop-frame-'+(frame+1)+'.svg';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
 const analyze=async()=>{setBusy(true);setError('');setResult(null);try{const n=frameCount(draft);const [a,b,c,d]=await Promise.all([raster(draft,n-2),raster(draft,n-1),raster(draft,0),raster(draft,1)]);setResult(compareLoop(a,b,c,d));}catch(e){setError(String(e));}finally{setBusy(false);}};
 return <><div className="dash-title"><div><span className="eyebrow">V7 · LOOP ENGINE</span><h1>Seamless Loop Studio</h1><p>Periksa transisi dari frame terakhir menuju awal.</p></div></div><div className="render-layout"><section className="properties"><label>Proyek<select value={source.id} onChange={e=>{const s=[scene,...projects].find(p=>p.id===e.target.value);if(s){setSource(s);setDuration(s.duration);setResult(null);}}}>{[scene,...projects.filter(p=>p.id!==scene.id)].map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label><label>Durasi loop (detik)<input type="number" min="1" max="60" value={duration} onChange={e=>{setDuration(Math.min(60,Math.max(1,Math.round(+e.target.value||1))));setResult(null);}}/></label><label>Mode loop<select aria-label="Mode loop" value={mode} onChange={e=>{setMode(e.target.value as typeof mode);setResult(null);}}><option value="repeat">Repeat</option><option value="pingpong">Ping-pong</option></select></label><button className="primary" disabled={busy} onClick={()=>void analyze()}>{busy?'Menganalisis…':'Analisis loop'}</button>{result&&<div className="properties"><h3>{result.pass?'Indikasi transisi mulus':'Perlu penyesuaian'}</h3><p>Perubahan batas: {(result.boundary*100).toFixed(2)}%</p><p>Perubahan frame sekitar: {(result.neighbor*100).toFixed(2)}%</p><p>Perbedaan gerak pixel: {(result.velocity*100).toFixed(2)}%</p><small>Heuristik raster, bukan jaminan kualitas visual. Periksa preview secara manual.</small></div>}{error&&<p role="alert">{error}</p>}<button className="secondary" onClick={()=>open({...draft,id:crypto.randomUUID(),name:(source.name+' · loop').slice(0,120)})}>Buka versi loop di editor</button></section><div className="render-right"><div className="render-preview-card"><Preview scene={draft} time={time}/><p>Preview loop · {mode}</p></div><div className="template-grid"><div className="template"><Preview scene={draft} time={frameTime(draft,frameCount(draft)-1)}/><small>Frame terakhir</small><button className="secondary compact" onClick={()=>download(frameCount(draft)-1)}>SVG akhir</button></div><div className="template"><Preview scene={draft} time={0}/><small>Frame pertama</small><button className="secondary compact" onClick={()=>download(0)}>SVG awal</button></div></div></div></div></>;
}
