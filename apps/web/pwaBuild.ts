import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import type {Plugin} from 'vite';

export function pwaBuild():Plugin{
  return {
    name:'vectoria-pwa',
    apply:'build',
    generateBundle(_,bundle){
      const staticAssets=['/manifest.webmanifest','/icons/vectoria.svg','/icons/vectoria-192.png','/icons/vectoria-512.png','/icons/vectoria-180.png','/icons/vectoria-maskable.png'];
      const builtAssets=Object.keys(bundle).filter(name=>name.startsWith('assets/')).map(name=>'/'+name);
      const assets=['/',...staticAssets,...builtAssets];
      const source=readFileSync(new URL('./service-worker.js',import.meta.url),'utf8');
      const hash=createHash('sha256').update(source).update(JSON.stringify(assets));
      for(const asset of staticAssets)hash.update(readFileSync(new URL('../../public'+asset,import.meta.url)));
      const worker=source.replace('__BUILD_ID__',hash.digest('hex').slice(0,16))
        .replace('/* PRECACHE */ []',JSON.stringify(assets));
      this.emitFile({type:'asset',fileName:'sw.js',source:worker});
    },
  };
}
