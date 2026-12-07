import {describe,it,expect} from 'vitest';
import {createScene,isScene,migrateScene,parseScene,serializeScene,changeKind,kinds,viewportPresets,frameRates,type Scene} from '../packages/motion-core';
import {defaultParams,fieldsFor,validParams,type ParamValue} from '../packages/motion-core/generators';
import {presets,createPreset} from '../packages/motion-core/presets';
import {renderFrame,renderFrameSvg} from '../packages/motion-core/render';
describe('V3 generators',()=>{
  it('has 24 distinct validated presets across 8 generators',()=>{
    expect(kinds.length).toBe(8);expect(presets.length).toBe(24);expect(new Set(presets.map(p=>p.id)).size).toBe(24);
    for(const preset of presets){const scene=createPreset(preset.id,'test')!;expect(isScene(scene)).toBe(true);expect(scene.name).toBe(preset.name);expect(parseScene(serializeScene(scene))).toEqual(scene);}
  });
  it('runs all 480 preset/viewport/FPS combinations with finite deterministic output',()=>{
    let runs=0;
    for(const preset of presets)for(const viewport of viewportPresets)for(const fps of frameRates){
      const scene:Scene={...createPreset(preset.id,'test')!,width:viewport.width,height:viewport.height,fps};
      const first=renderFrame(0,scene),sample=renderFrame(scene.duration*.37,scene);
      expect(first).toEqual(renderFrame(scene.duration,scene));expect(sample).toEqual(renderFrame(scene.duration*.37,scene));
      expect(sample.primitives.length).toBeGreaterThan(0);expect(sample.primitives.length).toBeLessThan(1000);
      expect(JSON.stringify(sample)).not.toMatch(/NaN|Infinity/);
      expect(sample).not.toEqual(first);
      expect(sample.primitives.every(p=>p.opacity>=0&&p.opacity<=1)).toBe(true);
      runs++;
    }
    expect(runs).toBe(480);
  });
  it('each exposed generator parameter modifies rendered output at a sample time',()=>{
    for(const kind of kinds){
      const original=createScene(kind,'test');
      for(const [key,spec] of Object.entries(fieldsFor(kind))){
        const scene=kind==='pattern'&&key==='thickness'?{...original,params:{...original.params,mode:'grid'}}:original;
        const before=renderFrame(1.7,scene);
        let next:ParamValue;
        if(spec.type==='range')next=spec.default===spec.max?spec.default-spec.step:spec.default+spec.step;
        else if(spec.type==='select')next=spec.options.find(o=>o.value!==spec.default)!.value;
        else next='#ff0000';
        expect(renderFrame(1.7,{...scene,params:{...scene.params,[key]:next}}),kind+'/'+key).not.toEqual(before);
      }
    }
  });
  it('validates parameter bounds, steps, missing and unknown keys',()=>{
    const p=defaultParams('wave');
    expect(validParams('wave',p)).toBe(true);
    expect(validParams('wave',{...p,count:1000})).toBe(false);
    expect(validParams('wave',{...p,thickness:1.25})).toBe(false);
    expect(validParams('wave',{...p,secondary:'not-color'})).toBe(false);
    expect(validParams('wave',{...p,extra:1})).toBe(false);
    expect(validParams('wave',{})).toBe(false);
  });
  it('all selector modes render and maximum ranges are bounded',()=>{
    for(const kind of kinds){
      const base=createScene(kind,'test');
      for(const [key,field] of Object.entries(fieldsFor(kind))){
        const values=field.type==='range'?[field.min,field.max]:field.type==='select'?field.options.map(o=>o.value):[field.default];
        for(const value of values){
          const scene={...base,params:{...base.params,[key]:value}};
          expect(isScene(scene)).toBe(true);
          const f=renderFrame(2.1,scene);
          expect(f.primitives.length).toBeLessThan(1000);
          expect(JSON.stringify(f)).not.toMatch(/NaN|Infinity/);
        }
      }
    }
  });
  it('migrates V2 scenes and resets params when changing generator',()=>{
    const {params,...current}=createScene('wave','test');
    const legacy={...current,version:2};
    expect(migrateScene(legacy)).toEqual({...legacy,version:3,params});
    const changed=changeKind({...current,params},'particles');
    expect(isScene(changed)).toBe(true);
    expect(changed.params).toEqual(defaultParams('particles'));
    expect(changed.id).toBe(current.id);
  });
  it('SVG contains every gradient definition referenced by the exported shapes',()=>{
    for(const p of presets){
      const scene=createPreset(p.id,'test')!,frame=renderFrame(1.2,scene),svg=renderFrameSvg(1.2,scene);
      for(const g of frame.gradients)expect(svg).toContain('id="motion-'+g.id+'"');
      for(const primitive of frame.primitives){if(primitive.fill.startsWith('gradient:'))expect(svg).toContain('url(#motion-'+primitive.fill.slice(9)+')');}
      expect(svg).not.toContain('NaN');
    }
  });
});
