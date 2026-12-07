export type Box=[number,number,number,number];
export interface SvgAsset{d:string;box:Box;fill:boolean;strokeWidth:number;mode:'static'|'draw'|'morph';target?:string}
const arity:Record<string,number>={M:2,L:2,H:1,V:1,C:6,S:4,Q:4,T:2,A:7,Z:0};
const tokenPattern=/[MLHVCSQTAZmlhvcsqtaz]|[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g;
export function pathTokens(d:string):string[]|null{
 if(typeof d!=='string'||d.length>8000||!d.trim()||/[^MLHVCSQTAZmlhvcsqtaz0-9eE+.,\s-]/.test(d))return null;
 const tokens=d.match(tokenPattern)??[];if(tokens.length>1200||!/^[Mm]$/.test(tokens[0]??'')||d.replace(tokenPattern,'').replace(/[\s,]/g,'')!=='')return null;
 let i=0;while(i<tokens.length){const cmd=tokens[i++],n=arity[cmd.toUpperCase()];if(n===undefined)return null;let count=0;while(i<tokens.length&&!/^[a-z]$/i.test(tokens[i])){if(!Number.isFinite(+tokens[i])||Math.abs(+tokens[i])>100000)return null;count++;i++;}if(n===0?count!==0:count<n||count%n!==0)return null;if(cmd.toUpperCase()==='A'){for(let j=i-count;j<i;j+=7)if(+tokens[j]<0||+tokens[j+1]<0||![0,1].includes(+tokens[j+3])||![0,1].includes(+tokens[j+4]))return null;}}
 return tokens;
}
export function validBox(box:unknown):box is Box{return Array.isArray(box)&&box.length===4&&box.every(v=>typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<=100000)&&box[2]>=.01&&box[3]>=.01;}
export function compatibleMorph(a:string,b:string){const x=pathTokens(a),y=pathTokens(b);return !!x&&!!y&&x.length===y.length&&x.every((t,i)=>/^[A-Z]$/.test(t)?['M','L','C','Q','Z'].includes(t)&&y[i]===t:!/[a-z]/i.test(t.replace(/[eE]/g,''))&&!/^[a-z]$/i.test(y[i]));}
export function morphPath(a:string,b:string,t:number):string{if(!compatibleMorph(a,b))return a;const x=pathTokens(a)!,y=pathTokens(b)!;return x.map((v,i)=>/^[A-Z]$/.test(v)?v:String(+v+(+y[i]-+v)*t)).join(' ');}
export function validSvgAsset(v:unknown):v is SvgAsset{
 if(!v||typeof v!=='object')return false;const a=v as SvgAsset;
 return !!pathTokens(a.d)&&validBox(a.box)&&typeof a.fill==='boolean'&&typeof a.strokeWidth==='number'&&Number.isFinite(a.strokeWidth)&&a.strokeWidth>=0&&a.strokeWidth<=1000&&['static','draw','morph'].includes(a.mode)&&(a.target===undefined||compatibleMorph(a.d,a.target))&&(a.mode!=='morph'||typeof a.target==='string');
}
export function copyAsset(a:SvgAsset):SvgAsset{return {d:a.d,box:[...a.box],fill:a.fill,strokeWidth:a.strokeWidth,mode:a.mode,...(a.target?{target:a.target}:{})};}
