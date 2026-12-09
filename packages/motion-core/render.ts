import {easedPhase,phase,isScene,sourceFrameAt,type Scene} from './index';
import {evaluate} from './evaluate';
import {gradientVector,type RenderedFrame,type Primitive} from './primitives';
import {layerAtFrame} from './layers';
import {morphPath} from './svg-asset';
export type {Primitive,RenderedFrame} from './primitives';
// The same pure evaluator feeds SVG preview and exported frames.
export function renderFrame(time:number,scene:Scene):RenderedFrame {
  const width=300,height=width*scene.height/scene.width,raw=sourceFrameAt(scene,time);
  const frame=Math.abs(raw-Math.round(raw))<1e-8?Math.round(raw):raw;
  const result:RenderedFrame={width,height,background:scene.background,color:scene.layers[0]?.color??'#ffffff',gradients:[],primitives:[],groups:[]};
  scene.layers.forEach((layer,i)=>{
    if(!layer.visible)return;
    const {transform:t,color}=layerAtFrame(layer,frame);
    const localTime=(frame-layer.delayFrames)/scene.fps;
    const local=easedPhase(phase(localTime,scene.duration),layer.easing);
    const evaluated=layer.image?(()=>{
      const image=layer.image!;
      const scale=Math.min(width/image.width,height/image.height);
      const w=image.width*scale,h=image.height*scale;
      const primitive:Primitive={type:'image',src:image.src,x:(width-w)/2,y:(height-h)/2,width:w,height:h,opacity:layer.intensity/100,fill:'none'};
      return {primitives:[primitive],gradients:[]};
    })():layer.svg?(()=>{
      const a=layer.svg!,[x,y,w,h]=a.box,scale=Math.min(width/w,height/h),t=(1-Math.cos(local*2*Math.PI))/2;
      const path:Primitive={type:'path',d:a.mode==='morph'&&a.target?morphPath(a.d,a.target,t):a.d,fill:a.fill&&a.mode!=='draw'?color:'none',stroke:a.mode==='draw'||a.strokeWidth>0?color:undefined,strokeWidth:a.mode==='draw'?Math.max(1,a.strokeWidth):a.strokeWidth,opacity:layer.intensity/100,transform:`translate(${(width-w*scale)/2} ${(height-h*scale)/2}) scale(${scale}) translate(${-x} ${-y})`,...(a.mode==='draw'?{draw:t}:{})};
      return {primitives:[path],gradients:[]};
    })():evaluate({...layer,color,width:scene.width,height:scene.height,background:scene.background},local);
    const prefix='l'+i+'-';
    const primitives=evaluated.primitives.map(v=>({...v,fill:v.fill.startsWith('gradient:')?'gradient:'+prefix+v.fill.slice(9):v.fill}));
    const ax=t.anchorX*width/100,ay=t.anchorY*height/100;
    const transform=`translate(${t.x*width/100} ${t.y*height/100}) translate(${ax} ${ay}) rotate(${t.rotation}) scale(${t.scaleX/100} ${t.scaleY/100}) translate(${-ax} ${-ay})`;
    result.gradients.push(...evaluated.gradients.map(g=>({...g,id:prefix+g.id})));
    result.primitives.push(...primitives);
    result.groups.push({id:layer.id,transform,opacity:t.opacity/100,blend:layer.blend,primitives});
  });
  return result;
}
export function fillReference(fill:string,prefix:string){return fill.startsWith('gradient:')?'url(#'+prefix+fill.slice(9)+')':fill;}
export function renderFrameSvg(time:number,scene:Scene):string {
  if(!isScene(scene))throw new Error('Scene tidak valid.');
  const f=renderFrame(time,scene);
  const shape=(v:Primitive)=>{
    const common=`fill="${fillReference(v.fill,'motion-')}" opacity="${v.opacity}"`+(v.stroke?` stroke="${v.stroke}" stroke-width="${v.strokeWidth??1}"`:'');
    switch(v.type){
      case 'circle':return `<circle ${common} cx="${v.cx}" cy="${v.cy}" r="${v.r}"/>`;
      case 'ellipse':return `<ellipse ${common} cx="${v.cx}" cy="${v.cy}" rx="${v.rx}" ry="${v.ry}"/>`;
      case 'rect':return `<rect ${common} x="${v.x}" y="${v.y}" width="${v.width}" height="${v.height}" rx="${v.rx}"`+(v.rotation===undefined?'':` transform="rotate(${v.rotation} ${v.x+v.width/2} ${v.y+v.height/2})"`)+ '/>';
      case 'image':return `<image opacity="${v.opacity}" href="${v.src}" x="${v.x}" y="${v.y}" width="${v.width}" height="${v.height}"/>`;
      case 'path':return `<path ${common} d="${v.d}"${v.transform?' transform="'+v.transform+'"':''}${v.draw===undefined?'':' pathLength="1" stroke-dasharray="1" stroke-dashoffset="'+(1-v.draw)+'"'}/>`;
    }
  };
  const shapes=f.groups.map(g=>`<g transform="${g.transform}" opacity="${g.opacity}" style="mix-blend-mode:${g.blend}">${g.primitives.map(shape).join('')}</g>`).join('');
  const defs=f.gradients.map(g=>{
    const stops=g.stops.map(s=>`<stop offset="${s.offset}" stop-color="${s.color}" stop-opacity="${s.opacity}"/>`).join('');
    if(g.type==='radial')return `<radialGradient id="motion-${g.id}">${stops}</radialGradient>`;
    const v=gradientVector(g.angle??0);
    return `<linearGradient id="motion-${g.id}" x1="${v.x1}" y1="${v.y1}" x2="${v.x2}" y2="${v.y2}">${stops}</linearGradient>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${scene.width}" height="${scene.height}" viewBox="0 0 ${f.width} ${f.height}" style="isolation:isolate"><defs>${defs}</defs><rect width="${f.width}" height="${f.height}" fill="${f.background}"/>${shapes}</svg>`;
}
