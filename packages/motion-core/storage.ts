import {isScene,type Scene} from './index';
const key='vectoria-motion-projects-v1';
export function readProjects(storage: Pick<Storage,'getItem'>): Scene[] {
  try { const data:unknown=JSON.parse(storage.getItem(key) ?? '[]'); return Array.isArray(data)?data.filter(isScene):[]; } catch {return [];}
}
export function saveProjects(storage: Pick<Storage,'setItem'>, projects: Scene[]) {storage.setItem(key,JSON.stringify(projects));}
