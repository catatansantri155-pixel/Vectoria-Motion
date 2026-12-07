import {describe,it,expect,vi} from 'vitest';
import {createScene,isScene} from '../packages/motion-core';
import {defaultSettings,validSettings,validRequest,stockPreset,stockChecks,renderScene,totalFrames,type RenderRequest,type VideoMetadata} from '../packages/rendering/spec';
import {encodingArgs,type Worker} from '../workers/video-renderer/worker';
import {RenderQueue} from '../workers/video-renderer/queue';
import {join} from 'node:path';
const source=createScene('wave','test');
const request:RenderRequest={scene:source,settings:{...defaultSettings(source),duration:1,fps:24}};
describe('V5 rendering configuration',()=>{
  it('supports native 4K and custom even dimensions with bounded resources',()=>{
    const settings={...request.settings,width:3840,height:2160};
    expect(validSettings(settings)).toBe(true);expect(validSettings({...settings,width:4096,height:4096})).toBe(false);
    expect(validSettings({...settings,width:1921})).toBe(false);expect(validSettings({...settings,width:800,height:600})).toBe(true);
    expect(isScene(renderScene(source,settings))).toBe(true);expect(totalFrames(settings)).toBe(24);
  });
  it('validates codec, length, frame rate and filenames',()=>{
    expect(validRequest(request)).toBe(true);
    expect(validRequest({...request,settings:{...request.settings,format:'unsupported'}})).toBe(false);
    expect(validSettings({...request.settings,duration:61})).toBe(false);
    expect(validSettings({...request.settings,fps:100})).toBe(false);
    expect(validSettings({...request.settings,format:'mov',bitrateMbps:12})).toBe(false);
  });
  it('uses Adobe Stock preset for vertical, landscape and square sources',()=>{
    for(const dims of [{width:1920,height:1080},{width:1080,height:1920},{width:1080,height:1080}]){
      const s={...source,...dims},preset=stockPreset(s,{...defaultSettings(s),duration:1},true);
      expect(stockChecks(preset).every(c=>c.pass)).toBe(true);expect(preset.duration).toBe(5);
      expect(preset.width/preset.height).toBeCloseTo(dims.width/dims.height);
    }
    expect(stockChecks({...request.settings,format:'webm'}).some(c=>!c.pass)).toBe(true);
  });
  it('builds explicit FFmpeg frame pipe and codec args',()=>{
    const mp4=encodingArgs(request.settings,'out.mp4');
    expect(mp4).toContain('libx264');expect(mp4).toContain('image2pipe');expect(mp4).toContain('pipe:0');expect(mp4).toContain('yuv420p');
    expect(encodingArgs({...request.settings,format:'webm'},'out.webm')).toContain('libvpx-vp9');
    expect(encodingArgs({...request.settings,format:'mov'},'out.mov')).toContain('prores_ks');
  });
});
const metadata:VideoMetadata={codec:'h264',width:1920,height:1080,fps:24,duration:1,frames:24,bytes:1000,bitrate:8000,pixelFormat:'yuv420p',container:'mov,mp4',audioStreams:0};
describe('V5 queue',()=>{
  it('runs sequentially, exposes progress, cancels queued jobs and supports retry',async()=>{
    const pending:Array<()=>void>=[];
    const worker:Worker=async(_request,dir,progress,signal)=>{
      progress('rendering',50,12);
      await new Promise<void>((resolve,reject)=>{pending.push(resolve);signal.addEventListener('abort',()=>reject(new Error('cancelled')),{once:true});});
      return {path:join(dir,'video.mp4'),thumbnail:join(dir,'thumbnail.png'),metadata};
    };
    const queue=new RenderQueue(worker);
    try{
      const first=queue.add(request),second=queue.add(request);
      await vi.waitFor(()=>expect(queue.get(first.id)?.status).toBe('rendering'));
      expect(queue.get(second.id)?.status).toBe('queued');expect(queue.get(first.id)?.framesRendered).toBe(12);
      queue.cancel(second.id);expect(queue.get(second.id)?.status).toBe('cancelled');
      const retry=queue.retry(second.id);expect(queue.get(retry.id)?.status).toBe('queued');
      pending.shift()!();
      await vi.waitFor(()=>expect(queue.get(first.id)?.status).toBe('completed'));
      expect(queue.get(first.id)?.metadata).toEqual(metadata);
      await vi.waitFor(()=>expect(queue.get(retry.id)?.status).toBe('rendering'));
      queue.cancel(retry.id);await vi.waitFor(()=>expect(queue.get(retry.id)?.status).toBe('cancelled'));
    }finally{await queue.close();}
  });
  it('marks failures honestly and rejects invalid requests',async()=>{
    const queue=new RenderQueue(async()=>{throw new Error('Encoder tidak tersedia');});
    try{expect(()=>queue.add({})).toThrow();const j=queue.add(request);await vi.waitFor(()=>expect(queue.get(j.id)?.status).toBe('failed'));expect(queue.get(j.id)?.error).toContain('Encoder tidak tersedia');expect(queue.result(j.id)).toBeUndefined();}
    finally{await queue.close();}
  });
});
