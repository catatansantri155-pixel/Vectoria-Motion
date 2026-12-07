export type ParamValue = string|number;
export type Params = Record<string,ParamValue>;
type Numeric = {type:'range';label:string;min:number;max:number;step:number;default:number;unit?:string};
type Choice = {type:'select';label:string;options:readonly {value:string;label:string}[];default:string};
type Color = {type:'color';label:string;default:string};
export type ParamSpec=Numeric|Choice|Color;
const range=(label:string,min:number,max:number,step:number,value:number,unit?:string):Numeric=>({type:'range',label,min,max,step,default:value,unit});
const select=(label:string,options:string[],value:string):Choice=>({type:'select',label,options:options.map(value=>({value,label:value[0].toUpperCase()+value.slice(1)})),default:value});
const color=(label:string,value:string):Color=>({type:'color',label,default:value});
type GeneratorSpec={name:string;category:'Abstract'|'Geometry'|'Effects';description:string;color:string;fields:Record<string,ParamSpec>};
export const generatorRegistry={
  orbit:{name:'Orbital flow',category:'Geometry',description:'Objek mengorbit dalam lintasan elips yang berulang.',color:'#818cf8',fields:{
    count:range('Jumlah objek',3,48,1,24),radius:range('Radius orbit',12,48,1,39,'%'),ellipse:range('Kelonjongan',30,100,5,90,'%'),size:range('Ukuran objek',1,8,.5,4),cycles:range('Putaran per loop',1,4,1,1),direction:select('Arah putaran',['clockwise','counterclockwise'],'clockwise'),phase:range('Sudut awal',0,360,15,0,'°'),
  }},
  wave:{name:'Fluid waves',category:'Abstract',description:'Gelombang berlapis dengan frekuensi dan amplitudo yang dapat diatur.',color:'#38bdf8',fields:{
    count:range('Jumlah gelombang',2,16,1,10),frequency:range('Frekuensi',1,5,1,2),amplitude:range('Amplitudo',5,45,1,25,'%'),thickness:range('Ketebalan garis',.5,5,.5,2),cycles:range('Siklus per loop',1,5,1,1),direction:select('Arah gelombang',['left','right'],'left'),secondary:color('Warna ujung','#a78bfa'),
  }},
  gradient:{name:'Aurora gradient',category:'Abstract',description:'Perpaduan warna bergerak dengan empat mode gradasi.',color:'#ec4899',fields:{
    mode:select('Mode gradasi',['aurora','mesh','linear','radial'],'aurora'),secondary:color('Warna kedua','#6366f1'),tertiary:color('Warna ketiga','#22d3ee'),movement:range('Jarak gerakan',0,50,1,28,'%'),spread:range('Penyebaran warna',40,100,5,85,'%'),cycles:range('Siklus per loop',1,4,1,1),
  }},
  particles:{name:'Stellar dust',category:'Effects',description:'Partikel acak deterministik dengan efek jejak dan cahaya.',color:'#fbbf24',fields:{
    count:range('Jumlah partikel',6,80,1,32),size:range('Ukuran partikel',.5,6,.5,2.5),spread:range('Sebaran',15,50,1,43,'%'),cycles:range('Siklus per loop',1,4,1,1),direction:select('Gerakan',['orbit','drift','burst'],'orbit'),trail:range('Panjang jejak',0,3,1,1),glow:range('Glow',0,100,10,20,'%'),
  }},
  geometry:{name:'Geometric bloom',category:'Geometry',description:'Bentuk bersarang, berputar dan berdenyut.',color:'#a78bfa',fields:{
    shape:select('Bentuk',['rectangle','circle','triangle','hexagon'],'rectangle'),count:range('Jumlah bentuk',2,14,1,9),size:range('Skala',20,100,5,85,'%'),thickness:range('Ketebalan garis',.5,5,.5,1),cycles:range('Putaran per loop',1,4,1,1),pulse:range('Gerakan skala',0,30,5,10,'%'),phase:range('Jarak sudut',0,45,5,15,'°'),
  }},
  rings:{name:'Pulse rings',category:'Geometry',description:'Lingkaran menyebar dengan transisi loop lembut.',color:'#34d399',fields:{
    count:range('Jumlah ring',2,14,1,7),radius:range('Radius maksimum',20,80,5,60,'%'),thickness:range('Ketebalan ring',.5,5,.5,1.5),cycles:range('Siklus per loop',1,5,1,1),direction:select('Arah ring',['expand','contract'],'expand'),
  }},
  pattern:{name:'Pattern drift',category:'Geometry',description:'Pola berulang yang bergerak tanpa jeda.',color:'#60a5fa',fields:{
    mode:select('Jenis pola',['dots','grid','stripes','hexagon'],'dots'),spacing:range('Jarak pola',7,25,1,16,'%'),size:range('Ukuran elemen',10,90,5,35,'%'),thickness:range('Ketebalan garis',.5,4,.5,1),cycles:range('Siklus per loop',1,4,1,1),direction:select('Arah gerakan',['horizontal','vertical','diagonal'],'diagonal'),
  }},
  light:{name:'Luminous trails',category:'Effects',description:'Cahaya berdenyut, streak dan glow yang berulang.',color:'#f472b6',fields:{
    mode:select('Efek cahaya',['glow','streak','pulse'],'glow'),count:range('Jumlah cahaya',1,8,1,4),size:range('Ukuran cahaya',10,70,5,35,'%'),spread:range('Sebaran cahaya',10,50,5,35,'%'),cycles:range('Siklus per loop',1,4,1,1),secondary:color('Warna cahaya kedua','#38bdf8'),
  }},
} satisfies Record<string,GeneratorSpec>;
export type Kind=keyof typeof generatorRegistry;
export const kinds=Object.keys(generatorRegistry) as Kind[];
export function fieldsFor(kind:Kind):Record<string,ParamSpec>{return generatorRegistry[kind].fields;}
export function defaultParams(kind:Kind):Params{return Object.fromEntries(Object.entries(fieldsFor(kind)).map(([key,spec])=>[key,spec.default]));}
export function validParams(kind:Kind,value:unknown):value is Params{
  if(!value||typeof value!=='object'||Array.isArray(value))return false;
  const params=value as Params,fields=fieldsFor(kind);
  if(Object.keys(params).length!==Object.keys(fields).length)return false;
  return Object.entries(fields).every(([key,spec])=>{
    if(!Object.hasOwn(params,key))return false;
    const v=params[key];
    if(spec.type==='color')return typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v);
    if(spec.type==='select')return typeof v==='string'&&spec.options.some(o=>o.value===v);
    return typeof v==='number'&&Number.isFinite(v)&&v>=spec.min&&v<=spec.max&&Math.abs((v-spec.min)/spec.step-Math.round((v-spec.min)/spec.step))<1e-7;
  });
}
export const templateNames=Object.fromEntries(kinds.map(k=>[k,generatorRegistry[k].name])) as Record<Kind,string>;
export const categories=['All','Abstract','Geometry','Effects'] as const;
