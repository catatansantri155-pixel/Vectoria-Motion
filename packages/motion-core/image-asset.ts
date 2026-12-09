// Only PNG data is embedded in project files and exported frames.
export const maxPngDataLength=850_000;
export interface ImageAsset {src:string;width:number;height:number}

export function validImageAsset(value:unknown):value is ImageAsset{
 if(!value||typeof value!=='object')return false;
 const {src,width,height}=value as Partial<ImageAsset>;
 if(typeof width!=='number'||!Number.isInteger(width)||width<1||width>1920
   ||typeof height!=='number'||!Number.isInteger(height)||height<1||height>1920
   ||typeof src!=='string'||src.length<=54||src.length>maxPngDataLength
   ||!/^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/]+={0,2}$/.test(src))return false;
 const header=atob(src.slice(22,54));
 const size=(offset:number)=>header.charCodeAt(offset)*2**24+header.charCodeAt(offset+1)*2**16
   +header.charCodeAt(offset+2)*256+header.charCodeAt(offset+3);
 return header.slice(12,16)==='IHDR'&&size(16)===width&&size(20)===height;
}
