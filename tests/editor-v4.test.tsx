// @vitest-environment jsdom
import {afterEach,describe,it,expect,vi} from 'vitest';
import {cleanup,fireEvent,render,screen} from '@testing-library/react';
import {useReducer,useState} from 'react';
import {Editor} from '../apps/web/Editor';
import {useClock} from '../apps/web/Preview';
import {historyReducer,initialHistory} from '../apps/web/history';
import {createScene} from '../packages/motion-core';
afterEach(cleanup);
function Harness(){
  const [h,dispatch]=useReducer(historyReducer,undefined,()=>initialHistory(createScene('orbit','test')));
  const [playing,setPlaying]=useState(false),[time,seek]=useClock(playing,h.present);
  return <Editor scene={h.present} time={time} playing={playing} setPlaying={setPlaying} seek={seek} change={scene=>dispatch({type:'edit',scene})} onSave={vi.fn()} onDownload={vi.fn()} onFrame={vi.fn()} notice="" undo={()=>dispatch({type:'undo'})} redo={()=>dispatch({type:'redo'})} canUndo={h.past.length>0} canRedo={h.future.length>0}/>;
}
describe('V4 professional editor integration',()=>{
  it('adds, transforms, locks, hides, duplicates and undoes layers',()=>{
    render(<Harness/>);
    const svg=screen.getByRole('img',{name:'Orbital flow preview'});
    fireEvent.click(screen.getByRole('button',{name:'Tambah layer'}));
    expect(svg.querySelectorAll('g[data-layer-id]')).toHaveLength(2);
    fireEvent.change(screen.getByLabelText('Posisi X (%)'),{target:{value:'20'}});
    expect(svg.querySelectorAll('g[data-layer-id]')[1].getAttribute('transform')).toContain('translate(60 0)');
    fireEvent.click(screen.getByRole('button',{name:'Kunci Fluid waves'}));
    expect((screen.getByLabelText('Posisi X (%)') as HTMLInputElement).closest('fieldset')?.disabled).toBe(true);
    fireEvent.click(screen.getByRole('button',{name:'Buka kunci Fluid waves'}));
    fireEvent.click(screen.getByRole('button',{name:'Sembunyikan Fluid waves'}));
    expect(svg.querySelectorAll('g[data-layer-id]')).toHaveLength(1);
    fireEvent.click(screen.getByRole('button',{name:'Undo'}));
    expect(svg.querySelectorAll('g[data-layer-id]')).toHaveLength(2);
    fireEvent.click(screen.getByRole('button',{name:'Duplikat layer'}));
    expect(svg.querySelectorAll('g[data-layer-id]')).toHaveLength(3);
    fireEvent.click(screen.getByRole('button',{name:'Hapus layer'}));
    expect(svg.querySelectorAll('g[data-layer-id]')).toHaveLength(2);
  });
  it('adds and edits keyframes, then interpolates at midpoint',()=>{
    render(<Harness/>);
    fireEvent.click(screen.getByRole('button',{name:'Tambah keyframe'}));
    fireEvent.change(screen.getByLabelText('Nomor frame'),{target:{value:'61'}});
    fireEvent.click(screen.getByRole('button',{name:'Tambah keyframe'}));
    fireEvent.change(screen.getByLabelText('Posisi X (%)'),{target:{value:'40'}});
    fireEvent.change(screen.getByLabelText('Nomor frame'),{target:{value:'31'}});
    expect(screen.getByLabelText('Posisi X (%)')).toHaveProperty('value','20');
    expect(screen.getByRole('img').querySelector('g[data-layer-id]')?.getAttribute('transform')).toContain('translate(60 0)');
  });
  it('updates colors through RGB input and canvas guides are view-only',()=>{
    render(<Harness/>);
    fireEvent.change(screen.getByLabelText('Kode RGB'),{target:{value:'255, 0, 128'}});
    fireEvent.blur(screen.getByLabelText('Kode RGB'));
    expect(screen.getByLabelText('Warna layer')).toHaveProperty('value','#ff0080');
    fireEvent.click(screen.getByRole('button',{name:'Grid canvas'}));
    expect(screen.getByRole('button',{name:'Grid canvas'}).getAttribute('aria-pressed')).toBe('true');
  });
  it('groups selected layers and preserves render order on reorder',()=>{
    render(<Harness/>);
    fireEvent.click(screen.getByRole('button',{name:'Tambah layer'}));
    fireEvent.click(screen.getByLabelText('Pilih Orbital flow'));
    fireEvent.click(screen.getByRole('button',{name:'Grup layer'}));
    fireEvent.click(screen.getByRole('button',{name:'Orbital flow'}));
    expect(screen.getByLabelText('Pilih Fluid waves')).toHaveProperty('checked',true);
    fireEvent.click(screen.getByRole('button',{name:'Naikkan Orbital flow'}));
    const groups=screen.getByRole('img').querySelectorAll('g[data-layer-id]');
    expect(groups[1].getAttribute('data-layer-id')).toBe('layer-base');
    fireEvent.click(screen.getByRole('button',{name:'Pisahkan grup'}));
    fireEvent.click(screen.getByRole('button',{name:'Orbital flow'}));
    expect(screen.getByLabelText('Pilih Fluid waves')).toHaveProperty('checked',false);
  });
});
