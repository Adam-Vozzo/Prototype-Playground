import { defineConfig } from 'vite';

/** Dev server for the card bench. No hot reload, so several people (or agents) can edit cards while others are shooting. */
export default defineConfig({ root: '.', server: { port: 5199, strictPort: true, hmr: false } });
