import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {compareLoop} from '../../packages/motion-core/loop';
import {visualDifference} from '../../packages/motion-core/batch';
import type {QualityReport} from '../../packages/motion-core/stock-export';
const exec=promisify(execFile),size=96*54*4;
export async function sampleVideo(path:string,indices:number[]):Promise<Map<number,Buffer>>{
 const frames=[...new Set(indices)].sort((a,b)=>a-b);
 if(!frames.length||frames.length>12||frames.some(i=>!Number.isInteger(i)||i<0||i>3600))throw Error('Sampel frame tidak valid.');
 const select=frames.map(i=>'eq(n\\,'+i+')').join('+');
 const {stdout}=await exec(process.env.FFMPEG_PATH||'ffmpeg',['-v','error','-i',path,'-vf','select='+select+',scale=96:54','-fps_mode','passthrough','-an','-threads','1','-pix_fmt','rgba','-f','rawvideo','pipe:1'],{encoding:'buffer',timeout:120000,maxBuffer:size*12+1024});
 if(stdout.length!==size*frames.length)throw Error('Jumlah sampel video tidak sesuai.');
 return new Map(frames.map((n,i)=>[n,stdout.subarray(i*size,(i+1)*size)]));
}
function stats(data:ArrayLike<number>){let sum=0,sq=0,clipped=0,n=0;for(let i=0;i<data.length;i+=4){const l=.2126*data[i]+.7152*data[i+1]+.0722*data[i+2];sum+=l;sq+=l*l;clipped+=Number(l<3||l>252);n++;}const mean=sum/n;return {mean,variance:sq/n-mean*mean,clipped:clipped/n};}
export function measureQuality(frames:Map<number,Buffer>,count:number):QualityReport{
 const values=[...frames.values()].map(stats),pairs=[...frames.keys()].filter(i=>frames.has(i+1));
 const flicker=pairs.length?Math.max(...pairs.map(i=>Math.abs(stats(frames.get(i)!).mean-stats(frames.get(i+1)!).mean)/255)):0;
 const loop=compareLoop(frames.get(count-2)!,frames.get(count-1)!,frames.get(0)!,frames.get(1)!);
 return {sampleCount:values.length,blank:values.filter(v=>v.variance<1).length,flicker,clipping:Math.max(...values.map(v=>v.clipped)),loopBoundary:loop.boundary,loopPass:loop.pass,manual:['Compression artifacts / blockiness','Color banding','Clipping komposisi dan kualitas visual pada 100% zoom','Hak cipta dan relevansi keyword']};
}
export async function inspectVideo(path:string,count:number){
 const mid=Math.floor(count/2),indices=[0,1,Math.max(0,mid-1),mid,Math.min(count-1,mid+1),count-2,count-1];
 return measureQuality(await sampleVideo(path,indices),count);
}
export async function compareVideos(a:string,aCount:number,b:string,bCount:number){
 const positions=(count:number)=>[0,Math.floor(count/3),Math.floor(count*2/3)];
 const [x,y]=await Promise.all([sampleVideo(a,positions(aCount)),sampleVideo(b,positions(bCount))]);
 return visualDifference([...x.values()],[...y.values()]);
}
