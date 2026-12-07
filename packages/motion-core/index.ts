export type Kind = 'orbit' | 'wave' | 'gradient' | 'particles' | 'geometry' | 'rings';
export interface Scene { version: 1; id: string; name: string; kind: Kind; duration: number; color: string; background: string; intensity: number; }
export const kinds: Kind[] = ['orbit','wave','gradient','particles','geometry','rings'];
export const templateNames: Record<Kind,string> = {orbit:'Orbital flow',wave:'Fluid waves',gradient:'Aurora gradient',particles:'Stellar dust',geometry:'Geometric bloom',rings:'Pulse rings'};
const colors: Record<Kind,string> = {orbit:'#818cf8',wave:'#38bdf8',gradient:'#ec4899',particles:'#fbbf24',geometry:'#a78bfa',rings:'#34d399'};
export function createScene(kind: Kind, id: string = crypto.randomUUID()): Scene {
  return {version:1,id,name:templateNames[kind],kind,duration:8,color:colors[kind],background:'#101321',intensity:60};
}
export function phase(time: number, duration: number) { return (((time % duration)+duration)%duration)/duration; }
export function frame(scene: Scene,time: number) {
  const a=phase(time,scene.duration)*Math.PI*2;
  return Array.from({length:24},(_,i)=>({x:50+Math.cos(a+i*0.72)*(12+i*1.1),y:50+Math.sin(a+i*0.72)*(12+i*1.1),scale:0.75+0.25*Math.sin(a+i),rotation:a*180/Math.PI+i*15}));
}
export function isScene(value: unknown): value is Scene {
  if (!value || typeof value !== 'object') return false;
  const s=value as Partial<Scene>;
  return s.version===1 && typeof s.id==='string' && typeof s.name==='string' && kinds.includes(s.kind as Kind) && typeof s.duration==='number' && Number.isFinite(s.duration) && s.duration>=1 && s.duration<=60 && typeof s.color==='string' && /^#[0-9a-f]{6}$/i.test(s.color) && typeof s.background==='string' && /^#[0-9a-f]{6}$/i.test(s.background) && typeof s.intensity==='number' && Number.isFinite(s.intensity) && s.intensity>=0 && s.intensity<=100;
}
