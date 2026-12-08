import {describe,it,expect} from 'vitest';
import {createScene} from '../packages/motion-core';
import {adobeCsv,stockFilename} from '../packages/motion-core/stock-export';
import {generateMetadata,suggestKeywords,validateMetadata,metadataErrors,qualityCheck,createAsset,addAsset,updateAsset,removeAsset,transitionAsset,filterAssets,assetStats,serializeAssets,parseAssets,type StockMetadata} from '../packages/motion-core/stock';
const scene=createScene('wave','stock-base');
const goodMeta=():StockMetadata=>generateMetadata(scene,'meta-1');
it('exports an Adobe CSV and rejects invalid filenames or formula cells',()=>{
  const filename=stockFilename('Long production title with spaces','mp4');
  expect(filename.length).toBeLessThanOrEqual(30);
  expect(adobeCsv(filename,goodMeta(),'8')).toMatch(/^Filename,Title,Keywords,Category,Releases\r\n/);
  expect(()=>adobeCsv('wrong.webm',goodMeta(),'8')).toThrow();
  expect(()=>adobeCsv(filename,{...goodMeta(),title:'=formula'},'8')).toThrow();
});
describe('V9 stock metadata',()=>{
 it('generates deterministic keywords and metadata without external services',()=>{expect(suggestKeywords(scene)).toEqual(suggestKeywords(scene));const kw=suggestKeywords(scene);expect(kw).toContain('waves');expect(kw).not.toContain('seamless loop');expect(kw.length).toBeLessThanOrEqual(50);const a=generateMetadata(scene,'m1'),b=generateMetadata(scene,'m1');expect(a).toEqual(b);expect(a.category).toBe('Abstract');expect(metadataErrors(a)).toEqual([]);});
 it('validates title, category, duplicates and banned brand terms',()=>{const base=goodMeta();expect(validateMetadata({...base,title:''}).some(i=>i.code==='title-short')).toBe(true);expect(validateMetadata({...base,category:''}).some(i=>i.code==='category-required')).toBe(true);expect(validateMetadata({...base,keywords:[...base.keywords,base.keywords[0]]}).some(i=>i.code==='keywords-duplicate')).toBe(true);expect(validateMetadata({...base,keywords:[...base.keywords.slice(0,10),'adobe stock footage']}).some(i=>i.code==='keyword-banned')).toBe(true);expect(validateMetadata({...base,keywords:[]}).some(i=>i.code==='keywords-few')).toBe(true);expect(validateMetadata({...base,keywords:Array.from({length:51},(_,i)=>'keyword '+i)}).some(i=>i.code==='keywords-many')).toBe(true);});
});
describe('V9 quality check',()=>{
 it('passes a stock-ready scene and fails a problematic one',()=>{const loop={boundary:0,neighbor:.01,velocity:0,pass:true};const good=qualityCheck({scene,loop,similarPairs:0,metadata:goodMeta()});expect(good.passed).toBe(true);expect(good.grade).toBe('A');expect(good.score).toBe(100);
  const bad={...scene,width:320,height:240,duration:2,layers:scene.layers.map(l=>({...l,transform:{...l.transform,opacity:0}}))};const report=qualityCheck({scene:bad,loop:{boundary:.4,neighbor:.01,velocity:.3,pass:false},similarPairs:2});expect(report.passed).toBe(false);expect(report.score).toBeLessThan(good.score);expect(report.checks.some(c=>c.name==='Resolusi standar stok'&&c.status==='fail')).toBe(true);expect(report.checks.some(c=>c.name==='Loop seamless'&&c.status==='fail')).toBe(true);});
});
describe('V9 asset tracker',()=>{
 it('supports CRUD, validated status transitions and statistics',()=>{let list=addAsset([],createAsset({fileName:'wave.mp4',projectId:scene.id,format:'mp4',width:1920,height:1080,metadataId:'meta-1'},'asset-1',1000));list=addAsset(list,createAsset({fileName:'rings.webm',projectId:scene.id,format:'webm',width:1920,height:1080},'asset-2',1000));expect(()=>addAsset(list,list[0])).toThrow();list=updateAsset(list,'asset-1',{fileName:'wave-final.mp4'},2000);expect(list[0].fileName).toBe('wave-final.mp4');expect(list[0].updatedAt).toBe(2000);
  expect(()=>transitionAsset(list,'asset-1','approved')).toThrow();list=transitionAsset(list,'asset-1','rendered',3000);list=transitionAsset(list,'asset-1','qc-passed',4000);list=transitionAsset(list,'asset-1','submitted',5000);list=transitionAsset(list,'asset-1','approved',6000);expect(()=>transitionAsset(list,'asset-1','draft')).toThrow();
  const stats=assetStats(list);expect(stats.total).toBe(2);expect(stats.byStatus.approved).toBe(1);expect(stats.byStatus.draft).toBe(1);expect(filterAssets(list,'approved')).toHaveLength(1);expect(removeAsset(list,'asset-2')).toHaveLength(1);});
 it('roundtrips the catalog as JSON and rejects invalid data',()=>{const list=[createAsset({fileName:'a.mp4',projectId:scene.id,format:'mp4',width:1920,height:1080},'asset-9',1000)];expect(parseAssets(serializeAssets(list))).toEqual(list);expect(()=>parseAssets('[{"id":"x"}]')).toThrow();expect(()=>parseAssets('not json')).toThrow();});
});
