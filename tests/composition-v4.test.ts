import {describe,it,expect} from 'vitest';
import {createScene,kinds,viewportPresets,isScene,migrateScene,serializeScene,parseScene,retimeScene,frameCount,type Scene} from '../packages/motion-core';
import {createLayer,cloneLayer,defaultTransform,layerAtFrame,setKeyframe,moveKeyframe,maxLayers,maxKeyframes} from '../packages/motion-core/layers';
import {renderFrame,renderFrameSvg} from '../packages/motion-core/render';
import {initialHistory,historyReducer} from '../apps/web/history';
describe('V4 composition engine',()=>{
  it('renders 256 mixed-generator compositions across four aspect ratios',()=>{
    let runs=0;
    for(const a of kinds)for(const b of kinds)for(const p of viewportPresets){
      const base=createScene(a,'test'),layer={...createLayer(b,'upper'),transform:{...defaultTransform(),x:10,y:-8,scaleX:65,scaleY:80,rotation:20,opacity:60},delayFrames:15};
      const s:Scene={...base,width:p.width,height:p.height,layers:[base.layers[0],layer]};
      const f=renderFrame(2,s);
      expect(isScene(s)).toBe(true);expect(f.groups.map(g=>g.id)).toEqual(['layer-base','upper']);
      expect(f.groups[1].opacity).toBe(.6);expect(f.groups[1].transform).toContain('rotate(20)');
      expect(renderFrame(2,s)).toEqual(f);expect(renderFrame(0,s)).toEqual(renderFrame(s.duration,s));
      expect(JSON.stringify(f)).not.toMatch(/NaN|Infinity/);runs++;
    }
    expect(runs).toBe(256);
  });
  it('honors ordering and visibility and prevents duplicate gradient IDs',()=>{
    const s=createScene('gradient','test'),upper=createLayer('gradient','upper');
    const scene={...s,layers:[s.layers[0],upper]};
    const f=renderFrame(1,scene);
    expect(new Set(f.gradients.map(g=>g.id)).size).toBe(f.gradients.length);
    expect(renderFrame(1,{...scene,layers:[upper,s.layers[0]]}).groups.map(g=>g.id)).toEqual(['upper','layer-base']);
    expect(renderFrame(1,{...scene,layers:[s.layers[0],{...upper,visible:false}]}).groups).toHaveLength(1);
    const svg=renderFrameSvg(1,scene);
    expect(svg).toContain('id="motion-l0-mesh0"');expect(svg).toContain('id="motion-l1-mesh0"');
    expect(renderFrame(1,{...s,layers:[]}).groups).toHaveLength(0);
  });
  it('interpolates transformation and color at exact frames',()=>{
    const layer=createLayer('orbit','test'),start={...defaultTransform(),x:-20},end={...start,x:20,rotation:90,opacity:50};
    const animated=setKeyframe(setKeyframe(layer,0,start,'#000000'),60,end,'#ffffff');
    const middle=layerAtFrame(animated,30);
    expect(middle.transform.x).toBe(0);expect(middle.transform.rotation).toBe(45);expect(middle.transform.opacity).toBe(75);expect(middle.color).toBe('#808080');
    const held=setKeyframe(animated,0,start,'#000000','hold');
    expect(layerAtFrame(held,30).transform).toEqual(start);expect(layerAtFrame(held,60).transform).toEqual(end);
    const smooth=setKeyframe(animated,0,start,'#000000','smooth');
    expect(layerAtFrame(smooth,15).transform.x).toBeLessThan(layerAtFrame(animated,15).transform.x);
  });
  it('moves keyframes, retimes without invalid indices, and preserves bounds',()=>{
    const s=createScene('wave','test'),layer=setKeyframe(setKeyframe(s.layers[0],0,defaultTransform(),'#ffffff'),239,{...defaultTransform(),x:10},'#ffffff');
    const moved=moveKeyframe(layer,239,120);
    expect(moved.keyframes.map(k=>k.frame)).toEqual([0,120]);
    const retimed=retimeScene({...s,layers:[layer]},2,60);
    expect(frameCount(retimed)).toBe(120);expect(retimed.layers[0].keyframes.map(k=>k.frame)).toEqual([0,119]);expect(isScene(retimed)).toBe(true);
  });
  it('roundtrips layer content and migrates V3 with original parameters',()=>{
    const base=createScene('wave','old'),l=base.layers[0];
    const old={version:3,id:base.id,name:base.name,kind:l.kind,duration:base.duration,color:l.color,background:base.background,intensity:l.intensity,fps:base.fps,width:base.width,height:base.height,seed:l.seed,easing:l.easing,params:{...l.params,count:4}};
    const migrated=migrateScene(old)!;
    expect(migrated.layers[0].params.count).toBe(4);expect(migrated.version).toBe(4);
    const scene={...migrated,layers:[migrated.layers[0],cloneLayer(migrated.layers[0],'cloned')]};
    expect(parseScene(serializeScene(scene))).toEqual(scene);
  });
  it('enforces layer/keyframe limits, IDs and transform bounds',()=>{
    const s=createScene('orbit','test'),l=s.layers[0];
    expect(isScene({...s,layers:[l,l]})).toBe(false);
    expect(isScene({...s,layers:Array.from({length:maxLayers+1},(_,i)=>createLayer('wave','l'+i))})).toBe(false);
    expect(isScene({...s,layers:[{...l,transform:{...l.transform,scaleX:500}}]})).toBe(false);
    let layer=l;for(let i=0;i<maxKeyframes+5;i++)layer=setKeyframe(layer,i,defaultTransform(),'#ffffff');
    expect(layer.keyframes).toHaveLength(maxKeyframes);expect(isScene({...s,layers:[layer]})).toBe(true);
    expect(isScene({...s,layers:[{...layer,keyframes:[layer.keyframes[0],layer.keyframes[0]]}]})).toBe(false);
  });
  it('undo and redo preserve immutable scene data and reset redo on a new edit',()=>{
    const s=createScene('orbit','test'),edited={...s,name:'changed'};
    let h=historyReducer(initialHistory(s),{type:'edit',scene:edited});
    expect(h.present).toEqual(edited);
    h=historyReducer(h,{type:'undo'});expect(h.present).toEqual(s);
    h=historyReducer(h,{type:'redo'});expect(h.present).toEqual(edited);
    h=historyReducer(h,{type:'undo'});h=historyReducer(h,{type:'edit',scene:{...s,name:'new edit'}});
    expect(h.future).toHaveLength(0);
  });
});
