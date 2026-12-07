import {seededRandom,type Scene} from './index';
import {gradientFill,type Gradient,type Primitive,type EvaluatedFrame} from './primitives';
import type {GeneratorData} from './layers';
type GeneratorScene=GeneratorData&Pick<Scene,'width'|'height'|'background'>;
const tau=Math.PI*2;
const unit=(n:number)=>Math.min(1,Math.max(0,n));
const loop=(n:number)=>((n%1)+1)%1;
function mix(a:string,b:string,t:number){
  const x=parseInt(a.slice(1),16),y=parseInt(b.slice(1),16);
  const rgb=[16,8,0].map(s=>Math.round(((x>>s)&255)*(1-t)+((y>>s)&255)*t).toString(16).padStart(2,'0'));
  return '#'+rgb.join('');
}
function polygon(cx:number,cy:number,r:number,sides:number,angle:number){
  return Array.from({length:sides},(_,i)=>{const a=angle+tau*i/sides;return `${i?'L':'M'} ${cx+Math.cos(a)*r} ${cy+Math.sin(a)*r}`;}).join(' ')+' Z';
}
export interface Context {
  scene:GeneratorScene;p:number;width:number;height:number;cx:number;cy:number;min:number;opacity:number;primitives:Primitive[];gradients:Gradient[];
}
const n=(c:Context,k:string)=>c.scene.params[k] as number;
const s=(c:Context,k:string)=>c.scene.params[k] as string;
const wave=(c:Context)=>{
  const {width:w,height:h,p,scene,opacity,primitives}=c;
  const count=n(c,'count'),frequency=n(c,'frequency'),amplitude=h*n(c,'amplitude')/100,cycles=n(c,'cycles'),direction=s(c,'direction')==='left'?1:-1;
  const segments=frequency*8,step=w/segments,k=tau*frequency/w;
  for(let i=0;i<count;i++){
    const y=h*(.15+.7*i/(count-1)),phase=p*tau*cycles*direction+i*.45;
    const value=(x:number)=>y+Math.sin(k*x+phase)*amplitude*.6;
    const derivative=(x:number)=>Math.cos(k*x+phase)*amplitude*.6*k;
    let d=`M 0 ${value(0)}`;
    for(let j=0;j<segments;j++){const x=j*step,end=x+step;d+=` C ${x+step/3} ${value(x)+derivative(x)*step/3} ${end-step/3} ${value(end)-derivative(end)*step/3} ${end} ${value(end)}`;}
    primitives.push({type:'path',d,fill:'none',stroke:mix(scene.color,s(c,'secondary'),i/(count-1)),strokeWidth:n(c,'thickness')*c.min/168.75,opacity:opacity*(.35+.6*i/(count-1))});
  }
};
const gradient=(c:Context)=>{
  const {scene,width:w,height:h,cx,cy,p,opacity,primitives,gradients}=c;
  const a=p*tau*n(c,'cycles'),movement=n(c,'movement')/100,spread=n(c,'spread')/100,mode=s(c,'mode');
  const palette=[scene.color,s(c,'secondary'),s(c,'tertiary')];
  if(mode==='linear'||mode==='radial'){
    const stops=palette.map((color,i)=>({offset:i/2,color:mix(color,palette[(i+1)%3],(1-Math.cos(a))*movement*.5),opacity:1}));
    gradients.push({id:'primary',type:mode,angle:a*180/Math.PI,stops});
    // Movement and spread remain visible in both styles, including radial.
    primitives.push({type:'ellipse',cx:cx+Math.cos(a)*w*movement,cy:cy+Math.sin(a)*h*movement,rx:w*(.45+spread*.5),ry:h*(.45+spread*.5),fill:gradientFill('primary'),opacity});
  }else{
    palette.forEach((color,i)=>{
      const phase=a+i*tau/3;
      gradients.push({id:'mesh'+i,type:'radial',stops:[{offset:0,color,opacity:1},{offset:1,color,opacity:0}]});
      const factor=mode==='mesh'?1:.65;
      primitives.push({type:'ellipse',cx:cx+Math.cos(phase)*w*movement*factor,cy:cy+Math.sin(phase)*h*movement,rx:w*spread*(mode==='mesh'?.65:.85),ry:h*spread*.85,fill:gradientFill('mesh'+i),opacity:opacity*.82});
    });
  }
};
const orbit=(c:Context)=>{
  const {scene,p,cx,cy,min,opacity,primitives}=c;
  const count=n(c,'count'),r=min*n(c,'radius')/100,ellipse=n(c,'ellipse')/100,dir=s(c,'direction')==='clockwise'?1:-1;
  for(let i=0;i<count;i++){
    const offset=seededRandom(scene.seed,i)*.15,angle=tau*(p*n(c,'cycles')*dir+i/count+offset)+n(c,'phase')*Math.PI/180;
    const radius=r*(.4+.6*seededRandom(scene.seed,i+100));
    const size=n(c,'size')*min/168.75*(.55+.45*seededRandom(scene.seed,i+200));
    primitives.push({type:'circle',cx:cx+Math.cos(angle)*radius,cy:cy+Math.sin(angle)*radius*ellipse,r:size,fill:scene.color,opacity:opacity*(.35+.65*(i+1)/count)});
  }
};
const particles=(c:Context)=>{
  const {scene,p,width:w,height:h,opacity,primitives,gradients}=c;
  const count=n(c,'count'),spread=n(c,'spread')/100,cycles=n(c,'cycles'),mode=s(c,'direction'),trail=n(c,'trail'),glow=n(c,'glow')/100;
  if(glow>0)gradients.push({id:'particle',type:'radial',stops:[{offset:0,color:scene.color,opacity:1},{offset:1,color:scene.color,opacity:0}]});
  for(let i=0;i<count;i++){
    const seed=seededRandom(scene.seed,i*5),phase=seededRandom(scene.seed,i*5+1),r=seededRandom(scene.seed,i*5+2),size=n(c,'size')*c.min/168.75*(.45+r);
    for(let t=trail;t>=0;t--){
      const q=loop(p*cycles-t*.025),a=tau*(q+phase),fade=(1-t/(trail+1))*(.35+.65*(1+Math.sin(a))/2);
      let x:number,y:number,alpha=opacity*fade;
      if(mode==='drift'){x=w*loop(seed+q);y=h*(.5+(r-.5)*spread*2+Math.sin(a)*spread*.08);alpha*=Math.sin(Math.PI*loop(seed+q));}
      else if(mode==='burst'){const dist=loop(q+seed)*spread; x=w*(.5+Math.cos(tau*phase)*dist);y=h*(.5+Math.sin(tau*phase)*dist);alpha*=Math.sin(Math.PI*loop(q+seed));}
      else {x=w*(.5+Math.cos(a)*spread*r);y=h*(.5+Math.sin(a)*spread*r);}
      if(t===0&&glow>0)primitives.push({type:'circle',cx:x,cy:y,r:size*(2+glow*3),fill:gradientFill('particle'),opacity:alpha*glow});
      primitives.push({type:'circle',cx:x,cy:y,r:size*(1-t*.13),fill:scene.color,opacity:alpha});
    }
  }
};
const geometry=(c:Context)=>{
  const {scene,p,cx,cy,min,opacity,primitives}=c;
  const count=n(c,'count'),shape=s(c,'shape'),base=min*n(c,'size')/100*.48,phase=n(c,'phase')*Math.PI/180;
  for(let i=0;i<count;i++){
    const angle=tau*p*n(c,'cycles')+i*phase,r=base*(.16+.84*(i+1)/count)*(1+n(c,'pulse')/100*Math.sin(tau*p+i*.25));
    const common={fill:'none',stroke:scene.color,strokeWidth:n(c,'thickness')*min/168.75,opacity:opacity*(.2+.7*(i+1)/count)};
    if(shape==='circle')primitives.push({type:'circle',cx:cx+Math.cos(angle)*r*.12,cy:cy+Math.sin(angle)*r*.12,r,...common});
    else if(shape==='rectangle')primitives.push({type:'rect',x:cx-r,y:cy-r,width:r*2,height:r*2,rx:Math.min(4,r*.2),rotation:angle*180/Math.PI,...common});
    else primitives.push({type:'path',d:polygon(cx,cy,r,shape==='triangle'?3:6,angle),...common});
  }
};
const rings=(c:Context)=>{
  const {scene,p,cx,cy,min,opacity,primitives}=c;
  const count=n(c,'count'),direction=s(c,'direction')==='expand'?1:-1;
  for(let i=0;i<count;i++){const q=loop(p*n(c,'cycles')*direction+i/count);primitives.push({type:'circle',cx,cy,r:q*min*n(c,'radius')/100,fill:'none',stroke:scene.color,strokeWidth:n(c,'thickness')*min/168.75,opacity:opacity*Math.sin(Math.PI*q)});}
};
const pattern=(c:Context)=>{
  const {scene,p,width:w,height:h,min,opacity,primitives}=c;
  const step=min*n(c,'spacing')/100,offset=loop(p*n(c,'cycles')),size=step*n(c,'size')/100,dir=s(c,'direction'),mode=s(c,'mode'),strokeWidth=n(c,'thickness')*min/168.75;
  const dx=dir==='vertical'?0:offset*step,dy=dir==='horizontal'?0:offset*step*(mode==='hexagon'?2:1);
  const common={fill:'none',stroke:scene.color,strokeWidth,opacity:opacity*.7};
  if(mode==='stripes'){
    const margin=Math.ceil(h*.35/step)+3;
    for(let i=-margin;i<Math.ceil(w/step)+margin;i++){const x=i*step+dx+dy;primitives.push({type:'path',d:`M ${x-h*.35} 0 L ${x+h*.35} ${h}`,...common,strokeWidth:strokeWidth+size*.12});}
    return;
  }
  for(let j=-2;j<Math.ceil(h/step)+2;j++)for(let i=-2;i<Math.ceil(w/step)+2;i++){
    const x=i*step+dx+(mode==='hexagon'&&Math.abs(j%2)===1?step*.5:0),y=j*step+dy;
    if(mode==='dots')primitives.push({type:'circle',cx:x,cy:y,r:size*.5,fill:scene.color,opacity:opacity*.75});
    else if(mode==='grid')primitives.push({type:'rect',x:x-size*.5,y:y-size*.5,width:size,height:size,rx:0,...common});
    else primitives.push({type:'path',d:polygon(x,y,size*.6,6,Math.PI/6),...common});
  }
};
const light=(c:Context)=>{
  const {scene,p,width:w,height:h,cx,cy,min,opacity,primitives,gradients}=c;
  const count=n(c,'count'),r=min*n(c,'size')/100,spread=n(c,'spread')/100,mode=s(c,'mode');
  [scene.color,s(c,'secondary')].forEach((color,i)=>gradients.push({id:'light'+i,type:'radial',stops:[{offset:0,color,opacity:1},{offset:.35,color,opacity:.62},{offset:1,color,opacity:0}]}));
  for(let i=0;i<count;i++){
    const angle=tau*(p*n(c,'cycles')+i/count),x=cx+Math.cos(angle)*w*spread,y=cy+Math.sin(angle)*h*spread,alpha=opacity*(.25+.75*(1+Math.sin(angle))/2),fill=gradientFill('light'+i%2);
    if(mode==='streak')primitives.push({type:'ellipse',cx:x,cy:y,rx:r*1.8,ry:r*.15,fill,opacity:alpha});
    else if(mode==='pulse')primitives.push({type:'circle',cx:x,cy:y,r:r*(.65+.35*Math.sin(angle)),fill,opacity:alpha});
    else primitives.push({type:'circle',cx:x,cy:y,r,fill,opacity:alpha});
  }
};
const evaluators={wave,gradient,orbit,particles,geometry,rings,pattern,light};
export function evaluate(scene:GeneratorScene,p:number):EvaluatedFrame {
  const width=300,height=width*scene.height/scene.width,primitives:Primitive[]=[],gradients:Gradient[]=[];
  const c:Context={scene,p,width,height,cx:width/2,cy:height/2,min:Math.min(width,height),opacity:unit(scene.intensity/100),primitives,gradients};
  evaluators[scene.kind](c);
  return {width,height,background:scene.background,color:scene.color,gradients,primitives};
}
