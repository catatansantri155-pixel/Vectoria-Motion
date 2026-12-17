import {pathTokens} from '../../packages/motion-core/svg-asset';

const namespace = 'http://www.w3.org/2000/svg';
const xlink = 'http://www.w3.org/1999/xlink';
const animationElements = ['animate','animateTransform','animateMotion','set'];
export const motionSelector = animationElements.join(',');
export const hasSvgMotion = (svg:string)=>/<(?:animate(?:Transform|Motion)?|set)\b/.test(svg);
const reusableElements = new Set('svg symbol g use path rect circle ellipse line polygon polyline text'.split(' '));
const elements = new Set([
  ...reusableElements,
  ...'defs title desc linearGradient radialGradient stop clipPath tspan mpath'.split(' '),
  ...animationElements,
]);
const paints = new Set(['fill','stroke','color','stop-color']);
const presentation = new Set('fill stroke color stop-color stop-opacity fill-opacity fill-rule clip-rule clip-path opacity stroke-width stroke-opacity stroke-linecap stroke-linejoin stroke-miterlimit stroke-dasharray stroke-dashoffset vector-effect visibility display font-size font-family font-weight letter-spacing text-anchor dominant-baseline'.split(' '));
const attributes = new Set([
  ...'viewBox preserveAspectRatio width height d x y rx ry cx cy r x1 x2 y1 y2 points pathLength transform id class version fx fy fr gradientUnits gradientTransform spreadMethod offset clipPathUnits dx dy textLength lengthAdjust'.split(' '),
  ...presentation,
]);
const animated = new Set([
  ...'x y rx ry cx cy r x1 x2 y1 y2 width height points d dx dy offset'.split(' '),
  ...Array.from(presentation).filter(name=>name!=='clip-path'),
]);
const animationValues = new Set('from to by values keyTimes keySplines keyPoints'.split(' '));
const choices:Record<string,readonly string[]> = {
  additive:['sum','replace'],
  accumulate:['sum','none'],
  calcMode:['discrete','linear','paced','spline'],
  restart:['always','whenNotActive','never'],
  attributeType:['XML','CSS','auto'],
  type:['translate','scale','rotate','skewX','skewY'],
};
const clock = /^[+-]?(?:(?:\d+(?:\.\d+)?|\.\d+)(?:h|min|ms|s)?|(?:\d+:)?[0-5]\d:[0-5]\d(?:\.\d+)?)$/;
const safeId = /^[a-z_][a-z0-9_.:-]*$/i;
const localUrl = /^url\(\s*(['"]?)#([a-z_][a-z0-9_.:-]*)\1\s*\)$/i;
const solidPaint = /^(?:#[0-9a-f]{3,8}|[a-z]+|(?:rgba?|hsla?)\([\d\s.,%+/-]+\))$/i;
const cssSafeValue = /^[a-z\d\s.,#%()'"\-+/]*$/i;

function checkPresentation(name:string,value:string,node:Element,ids:Map<string,Element>){
  const local=value.match(localUrl)?.[2];
  if(local){
    const target=ids.get(local)?.localName;
    const accepted=paints.has(name)&&(target==='linearGradient'||target==='radialGradient')
      || name==='clip-path'&&target==='clipPath'&&!node.closest('defs, clipPath');
    if(accepted)return;
    throw Error('Referensi lokal SVG tidak valid: '+name+' → #'+local+'.');
  }
  if(paints.has(name)&&!solidPaint.test(value))throw Error('Gunakan warna solid atau gradien lokal untuk '+name+'.');
  if(!cssSafeValue.test(value)||/url\s*\(/i.test(value))throw Error('Nilai SVG tidak didukung: '+name+'.');
}

function checkAnimation(node:Element,ids:Map<string,Element>){
  const tag=node.localName;
  const target=node.getAttribute('attributeName')??'';
  const valid=tag==='animateMotion'?!target:tag==='animateTransform'?target==='transform':animated.has(target);
  if(!valid){
    const hint=target==='transform'?' Gunakan <animateTransform>.':'';
    throw Error('Target animasi SVG tidak didukung: '+(target||'(attributeName kosong)')+'.'+hint);
  }
  for(const {name,value} of node.attributes){
    if(name==='begin'||name==='end'){
      const validTime=value.split(';').every(part=>{
        const time=part.trim();
        if(time==='indefinite'||clock.test(time))return true;
        const match=time.match(/^([a-z_][\w.:-]*)\.(?:begin|end)([+-].+)?$/i);
        const reference=match&&ids.get(match[1]);
        return !!reference&&reference!==node&&animationElements.includes(reference.localName)&&(!match[2]||clock.test(match[2]));
      });
      if(!validTime)throw Error('Gunakan waktu mulai numerik atau acuan animasi lokal yang valid pada '+name+'.');
      continue;
    }
    if(['dur','repeatDur','min','max'].includes(name)&&(clock.test(value)||value==='indefinite'))continue;
    if(name==='repeatCount'&&(value==='indefinite'||/^\d+(?:\.\d+)?$/.test(value)))continue;
    if(name==='attributeName'||name==='id'||name==='class')continue;
    if(name==='fill'&&['freeze','remove'].includes(value))continue;
    if(Object.hasOwn(choices,name)&&choices[name].includes(value))continue;
    if(tag==='animateMotion'&&name==='path'&&pathTokens(value))continue;
    if(tag==='animateMotion'&&name==='rotate'&&(/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(value)||['auto','auto-reverse'].includes(value)))continue;
    if(animationValues.has(name)){
      if(paints.has(target)&&['from','to','by','values'].includes(name)&&!value.split(';').every(part=>solidPaint.test(part.trim()))) throw Error('Gunakan warna solid dalam animasi '+target+'.');
      if(!/[\\<>]/.test(value)&&!/url\s*\(/i.test(value))continue;
    }
    throw Error('Atribut SVG tidak didukung: '+name+' pada <'+tag+'>.');
  }
}
function checkUseExpansion(root:Element,references:Map<Element,Element>){
  if(!references.size)return;
  const active=new Set<Element>();
  const totals=new Map<Element,number>();
  function count(node:Element):number{
    if(active.has(node))throw Error('Referensi SVG <use> membentuk lingkaran. Periksa ID yang dirujuk.');
    const known=totals.get(node);
    if(known!==undefined)return known;
    active.add(node);
    let total=1;
    for(const child of node.children)total+=count(child);
    const target=references.get(node);
    if(target)total+=count(target);
    if(total>4000)throw Error('Terlalu banyak salinan SVG dari <use>. Kurangi pengulangan atau kedalaman grup.');
    active.delete(node);
    totals.set(node,total);
    return total;
  }
  count(root);
}

export function readMotionCode(input: string) {
 if(input.length>201000 || /<!DOCTYPE|<!ENTITY/i.test(input)) throw Error('Gunakan SVG maksimal 200 ribu karakter tanpa deklarasi DOCTYPE.');
 const parser = new DOMParser();
 let parsed = parser.parseFromString(input.trim(),'image/svg+xml');
 if(parsed.documentElement.localName!=='svg' || parsed.querySelector('parsererror')){
   // Chat replies can include Markdown fences, prose and escaped punctuation.
   const normalized = input
     .replace(/^[\t ]*(?:(?:>[\t ]*)|(?:&#(?:x20|32|x09|9);[\t ]*))+/gim,'')
     .replace(/\\([!"#$%&'()*+,./:;<=>?@[\]^_`{|}~-])/g,'$1')
     .replace(/\\[\t ]*(?=\r?$)/gm,'');
   const svg = normalized.match(/<svg(?=[\s>])[\s\S]*<\/svg\s*>/i)?.[0];
   if(!svg) throw Error('Kode belum lengkap. Jawaban AI harus memuat pembuka <svg …> dan penutup </svg>.');
   if(svg.length>200000) throw Error('Gunakan SVG maksimal 200 ribu karakter.');
   parsed = parser.parseFromString(svg,'image/svg+xml');
 }else if(input.trim().length>200000){
   throw Error('Gunakan SVG maksimal 200 ribu karakter.');
 }
 const root = parsed.documentElement;
 if(parsed.querySelector('parsererror')) throw Error('Tag atau atribut SVG belum valid. Minta AI memperbaiki kode dalam satu blok kode SVG, lalu tempel ulang.');
 if(root.localName!=='svg' || root.namespaceURI!==namespace) throw Error('Kode harus dimulai dengan <svg dan menyertakan xmlns="http://www.w3.org/2000/svg".');
 const box = root.getAttribute('viewBox')?.trim().split(/[\s,]+/).map(Number);
 if(box?.length!==4 || box.some(value=>!Number.isFinite(value)) || box[2]<=0 || box[3]<=0) throw Error('SVG membutuhkan viewBox dengan ukuran positif.');
 const nodes = [root,...root.querySelectorAll('*')];
 if(nodes.length>400 || nodes.length<2) throw Error('Gunakan SVG dengan 1–399 elemen.');
 const ids=new Map<string,Element>();
 for(const node of nodes){
   if(node.namespaceURI!==namespace||!elements.has(node.localName))throw Error('Elemen SVG tidak didukung: '+node.localName+'.');
   const id=node.getAttribute('id');
   if(id!==null){
     if(!safeId.test(id)||ids.has(id))throw Error('ID SVG tidak valid atau berulang: '+id+'.');
     ids.set(id,node);
   }
 }
 const references=new Map<Element,Element>();
 for(const node of nodes){
   if(node.localName==='use'){
     const href=node.getAttribute('href')??node.getAttributeNS(xlink,'href');
     const target=href?.startsWith('#')?ids.get(href.slice(1)):undefined;
     if(!target || !reusableElements.has(target.localName)){
       throw Error('Elemen SVG <use> harus menunjuk ke ID bentuk di file yang sama, misalnya href="#bintang".');
     }
     references.set(node,target);
   }
   const animatedNode=animationElements.includes(node.localName);
   for(const attribute of [...node.attributes]){
     const {name,value}=attribute;
     if(node===root&&(name==='xmlns'&&value===namespace||name==='xmlns:xlink'&&value===xlink))continue;
     const isHref=(!attribute.namespaceURI&&name==='href')||(attribute.namespaceURI===xlink&&attribute.localName==='href');
     if(isHref&&value.startsWith('#')){
       const target=ids.get(value.slice(1));
       if(node.localName==='use'&&target&&reusableElements.has(target.localName))continue;
       if(node.localName==='mpath'&&node.parentElement?.localName==='animateMotion'&&target?.localName==='path')continue;
     }
     if(attribute.namespaceURI)throw Error('Atribut SVG tidak didukung: '+name+'.');
     if(animatedNode)continue;
     if(name==='style'){
       for(const declaration of value.split(';').map(item=>item.trim()).filter(Boolean)){
         const match=declaration.match(/^([a-z-]+)\s*:\s*(.+)$/i);
         if(!match||!presentation.has(match[1]))throw Error('Properti style SVG tidak didukung: '+declaration.split(':')[0]+'.');
         checkPresentation(match[1],match[2].trim(),node,ids);
       }
       continue;
     }
     if(!attributes.has(name))throw Error('Atribut SVG tidak didukung: '+name+' pada <'+node.localName+'>.');
     if(presentation.has(name))checkPresentation(name,value.trim(),node,ids);
     else if(/url\s*\(|\\/.test(value))throw Error('Nilai SVG tidak didukung: '+name+'.');
   }
   if(animatedNode)checkAnimation(node,ids);
 }
 checkUseExpansion(root,references);
 const walker = parsed.createTreeWalker(root, 128 | 64);
 const removable: Node[] = [];
 while(walker.nextNode()) removable.push(walker.currentNode);
 removable.forEach(node=>node.parentNode?.removeChild(node));
 return new XMLSerializer().serializeToString(root);
}
