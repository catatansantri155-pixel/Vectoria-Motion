import {describe,it,expect} from 'vitest';
import {createScene,frame,phase,isScene,kinds} from '../packages/motion-core';
import {readProjects,saveProjects} from '../packages/motion-core/storage';
describe('motion core',()=>{
  it('loops exactly at duration',()=>{for(const k of kinds){const s=createScene(k,'test');expect(frame(s,0)).toEqual(frame(s,s.duration));}});
  it('is deterministic',()=>{const s=createScene('orbit','test');expect(frame(s,3)).toEqual(frame(s,3));expect(frame(s,3)).not.toEqual(frame(s,1));});
  it('wraps negative time',()=>expect(phase(-1,4)).toBe(.75));
  it('validates scenes',()=>{const s=createScene('wave','test');expect(isScene(s)).toBe(true);expect(isScene({duration:0})).toBe(false);expect(isScene({...s,layers:[{...s.layers[0],color:'invalid'}]})).toBe(false);});
  it('stores and restores projects',()=>{let saved='';const storage={setItem:(_:string,v:string)=>{saved=v;},getItem:()=>saved}; const s=createScene('gradient','test');saveProjects(storage,[s]);expect(readProjects(storage)).toEqual([s]);});
  it('recovers invalid data',()=>expect(readProjects({getItem:()=>'{'})).toEqual([]));
});
