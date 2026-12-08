import {describe,it,expect} from 'vitest';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createScene} from '../packages/motion-core';
import {createLayer,defaultTransform,setKeyframe} from '../packages/motion-core/layers';
import {defaultSettings,type RenderSettings,type VideoMetadata} from '../packages/rendering/spec';
import {detectCapabilities,probeVideo,renderVideo} from '../workers/video-renderer/worker';
import {inspectVideo} from '../workers/video-renderer/quality';
const scene=createScene('wave','test');
scene.layers.push({...setKeyframe(setKeyframe(createLayer('gradient','overlay'),0,{...defaultTransform(),opacity:30},'#ec4899'),239,{...defaultTransform(),opacity:65,x:12},'#38bdf8'),blend:'screen'});
async function realRender(settings:RenderSettings):Promise<VideoMetadata>{
  const dir=await mkdtemp(join(tmpdir(),'vectoria-real-render-'));
  try{
    const states:string[]=[];
    const r=await renderVideo({scene,settings},dir,(stage)=>states.push(stage),new AbortController().signal);
    const thumb=await readFile(r.thumbnail);
    expect(thumb.readUInt32BE(16)).toBe(320);
    expect(states).toContain('rendering');expect(states).toContain('encoding');expect(states).toContain('validating');
    expect(await probeVideo(r.path,settings)).toEqual(r.metadata);
    if(settings.width===1920){
      const report=await inspectVideo(r.path,r.metadata.frames);
      expect(report.sampleCount).toBe(7);
      expect(Number.isFinite(report.loopBoundary)).toBe(true);
    }
    console.log('VERIFIED VIDEO',JSON.stringify(r.metadata));
    return r.metadata;
  }finally{await rm(dir,{recursive:true,force:true});}
}
describe('real Chromium → FFmpeg rendering',()=>{
  it('verifies installed encoders',async()=>{const caps=await detectCapabilities();expect(caps.available).toBe(true);expect(caps.formats).toContain('mp4');expect(caps.formats).toContain('webm');expect(caps.formats).toContain('mov');},30000);
  it('encodes native Full HD H.264 at 24 FPS for 5 seconds',async()=>{
    const m=await realRender({...defaultSettings(scene),width:1920,height:1080,fps:24,duration:5,quality:'draft',format:'mp4'});
    expect(m).toMatchObject({codec:'h264',width:1920,height:1080,fps:24,frames:120,audioStreams:0});expect(m.duration).toBeCloseTo(5,2);
  },300000);
  it('encodes native UHD 4K H.264, not an upscale',async()=>{
    const m=await realRender({...defaultSettings(scene),width:3840,height:2160,fps:24,duration:1,quality:'draft',format:'mp4'});
    expect(m).toMatchObject({codec:'h264',width:3840,height:2160,fps:24,frames:24});
  },300000);
  it('encodes WebM VP9',async()=>{
    const m=await realRender({...defaultSettings(scene),width:1280,height:720,fps:24,duration:1,quality:'draft',format:'webm'});
    expect(m).toMatchObject({codec:'vp9',width:1280,height:720,frames:24});
  },120000);
  it('encodes MOV ProRes',async()=>{
    const m=await realRender({...defaultSettings(scene),width:1280,height:720,fps:24,duration:1,quality:'draft',format:'mov'});
    expect(m).toMatchObject({codec:'prores',width:1280,height:720,frames:24,pixelFormat:'yuv422p10le'});
  },120000);
  it('renders an editable SVG path morph into video',async()=>{
    const svgScene=createScene('geometry','svg-test');
    svgScene.layers[0]={...svgScene.layers[0],svg:{d:'M 10 10 L 90 10 L 50 90 Z',target:'M 20 20 L 80 20 L 50 80 Z',box:[0,0,100,100],fill:true,strokeWidth:0,mode:'morph'}};
    const dir=await mkdtemp(join(tmpdir(),'vectoria-svg-render-'));
    try{const settings={...defaultSettings(svgScene),width:320,height:240,duration:1,fps:24 as const,quality:'draft' as const};const r=await renderVideo({scene:svgScene,settings},dir,()=>{},new AbortController().signal);expect(r.metadata).toMatchObject({width:320,height:240,frames:24,codec:'h264'});}finally{await rm(dir,{recursive:true,force:true});}
  },120000);
});
