type Common={fill:string;opacity:number;stroke?:string;strokeWidth?:number};
export type Primitive =
  | (Common & {type:'circle';cx:number;cy:number;r:number})
  | (Common & {type:'ellipse';cx:number;cy:number;rx:number;ry:number})
  | (Common & {type:'rect';x:number;y:number;width:number;height:number;rx:number;rotation?:number})
  | (Common & {type:'image';src:string;x:number;y:number;width:number;height:number})
  | (Common & {type:'path';d:string;transform?:string;draw?:number});
export type Gradient={id:string;type:'radial'|'linear';stops:{offset:number;color:string;opacity:number}[];angle?:number};
export interface EvaluatedFrame{width:number;height:number;background:string;color:string;gradients:Gradient[];primitives:Primitive[];}
export interface RenderGroup{id:string;transform:string;opacity:number;blend:string;primitives:Primitive[]}
export interface RenderedFrame extends EvaluatedFrame{groups:RenderGroup[]}
export const gradientFill=(id:string)=>'gradient:'+id;
export function gradientVector(angle:number){
  const a=angle*Math.PI/180;
  return {x1:.5-Math.cos(a)*.5,y1:.5-Math.sin(a)*.5,x2:.5+Math.cos(a)*.5,y2:.5+Math.sin(a)*.5};
}
