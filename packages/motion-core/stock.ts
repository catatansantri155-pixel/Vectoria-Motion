import {isScene,type Scene} from './index';
import {generatorRegistry,type Kind} from './generators';
import {validId} from './layers';
import type {LoopMetrics} from './loop';
// V9 Stock Creator Studio: metadata, keyword, quality check, dan asset tracker.
// Semua fungsi di modul ini murni dan deterministik (tanpa AI/API eksternal),
// mengikuti pola generation.ts lokal.

export const stockCategories=['Abstract','Animals','Backgrounds','Business','Education','Food','Nature','Patterns','Technology','Textures'] as const;
export type StockCategory=typeof stockCategories[number];
export const maxKeywords=49,minKeywords=5,maxTitleLength=200,minTitleLength=5,maxDescriptionLength=1000;
export type MetadataStatus='draft'|'ready';
export interface StockMetadata{id:string;projectId:string;title:string;description:string;category:StockCategory|'';keywords:string[];releases:string[];status:MetadataStatus}
export interface MetadataIssue{field:'title'|'description'|'category'|'keywords'|'releases';severity:'error'|'warning';code:string;message:string}

const categoryForKind:Record<Kind,StockCategory>={orbit:'Abstract',wave:'Abstract',gradient:'Backgrounds',particles:'Abstract',geometry:'Patterns',rings:'Abstract',pattern:'Patterns',light:'Backgrounds'};
// Kosakata tema per generator untuk saran keyword stok (Bahasa Inggris, konvensi marketplace stok).
const kindKeywords:Record<Kind,string[]>={orbit:['orbit','elliptical orbit','rotating','circular motion','orbiting objects','space motion'],wave:['waves','fluid waves','flowing lines','liquid motion','smooth waves','wavy background'],gradient:['gradient','color gradient','aurora','colorful gradient','soft gradient','gradient mesh'],particles:['particles','particle background','dust','sparks','floating particles','star field'],geometry:['geometric','geometric shapes','geometry','shapes','polygon','geometric pattern'],rings:['rings','circles','pulse','radar','expanding circles','concentric circles'],pattern:['pattern','seamless pattern','repeating pattern','texture pattern','pattern background','tileable'],light:['light','glow','light trails','bokeh','neon light','luminous']};
const genericKeywords=['motion graphics','motion background','animated background','video background','loop','animation','digital art','abstract background'];
const colorNames:[string,string][]=[['#ef4444','red'],['#f97316','orange'],['#fbbf24','yellow'],['#fde047','yellow'],['#22c55e','green'],['#34d399','green'],['#22d3ee','cyan'],['#38bdf8','blue'],['#6366f1','blue'],['#818cf8','purple'],['#a78bfa','purple'],['#ec4899','pink'],['#f472b6','pink'],['#ffffff','white'],['#f8fafc','white'],['#94a3b8','gray'],['#475569','gray'],['#000000','black'],['#101321','dark blue']];
export function colorKeyword(hex:string):string{
  const target=parseInt(hex.slice(1),16);
  let best='colorful',distance=Infinity;
  for(const [candidate,name] of colorNames){const value=parseInt(candidate.slice(1),16);let d=0;for(const shift of [16,8,0])d+=Math.abs(((target>>shift)&255)-((value>>shift)&255));if(d<distance){distance=d;best=name;}}
  return best;
}
const stopwords=new Set(['the','a','an','of','dan','yang','di','ke','dari','untuk','dengan','motion','studio','vectoria']);
export function suggestKeywords(scene:Scene):string[]{
  if(!isScene(scene))throw Error('Scene tidak valid.');
  const found:string[]=[];
  const add=(word:string)=>{const w=word.trim().toLowerCase();if(w&&!found.includes(w))found.push(w);};
  for(const layer of scene.layers)for(const word of kindKeywords[layer.kind])add(word);
  for(const word of genericKeywords)add(word);
  if(scene.loopMode==='pingpong')add('ping pong loop');else add('seamless loop');
  add(scene.height>scene.width?'vertical video':scene.height===scene.width?'square video':'horizontal video');
  for(const layer of scene.layers){add(colorKeyword(layer.color));add(colorKeyword(scene.background));}
  for(const word of scene.name.toLowerCase().split(/[^a-z0-9]+/))if(word.length>2&&!stopwords.has(word))add(word);
  return found.slice(0,maxKeywords);
}
const titleCase=(text:string)=>text.replace(/\b\w/g,c=>c.toUpperCase());
export function generateMetadata(scene:Scene,id:string=crypto.randomUUID()):StockMetadata{
  if(!isScene(scene))throw Error('Scene tidak valid.');
  const kinds=[...new Set(scene.layers.map(l=>l.kind))];
  const names=kinds.map(k=>generatorRegistry[k].name);
  const orientation=scene.height>scene.width?'Vertical':scene.height===scene.width?'Square':'Widescreen';
  const title=(titleCase(scene.name.trim()||names[0])+' — '+names.join(' & ')+' Motion Background '+orientation).slice(0,maxTitleLength);
  const description=('Animated '+names.join(', ').toLowerCase()+' motion graphics background. '+scene.width+'x'+scene.height+' at '+scene.fps+' fps, '+scene.duration+' seconds, '+(scene.loopMode==='pingpong'?'ping-pong loop':'seamless looping')+', '+scene.layers.length+' layer'+(scene.layers.length>1?'s':'')+'. Suitable for video projects, presentations, websites and social media backgrounds.').slice(0,maxDescriptionLength);
  return {id,projectId:scene.id,title,description,category:categoryForKind[scene.layers[0].kind],keywords:suggestKeywords(scene),releases:[],status:'draft'};
}
export function validMetadataShape(value:unknown):value is StockMetadata{
  if(!value||typeof value!=='object')return false;
  const m=value as Partial<StockMetadata>;
  return validId(m.id)&&typeof m.projectId==='string'&&m.projectId.length>0&&m.projectId.length<=128&&typeof m.title==='string'&&typeof m.description==='string'&&(m.category===''||stockCategories.includes(m.category as StockCategory))&&Array.isArray(m.keywords)&&m.keywords.every(k=>typeof k==='string')&&Array.isArray(m.releases)&&m.releases.every(r=>typeof r==='string'&&r.length>0&&r.length<=120)&&(m.status==='draft'||m.status==='ready');
}
// Kata terlarang: merek dagang marketplace/kamera/brand besar dan klaim menyesatkan.
export const bannedKeywordTerms=['adobe','shutterstock','getty','freepik','istock','dreamstime','nike','apple','samsung','google','microsoft','disney','free download','copyrighted'];
export function validateMetadata(meta:StockMetadata):MetadataIssue[]{
  const issues:MetadataIssue[]=[];
  const push=(field:MetadataIssue['field'],severity:MetadataIssue['severity'],code:string,message:string)=>issues.push({field,severity,code,message});
  if(!validMetadataShape(meta)){push('title','error','shape','Struktur metadata tidak valid.');return issues;}
  if(meta.title.trim().length<minTitleLength)push('title','error','title-short','Judul minimal '+minTitleLength+' karakter.');
  if(meta.title.length>maxTitleLength)push('title','error','title-long','Judul maksimal '+maxTitleLength+' karakter.');
  if(/^\d+$/.test(meta.title.trim()))push('title','warning','title-numeric','Judul sebaiknya deskriptif, bukan hanya angka.');
  if(meta.description.trim().length<10)push('description','error','description-short','Deskripsi minimal 10 karakter.');
  if(meta.description.length>maxDescriptionLength)push('description','error','description-long','Deskripsi maksimal '+maxDescriptionLength+' karakter.');
  if(!meta.category)push('category','error','category-required','Kategori stok wajib dipilih.');
  const keywords=meta.keywords.map(k=>k.trim().toLowerCase());
  if(keywords.length<minKeywords)push('keywords','error','keywords-few','Keyword minimal '+minKeywords+' buah (sekarang '+keywords.length+').');
  if(keywords.length>maxKeywords)push('keywords','error','keywords-many','Keyword maksimal '+maxKeywords+' buah (sekarang '+keywords.length+').');
  if(new Set(keywords).size!==keywords.length)push('keywords','error','keywords-duplicate','Ada keyword duplikat.');
  for(const keyword of keywords){
    if(!keyword)push('keywords','error','keywords-empty','Ada keyword kosong.');
    else if(keyword.length>30)push('keywords','warning','keyword-long','Keyword "'+keyword.slice(0,24)+'…" lebih dari 30 karakter.');
    else if(!/^[a-z0-9][a-z0-9 -]*$/.test(keyword))push('keywords','warning','keyword-format','Keyword "'+keyword+'" sebaiknya huruf kecil, angka, spasi, atau tanda hubung.');
    for(const banned of bannedKeywordTerms)if(keyword.includes(banned))push('keywords','error','keyword-banned','Keyword mengandung kata terlarang/merek: "'+banned+'".');
  }
  for(const banned of bannedKeywordTerms)if(meta.title.toLowerCase().includes(banned))push('title','error','title-banned','Judul mengandung kata terlarang/merek: "'+banned+'".');
  return issues;
}
export const metadataErrors=(meta:StockMetadata)=>validateMetadata(meta).filter(i=>i.severity==='error');

// --- Quality check ---
export type QualityStatus='pass'|'warning'|'fail';
export interface QualityCheckItem{name:string;status:QualityStatus;detail:string}
export interface QualityReport{score:number;grade:'A'|'B'|'C'|'D';passed:boolean;checks:QualityCheckItem[]}
export interface QualityInput{scene:Scene;loop?:LoopMetrics|null;similarPairs?:number;metadata?:StockMetadata}
const stockSizes=['1920x1080','2048x1080','3840x2160','4096x2160','4096x2304','1080x1920','2160x3840','2160x4096','2304x4096','1080x1080','2160x2160'];
export function qualityCheck(input:QualityInput):QualityReport{
  const {scene}=input;
  if(!isScene(scene))throw Error('Scene tidak valid.');
  const checks:QualityCheckItem[]=[];
  const add=(name:string,status:QualityStatus,detail:string)=>checks.push({name,status,detail});
  const sizeKey=scene.width+'x'+scene.height;
  if(stockSizes.includes(sizeKey))add('Resolusi standar stok','pass',sizeKey+' termasuk resolusi yang diterima Adobe Stock.');
  else if(Math.min(scene.width,scene.height)>=720)add('Resolusi standar stok','warning',sizeKey+' bukan resolusi standar stok; pertimbangkan preset Full HD/4K.');
  else add('Resolusi standar stok','fail',sizeKey+' di bawah HD 720p; terlalu kecil untuk aset stok video.');
  if(scene.duration>=5&&scene.duration<=60)add('Durasi stok','pass',scene.duration+' detik dalam rentang 5–60 detik.');
  else add('Durasi stok','warning',scene.duration+' detik; stok video umumnya minimal 5 detik.');
  add('Frame rate',scene.fps>=24?'pass':'warning',scene.fps+' fps.');
  if(input.loop===undefined||input.loop===null)add('Loop seamless','warning','Loop belum dianalisis; jalankan Loop Studio untuk memeriksa batas loop.');
  else if(input.loop.pass)add('Loop seamless','pass','Analisis batas loop lulus (boundary '+(input.loop.boundary*100).toFixed(2)+'%).');
  else add('Loop seamless','fail','Batas loop terlihat meloncat (boundary '+(input.loop.boundary*100).toFixed(2)+'%); perbaiki frame akhir atau gunakan ping-pong.');
  if(input.similarPairs===undefined)add('Kemiripan batch','warning','Kemiripan antarvarian belum diperiksa di Batch Studio.');
  else if(input.similarPairs===0)add('Kemiripan batch','pass','Tidak ada varian yang terdeteksi terlalu mirip.');
  else add('Kemiripan batch','warning',input.similarPairs+' pasangan varian terdeteksi mirip; tinjau sebelum submit stok.');
  const hidden=scene.layers.filter(l=>!l.visible||l.transform.opacity===0);
  if(!scene.layers.length)add('Layer komposisi','fail','Scene tidak memiliki layer.');
  else if(hidden.length)add('Layer komposisi','warning',hidden.length+' layer tersembunyi atau opacity 0 akan ikut/tidak ikut render sesuai visibilitas.');
  else add('Layer komposisi','pass',scene.layers.length+' layer terlihat dan aktif.');
  if(input.metadata){
    const errors=metadataErrors(input.metadata),warnings=validateMetadata(input.metadata).filter(i=>i.severity==='warning');
    if(errors.length)add('Metadata stok','fail',errors.length+' masalah metadata harus diperbaiki: '+errors[0].message);
    else if(warnings.length)add('Metadata stok','warning',warnings.length+' saran metadata: '+warnings[0].message);
    else add('Metadata stok','pass','Judul, kategori, dan '+input.metadata.keywords.length+' keyword lolos validasi.');
  }else add('Metadata stok','warning','Metadata stok belum dibuat di Stock Studio.');
  const fails=checks.filter(c=>c.status==='fail').length,warnings=checks.filter(c=>c.status==='warning').length;
  const score=Math.max(0,Math.min(100,100-fails*25-warnings*8));
  return {score,grade:score>=90?'A':score>=75?'B':score>=60?'C':'D',passed:fails===0,checks};
}

// --- Asset tracker (katalog aset lokal) ---
export const assetStatuses=['draft','rendered','qc-passed','submitted','approved','rejected'] as const;
export type AssetStatus=typeof assetStatuses[number];
export const assetFormats=['mp4','webm','mov','svg','json'] as const;
export type AssetFormat=typeof assetFormats[number];
export interface StockAsset{id:string;fileName:string;projectId:string;format:AssetFormat;width:number;height:number;status:AssetStatus;createdAt:number;updatedAt:number;metadataId:string|null}
export const assetTransitions:Record<AssetStatus,AssetStatus[]>={draft:['rendered'],'rendered':['qc-passed','draft'],'qc-passed':['submitted','rendered'],submitted:['approved','rejected'],approved:[],rejected:['draft','rendered']};
export function validAsset(value:unknown):value is StockAsset{
  if(!value||typeof value!=='object')return false;
  const a=value as Partial<StockAsset>;
  return validId(a.id)&&typeof a.fileName==='string'&&a.fileName.length>0&&a.fileName.length<=160&&typeof a.projectId==='string'&&a.projectId.length>0&&a.projectId.length<=128&&assetFormats.includes(a.format as AssetFormat)&&Number.isInteger(a.width)&&Number.isInteger(a.height)&&(a.width??0)>=0&&(a.height??0)>=0&&assetStatuses.includes(a.status as AssetStatus)&&Number.isFinite(a.createdAt)&&Number.isFinite(a.updatedAt)&&(a.metadataId===null||validId(a.metadataId));
}
export function createAsset(input:{fileName:string;projectId:string;format:AssetFormat;width:number;height:number;metadataId?:string|null},id:string=crypto.randomUUID(),now:number=Date.now()):StockAsset{
  const asset:StockAsset={id,fileName:input.fileName,projectId:input.projectId,format:input.format,width:input.width,height:input.height,status:'draft',createdAt:now,updatedAt:now,metadataId:input.metadataId??null};
  if(!validAsset(asset))throw Error('Data aset tidak valid.');
  return asset;
}
export function addAsset(list:StockAsset[],asset:StockAsset):StockAsset[]{
  if(!validAsset(asset)||list.some(a=>a.id===asset.id))throw Error('Aset tidak valid atau ID sudah dipakai.');
  return [...list,asset];
}
export function updateAsset(list:StockAsset[],id:string,patch:Partial<Pick<StockAsset,'fileName'|'format'|'width'|'height'|'metadataId'>>,now:number=Date.now()):StockAsset[]{
  const current=list.find(a=>a.id===id);if(!current)throw Error('Aset tidak ditemukan.');
  const next:StockAsset={...current,...patch,updatedAt:now};
  if(!validAsset(next))throw Error('Perubahan aset tidak valid.');
  return list.map(a=>a.id===id?next:a);
}
export function removeAsset(list:StockAsset[],id:string):StockAsset[]{return list.filter(a=>a.id!==id);}
export function transitionAsset(list:StockAsset[],id:string,status:AssetStatus,now:number=Date.now()):StockAsset[]{
  const current=list.find(a=>a.id===id);if(!current)throw Error('Aset tidak ditemukan.');
  if(!assetTransitions[current.status].includes(status))throw Error('Transisi status '+current.status+' → '+status+' tidak diizinkan.');
  return list.map(a=>a.id===id?{...a,status,updatedAt:now}:a);
}
export function filterAssets(list:StockAsset[],status:AssetStatus|'all'):StockAsset[]{return status==='all'?[...list]:list.filter(a=>a.status===status);}
export interface AssetStats{total:number;byStatus:Record<AssetStatus,number>;approved:number;inReview:number}
export function assetStats(list:StockAsset[]):AssetStats{
  const byStatus=Object.fromEntries(assetStatuses.map(s=>[s,0])) as Record<AssetStatus,number>;
  for(const asset of list)byStatus[asset.status]++;
  return {total:list.length,byStatus,approved:byStatus.approved,inReview:byStatus.submitted};
}
export const maxAssetsBytes=1024*1024;
export function serializeAssets(list:StockAsset[]):string{
  if(!list.every(validAsset))throw Error('Daftar aset tidak valid.');
  return JSON.stringify(list,null,2);
}
export function parseAssets(json:string):StockAsset[]{
  if(json.length>maxAssetsBytes)throw Error('Ukuran katalog aset melebihi 1 MB.');
  let data:unknown;try{data=JSON.parse(json);}catch{throw Error('Format JSON tidak valid.');}
  if(!Array.isArray(data)||data.length>1000||!data.every(validAsset)||new Set(data.map(a=>(a as StockAsset).id)).size!==data.length)throw Error('Katalog aset tidak valid.');
  return (data as StockAsset[]).map(a=>({...a}));
}
const assetKey='vectoria-motion-stock-assets-v1';
export function readAssets(storage:Pick<Storage,'getItem'>):StockAsset[]{
  try{return parseAssets(storage.getItem(assetKey)??'[]');}catch{return [];}
}
export function saveAssets(storage:Pick<Storage,'setItem'>,list:StockAsset[]){
  if(!list.every(validAsset))throw new Error('Daftar aset tidak valid.');
  storage.setItem(assetKey,JSON.stringify(list));
}
const metadataKey='vectoria-motion-stock-metadata-v1';
export function readMetadata(storage:Pick<Storage,'getItem'>):StockMetadata[]{
  try{const data:unknown=JSON.parse(storage.getItem(metadataKey)??'[]');return Array.isArray(data)?data.filter(validMetadataShape):[];}catch{return [];}
}
export function saveMetadata(storage:Pick<Storage,'setItem'>,list:StockMetadata[]){
  if(!list.every(validMetadataShape))throw new Error('Metadata tidak valid.');
  storage.setItem(metadataKey,JSON.stringify(list));
}
