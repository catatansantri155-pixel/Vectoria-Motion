// @vitest-environment jsdom
import {describe,it,expect} from 'vitest';
import {importSvg} from '../apps/web/svgImport';
import {pathTokens,compatibleMorph,morphPath} from '../packages/motion-core/svg-asset';
import {createScene,isScene,parseScene,serializeScene,sourceFrameAt} from '../packages/motion-core';
import {renderFrame,renderFrameSvg} from '../packages/motion-core/render';
import {compareLoop} from '../packages/motion-core/loop';
const source='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path fill="#6366f1" d="M 10 10 L 90 10 L 50 90 Z"/><circle fill="#ec4899" cx="50" cy="45" r="15"/></svg>';
describe('V7 SVG layer and loop',()=>{
 it('imports simple shapes as editable layers and roundtrips',()=>{const s=importSvg(source);expect(s.layers).toHaveLength(2);expect(isScene(s)).toBe(true);expect(parseScene(serializeScene(s))).toEqual(s);expect(renderFrameSvg(0,s)).toContain('M 10 10 L 90 10 L 50 90 Z');});
 it('rejects unsupported elements and malformed geometry',()=>{expect(()=>importSvg('<svg viewBox="0 0 100 100"><text>Hello</text></svg>')).toThrow();expect(pathTokens('M 2 L 3 4')).toBeNull();expect(pathTokens('M 2 4 L 6 8')).not.toBeNull();});
 it('animates draw and compatible morph with repeat endpoints',()=>{const s=importSvg(source),l=s.layers[0],d=l.svg!.d,target='M 20 20 L 80 20 L 50 80 Z';expect(compatibleMorph(d,target)).toBe(true);expect(morphPath(d,target,.5)).toContain('15');const m={...s,layers:[{...l,svg:{...l.svg!,mode:'morph' as const,target}}]};expect(renderFrame(4,m)).not.toEqual(renderFrame(0,m));expect(renderFrame(0,m)).toEqual(renderFrame(8,m));const draw={...s,layers:[{...l,svg:{...l.svg!,mode:'draw' as const}}]};expect(renderFrameSvg(2,draw)).toContain('stroke-dashoffset');});
 it('pingpong reverses source time and persists',()=>{const s={...createScene('wave','test'),loopMode:'pingpong' as const};expect(sourceFrameAt(s,2)).toBe(sourceFrameAt(s,6));expect(renderFrame(2,s)).toEqual(renderFrame(6,s));expect(parseScene(serializeScene(s)).loopMode).toBe('pingpong');});
 it('measures boundary and adjacent motion differences',()=>{const a=[0,0,0,255],b=[255,255,255,255];expect(compareLoop(a,a,a,a).pass).toBe(true);expect(compareLoop(a,a,b,b).pass).toBe(false);});
});
