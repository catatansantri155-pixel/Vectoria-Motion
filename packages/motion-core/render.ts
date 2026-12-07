import {easedPhase,frame,phase,isScene,type Scene} from './index';
type Common={fill:string;opacity:number;stroke?:string;strokeWidth?:number};
export type Primitive =
  | (Common & {type:'circle';cx:number;cy:number;r:number})
  | (Common & {type:'ellipse';cx:number;cy:number;rx:number;ry:number})
  | (Common & {type:'rect';x:number;y:number;width:number;height:number;rx:number;rotation?:number})
  | (Common & {type:'path';d:string});
export interface RenderedFrame {width:number;height:number;background:string;color:string;primitives:Primitive[];}
// A pure frame evaluator. No DOM, wall clock, random state or asynchronous assets.
export function renderFrame(time:number,scene:Scene):RenderedFrame {
  const width=300,height=300*scene.height/scene.width,cx=width/2,cy=height/2,min=Math.min(width,height);
  const p=easedPhase(phase(time,scene.duration),scene.easing),a=p*Math.PI*2,color=scene.color,opacity=scene.intensity/100;
  const primitives:Primitive[]=[];
  switch(scene.kind){
    case 'gradient':
      primitives.push({type:'ellipse',cx:cx+Math.sin(a)*width*.28,cy:cy*.8,rx:width*.44,ry:height*.58,fill:'gradient',opacity},{type:'ellipse',cx:cx-Math.sin(a)*width*.28,cy:cy*1.3,rx:width*.37,ry:height*.36,fill:'#6366f1',opacity:opacity*.28});break;
    case 'orbit':
    case 'particles':
      frame(scene,time).forEach((v,i)=>primitives.push({type:'circle',cx:v.x*width/100,cy:v.y*height/100,r:(scene.kind==='orbit'?(2+i*.18)*v.scale:1+v.scale*3)*min/168.75,fill:color,opacity:opacity*(scene.kind==='orbit'?.25+i*.03:.4+v.scale*.5)}));break;
    case 'wave':
      for(let i=0;i<10;i++){const y=height*(.18+i*.065),amp=Math.sin(a+i*.45)*height*.3;primitives.push({type:'path',d:`M 0 ${y} Q ${width*.25} ${y+amp} ${cx} ${y} T ${width} ${y}`,fill:'none',stroke:color,strokeWidth:2*min/168.75,opacity:opacity*(.25+i*.06)});}break;
    case 'geometry':
      for(let i=0;i<9;i++){const size=(24+i*12)*min/168.75;primitives.push({type:'rect',x:cx-size/2,y:cy-size/2,width:size,height:size,rx:4,rotation:p*360+i*13,fill:'none',stroke:color,strokeWidth:1,opacity:opacity*(.3+i*.07)});}break;
    case 'rings':
      for(let i=0;i<7;i++){const r=(p+i/7)%1;primitives.push({type:'circle',cx,cy,r:r*min*.6,fill:'none',stroke:color,strokeWidth:1.5,opacity:opacity*Math.sin(Math.PI*r)});}break;
  }
  return {width,height,background:scene.background,color,primitives};
}
export function renderFrameSvg(time:number,scene:Scene):string {
  if(!isScene(scene))throw new Error('Scene tidak valid.');
  const f=renderFrame(time,scene);
  const shapes=f.primitives.map(v=>{
    const common=`fill="${v.fill==='gradient'?'url(#motion-gradient)':v.fill}" opacity="${v.opacity}"`+(v.stroke?` stroke="${v.stroke}" stroke-width="${v.strokeWidth??1}"`:'');
    switch(v.type){
      case 'circle':return `<circle ${common} cx="${v.cx}" cy="${v.cy}" r="${v.r}"/>`;
      case 'ellipse':return `<ellipse ${common} cx="${v.cx}" cy="${v.cy}" rx="${v.rx}" ry="${v.ry}"/>`;
      case 'rect':return `<rect ${common} x="${v.x}" y="${v.y}" width="${v.width}" height="${v.height}" rx="${v.rx}"`+(v.rotation===undefined?'':` transform="rotate(${v.rotation} ${v.x+v.width/2} ${v.y+v.height/2})"`)+ '/>';
      case 'path':return `<path ${common} d="${v.d}"/>`;
    }
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${scene.width}" height="${scene.height}" viewBox="0 0 ${f.width} ${f.height}"><defs><radialGradient id="motion-gradient"><stop stop-color="${f.color}"/><stop offset="1" stop-color="${f.background}" stop-opacity="0"/></radialGradient></defs><rect width="${f.width}" height="${f.height}" fill="${f.background}"/>${shapes}</svg>`;
}
