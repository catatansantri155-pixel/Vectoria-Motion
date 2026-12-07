import type {Scene} from '../../packages/motion-core';
export interface History{past:Scene[];present:Scene;future:Scene[];}
export type HistoryAction={type:'edit'|'replace';scene:Scene}|{type:'undo'|'redo'};
export const initialHistory=(scene:Scene):History=>({past:[],present:scene,future:[]});
export function historyReducer(state:History,action:HistoryAction):History{
  if(action.type==='replace')return initialHistory(action.scene);
  if(action.type==='edit'){
    if(JSON.stringify(action.scene)===JSON.stringify(state.present))return state;
    return {past:[...state.past,state.present].slice(-50),present:action.scene,future:[]};
  }
  if(action.type==='undo'&&state.past.length)return {past:state.past.slice(0,-1),present:state.past[state.past.length-1],future:[state.present,...state.future]};
  if(action.type==='redo'&&state.future.length)return {past:[...state.past,state.present],present:state.future[0],future:state.future.slice(1)};
  return state;
}
