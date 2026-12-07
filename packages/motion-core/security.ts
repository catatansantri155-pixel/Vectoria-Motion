import {maxSceneBytes,parseScene,type Scene} from './index';
import {maxAssetsBytes,parseAssets,validMetadataShape,type StockAsset,type StockMetadata} from './stock';
// V10 security: sanitasi impor JSON. Lapisan ini berjalan SEBELUM parser schema
// yang sudah ada (parseScene/parseAssets) dan menolak struktur berbahaya yang
// tidak akan pernah muncul pada ekspor resmi: kunci polusi prototipe, nesting
// terlalu dalam, jumlah node berlebih, dan string raksasa.
export const dangerousKeys=['__proto__','constructor','prototype'] as const;
export const maxImportDepth=32,maxImportNodes=20000,maxImportString=100000;
export function assertSafeValue(value:unknown,depth=0,state={nodes:0}):void{
  if(depth>maxImportDepth)throw new Error('Struktur JSON terlalu dalam.');
  if(++state.nodes>maxImportNodes)throw new Error('Struktur JSON terlalu besar.');
  if(typeof value==='string'&&value.length>maxImportString)throw new Error('Nilai string pada JSON terlalu panjang.');
  if(Array.isArray(value)){for(const item of value)assertSafeValue(item,depth+1,state);return;}
  if(value&&typeof value==='object'){
    for(const [key,item] of Object.entries(value)){
      if((dangerousKeys as readonly string[]).includes(key))throw new Error('Field berbahaya ditolak: '+key+'.');
      assertSafeValue(item,depth+1,state);
    }
  }
}
export function parseJsonSafe(json:string,maxBytes:number):unknown{
  if(typeof json!=='string'||json.length>maxBytes)throw new Error('Ukuran data melebihi batas impor.');
  let data:unknown;
  try{data=JSON.parse(json);}catch{throw new Error('Format JSON tidak valid.');}
  assertSafeValue(data);
  return data;
}
export function sanitizeSceneJson(json:string):Scene{
  // parseScene tetap menjadi otoritas schema; di sini kita hanya memastikan
  // payload aman sebelum diserahkan kepadanya dan hasilnya diserialkan ulang
  // dari field yang dikenal saja (migrateScene sudah menyalin field terdaftar).
  parseJsonSafe(json,maxSceneBytes);
  return parseScene(json);
}
export function sanitizeAssetsJson(json:string):StockAsset[]{
  parseJsonSafe(json,maxAssetsBytes);
  return parseAssets(json);
}
export function sanitizeMetadataJson(json:string):StockMetadata[]{
  const data=parseJsonSafe(json,maxAssetsBytes);
  if(!Array.isArray(data)||data.length>1000||!data.every(validMetadataShape))throw new Error('Katalog metadata tidak valid.');
  return data.map(m=>({...m,keywords:[...m.keywords],releases:[...m.releases]}));
}
export const securityHeaders:Record<string,string>={'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'"};
// Rate limit tetap sederhana untuk worker lokal satu pengguna: jendela geser per kunci.
export function createRateLimiter(limit:number,windowMs:number){
  const hits=new Map<string,number[]>();
  return (key:string,now:number=Date.now()):boolean=>{
    const recent=(hits.get(key)??[]).filter(t=>now-t<windowMs);
    if(recent.length>=limit){hits.set(key,recent);return false;}
    recent.push(now);hits.set(key,recent);return true;
  };
}
