import {describe,it,expect} from 'vitest';
import {createScene,serializeScene} from '../packages/motion-core';
import {assertSafeValue,createRateLimiter,parseJsonSafe,sanitizeAssetsJson,sanitizeMetadataJson,sanitizeSceneJson} from '../packages/motion-core/security';
import {activateLicense,createLicenseCode,licenseAllows,readLicense,tierAllows,validateLicenseCode} from '../packages/motion-core/license';
import {createAsset,serializeAssets} from '../packages/motion-core/stock';
const scene=createScene('orbit','release-base');
function memoryStorage(){const map=new Map<string,string>();return {getItem:(k:string)=>map.get(k)??null,setItem:(k:string,v:string)=>{map.set(k,v);}};}
describe('V10 import sanitization',()=>{
 it('accepts official exports and rejects prototype pollution at any depth',()=>{expect(sanitizeSceneJson(serializeScene(scene))).toEqual(scene);const evil=JSON.parse(serializeScene(scene)) as Record<string,unknown>;evil.layers=[JSON.parse('{"__proto__":{"polluted":true}}')];expect(()=>sanitizeSceneJson(JSON.stringify(evil))).toThrow(/berbahaya/);expect(()=>assertSafeValue({a:{constructor:{prototype:{}}}})).toThrow();expect(()=>parseJsonSafe('{"x":"'+'a'.repeat(100001)+'"}',1024*1024)).toThrow();expect(()=>sanitizeSceneJson('x'.repeat(1024*1024+1))).toThrow();});
 it('sanitizes asset and metadata catalogs',()=>{const list=[createAsset({fileName:'a.mp4',projectId:scene.id,format:'mp4',width:1920,height:1080},'asset-1',1000)];expect(sanitizeAssetsJson(serializeAssets(list))).toEqual(list);expect(()=>sanitizeAssetsJson('[{"__proto__":1}]')).toThrow();expect(sanitizeMetadataJson('[]')).toEqual([]);expect(()=>sanitizeMetadataJson('[{"id":"x"}]')).toThrow();});
 it('rate limiter blocks bursts beyond the configured window',()=>{const allow=createRateLimiter(3,1000);expect(allow('k',0)).toBe(true);expect(allow('k',1)).toBe(true);expect(allow('k',2)).toBe(true);expect(allow('k',3)).toBe(false);expect(allow('k',2000)).toBe(true);});
});
describe('V10 local licensing',()=>{
 it('creates and validates deterministic signed codes',()=>{const code=createLicenseCode('Raisa Studio','pro');expect(code.startsWith('VM-PRO-RAISASTUDIO-')).toBe(true);expect(validateLicenseCode(code)).toEqual({valid:true,owner:'RAISASTUDIO',tier:'pro'});expect(createLicenseCode('Raisa Studio','pro')).toBe(code);});
 it('rejects tampered checksums, unknown tiers and free codes',()=>{const code=createLicenseCode('Raisa','personal');const tampered=code.slice(0,-1)+(code.endsWith('0')?'1':'0');expect(validateLicenseCode(tampered).valid).toBe(false);expect(validateLicenseCode('VM-GOLD-RAISA-0123456789ABCDEF').valid).toBe(false);expect(()=>createLicenseCode('Raisa','free')).toThrow();expect(validateLicenseCode('bukan-kode').valid).toBe(false);});
 it('gates features by tier and persists activation locally',()=>{expect(tierAllows('free','render-4k')).toBe(false);expect(tierAllows('personal','render-fullhd')).toBe(true);expect(tierAllows('personal','batch-12')).toBe(false);expect(tierAllows('pro','batch-12')).toBe(true);expect(licenseAllows(null,'ekspor-svg')).toBe(true);
  const storage=memoryStorage();const license=activateLicense(storage,createLicenseCode('Raisa','personal'),1234);expect(license.tier).toBe('personal');expect(readLicense(storage)).toEqual(license);expect(()=>activateLicense(storage,'VM-PRO-RAISA-DEADBEEFDEADBEEF')).toThrow();storage.setItem('vectoria-motion-license-v1','{"owner":"X","tier":"pro","code":"VM-PRO-X-0000000000000000","activatedAt":1}');expect(readLicense(storage)).toBeNull();});
});
