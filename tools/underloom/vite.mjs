// The dev server while tools and people work on Underloom at once: pages don't reload by themselves when a file is saved, so a run or a game isn't cut off half way.
//   npx vite --config tools/underloom/vite.mjs        then http://127.0.0.1:5173/#/underloom
// To see every save at once, `npm run dev` as ever. The tools use whichever is running on 5173, and start one of their own when none is.
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

export default defineConfig({
  root: fileURLToPath(new URL('../..', import.meta.url)),
  base: './',
  worker: { format: 'es' },
  server: { hmr: false, port: 5173, strictPort: true, host: '127.0.0.1' },
});
