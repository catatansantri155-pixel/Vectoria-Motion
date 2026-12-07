import {createScene,isScene,type Scene} from '../../packages/motion-core';
import {createLayer,validColor} from '../../packages/motion-core/layers';
import {pathTokens,validBox,type Box,type SvgAsset} from '../../packages/motion-core/svg-asset';
const number=(el:Element,name:string,fallback=0)=>{const s=el.getAttribute(name);if(s===null)return fallback;if(!/^[-+]?(?:\d+\.?\d*|\.\d+)$/.test(s))throw Error('Atribut geometri harus berupa angka.');const n=Number(s);if(!Number.isFinite(n)||Math.abs(n)>100000)throw Error('Atribut geometri di luar batas.');return n;};
function shape(el:Element):string{
 const n=(key:string,fallback=0)=>number(el,key,fallback),tag=el.localName;
 if(tag==='path')return el.getAttribute('d')??'';
 if(tag==='rect'){const x=n('x'),y=n('y'),w=n('width'),h=n('height');if(w<=0||h<=0||el.hasAttribute('rx')||el.hasAttribute('ry'))throw Error('Rectangle harus memiliki ukuran positif tanpa radius.');return `M ${x} ${y} L ${x+w} ${y} L ${x+w} ${y+h} L ${x} ${y+h} Z`;}
 if(tag==='circle'||tag==='ellipse'){const x=n('cx'),y=n('cy'),rx=tag==='circle'?n('r'):n('rx'),ry=tag==='circle'?rx:n('ry');if(rx<=0||ry<=0)throw Error('Radius tidak valid.');return `M ${x-rx} ${y} A ${rx} ${ry} 0 1 0 ${x+rx} ${y} A ${rx} ${ry} 0 1 0 ${x-rx} ${y} Z`;}
 if(tag==='line')return `M ${n('x1')} ${n('y1')} L ${n('x2')} ${n('y2')}`;
 if(tag==='polygon'||tag==='polyline'){const pts=(el.getAttribute('points')??'').trim().split(/[\s,]+/).map(Number);if(pts.length<4||pts.length%2||pts.some(v=>!Number.isFinite(v)))throw Error('Points tidak valid.');return Array.from({length:pts.length/2},(_,i)=>`${i?'L':'M'} ${pts[i*2]} ${pts[i*2+1]}`).join(' ')+(tag==='polygon'?' Z':'');}
 throw Error('Elemen tidak didukung: '+tag);
}
export function importSvg(text:string,name='SVG motion'):Scene{
 if(text.length>200000||/<!DOCTYPE|<!ENTITY/i.test(text))throw Error('SVG terlalu besar atau mengandung deklarasi yang tidak didukung.');
 const doc=new DOMParser().parseFromString(text,'image/svg+xml'),root=doc.documentElement;
 if(root.localName!=='svg'||doc.querySelector('parsererror'))throw Error('SVG tidak valid.');
 const raw=root.getAttribute('viewBox');const box=raw?raw.trim().split(/[\s,]+/).map(Number):[0,0,number(root,'width'),number(root,'height')];
 if(!validBox(box))throw Error('SVG membutuhkan viewBox atau ukuran valid.');
 const layers:Scene['layers']=[];
 const walk=(el:Element,fill:string,stroke:string,strokeWidth:number)=>{
   const tag=el.localName;
   if(!['svg','g','path','rect','circle','ellipse','line','polygon','polyline'].includes(tag))throw Error('Elemen SVG tidak didukung: '+tag);
   if([...el.attributes].some(a=>!['xmlns','viewBox','width','height','id','fill','stroke','stroke-width','d','x','y','rx','ry','cx','cy','r','x1','x2','y1','y2','points'].includes(a.name)))throw Error('SVG mengandung atribut yang tidak didukung, seperti style atau transform.');
   fill=el.getAttribute('fill')??fill;stroke=el.getAttribute('stroke')??stroke;strokeWidth=number(el,'stroke-width',strokeWidth);
   if(![fill,stroke].every(v=>v==='none'||validColor(v)))throw Error('Gunakan warna solid HEX 6 digit atau none.');
   if(tag==='svg'||tag==='g'){for(const child of [...el.children])walk(child,fill,stroke,strokeWidth);return;}
   if(el.children.length||layers.length>=12)throw Error('Maksimal 12 bentuk sederhana.');
   const d=shape(el);if(!pathTokens(d))throw Error('Path tidak valid atau terlalu kompleks.');
   if(fill==='none'&&stroke==='none')return;
   const useFill=fill!=='none'&&tag!=='line'&&tag!=='polyline',asset:SvgAsset={d,box:[...box] as Box,fill:useFill,strokeWidth:stroke==='none'?(useFill?0:1):strokeWidth,mode:'static'};
   layers.push({...createLayer('geometry','svg-'+layers.length),name:'SVG '+tag+' '+(layers.length+1),color:useFill?fill:stroke==='none'?'#ffffff':stroke,intensity:100,svg:asset});
 };
 walk(root,'#000000','none',1);if(!layers.length)throw Error('Tidak ada bentuk yang dapat diimpor.');
 const scene:Scene={...createScene('geometry'),name:name.slice(0,120),layers,background:'#ffffff'};
 if(!isScene(scene))throw Error('Geometri atau pengaturan SVG di luar batas.');return scene;
}
