import {describe,it,expect} from 'vitest';
import {createScene,retimeScene,isScene,migrateScene,parseScene,serializeScene,changeKind,kinds,viewportPresets,frameRates,type Scene} from '../packages/motion-core';
import {defaultParams,fieldsFor,validParams,type ParamValue} from '../packages/motion-core/generators';
import {presets,createPreset} from '../packages/motion-core/presets';
import {renderFrame,renderFrameSvg} from '../packages/motion-core/render';
describe('V3 generators',()=>{
  it('has 32 distinct validated presets across 8 generators',()=>{
    expect(kinds.length).toBe(8);expect(presets.length).toBe(32);expect(new Set(presets.map(p=>p.id)).size).toBe(32);
    for(const preset of presets){const scene=createPreset(preset.id,'test')!;expect(isScene(scene)).toBe(true);expect(scene.name).toBe(preset.name);expect(parseScene(serializeScene(scene))).toEqual(scene);}
  });
  it('runs all 640 preset/viewport/FPS combinations with finite deterministic output',()=>{
    let runs=0;
    for(const preset of presets)for(const viewport of viewportPresets)for(const fps of frameRates){
      const base=createPreset(preset.id,'test')!;
      const scene:Scene={...retimeScene(base,base.duration,fps),width:viewport.width,height:viewport.height};
      const first=renderFrame(0,scene),sample=renderFrame(scene.duration*.37,scene);
      expect(first).toEqual(renderFrame(scene.duration,scene));expect(sample).toEqual(renderFrame(scene.duration*.37,scene));
      expect(sample.primitives.length).toBeGreaterThan(0);expect(sample.primitives.length).toBeLessThan(1000);
      expect(JSON.stringify(sample)).not.toMatch(/NaN|Infinity/);
      expect(sample,preset.id).not.toEqual(first);
      expect(sample.primitives.every(p=>p.opacity>=0&&p.opacity<=1)).toBe(true);
      runs++;
    }
    expect(runs).toBe(640);
  });
  it('each exposed generator parameter modifies rendered output at a sample time',()=>{
    for(const kind of kinds){
      const original=createScene(kind,'test');
      for(const [key,spec] of Object.entries(fieldsFor(kind))){
        const scene=kind==='pattern'&&key==='thickness'?{...original,layers:[{...original.layers[0],params:{...original.layers[0].params,mode:'grid'}}]}:original;
        const before=renderFrame(1.7,scene);
        let next:ParamValue;
        if(spec.type==='range')next=spec.default===spec.max?spec.default-spec.step:spec.default+spec.step;
        else if(spec.type==='select')next=spec.options.find(o=>o.value!==spec.default)!.value;
        else next='#ff0000';
        expect(renderFrame(1.7,{...scene,layers:[{...scene.layers[0],params:{...scene.layers[0].params,[key]:next}}]}),kind+'/'+key).not.toEqual(before);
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
          const scene={...base,layers:[{...base.layers[0],params:{...base.layers[0].params,[key]:value}}]};
          expect(isScene(scene)).toBe(true);
          const f=renderFrame(2.1,scene);
          expect(f.primitives.length).toBeLessThan(1000);
          expect(JSON.stringify(f)).not.toMatch(/NaN|Infinity/);
        }
      }
    }
  });
  it('migrates V2 scenes and resets params when changing generator',()=>{
    const current=createScene('wave','test'),{kind,color,intensity,seed,easing,params}=current.layers[0];
    const legacy={version:2,id:current.id,name:current.name,duration:current.duration,background:current.background,fps:current.fps,width:current.width,height:current.height,kind,color,intensity,seed,easing};
    expect(migrateScene(legacy)).toMatchObject({version:4,id:current.id,layers:[{params}]});
    const changed=changeKind(current,'particles');
    expect(isScene(changed)).toBe(true);
    expect(changed.layers[0].params).toEqual(defaultParams('particles'));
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
