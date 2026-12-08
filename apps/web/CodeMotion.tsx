import {useEffect,useState} from 'react';
import {Code2,Copy,Download,Play,Sparkles} from 'lucide-react';

const example = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180"><circle cx="160" cy="90" r="48" fill="none" stroke="#aaa0ff" stroke-width="2"/><circle cx="208" cy="90" r="9" fill="#c6bbff"><animateTransform attributeName="transform" type="rotate" from="0 160 90" to="360 160 90" dur="4s" repeatCount="indefinite"/></circle></svg>';
const namespace = 'http://www.w3.org/2000/svg';
const elements = new Set('svg g path rect circle ellipse line polygon polyline animate animateTransform'.split(' '));
const attributes = new Set('viewBox width height d x y rx ry cx cy r x1 x2 y1 y2 points fill fill-opacity opacity stroke stroke-width stroke-opacity stroke-linecap stroke-linejoin stroke-dasharray stroke-dashoffset pathLength transform attributeName type from to values dur repeatCount keyTimes keySplines calcMode'.split(' '));
const clockOffset = /^[+-]?(?:\d+(?:\.\d+)?(?:h|min|ms|s)?|(?:\d+:)?[0-5]\d:[0-5]\d(?:\.\d+)?)$/;
const animated = new Set('x y rx ry cx cy r x1 x2 y1 y2 width height points d fill stroke opacity fill-opacity stroke-opacity stroke-width stroke-dasharray stroke-dashoffset'.split(' '));
const solidPaint = /^(?:#[0-9a-f]{3,8}|[a-z]+|(?:rgba?|hsla?)\([\d\s.,%+/-]+\))$/i;
const paintValues = ['from','to','values'];

export function readMotionCode(input: string) {
 if(input.length>201000 || /<!DOCTYPE|<!ENTITY/i.test(input)) throw Error('Gunakan SVG maksimal 200 ribu karakter tanpa deklarasi DOCTYPE.');
 const parser = new DOMParser();
 let parsed = parser.parseFromString(input.trim(),'image/svg+xml');
 if(parsed.documentElement.localName!=='svg' || parsed.querySelector('parsererror')){
   // Chat replies can include Markdown fences, prose and escaped punctuation.
   const normalized = input
     .replace(/^[\t ]*(?:(?:>[\t ]*)|(?:&#(?:x20|32|x09|9);[\t ]*))+/gim,'')
     .replace(/\\([!"#$%&'()*+,./:;<=>?@[\]^_`{|}~-])/g,'$1')
     .replace(/\\[\t ]*(?=\r?$)/gm,'');
   const svg = normalized.match(/<svg(?=[\s>])[\s\S]*<\/svg\s*>/i)?.[0];
   if(!svg) throw Error('Kode belum lengkap. Jawaban AI harus memuat pembuka <svg …> dan penutup </svg>.');
   if(svg.length>200000) throw Error('Gunakan SVG maksimal 200 ribu karakter.');
   parsed = parser.parseFromString(svg,'image/svg+xml');
 }else if(input.trim().length>200000){
   throw Error('Gunakan SVG maksimal 200 ribu karakter.');
 }
 const root = parsed.documentElement;
 if(parsed.querySelector('parsererror')) throw Error('Tag atau atribut SVG belum valid. Minta AI memperbaiki kode dalam satu blok kode SVG, lalu tempel ulang.');
 if(root.localName!=='svg' || root.namespaceURI!==namespace) throw Error('Kode harus dimulai dengan <svg dan menyertakan xmlns="http://www.w3.org/2000/svg".');
 const box = root.getAttribute('viewBox')?.trim().split(/[\s,]+/).map(Number);
 if(box?.length!==4 || box.some(value=>!Number.isFinite(value)) || box[2]<=0 || box[3]<=0) throw Error('SVG membutuhkan viewBox dengan ukuran positif.');
 const nodes = [root,...root.querySelectorAll('*')];
 if(nodes.length>400 || nodes.length<2) throw Error('Gunakan SVG dengan 1–399 elemen.');
 for(const node of nodes){
   if(node.namespaceURI!==namespace || !elements.has(node.localName)) throw Error('Elemen SVG tidak didukung: '+node.localName);
   const isAnimation=node.localName==='animate'||node.localName==='animateTransform';
   for(const attribute of node.attributes){
     if(node===root && attribute.name==='xmlns' && attribute.value===namespace) continue;
     if(!attribute.namespaceURI && attribute.name==='begin' && isAnimation){
       if(!attribute.value.split(';').every(value=>clockOffset.test(value.trim()))) throw Error('Gunakan waktu mulai numerik pada begin, misalnya 0.5s atau 500ms.');
       continue;
     }
     if(!attribute.namespaceURI && attribute.name==='attributeType' && isAnimation && ['XML','CSS','auto'].includes(attribute.value))continue;
     if(attribute.namespaceURI || !attributes.has(attribute.name) || /url\s*\(/i.test(attribute.value)) throw Error('Atribut SVG tidak didukung: '+attribute.name);
   }
   if(isAnimation){
     const target=node.getAttribute('attributeName')??'';
     const validTarget=node.localName==='animateTransform'?target==='transform':animated.has(target);
     if(!validTarget){
       const detail=target==='transform'?' Gunakan <animateTransform> untuk rotasi, skala, atau perpindahan.':'';
       throw Error('Target animasi SVG tidak didukung: '+(target||'(attributeName kosong)')+'.'+detail);
     }
     if(target==='fill'||target==='stroke'){
       const validPaint=paintValues.every(name=>!node.hasAttribute(name)
         || node.getAttribute(name)!.split(';').every(value=>solidPaint.test(value.trim())));
       if(!validPaint)throw Error('Gunakan warna solid dalam animasi '+target+'.');
     }
   }
 }
 const walker = parsed.createTreeWalker(root, 128 | 64);
 const removable: Node[] = [];
 while(walker.nextNode()) removable.push(walker.currentNode);
 removable.forEach(node=>node.parentNode?.removeChild(node));
 return new XMLSerializer().serializeToString(root);
}

interface MotionDraft {code:string;idea:string}
export function CodeMotion({draft,onDraft,instant,image,onImport}:{
 draft:MotionDraft;onDraft:(value:MotionDraft)=>void;instant:()=>void;image:()=>void;onImport:(source:string)=>void;
}){
 const {idea,code}=draft;
 const [prompt,setPrompt]=useState('');
 const setIdea=(value:string)=>onDraft({...draft,idea:value});
 const setCode=(value:string)=>onDraft({...draft,code:value});
 const [svg,setSvg]=useState(''),[url,setUrl]=useState(''),[revision,setRevision]=useState(0);
 const [error,setError]=useState(''),[notice,setNotice]=useState('');
 const [showPreview,setShowPreview]=useState(()=>!matchMedia('(prefers-reduced-motion: reduce)').matches);
 useEffect(()=>{
   if(!svg)return;
   const next=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));
   setUrl(next);
   return ()=>URL.revokeObjectURL(next);
 },[svg,revision]);
 function apply(source:string){
   setError('');setNotice('');
   try{setSvg(readMotionCode(source));setRevision(value=>value+1);}
   catch(cause){setSvg('');setUrl('');setError(cause instanceof Error?cause.message:'SVG gagal dibaca.');}
 }
 function makePrompt(){
   setNotice('');
   setPrompt('Buat satu SVG animasi mandiri berdasarkan ide ini: '+idea.trim()+'\n\nTampilkan SVG lengkap di dalam satu blok kode Markdown bertanda svg agar tersedia tombol Salin kode. Jangan tulis penjelasan di luar blok kode. Mulai dengan tag <svg yang memiliki xmlns="http://www.w3.org/2000/svg" dan viewBox="0 0 1920 1080". Gunakan bentuk dasar SVG, warna solid, dan animasi SMIL dengan <animate> untuk posisi (x, y, cx, cy), ukuran (width, height, r), warna solid (fill, stroke), atau opacity. Gunakan <animateTransform> untuk translate, scale atau rotate. Jika perlu jeda, gunakan begin berupa waktu numerik seperti 0.5s. Buat loop mulus 6 detik dengan repeatCount="indefinite". Hindari style, class, id, skrip, gambar, teks, gradient, filter dan tautan eksternal supaya hasilnya bisa dipratinjau di Vectoria Motion.');
 }
 async function copy(){
   try{await navigator.clipboard.writeText(prompt);setNotice('Prompt disalin. Tempel ke AI pilihanmu.');}
   catch{setNotice('Pilih dan salin teks prompt secara manual.');}
 }
 return <><div className="dash-title"><div><h1>Buat animasi</h1><p>Rangkai prompt, tempel SVG dari AI, lalu lihat gerakannya.</p></div><button className="secondary compact" onClick={instant}><Sparkles size={16}/> Generator instan</button></div>
 <div className="code-motion-grid">
 <div className="code-motion-inputs">
 <section className="properties code-motion-card"><h2>Ide animasi</h2>
 <label>Ceritakan gerakannya<textarea rows={3} maxLength={1000} value={idea} placeholder="Contoh: titik cahaya mengorbit perlahan" onChange={event=>{setIdea(event.target.value);setPrompt('');setNotice('');}}/></label>
 <button className="primary" disabled={!idea.trim()} onClick={makePrompt}><Sparkles size={16}/> Buat prompt</button>
 {prompt&&<><label>Prompt untuk AI<textarea readOnly rows={5} value={prompt}/></label><button className="secondary compact" onClick={()=>void copy()}><Copy size={16}/> Salin prompt</button></>}
 <p role="status" className="code-motion-status">{notice}</p></section>
 <section className="properties code-motion-card"><h2>Kode animasi</h2>
 <label>Tempel SVG dari ChatGPT, Gemini, atau AI pilihanmu<textarea rows={6} maxLength={201000} spellCheck={false} value={code} placeholder={'<svg viewBox="0 0 1920 1080">…</svg>'} onChange={event=>{setCode(event.target.value);setSvg('');setUrl('');setError('');}}/></label>
 <div className="actions"><button className="primary" disabled={!code.trim()} onClick={()=>apply(code)}><Play size={16}/> Lihat animasi</button><button className="secondary compact" onClick={()=>{setCode(example);apply(example);}}>Pakai contoh</button></div>
 {error&&<p role="alert" className="render-error">{error}</p>}</section>
 </div>
 <section className="render-preview-card code-motion-card"><h2>Pratinjau</h2>
 <div className="code-motion-preview">{svg&&url&&showPreview?<img src={url} alt="Pratinjau animasi SVG"/>:<div className="empty"><Code2 size={26}/>{svg?'Animasi siap diputar.':'Tempel kode atau pakai contoh untuk memulai.'}</div>}</div>
 {svg&&url&&<div className="actions">{!showPreview&&<button className="secondary compact" onClick={()=>setShowPreview(true)}><Play size={16}/> Putar</button>}<a className="secondary compact" download="vectoria-motion.svg" href={url}><Download size={16}/> Unduh SVG animasi</a></div>}
 <small>Generator instan bisa langsung digunakan untuk membuat proyek editor dan mengekspor video.</small></section>
 </div>
 <details className="properties studio-options create-options"><summary>Alat impor</summary><div className="actions">
  <button className="secondary compact" onClick={image}>Palet dari gambar</button>
  <button className="secondary compact" onClick={()=>onImport(code)}>Impor SVG ke editor</button>
 </div></details></>;
}
