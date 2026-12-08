import {useEffect,useState} from 'react';
import {Code2,Copy,Download,Play,Sparkles} from 'lucide-react';

const example = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180"><circle cx="160" cy="90" r="48" fill="none" stroke="#aaa0ff" stroke-width="2"/><circle cx="208" cy="90" r="9" fill="#c6bbff"><animateTransform attributeName="transform" type="rotate" from="0 160 90" to="360 160 90" dur="4s" repeatCount="indefinite"/></circle></svg>';
const namespace = 'http://www.w3.org/2000/svg';
const elements = new Set('svg g path rect circle ellipse line polygon polyline animate animateTransform'.split(' '));
const attributes = new Set('viewBox width height d x y rx ry cx cy r x1 x2 y1 y2 points fill fill-opacity opacity stroke stroke-width stroke-opacity stroke-linecap stroke-linejoin transform attributeName type from to values dur repeatCount keyTimes keySplines calcMode'.split(' '));
const animated = new Set('x y rx ry cx cy r opacity fill-opacity stroke-opacity stroke-width transform'.split(' '));

export function readMotionCode(input: string) {
 const source = input.replace(/^\s*```(?:svg|xml)?[^\S\r\n]*\r?\n([\s\S]*?)\r?\n```\s*$/i,'$1')
   // Rich-text copy can encode indentation and escape XML tag brackets.
   .replace(/^(?:[^\S\r\n]|&#(?:x20|32);)+/gim,'')
   .replace(/\\(?=<\/?[a-z]|>)/gi,'')
   .replace(/>\\[ \t]*(?=\r?$)/gm,'>')
   .trim();
 if(source.length>200000 || /<!DOCTYPE|<!ENTITY/i.test(source)) throw Error('Gunakan SVG maksimal 200 ribu karakter tanpa deklarasi DOCTYPE.');
 const parsed = new DOMParser().parseFromString(source,'image/svg+xml');
 const root = parsed.documentElement;
 if(parsed.querySelector('parsererror')) throw Error('Kode SVG tidak bisa dibaca. Salin kode dari <svg …> sampai </svg> memakai tombol Salin kode di jawaban AI.');
 if(root.localName!=='svg' || root.namespaceURI!==namespace) throw Error('Kode harus dimulai dengan <svg dan menyertakan xmlns="http://www.w3.org/2000/svg".');
 const box = root.getAttribute('viewBox')?.trim().split(/[\s,]+/).map(Number);
 if(box?.length!==4 || box.some(value=>!Number.isFinite(value)) || box[2]<=0 || box[3]<=0) throw Error('SVG membutuhkan viewBox dengan ukuran positif.');
 const nodes = [root,...root.querySelectorAll('*')];
 if(nodes.length>400 || nodes.length<2) throw Error('Gunakan SVG dengan 1–399 elemen.');
 for(const node of nodes){
   if(node.namespaceURI!==namespace || !elements.has(node.localName)) throw Error('Elemen SVG tidak didukung: '+node.localName);
   for(const attribute of node.attributes){
     if(node===root && attribute.name==='xmlns' && attribute.value===namespace) continue;
     if(attribute.namespaceURI || !attributes.has(attribute.name) || /url\s*\(/i.test(attribute.value)) throw Error('Atribut SVG tidak didukung: '+attribute.name);
   }
   if(node.localName==='animate'||node.localName==='animateTransform'){
     const target=node.getAttribute('attributeName')??'';
     if(!animated.has(target) || (node.localName==='animateTransform')!==(target==='transform')) throw Error('Target animasi SVG tidak didukung.');
   }
 }
 const walker = parsed.createTreeWalker(root, 128 | 64);
 const removable: Node[] = [];
 while(walker.nextNode()) removable.push(walker.currentNode);
 removable.forEach(node=>node.parentNode?.removeChild(node));
 return new XMLSerializer().serializeToString(root);
}

export function CodeMotion({instant}:{instant:()=>void}){
 const [idea,setIdea]=useState(''),[prompt,setPrompt]=useState(''),[code,setCode]=useState('');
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
   setPrompt('Buat satu SVG animasi mandiri berdasarkan ide ini: '+idea.trim()+'\n\nKeluarkan hanya kode SVG lengkap dengan xmlns="http://www.w3.org/2000/svg" dan viewBox="0 0 1920 1080". Gunakan bentuk dasar SVG, warna solid, dan animasi SMIL dengan <animate> untuk posisi, ukuran atau opacity, atau <animateTransform> untuk translate, scale atau rotate. Buat loop mulus 6 detik dengan repeatCount="indefinite". Hindari style, class, id, skrip, gambar, teks, gradient, filter dan tautan eksternal supaya hasilnya bisa dipratinjau di Vectoria Motion.');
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
 </div></>;
}
