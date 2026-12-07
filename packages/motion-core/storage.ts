import {migrateScene,isScene,type Scene} from './index';
// Keep the original key so V1, V2 and V3 projects can migrate automatically.
const key='vectoria-motion-projects-v1';
export function readProjects(storage: Pick<Storage,'getItem'>): Scene[] {
  try {
    const data:unknown=JSON.parse(storage.getItem(key) ?? '[]');
    return Array.isArray(data)?data.map(migrateScene).filter((scene):scene is Scene=>scene!==null):[];
  } catch {return [];}
}
export function saveProjects(storage: Pick<Storage,'setItem'>, projects: Scene[]) {
  if(!projects.every(isScene))throw new Error('Scene tidak valid.');
  storage.setItem(key,JSON.stringify(projects));
}
