import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import {createRenderApi} from './workers/video-renderer/api';
import {createAiApi} from './workers/ai-motion/api';
import {createReleaseAccess} from './workers/release/access';
import {pwaBuild} from './apps/web/pwaBuild';
function renderPlugin():Plugin{
  return {name:'vectoria-local-renderer',configureServer(server){const access=createReleaseAccess();const api=createRenderApi(undefined,undefined,access.allowRender);server.middlewares.use(access.middleware);server.middlewares.use(api.middleware);server.httpServer?.once('close',()=>void api.queue.close());},configurePreviewServer(server){const access=createReleaseAccess();const api=createRenderApi(undefined,undefined,access.allowRender);server.middlewares.use(access.middleware);server.middlewares.use(api.middleware);server.httpServer.once('close',()=>void api.queue.close());}};
}
export default defineConfig({plugins:[react(),pwaBuild(),renderPlugin(),{name:'vectoria-ai',configureServer(s){s.middlewares.use(createAiApi());},configurePreviewServer(s){s.middlewares.use(createAiApi());}}],server:{host:'127.0.0.1'},preview:{host:'127.0.0.1'}});
