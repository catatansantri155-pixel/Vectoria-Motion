// V10 lisensi lokal offline. PENTING: ini BUKAN DRM server. Kode lisensi
// divalidasi sepenuhnya di perangkat pengguna dengan checksum deterministik,
// sehingga cocok untuk model "coba gratis, bayar sekali saat mengunduh" ala
// Vectoria lama, tetapi tidak dapat mencegah pembajakan oleh pengguna teknis.
// Aktivasi, penegakan tier, dan audit sesungguhnya memerlukan server lisensi.
export const licenseTiers=['free','personal','pro'] as const;
export type LicenseTier=typeof licenseTiers[number];
export const tierFeatures:Record<LicenseTier,string[]>={free:['editor','generate-lokal','ekspor-svg','render-draft','stock-dasar'],personal:['editor','generate-lokal','ekspor-svg','render-draft','render-fullhd','batch-5','stock-studio','asset-tracker'],pro:['editor','generate-lokal','ekspor-svg','render-draft','render-fullhd','render-4k','batch-5','batch-12','stock-studio','asset-tracker','admin-dashboard']};
export const tierLabels:Record<LicenseTier,string>={free:'Free — coba gratis',personal:'Personal — sekali beli',pro:'Pro — sekali beli'};
export interface LicenseInfo{owner:string;tier:LicenseTier;code:string;activatedAt:number}
const salt='vectoria-motion-license-v1';
function checksum(text:string):string{
  let h1=0x811c9dc5,h2=5381;
  for(let i=0;i<text.length;i++){const c=text.charCodeAt(i);h1=Math.imul(h1^c,0x01000193)>>>0;h2=(Math.imul(h2,33)^c)>>>0;}
  return (h1.toString(16).padStart(8,'0')+h2.toString(16).padStart(8,'0')).toUpperCase();
}
export function normalizeOwner(owner:string):string{
  const clean=owner.toUpperCase().replace(/[^A-Z0-9]+/g,'').slice(0,16);
  if(clean.length<3)throw new Error('Nama pemilik lisensi minimal 3 karakter alfanumerik.');
  return clean;
}
export function createLicenseCode(owner:string,tier:LicenseTier):string{
  if(!licenseTiers.includes(tier)||tier==='free')throw new Error('Tier lisensi berbayar tidak valid.');
  const name=normalizeOwner(owner);
  return 'VM-'+tier.toUpperCase()+'-'+name+'-'+checksum(salt+'|'+name+'|'+tier);
}
export function validateLicenseCode(code:string):{valid:true;owner:string;tier:LicenseTier}|{valid:false;reason:string}{
  const parts=typeof code==='string'?code.trim().toUpperCase().split('-'):[];
  if(parts.length!==4||parts[0]!=='VM')return {valid:false,reason:'Format kode harus VM-TIER-NAMA-CHECKSUM.'};
  const tier=parts[1].toLowerCase() as LicenseTier;
  if(tier==='free'||!licenseTiers.includes(tier))return {valid:false,reason:'Tier pada kode tidak dikenal.'};
  let owner:string;try{owner=normalizeOwner(parts[2]);}catch{return {valid:false,reason:'Nama pemilik pada kode tidak valid.'};}
  if(parts[3]!==checksum(salt+'|'+owner+'|'+tier))return {valid:false,reason:'Checksum tidak cocok; kode rusak atau bukan kode resmi.'};
  return {valid:true,owner,tier};
}
export function tierAllows(tier:LicenseTier,feature:string):boolean{return tierFeatures[tier].includes(feature);}
export function licenseAllows(license:LicenseInfo|null,feature:string):boolean{return tierAllows(license?.tier??'free',feature);}
const licenseKey='vectoria-motion-license-v1';
export function validLicenseShape(value:unknown):value is LicenseInfo{
  if(!value||typeof value!=='object')return false;
  const l=value as Partial<LicenseInfo>;
  return typeof l.owner==='string'&&licenseTiers.includes(l.tier as LicenseTier)&&typeof l.code==='string'&&Number.isFinite(l.activatedAt);
}
export function readLicense(storage:Pick<Storage,'getItem'>):LicenseInfo|null{
  try{const data:unknown=JSON.parse(storage.getItem(licenseKey)??'null');if(!validLicenseShape(data))return null;const check=validateLicenseCode(data.code);return check.valid&&check.tier===data.tier?data:null;}catch{return null;}
}
export function activateLicense(storage:Pick<Storage,'getItem'|'setItem'>,code:string,now:number=Date.now()):LicenseInfo{
  const result=validateLicenseCode(code);
  if(!result.valid)throw new Error(result.reason);
  const license:LicenseInfo={owner:result.owner,tier:result.tier,code:code.trim().toUpperCase(),activatedAt:now};
  storage.setItem(licenseKey,JSON.stringify(license));
  return license;
}
export function clearLicense(storage:Pick<Storage,'setItem'>){storage.setItem(licenseKey,'null');}
