// @vitest-environment jsdom
import {afterEach,describe,it,expect,vi} from 'vitest';
import {cleanup,fireEvent,render,screen} from '@testing-library/react';
import {useState} from 'react';
import {Editor} from '../apps/web/Editor';
import {useClock} from '../apps/web/Preview';
import {createScene} from '../packages/motion-core';
import {renderFrameSvg} from '../packages/motion-core/render';
afterEach(cleanup);
function Harness(){
  const [scene,setScene]=useState(()=>createScene('wave','test'));
  const [playing,setPlaying]=useState(false);
  const [time,seek]=useClock(playing,scene);
  return <Editor scene={scene} time={time} playing={playing} setPlaying={setPlaying} seek={seek} change={setScene} onSave={vi.fn()} onDownload={vi.fn()} onFrame={vi.fn()} notice=""/>;
}
describe('V2 editor integration',()=>{
  it('steps exactly one frame and wraps around',()=>{
    render(<Harness/>);
    fireEvent.click(screen.getByRole('button',{name:'Frame berikutnya'}));
    expect(screen.getByLabelText('Nomor frame')).toHaveProperty('value','2');
    fireEvent.click(screen.getByRole('button',{name:'Frame sebelumnya'}));
    fireEvent.click(screen.getByRole('button',{name:'Frame sebelumnya'}));
    expect(screen.getByLabelText('Nomor frame')).toHaveProperty('value','240');
  });
  it('updates preview aspect ratio and frame count when switching resolution and FPS',()=>{
    render(<Harness/>);
    fireEvent.change(screen.getByLabelText('Resolusi'),{target:{value:'1080x1920'}});
    expect(screen.getByRole('img').getAttribute('viewBox')).toBe('0 0 300 533.3333333333334');
    fireEvent.change(screen.getByLabelText('FPS'),{target:{value:'60'}});
    expect(screen.getByLabelText('Timeline frame')).toHaveProperty('max','479');
  });
  it('preview path uses the same evaluated coordinates as frame export',()=>{
    render(<Harness/>);
    fireEvent.change(screen.getByLabelText('Timeline frame'),{target:{value:'30'}});
    const preview=screen.getByRole('img');
    const exported=new DOMParser().parseFromString(renderFrameSvg(1,createScene('wave','test')),'image/svg+xml');
    expect(Array.from(preview.querySelectorAll('path')).map(p=>p.getAttribute('d'))).toEqual(Array.from(exported.querySelectorAll('path')).map(p=>p.getAttribute('d')));
  });
});
