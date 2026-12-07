import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {migrateScene} from '../../packages/motion-core';
import {totalFrames,validRequest,type RenderJob,type RenderRequest,type RenderStatus} from '../../packages/rendering/spec';
import {renderVideo,type Worker,type WorkerResult} from './worker';
interface Internal{job:RenderJob;request:RenderRequest;controller:AbortController;dir?:string;result?:WorkerResult}
const terminal=(s:RenderStatus)=>s==='completed'||s==='failed'||s==='cancelled';
const maxActive=5,maxRetained=6,retentionMs=60*60*1000;
export class RenderQueue{
  private jobs=new Map<string,Internal>();
  private active=false;
  private stopped=false;
  private pinned=new Map<string,number>();
  constructor(private worker:Worker=renderVideo){}
  list(){return [...this.jobs.values()].map(i=>({...i.job})).reverse();}
  get(id:string){return this.jobs.get(id)?.job;}
  result(id:string){const i=this.jobs.get(id);return i?.job.status==='completed'?i.result:undefined;}
  pin(ids:string[]){for(const id of ids)this.pinned.set(id,(this.pinned.get(id)??0)+1);let done=false;return()=>{if(done)return;done=true;for(const id of ids){const n=(this.pinned.get(id)??1)-1;if(n>0)this.pinned.set(id,n);else this.pinned.delete(id);}this.prune();};}
  add(request:unknown):RenderJob {return this.addBatch([request],false)[0];}
  addBatch(requests:unknown[],group=true,batchId?:string):RenderJob[] {
    if(this.stopped)throw new Error('Worker tidak aktif.');
    if(!requests.length||requests.length>maxActive||!requests.every(validRequest))throw new Error('Scene atau pengaturan render tidak valid.');
    if([...this.jobs.values()].filter(i=>!terminal(i.job.status)).length+requests.length>maxActive)throw new Error('Antrean penuh. Tunggu pekerjaan selesai.');
    const groupId=group?(batchId??randomUUID()):undefined;
    const jobs=requests.map(request=>{
      const id=randomUUID(),snapshot:RenderRequest={scene:migrateScene(request.scene)!,settings:{...request.settings}};
      const job:RenderJob={id,name:snapshot.settings.name,status:'queued',progress:0,framesRendered:0,totalFrames:totalFrames(snapshot.settings),createdAt:Date.now(),settings:snapshot.settings,...(groupId?{batchId:groupId}:{})};
      this.jobs.set(id,{job,request:snapshot,controller:new AbortController()});return {...job};
    });
    this.prune();void this.pump();
    return jobs;
  }
  cancel(id:string):RenderJob {
    const item=this.jobs.get(id);
    if(!item)throw new Error('Pekerjaan tidak ditemukan.');
    if(terminal(item.job.status))return {...item.job};
    item.controller.abort('user');
    if(item.job.status==='queued'){item.job.status='cancelled';item.job.error='Dibatalkan pengguna.';}
    return {...item.job};
  }
  retry(id:string){
    const item=this.jobs.get(id);
    if(!item||!['failed','cancelled'].includes(item.job.status))throw new Error('Hanya pekerjaan gagal atau dibatalkan yang bisa diulang.');
    return this.addBatch([item.request],!!item.job.batchId,item.job.batchId)[0];
  }
  private async cleanup(item:Internal){
    if(item.dir){const dir=item.dir;item.dir=undefined;await rm(dir,{recursive:true,force:true}).catch(()=>{});}
  }
  prune(){
    const finished=[...this.jobs.values()].filter(i=>terminal(i.job.status)).sort((a,b)=>b.job.createdAt-a.job.createdAt);
    const now=Date.now();
    finished.forEach((item,index)=>{if(!this.pinned.has(item.job.id)&&(index>=maxRetained||now-item.job.createdAt>retentionMs)){this.jobs.delete(item.job.id);void this.cleanup(item);}});
  }
  async close(){
    this.stopped=true;
    for(const item of this.jobs.values()){if(!terminal(item.job.status))item.controller.abort();else await this.cleanup(item);}
  }
  private async pump(){
    if(this.active||this.stopped)return;
    const item=[...this.jobs.values()].find(i=>i.job.status==='queued');
    if(!item)return;
    this.active=true;item.job.status='preparing';item.job.progress=1;
    const controller=item.controller;
    const timeout=setTimeout(()=>controller.abort('timeout'),30*60*1000);
    try{
      item.dir=await mkdtemp(join(tmpdir(),'vectoria-render-'));
      if(controller.signal.aborted)throw new Error('Dibatalkan pengguna.');
      item.result=await this.worker(item.request,item.dir,(status,progress,frames)=>{
        if(controller.signal.aborted)return;
        Object.assign(item.job,{status,progress:Math.min(99,Math.max(0,Math.round(progress))),framesRendered:Math.min(item.job.totalFrames,Math.max(0,frames))});
      },controller.signal);
      if(controller.signal.aborted)throw new Error('Dibatalkan pengguna.');
      Object.assign(item.job,{status:'completed',progress:100,framesRendered:item.job.totalFrames,metadata:item.result.metadata,downloadUrl:'/api/render/jobs/'+item.job.id+'/download',thumbnailUrl:'/api/render/jobs/'+item.job.id+'/thumbnail'});
    }catch(error){
      const timedOut=controller.signal.reason==='timeout';
      item.job.status=controller.signal.aborted&&!timedOut?'cancelled':'failed';
      item.job.error=timedOut?'Batas waktu 30 menit tercapai. Gunakan output lebih pendek atau resolusi lebih kecil.':controller.signal.aborted?'Dibatalkan pengguna.':error instanceof Error?error.message.slice(0,1500):'Rendering gagal.';
      await this.cleanup(item);
    }finally{
      clearTimeout(timeout);this.active=false;this.prune();void this.pump();
    }
  }
}
