import {useState} from 'react';
import {Pipette} from 'lucide-react';
import {validColor} from '../../packages/motion-core/layers';
const palette=['#ffffff','#141b2d','#6366f1','#ec4899','#38bdf8','#22d3ee','#34d399','#fbbf24'];
export function ColorControl({color,change,disabled=false}:{color:string;change:(v:string)=>void;disabled?:boolean}){
  const [recent,setRecent]=useState<string[]>([]);
  const pick=(v:string)=>{if(!validColor(v)||disabled)return;change(v);setRecent(old=>[v,...old.filter(c=>c!==v)].slice(0,5));};
  const rgb=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16));
  const [r,g,b]=rgb.map(v=>v/255),max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min,l=(max+min)/2;
  const h=d===0?0:max===r?60*((g-b)/d+6)%360:max===g?60*((b-r)/d+2):60*((r-g)/d+4);
  const saturation=d===0?0:d/(1-Math.abs(2*l-1));
  const eye=(window as unknown as {EyeDropper?:new()=>{open:()=>Promise<{sRGBHex:string}>}}).EyeDropper;
  const rgbText=rgb.join(', '),hslText=[Math.round(h),Math.round(saturation*100),Math.round(l*100)].join(', ');
  const hex=(values:number[])=>'#'+values.map(v=>Math.round(v).toString(16).padStart(2,'0')).join('');
  const parse=(text:string)=>text.split(',').map(v=>Number(v.trim()));
  const commitRGB=(input:HTMLInputElement)=>{const values=parse(input.value);if(values.length===3&&values.every(v=>Number.isFinite(v)&&v>=0&&v<=255)){pick(hex(values));}else input.value=rgbText;};
  const commitHSL=(input:HTMLInputElement)=>{const values=parse(input.value);if(values.length!==3||!values.every(Number.isFinite)||values[0]<0||values[0]>360||values.slice(1).some(v=>v<0||v>100)){input.value=hslText;return;}const hue=values[0]%360/60,sat=values[1]/100,light=values[2]/100,c=(1-Math.abs(2*light-1))*sat,x=c*(1-Math.abs(hue%2-1)),m=light-c/2;const parts=hue<1?[c,x,0]:hue<2?[x,c,0]:hue<3?[0,c,x]:hue<4?[0,x,c]:hue<5?[x,0,c]:[c,0,x];pick(hex(parts.map(v=>(v+m)*255)));};
  return <div className="color-control"><label>Warna layer <span className="color-inputs"><input aria-label="Warna layer" type="color" value={color} onChange={e=>pick(e.target.value)} disabled={disabled}/><input key={color} aria-label="Kode HEX" defaultValue={color} maxLength={7} onBlur={e=>{if(validColor(e.target.value))pick(e.target.value);else e.target.value=color;}} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur();}} disabled={disabled}/>{eye&&<button className="secondary compact" aria-label="Eyedropper" disabled={disabled} onClick={()=>void new eye().open().then(v=>pick(v.sRGBHex)).catch(()=>{})}><Pipette size={15}/></button>}</span></label>
    <div className="property-row"><label>RGB<input aria-label="Kode RGB" key={'rgb'+color} defaultValue={rgbText} onBlur={e=>commitRGB(e.target)} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur();}} disabled={disabled}/></label><label>HSL<input aria-label="Kode HSL" key={'hsl'+color} defaultValue={hslText} onBlur={e=>commitHSL(e.target)} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur();}} disabled={disabled}/></label></div><small>RGB: 0–255 · HSL: 0–360, 0–100, 0–100</small>
    <div className="swatches">{[...new Set([...recent,...palette])].map(c=><button key={c} className={'swatch '+(c===color?'selected':'')} style={{background:c}} aria-label={'Pilih warna '+c} disabled={disabled} onClick={()=>pick(c)}/>)}</div>
  </div>;
}
