import {describe,it,expect} from 'vitest';
import {createScene,frameCount,frameTime,frameIndex,nextFrame,frameRates,kinds,viewportPresets,parseScene,serializeScene,migrateScene,seededRandom,type Scene} from '../packages/motion-core';
import {renderFrame,renderFrameSvg} from '../packages/motion-core/render';
import {readProjects} from '../packages/motion-core/storage';
describe('V2 deterministic motion',()=>{
  it('evaluates all generator, viewport and FPS combinations deterministically',()=>{
    let combinations=0;
    for(const kind of kinds)for(const viewport of viewportPresets)for(const fps of frameRates){
      const scene:Scene={...createScene(kind,'test'),width:viewport.width,height:viewport.height,fps};
      const last=frameCount(scene)-1;
      const zero=renderFrame(0,scene);
      expect(renderFrame(scene.duration,scene)).toEqual(zero);
      expect(renderFrame(frameTime(scene,last),scene)).toEqual(renderFrame(frameTime(scene,last),scene));
      expect(renderFrame(scene.duration/4,scene)).not.toEqual(zero);
      expect(zero.height/zero.width).toBeCloseTo(scene.height/scene.width);
      expect(JSON.stringify(zero)).not.toMatch(/NaN|Infinity/);
      expect(frameIndex(scene,frameTime(scene,last))).toBe(last);
      combinations++;
    }
    expect(combinations).toBe(kinds.length*viewportPresets.length*frameRates.length);
  });
  it('keeps the final sample inside duration and loops indices',()=>{
    const s={...createScene('geometry','test'),duration:2};
    expect(frameCount(s)).toBe(60);expect(frameTime(s,59)).toBe(59/30);
    expect(nextFrame(s,59,1)).toBe(0);expect(nextFrame(s,0,-1)).toBe(59);
  });
  it('uses repeatable random variations',()=>{
    expect(seededRandom(42,1)).toBe(seededRandom(42,1));
    const s=createScene('particles','test');
    expect(renderFrame(1,s)).not.toEqual(renderFrame(1,{...s,layers:[{...s.layers[0],seed:43}]}));
  });
  it('exports exact dimensions and deterministic SVG',()=>{
    const s={...createScene('wave','test'),width:3840,height:2160};
    const svg=renderFrameSvg(1,s);
    expect(svg).toContain('width="3840" height="2160"');
    expect(svg).toContain('<path');
    expect(svg).toEqual(renderFrameSvg(1,s));
  });
  it('preserves vertical aspect ratio in exported frame',()=>{
    const s={...createScene('gradient','test'),width:1080,height:1920};
    expect(renderFrameSvg(0,s)).toContain('width="1080" height="1920"');
  });
  it('migrates legacy saved scenes without changing ID or colors',()=>{
    const legacy={version:1,id:'old',name:'Old',kind:'orbit',duration:8,color:'#ffffff',background:'#000000',intensity:60};
    const s=migrateScene(legacy);
    expect(s).toMatchObject({version:4,id:'old',name:'Old',fps:30,width:1920,layers:[{color:'#ffffff'}]});
    expect(readProjects({getItem:()=>JSON.stringify([legacy])})).toEqual([s]);
  });
  it('validates imports and restores a serialized scene',()=>{
    const scene=createScene('rings','test');
    expect(parseScene(serializeScene(scene))).toEqual(scene);
    expect(()=>parseScene(JSON.stringify({...scene,fps:900}))).toThrow();
    expect(()=>parseScene(JSON.stringify({...scene,width:99999}))).toThrow();
    expect(()=>parseScene('not JSON')).toThrow();
    expect(()=>parseScene(' '.repeat(65537))).toThrow();
  });
});
