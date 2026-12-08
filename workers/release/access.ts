import {createHash,randomBytes,timingSafeEqual} from 'node:crypto';
import {existsSync,readFileSync,mkdirSync,writeFileSync,renameSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import type {IncomingMessage,ServerResponse} from 'node:http';
import {createRateLimiter,parseJsonSafe,securityHeaders} from '../../packages/motion-core/security';
import type {RenderSettings} from '../../packages/rendering/spec';

type Tier='personal'|'pro';
interface Entitlement { owner:string;tier:Tier;codeHash:string;deviceHash?:string;revoked?:boolean }
const hash=(value:string)=>createHash('sha256').update(value).digest('hex');
const token=()=>randomBytes(32).toString('hex');
const sessionAge=4*60*60;
const cookie=(req:IncomingMessage,name:string)=>req.headers.cookie?.split(';').map(part=>part.trim()).find(part=>part.startsWith(name+'='))?.slice(name.length+1)??'';
const sessionCookie=(name:string,value:string,age:number)=>name+'='+value+'; Path=/; HttpOnly; SameSite=Strict; Max-Age='+age;
function sameLocalOrigin(req:IncomingMessage) {
  try{
    const host=req.headers.host??'';
    const origin=req.headers.origin;
    return ['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress??'')&&
      ['127.0.0.1','localhost','[::1]'].includes(new URL('http://'+host).hostname)&&
      (!origin||new URL(origin).origin==='http://'+host);
  }catch{return false;}
}
export function createReleaseAccess(options={password:process.env.VECTORIA_ADMIN_PASSWORD??'',required:process.env.VECTORIA_REQUIRE_LICENSE==='1',file:process.env.VECTORIA_LICENSE_FILE??'.vectoria/licenses.json'}) {
  const file=resolve(options.file);
  const sessions=new Map<string,number>();
  const allowLogin=createRateLimiter(8,60000);
  const allowActivation=createRateLimiter(12,60000);
  const configured=options.password.length>=16;
  function read():Entitlement[]{
    if(!existsSync(file))return [];
    const value:unknown=JSON.parse(readFileSync(file,'utf8'));
    if(!Array.isArray(value))throw Error('Registri lisensi tidak valid.');
    return value as Entitlement[];
  }
  function save(records:Entitlement[]){
    mkdirSync(dirname(file),{recursive:true,mode:0o700});
    const temp=file+'.'+token()+'.tmp';
    writeFileSync(temp,JSON.stringify(records,null,2),{mode:0o600,flag:'wx'});
    renameSync(temp,file);
  }
  function currentTier(req:IncomingMessage){
    const device=cookie(req,'vm_device');
    return device?read().find(entry=>!entry.revoked&&entry.deviceHash===hash(device))?.tier:undefined;
  }
  function allowRender(req:IncomingMessage,settings:RenderSettings,batch=false){
    if(!options.required)return true;
    const tier=currentTier(req);
    const longSide=Math.max(settings.width,settings.height),shortSide=Math.min(settings.width,settings.height);
    if(tier==='pro')return true;
    if(tier==='personal')return longSide<=1920&&shortSide<=1080;
    return !batch&&longSide<=1280&&shortSide<=720;
  }
  function middleware(req:IncomingMessage,res:ServerResponse,next:()=>void){
    const path=(req.url??'').split('?')[0];
    if(!path.startsWith('/api/release/')){next();return;}
    const send=(status:number,data:unknown,setCookie?:string)=>{
      res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store',...securityHeaders,...(setCookie?{'Set-Cookie':setCookie}:{})});
      res.end(JSON.stringify(data));
    };
    void(async()=>{
      if(!sameLocalOrigin(req)){send(403,{error:'Gunakan koneksi localhost.'});return;}
      const session=hash(cookie(req,'vm_admin'));
      const now=Date.now();
      for(const [id,expiry] of sessions)if(expiry<=now)sessions.delete(id);
      const admin=sessions.has(session);
      if(req.method==='GET'&&path==='/api/release/status'){send(200,{configured,admin,required:options.required,tier:currentTier(req)??'free'});return;}
      if(req.method==='GET'&&path==='/api/release/licenses'&&admin){
        send(200,read().map(({owner,tier,deviceHash,revoked})=>({owner,tier,activated:!!deviceHash,revoked:!!revoked})));return;
      }
      if(req.method!=='POST'||!req.headers['content-type']?.startsWith('application/json')){send(405,{error:'Metode tidak tersedia.'});return;}
      if(!['/api/release/login','/api/release/activate'].includes(path)&&!admin){send(401,{error:'Login admin diperlukan.'});return;}
      let body='';for await(const chunk of req){body+=String(chunk);if(body.length>4096)throw Error('Request terlalu besar.');}
      const input=parseJsonSafe(body,4096) as Record<string,unknown>;
      if(path==='/api/release/login'){
        if(!allowLogin('local')){send(429,{error:'Tunggu sebelum login lagi.'});return;}
        if(!configured||typeof input.password!=='string'||!timingSafeEqual(Buffer.from(hash(input.password)),Buffer.from(hash(options.password)))){send(401,{error:'Login tidak berhasil.'});return;}
        const value=token();sessions.delete(session);sessions.set(hash(value),now+sessionAge*1000);
        send(200,{admin:true},sessionCookie('vm_admin',value,sessionAge));return;
      }
      if(path==='/api/release/logout'){sessions.delete(session);send(200,{admin:false},sessionCookie('vm_admin','',0));return;}
      const records=read();
      if(path==='/api/release/activate'){
        if(!allowActivation('local')){send(429,{error:'Tunggu sebelum aktivasi lagi.'});return;}
        const code=typeof input.code==='string'?input.code.trim():'';
        const record=records.find(entry=>!entry.revoked&&entry.codeHash===hash(code));
        if(!record||record.deviceHash||currentTier(req)){send(409,{error:'Kode tidak aktif atau sudah terikat pada browser.'});return;}
        const value=token();record.deviceHash=hash(value);save(records);
        send(200,{tier:record.tier},sessionCookie('vm_device',value,365*24*60*60));return;
      }
      const owner=typeof input.owner==='string'?input.owner.trim().toLowerCase():'';
      if(!/^[a-z0-9][a-z0-9@._+-]{2,119}$/.test(owner)){send(400,{error:'ID pemilik tidak valid.'});return;}
      const record=records.find(entry=>entry.owner===owner);
      if(path==='/api/release/issue'){
        if(input.tier!=='personal'&&input.tier!=='pro'){send(400,{error:'Tier tidak valid.'});return;}
        if(record&&!record.revoked){send(409,{error:'Pemilik sudah memiliki satu lisensi aktif.'});return;}
        const code='VM-'+token();
        save([...records.filter(entry=>entry.owner!==owner),{owner,tier:input.tier,codeHash:hash(code)}]);
        send(201,{code});return;
      }
      if(path==='/api/release/revoke'&&record){record.revoked=true;save(records);send(200,{revoked:true});return;}
      send(404,{error:'Route tidak tersedia.'});
    })().catch(()=>{if(!res.headersSent)send(400,{error:'Permintaan lisensi gagal.'});});
  }
  return {middleware,allowRender};
}
