import type {IncomingMessage,ServerResponse} from 'node:http';
import {createReadStream} from 'node:fs';
import {stat} from 'node:fs/promises';
import {mediaType,validRequest,type Capabilities,type RenderRequest,type RenderSettings} from '../../packages/rendering/spec';
import {assertSafeValue,createRateLimiter,securityHeaders} from '../../packages/motion-core/security';
import {detectCapabilities} from './worker';
import {RenderQueue} from './queue';
import {ZipFile} from 'yazl';
import type {Readable} from 'node:stream';
import {inspectVideo,compareVideos} from './quality';
const maxBody=2*1024*1024;
const json=(res:ServerResponse,status:number,data:unknown)=>{
  res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store',...securityHeaders});res.end(JSON.stringify(data));
};
// Batas sederhana untuk worker lokal satu pengguna: maks 60 POST per menit.
const allowPost=createRateLimiter(60,60000);
function localRequest(req:IncomingMessage){
  const ip=req.socket.remoteAddress??'';
  if(!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(ip))return false;
  const host=req.headers.host??'';
  try{if(!['127.0.0.1','localhost','[::1]'].includes(new URL('http://'+host).hostname))return false;}catch{return false;}
  if(req.headers.origin){try{if(new URL(req.headers.origin).host!==host)return false;}catch{return false;}}
  return true;
}
async function body(req:IncomingMessage):Promise<unknown>{
  if(!req.headers['content-type']?.startsWith('application/json'))throw new Error('Gunakan application/json.');
  const declared=Number(req.headers['content-length']??0);
  if(declared>maxBody)throw new Error('Ukuran request melebihi batas.');
  const chunks:Buffer[]=[];let length=0;
  for await(const chunk of req){length+=chunk.length;if(length>maxBody)throw new Error('Ukuran request melebihi batas.');chunks.push(Buffer.from(chunk));}
  const value:unknown=JSON.parse(Buffer.concat(chunks).toString('utf8'));
  if(Array.isArray(value)){if(value.length>5)throw Error('Maksimal lima pekerjaan.');for(const item of value)assertSafeValue(item);}
  else assertSafeValue(value);
  return value;
}
const safeName=(name:string)=>name.replace(/[^a-zA-Z0-9_-]+/g,'-').slice(0,100)||'vectoria-motion';
export function createRenderApi(queue=new RenderQueue(),capabilityProbe=detectCapabilities,allowRender: (req:IncomingMessage,settings:RenderSettings,batch?:boolean)=>boolean=()=>true){
  let cache:{value:Capabilities;time:number}|undefined;
  let pending:Promise<Capabilities>|undefined;
  let qualityBusy=false;
  const capabilities=async()=>{if(cache&&Date.now()-cache.time<30000)return cache.value;if(!pending)pending=capabilityProbe().then(value=>{cache={value,time:Date.now()};return value;}).finally(()=>{pending=undefined;});return pending;};
  const middleware=(req:IncomingMessage,res:ServerResponse,next:()=>void)=>{
    const url=(req.url??'').split('?')[0];
    if(!url.startsWith('/api/render')){next();return;}
    void (async()=>{
      if(!localRequest(req)){json(res,403,{error:'Render worker hanya tersedia melalui koneksi lokal.'});return;}
      queue.prune();
      const method=req.method??'GET';
      if(method==='POST'&&!allowPost(req.socket.remoteAddress??'local')){json(res,429,{error:'Terlalu banyak permintaan. Coba lagi sebentar lagi.'});return;}
      if(url==='/api/render/capabilities'&&method==='GET'){json(res,200,await capabilities());return;}
      if(url==='/api/render/jobs'&&method==='GET'){json(res,200,queue.list());return;}
      if(url==='/api/render/quality/compare'&&method==='POST'){
        const data=await body(req) as {ids?:unknown};if(!Array.isArray(data.ids)||data.ids.length!==2||data.ids.some(id=>typeof id!=='string')||data.ids[0]===data.ids[1]){json(res,400,{error:'Pilih dua video.'});return;}
        const ids=data.ids as string[],a=queue.result(ids[0]),b=queue.result(ids[1]);if(!a||!b){json(res,409,{error:'Video tidak tersedia.'});return;}
        if(qualityBusy){json(res,429,{error:'Pemeriksaan lain sedang berlangsung.'});return;}qualityBusy=true;const release=queue.pin(ids);
        try{json(res,200,{difference:await compareVideos(a.path,a.metadata.frames,b.path,b.metadata.frames)});}finally{release();qualityBusy=false;}return;
      }
      if(url==='/api/render/batch'&&method==='POST'){
        const data=await body(req),caps=await capabilities();
        if(!caps.available){json(res,503,{error:caps.reason??'Worker belum tersedia.'});return;}
        if(!Array.isArray(data)||!data.length||data.length>5||!data.every(v=>validRequest(v)&&caps.formats.includes(v.settings.format))){json(res,400,{error:'Pilih 1–5 pekerjaan valid.'});return;}
        if(!data.every(item=>allowRender(req,item.settings,true))){json(res,403,{error:'Lisensi tidak mencakup batch atau resolusi ini.'});return;}
        json(res,202,queue.addBatch(data));return;
      }
      if(url==='/api/render/batch/zip'&&method==='GET'){
        const ids=new URL(req.url??'','http://localhost').searchParams.get('ids')?.split(',')??[];
        if(!ids.length||ids.length>5||new Set(ids).size!==ids.length||ids.some(id=>!/^[-a-f0-9]{36}$/.test(id))){json(res,400,{error:'Pilih 1–5 hasil render.'});return;}
        const files=ids.map(id=>({job:queue.get(id),result:queue.result(id)}));
        if(files.some(f=>!f.job||!f.result)){json(res,409,{error:'Sebagian file belum tersedia atau sudah kedaluwarsa.'});return;}
        if(files.some(f=>!allowRender(req,f.job!.settings,true))){json(res,403,{error:'Lisensi tidak mencakup unduhan batch ini.'});return;}
        const release=queue.pin(ids),archive=new ZipFile();
        res.on('close',()=>{(archive.outputStream as Readable).destroy();release();});archive.on('error',()=>{release();res.destroy();});archive.outputStream.on('error',()=>{release();res.destroy();});
        res.writeHead(200,{...securityHeaders,'Content-Type':'application/zip','Content-Disposition':'attachment; filename="vectoria-batch.zip"','Cache-Control':'no-store'});
        archive.outputStream.pipe(res);
        files.forEach((f,i)=>archive.addFile(f.result!.path,String(i+1).padStart(2,'0')+'-'+safeName(f.job!.name)+'.'+f.job!.settings.format,{compress:false}));
        archive.addBuffer(Buffer.from(JSON.stringify(files.map(f=>({id:f.job!.id,name:f.job!.name,metadata:f.job!.metadata})),null,2)),'manifest.json');
        archive.end({forceZip64Format:true,comment:''});return;
      }
      if(url==='/api/render/jobs'&&method==='POST'){
        const data=await body(req),caps=await capabilities();
        if(!caps.available){json(res,503,{error:caps.reason??'Worker belum tersedia.'});return;}
        if(!validRequest(data)||!caps.formats.includes((data as RenderRequest).settings.format)){json(res,400,{error:'Scene, pengaturan, atau codec tidak didukung.'});return;}
        if(!allowRender(req,(data as RenderRequest).settings)){json(res,403,{error:'Lisensi tidak mencakup resolusi ini.'});return;}
        json(res,202,queue.add(data));return;
      }
      const match=/^\/api\/render\/jobs\/([a-f0-9-]{36})(?:\/(cancel|retry|download|thumbnail|quality))?$/.exec(url);
      if(!match){json(res,404,{error:'Route tidak ditemukan.'});return;}
      const [,id,action]=match,job=queue.get(id);
      if(!job){json(res,404,{error:'Pekerjaan tidak ditemukan atau sudah kedaluwarsa.'});return;}
      if(method==='GET'&&!action){json(res,200,job);return;}
      if(method==='POST'&&action==='cancel'){json(res,200,queue.cancel(id));return;}
      if(method==='POST'&&action==='retry'){if(!allowRender(req,job.settings,!!job.batchId)){json(res,403,{error:'Lisensi tidak mencakup render ini.'});return;}const caps=await capabilities();if(!caps.available||!caps.formats.includes(job.settings.format)){json(res,503,{error:'Encoder belum tersedia.'});return;}json(res,202,queue.retry(id));return;}
      if(method==='POST'&&action==='quality'){
        const result=queue.result(id);if(!result){json(res,409,{error:'Video belum tersedia.'});return;}
        if(qualityBusy){json(res,429,{error:'Pemeriksaan lain sedang berlangsung.'});return;}qualityBusy=true;const release=queue.pin([id]);
        try{json(res,200,await inspectVideo(result.path,result.metadata.frames));}finally{release();qualityBusy=false;}return;
      }
      if(method==='GET'&&(action==='download'||action==='thumbnail')){
        if(action==='download'&&!allowRender(req,job.settings,!!job.batchId)){json(res,403,{error:'Lisensi tidak mencakup unduhan ini.'});return;}
        const result=queue.result(id);
        if(!result){json(res,409,{error:'File belum selesai.'});return;}
        const path=action==='download'?result.path:result.thumbnail;
        const size=(await stat(path)).size;
        const headers:Record<string,string|number>={...securityHeaders,'Content-Type':action==='download'?mediaType(job.settings.format):'image/png','Content-Length':size,'Cache-Control':'no-store'};
        if(action==='download'){
          const alias=new URL(req.url??'','http://localhost').searchParams.get('stockName');
          const validAlias=alias&&alias.length<=30&&/^[a-z0-9_-]+\.[a-z0-9]+$/i.test(alias)&&alias.toLowerCase().endsWith('.'+job.settings.format);
          headers['Content-Disposition']='attachment; filename="'+(validAlias?alias:safeName(job.name)+'.'+job.settings.format)+'"';
        }
        const stream=createReadStream(path);stream.on('error',()=>res.destroy());res.on('close',()=>stream.destroy());res.writeHead(200,headers);stream.pipe(res);return;
      }
      json(res,405,{error:'Metode tidak tersedia.'});
    })().catch(error=>{if(!res.headersSent)json(res,400,{error:error instanceof Error?error.message:'Request gagal.'});else res.destroy();});
  };
  return {middleware,queue};
}
