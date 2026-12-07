import {easedPhase,phase,isScene,type Scene} from './index';
import {evaluate} from './evaluate';
import {gradientVector,type RenderedFrame} from './primitives';
export type {Primitive,RenderedFrame} from './primitives';
// The same pure evaluator feeds SVG preview and exported frames.
export function renderFrame(time:number,scene:Scene):RenderedFrame {
  return evaluate(scene,easedPhase(phase(time,scene.duration),scene.easing));
}
export function fillReference(fill:string,prefix:string){return fill.startsWith('gradient:')?'url(#'+prefix+fill.slice(9)+')':fill;}
export function renderFrameSvg(time:number,scene:Scene):string {
  if(!isScene(scene))throw new Error('Scene tidak valid.');
  const f=renderFrame(time,scene);
  const shapes=f.primitives.map(v=>{
    const common=`fill="${fillReference(v.fill,'motion-')}" opacity="${v.opacity}"`+(v.stroke?` stroke="${v.stroke}" stroke-width="${v.strokeWidth??1}"`:'');
    switch(v.type){
      case 'circle':return `<circle ${common} cx="${v.cx}" cy="${v.cy}" r="${v.r}"/>`;
      case 'ellipse':return `<ellipse ${common} cx="${v.cx}" cy="${v.cy}" rx="${v.rx}" ry="${v.ry}"/>`;
      case 'rect':return `<rect ${common} x="${v.x}" y="${v.y}" width="${v.width}" height="${v.height}" rx="${v.rx}"`+(v.rotation===undefined?'':` transform="rotate(${v.rotation} ${v.x+v.width/2} ${v.y+v.height/2})"`)+ '/>';
      case 'path':return `<path ${common} d="${v.d}"/>`;
    }
  }).join('');
  const defs=f.gradients.map(g=>{
    const stops=g.stops.map(s=>`<stop offset="${s.offset}" stop-color="${s.color}" stop-opacity="${s.opacity}"/>`).join('');
    if(g.type==='radial')return `<radialGradient id="motion-${g.id}">${stops}</radialGradient>`;
    const v=gradientVector(g.angle??0);
    return `<linearGradient id="motion-${g.id}" x1="${v.x1}" y1="${v.y1}" x2="${v.x2}" y2="${v.y2}">${stops}</linearGradient>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${scene.width}" height="${scene.height}" viewBox="0 0 ${f.width} ${f.height}"><defs>${defs}</defs><rect width="${f.width}" height="${f.height}" fill="${f.background}"/>${shapes}</svg>`;
}
