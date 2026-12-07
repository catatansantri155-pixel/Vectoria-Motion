// @vitest-environment jsdom
import {afterEach,describe,it,expect,vi} from 'vitest';
import {cleanup,fireEvent,render,screen} from '@testing-library/react';
import {useState} from 'react';
import {TemplateGallery} from '../apps/web/TemplateGallery';
import {GeneratorControls} from '../apps/web/GeneratorControls';
import {createScene} from '../packages/motion-core';
import {Preview} from '../apps/web/Preview';
import {renderFrameSvg} from '../packages/motion-core/render';
afterEach(cleanup);
describe('V3 generator interface',()=>{
  it('filters gallery, selects a preset, and supports paging',()=>{
    const select=vi.fn();
    render(<TemplateGallery full time={0} onSelect={select}/>);
    expect(screen.getByText('24 template ditemukan')).toBeTruthy();
    fireEvent.click(screen.getByRole('button',{name:'Selanjutnya'}));
    expect(screen.getByText('2 / 3')).toBeTruthy();
    fireEvent.click(screen.getByRole('button',{name:'Effects'}));
    fireEvent.change(screen.getByLabelText('Cari template'),{target:{value:'neon'}});
    expect(screen.getByText('1 template ditemukan')).toBeTruthy();
    fireEvent.click(screen.getByRole('button',{name:/Neon streaks/}));
    expect(select).toHaveBeenCalledWith('light-streak');
  });
  it('updates actual wave preview geometry and resets to defaults',()=>{
    const Harness=()=>{const [scene,setScene]=useState(()=>createScene('wave','test'));return <><GeneratorControls scene={scene.layers[0]} change={layer=>setScene({...scene,layers:[layer]})}/><Preview scene={scene} time={1.5}/></>;};
    render(<Harness/>);
    const svg=screen.getByRole('img');
    expect(svg.querySelectorAll('path')).toHaveLength(10);
    fireEvent.change(screen.getByLabelText('Jumlah gelombang'),{target:{value:'5'}});
    expect(svg.querySelectorAll('path')).toHaveLength(5);
    fireEvent.click(screen.getByRole('button',{name:'Reset'}));
    expect(svg.querySelectorAll('path')).toHaveLength(10);
  });
  it('uses the same gradient stops and geometry in preview and export',()=>{
    const base=createScene('gradient','test'),scene={...base,layers:[{...base.layers[0],params:{...base.layers[0].params,mode:'linear'}}]};
    render(<Preview scene={scene} time={2}/>);
    const svg=screen.getByRole('img'),exported=new DOMParser().parseFromString(renderFrameSvg(2,scene),'image/svg+xml');
    expect(Array.from(svg.querySelectorAll('stop')).map(s=>s.getAttribute('stop-color'))).toEqual(Array.from(exported.querySelectorAll('stop')).map(s=>s.getAttribute('stop-color')));
    expect(svg.querySelector('linearGradient')).toBeTruthy();
    expect(svg.querySelector('ellipse')?.getAttribute('cx')).toBe(exported.querySelector('ellipse')?.getAttribute('cx'));
  });
});
