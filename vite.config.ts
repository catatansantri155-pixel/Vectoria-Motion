import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import {createRenderApi} from './workers/video-renderer/api';
function renderPlugin():Plugin{
  return {name:'vectoria-local-renderer',configureServer(server){const api=createRenderApi();server.middlewares.use(api.middleware);server.httpServer?.once('close',()=>void api.queue.close());},configurePreviewServer(server){const api=createRenderApi();server.middlewares.use(api.middleware);server.httpServer.once('close',()=>void api.queue.close());}};
}
export default defineConfig({plugins:[react(),renderPlugin()],server:{host:'127.0.0.1'},preview:{host:'127.0.0.1'}});
