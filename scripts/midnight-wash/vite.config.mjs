// Dev server for several people editing at once: no hot reload, so a picture being taken isn't pulled out from under its camera.
//   npx vite --config scripts/midnight-wash/vite.config.mjs
import { fileURLToPath } from 'node:url';
export default { root: fileURLToPath(new URL('../../', import.meta.url)), base: './', server: { port: 5190, strictPort: true, hmr: false }, worker: { format: 'es' }, cacheDir: '/tmp/mw-vite' };
