// Bundle the browser modules with the same extensionless TypeScript imports as the game.
import { build } from 'vite';

const entry = 'virtual:slingkin-settlement';
const bundle = await build({
  configFile: false, logLevel: 'error',
  plugins: [{
    name: 'slingkin-renderer-test',
    resolveId(id) { if (id.endsWith(entry)) return '\0' + entry; },
    load(id) {
      if (id === '\0' + entry) return `
        export { grove } from '/src/prototypes/slingkin/grove.ts';
        export { bonusIsland } from '/src/prototypes/slingkin/island.ts';
        export { wildlife, wildlifePaths } from '/src/prototypes/slingkin/wildlife.ts';
        export { settlement, landscape } from '/src/prototypes/slingkin/setting.ts';
        export { architecture } from '/src/prototypes/slingkin/district.ts';
        export { Volume, intersects, projectVolume } from '/src/prototypes/slingkin/volume.ts';
        export { building, cottage, tree, millSails } from '/src/prototypes/slingkin/scenery.ts';
        export { Valley } from '/src/prototypes/slingkin/valley.ts';`;
    },
  }],
  build: { write: false, target: 'es2022', lib: { entry, formats: ['es'] } },
});
const chunk = (Array.isArray(bundle) ? bundle[0] : bundle).output.find(c => c.isEntry);
export const { Valley, grove, bonusIsland, landscape, settlement, architecture, wildlife, wildlifePaths, Volume, intersects, projectVolume, building, cottage, tree, millSails } = await import('data:text/javascript;base64,' + Buffer.from(chunk.code).toString('base64'));
