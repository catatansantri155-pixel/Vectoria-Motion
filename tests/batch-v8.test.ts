import {describe,it,expect,vi} from 'vitest';
import {createScene,isScene} from '../packages/motion-core';
import {createVariants,similarPairs,visualDifference} from '../packages/motion-core/batch';
import {defaultSettings} from '../packages/rendering/spec';
import {RenderQueue} from '../workers/video-renderer/queue';
import type {Worker} from '../workers/video-renderer/worker';
const source=createScene('geometry','base');
describe('V8 batch',()=>{
 it('makes independent, valid deterministic variants without mutating source',()=>{const before=JSON.stringify(source),opts={count:12,axes:['palette','speed','geometry','composition','seed'] as const,seed:42};const a=createVariants(source,{...opts,axes:[...opts.axes]}),b=createVariants(source,{...opts,axes:[...opts.axes]});expect(a.every(isScene)).toBe(true);expect(a.map(v=>v.layers)).toEqual(b.map(v=>v.layers));expect(new Set(a.map(v=>v.id)).size).toBe(12);expect(JSON.stringify(source)).toBe(before);});
 it('flags duplicates based on multiple samples',()=>{const a=[new Uint8Array([0,0,0,255]),new Uint8Array([20,20,20,255])],b=[new Uint8Array([255,255,255,255]),new Uint8Array([200,200,200,255])];expect(visualDifference(a,a)).toBe(0);expect(similarPairs([a,a,b])).toEqual([{a:0,b:1,difference:0}]);});
 it('rejects invalid variation settings',()=>{expect(()=>createVariants(source,{count:13,axes:['seed'],seed:0})).toThrow();expect(()=>createVariants(source,{count:2,axes:[],seed:0})).toThrow();});
 it('queues a batch atomically and retains group ID on retry',async()=>{const worker:Worker=async()=>{throw Error('mock failure');};const q=new RenderQueue(worker);const r={scene:source,settings:defaultSettings(source)};try{expect(()=>q.addBatch([r,{}])).toThrow();expect(q.list()).toHaveLength(0);const jobs=q.addBatch([r,r]);expect(jobs[0].batchId).toBe(jobs[1].batchId);await vi.waitFor(()=>expect(q.get(jobs[0].id)?.status).toBe('failed'));expect(q.retry(jobs[0].id).batchId).toBe(jobs[0].batchId);}finally{await q.close();}});
});
