import {describe,it,expect,vi} from 'vitest';
import {defaults,localPlan,buildScene,refineScene,extractPalette,parsePlan,repairParams} from '../packages/motion-core/generation';
import {isScene} from '../packages/motion-core';
import {requestPlan} from '../workers/ai-motion/api';
const input={...defaults,prompt:'gelombang biru dan cahaya ungu, pelan',complexity:2};
describe('V6 structured motion',()=>{
 it('generates valid editable Indonesian and English scenes',()=>{for(const prompt of [input.prompt,'fast particle and gradient gold','triangle blue','mesh gradient purple']){const i={...input,prompt};expect(isScene(buildScene(i,localPlan(i),'test'))).toBe(true);}});
 it('respects exclusions and selected style',()=>{const p=localPlan({...input,style:'geometry',negative:'light'});expect(p.layers[0].kind).toBe('geometry');expect(p.layers.some(l=>l.kind==='light')).toBe(false);});
 it('repairs bounded fields and rejects invalid layer kinds',()=>{expect(repairParams('wave',{count:1000,secondary:'bad'}).count).toBe(16);expect(()=>parsePlan({title:'bad',layers:[{kind:'unknown',color:'#ffffff'}]})).toThrow();});
 it('refines color without changing layout or movement',()=>{const s=buildScene(input,localPlan(input),'test'),r=refineScene(s,'color','merah');expect(r.layers[0].color).toBe('#ef4444');expect(r.layers[0].transform).toEqual(s.layers[0].transform);expect(r.layers[0].params).toEqual(s.layers[0].params);expect(refineScene(s,'duration','10 detik').duration).toBe(10);});
 it('extracts dominant colors and ignores transparent pixels',()=>{expect(extractPalette([255,0,0,255,255,0,0,255,0,0,255,0])).toEqual(['#ff0000']);});
 it('uses a mocked provider; validates response and does not require credentials',async()=>{const fake=vi.fn(async()=>new Response(JSON.stringify({output:[{content:[{type:'output_text',text:JSON.stringify(localPlan(input))}]}]})));const p=await requestPlan(input,'test-only','mock',fake);expect(isScene(buildScene(input,p,'test'))).toBe(true);expect(fake).toHaveBeenCalledOnce();});
});
