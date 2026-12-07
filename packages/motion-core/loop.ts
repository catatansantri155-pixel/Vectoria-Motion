export interface LoopMetrics{boundary:number;neighbor:number;velocity:number;pass:boolean}
export function compareLoop(before:ArrayLike<number>,last:ArrayLike<number>,first:ArrayLike<number>,next:ArrayLike<number>):LoopMetrics{
 if(!first.length||[before,last,next].some(v=>v.length!==first.length)||first.length%4)throw Error('Ukuran frame tidak sama.');
 let boundary=0,near=0,velocity=0,count=0;
 for(let i=0;i<first.length;i++){if(i%4===3)continue;const cross=first[i]-last[i],incoming=last[i]-before[i],outgoing=next[i]-first[i];boundary+=Math.abs(cross);near+=(Math.abs(incoming)+Math.abs(outgoing))/2;velocity+=Math.abs(outgoing-cross)+Math.abs(cross-incoming);count++;}
 const scale=255*count,b=boundary/scale,n=near/scale,v=velocity/(scale*2);
 return {boundary:b,neighbor:n,velocity:v,pass:b<=Math.max(.015,n*2.5)&&v<=Math.max(.025,n*4)};
}
