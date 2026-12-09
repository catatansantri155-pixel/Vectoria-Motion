import {validImageAsset} from '../../packages/motion-core/image-asset';
import {createScene,isScene,validViewport,type Scene} from '../../packages/motion-core';
import {createLayer,maxLayers,validColor} from '../../packages/motion-core/layers';
import {motionSelector,readMotionCode} from './svgCode';
import {pathTokens,validBox,type Box,type SvgAsset} from '../../packages/motion-core/svg-asset';
const number=(el:Element,name:string,fallback=0)=>{const s=el.getAttribute(name);if(s===null)return fallback;if(!/^[-+]?(?:\d+\.?\d*|\.\d+)$/.test(s))throw Error('Atribut geometri harus berupa angka.');const n=Number(s);if(!Number.isFinite(n)||Math.abs(n)>100000)throw Error('Atribut geometri di luar batas.');return n;};
function shape(el:Element):string{
 const n=(key:string,fallback=0)=>number(el,key,fallback),tag=el.localName;
 if(tag==='path')return el.getAttribute('d')??'';
 if(tag==='rect'){const x=n('x'),y=n('y'),w=n('width'),h=n('height');if(w<=0||h<=0)throw Error('Rectangle harus memiliki ukuran positif.');
 if(el.hasAttribute('rx')||el.hasAttribute('ry')){
   const rx=Math.min(w/2,n('rx',n('ry'))),ry=Math.min(h/2,n('ry',n('rx')));
   if(rx<0||ry<0)throw Error('Radius sudut tidak valid.');
   if(rx&&ry)return `M ${x+rx} ${y} H ${x+w-rx} A ${rx} ${ry} 0 0 1 ${x+w} ${y+ry} V ${y+h-ry} A ${rx} ${ry} 0 0 1 ${x+w-rx} ${y+h} H ${x+rx} A ${rx} ${ry} 0 0 1 ${x} ${y+h-ry} V ${y+ry} A ${rx} ${ry} 0 0 1 ${x+rx} ${y} Z`;
 }
 return `M ${x} ${y} L ${x+w} ${y} L ${x+w} ${y+h} L ${x} ${y+h} Z`;}
 if(tag==='circle'||tag==='ellipse'){const x=n('cx'),y=n('cy'),rx=tag==='circle'?n('r'):n('rx'),ry=tag==='circle'?rx:n('ry');if(rx<=0||ry<=0)throw Error('Radius tidak valid.');return `M ${x-rx} ${y} A ${rx} ${ry} 0 1 0 ${x+rx} ${y} A ${rx} ${ry} 0 1 0 ${x-rx} ${y} Z`;}
 if(tag==='line')return `M ${n('x1')} ${n('y1')} L ${n('x2')} ${n('y2')}`;
 if(tag==='polygon'||tag==='polyline'){const pts=(el.getAttribute('points')??'').trim().split(/[\s,]+/).map(Number);if(pts.length<4||pts.length%2||pts.some(v=>!Number.isFinite(v)))throw Error('Points tidak valid.');return Array.from({length:pts.length/2},(_,i)=>`${i?'L':'M'} ${pts[i*2]} ${pts[i*2+1]}`).join(' ')+(tag==='polygon'?' Z':'');}
 throw Error('Elemen tidak didukung: '+tag);
}
export function importSvg(text:string,name='SVG motion',baseOnly=false):Scene{
 if(text.length>200000||/<!DOCTYPE|<!ENTITY/i.test(text))throw Error('SVG terlalu besar atau mengandung deklarasi yang tidak didukung.');
 const doc=new DOMParser().parseFromString(baseOnly?readMotionCode(text):text,'image/svg+xml'),root=doc.documentElement;
 const animations=[...root.querySelectorAll(motionSelector)];
 if(animations.length&&!baseOnly)throw Error('SVG ini memiliki animasi. Pilih Impor bentuk dasar untuk mengedit layer.');
 animations.forEach(node=>node.remove());
 if(root.localName!=='svg'||doc.querySelector('parsererror'))throw Error('SVG tidak valid.');
 const raw=root.getAttribute('viewBox');const box=raw?raw.trim().split(/[\s,]+/).map(Number):[0,0,number(root,'width'),number(root,'height')];
 if(!validBox(box))throw Error('SVG membutuhkan viewBox atau ukuran valid.');
 const layers:Scene['layers']=[];
 const normalize=(paint:string)=>/^#[0-9a-f]{3}$/i.test(paint)?'#'+[...paint.slice(1)].map(c=>c+c).join(''):paint;
 const walk=(el:Element,fill:string,stroke:string,strokeWidth:number,fillOpacity:number,strokeOpacity:number)=>{
   const tag=el.localName;
   if(!['svg','g','path','rect','circle','ellipse','line','polygon','polyline'].includes(tag))throw Error('Elemen SVG tidak dapat diubah menjadi layer: '+tag+'.');
   const unsupported=[...el.attributes].find(a=>a.namespaceURI&&a.name!=='xmlns'||!['xmlns','viewBox','width','height','id','fill','stroke','stroke-width','fill-opacity','stroke-opacity','opacity','d','x','y','rx','ry','cx','cy','r','x1','x2','y1','y2','points'].includes(a.name));
   if(unsupported)throw Error('Atribut '+unsupported.name+' pada '+tag+' belum bisa dipindahkan ke layer editor.');
   fill=normalize(el.getAttribute('fill')??fill);stroke=normalize(el.getAttribute('stroke')??stroke);strokeWidth=number(el,'stroke-width',strokeWidth);
   fillOpacity=number(el,'fill-opacity',fillOpacity);strokeOpacity=number(el,'stroke-opacity',strokeOpacity);
   const opacity=number(el,'opacity',1);
   if(![fill,stroke].every(v=>v==='none'||validColor(v)))throw Error('Gunakan warna HEX seperti #234769, atau none.');
   if([opacity,fillOpacity,strokeOpacity].some(value=>value<0||value>1)||strokeWidth<0)throw Error('Opasitas atau lebar garis SVG di luar batas.');
   if(tag==='svg'||tag==='g'){
     if((tag==='svg'&&el!==root)||opacity!==1)throw Error('SVG bertingkat atau opasitas grup belum bisa dipindahkan ke layer editor.');
     for(const child of [...el.children])walk(child,fill,stroke,strokeWidth,fillOpacity,strokeOpacity);
     return;
   }
   if(el.children.length)throw Error('Bentuk SVG mengandung elemen yang tidak didukung.');
   const d=shape(el);if(!pathTokens(d))throw Error('Path tidak valid atau terlalu kompleks.');
   const add=(color:string,solid:boolean,width:number,alpha:number)=>{
     if(layers.length>=maxLayers)throw Error('Maksimal '+maxLayers+' layer, termasuk garis tepi.');
     const asset:SvgAsset={d,box:[...box] as Box,fill:solid,strokeWidth:width,mode:'static'};
     layers.push({...createLayer('geometry','svg-'+layers.length),name:'SVG '+tag+' '+(layers.length+1),color,intensity:opacity*alpha*100,svg:asset});
   };
   if(fill!=='none'&&tag!=='line')add(fill,true,0,fillOpacity);
   if(stroke!=='none'&&strokeWidth>0)add(stroke,false,strokeWidth,strokeOpacity);
 };
 walk(root,'#000000','none',1,1,1);
 if(!layers.length)throw Error('Tidak ada bentuk yang dapat diimpor.');
 const even=(n:number)=>Math.round(n/2)*2;
 const scale=Math.min(1920/box[2],1920/box[3]);
 const width=Math.max(240,even(box[2]*scale)),height=Math.max(240,even(box[3]*scale));
 if(!validViewport(width,height)||Math.abs(width/height-box[2]/box[3])>0.002)throw Error('Rasio SVG di luar batas kanvas editor.');
 const scene:Scene={...createScene('geometry'),name:name.slice(0,120),width,height,layers,background:'#ffffff'};
 if(!isScene(scene))throw Error('Geometri atau pengaturan SVG di luar batas.');return scene;
}

/** Capture SVG base artwork without interpreting group transforms or opacity. */
export async function importSvgIllustration(text:string):Promise<Scene>{
 const doc=new DOMParser().parseFromString(readMotionCode(text),'image/svg+xml');
 const root=doc.documentElement;
 root.querySelectorAll(motionSelector).forEach(node=>node.remove());
 const [,,width,height]=root.getAttribute('viewBox')!.trim().split(/[\s,]+/).map(Number);
 const length=(value:number)=>Math.max(1,Math.round(value));
 const scale=1920/Math.max(width,height);
 const imageWidth=length(width*scale),imageHeight=length(height*scale);
 root.setAttribute('width',String(imageWidth));
 root.setAttribute('height',String(imageHeight));
 const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(root)],{type:'image/svg+xml'}));
 try{
   const img=new Image();
   img.src=url;
   await img.decode();
   const canvas=document.createElement('canvas');
   const context=canvas.getContext('2d');
   if(!context)throw Error('Perangkat ini belum bisa mengimpor ilustrasi.');
   for(const factor of [1,0.75,0.5,0.35,0.25]){
     canvas.width=length(imageWidth*factor);canvas.height=length(imageHeight*factor);
     context.drawImage(img,0,0,canvas.width,canvas.height);
     const image={src:canvas.toDataURL('image/png'),width:canvas.width,height:canvas.height};
     if(!validImageAsset(image))continue;
     const even=(value:number)=>Math.max(240,Math.round(value/2)*2);
     const scene:Scene={...createScene('geometry'),name:'SVG motion',width:even(imageWidth),height:even(imageHeight),
       background:'#ffffff',layers:[{...createLayer('geometry','svg-illustration'),name:'Ilustrasi SVG',intensity:100,image}]};
     if(isScene(scene))return scene;
   }
   throw Error('Ilustrasi terlalu besar untuk disimpan sebagai satu layer.');
 }finally{URL.revokeObjectURL(url);}
}
