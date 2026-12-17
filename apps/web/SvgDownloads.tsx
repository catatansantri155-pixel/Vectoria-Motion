import {useEffect,useRef,useState} from 'react';
import {Download} from 'lucide-react';
import {loadStaticSvgImage} from './svgImage';
import {recordSvgMp4,svgMp4MimeType} from './svgVideo';

const rasterFormats=[
 {label:'PNG',extension:'png',mime:'image/png'},
 {label:'JPG',extension:'jpg',mime:'image/jpeg'},
 {label:'WebP',extension:'webp',mime:'image/webp'},
] as const;
type RasterFormat=typeof rasterFormats[number];

async function rasterize(svg:string,format:RasterFormat){
 const {image,width,height}=await loadStaticSvgImage(svg,4096,4096*2304);
 const canvas=document.createElement('canvas');
 canvas.width=width;canvas.height=height;
 const context=canvas.getContext('2d');
 if(!context)throw Error('Browser ini tidak bisa membuat gambar.');
 if(format.extension==='jpg'){
   context.fillStyle='#ffffff';
   context.fillRect(0,0,width,height);
 }
 context.drawImage(image,0,0,width,height);
 const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,format.mime,0.94));
 if(blob?.type!==format.mime)throw Error('Browser ini tidak mendukung ekspor '+format.label+'. Pilih format lain.');
 return blob;
}

export function SvgDownloads({svg,url}:{svg:string;url:string}){
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 const [videoProgress,setVideoProgress]=useState<number|null>(null);
 const [videoMimeType]=useState(svgMp4MimeType);
 const operation=useRef<AbortController|null>(null);
 useEffect(()=>()=>operation.current?.abort(),[]);
 async function download(format:RasterFormat|'mp4'){
   if(operation.current)return;
   const controller=new AbortController();
   operation.current=controller;
   setBusy(true);setError('');
   try{
     if(format==='mp4')setVideoProgress(0);
     const data=format==='mp4'
       ? await recordSvgMp4(svg,controller.signal,setVideoProgress)
       : await rasterize(svg,format);
     const extension=format==='mp4'?format:format.extension;
     if(controller.signal.aborted)return;
     const href=URL.createObjectURL(data);
     const link=document.createElement('a');
     link.download='vectoria-motion.'+extension;
     link.href=href;
     document.body.append(link);
     link.click();
     link.remove();
     window.setTimeout(()=>URL.revokeObjectURL(href),30_000);
   }catch(cause){
     if(!controller.signal.aborted)setError(cause instanceof Error?cause.message:'Gambar gagal dibuat.');
   }finally{
     operation.current=null;
     if(!controller.signal.aborted){setBusy(false);setVideoProgress(null);}
   }
 }

 return <section className="svg-downloads" aria-label="Format unduhan">
   <div className="actions">
     <a className="secondary compact" download="vectoria-motion.svg" href={url} aria-label="Unduh SVG animasi"><Download size={16}/> SVG</a>
     <button className="primary compact" disabled={busy} aria-label="Unduh MP4" onClick={()=>void download('mp4')}><Download size={16}/> MP4</button>
     {rasterFormats.map(format=><button key={format.extension} className="secondary compact" disabled={busy}
       aria-label={'Unduh '+format.label} onClick={()=>void download(format)}>{format.label}</button>)}
   </div>
   <small>SVG menyimpan animasi. PNG, JPG, dan WebP menyimpan gambar diam dari bentuk dasar SVG.</small>
   <small>
     MP4 merekam 6 detik pertama{videoMimeType?.includes('avc1')?' dalam H.264':''}. Tetap di tab ini sampai selesai.
   </small>
   {videoMimeType==='video/mp4'&&<small>Browser ini memakai codec MP4 bawaan. Untuk Adobe Stock, gunakan browser yang menawarkan H.264.</small>}
   {busy&&<small role="status">{videoProgress===null?'Menyiapkan gambar…':'Menyiapkan MP4 · '+videoProgress+'%'}</small>}
   {error&&<p role="alert" className="render-error">{error}</p>}
 </section>;
}
