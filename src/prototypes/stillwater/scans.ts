import * as T from 'three';

// Optimized local game maps are embedded in Stillwater's lazy chunk. Keep
// the original Fab downloads outside the source tree and public builds.
const gameFiles = import.meta.glob<string>('./scans/game/{marble,pool,oak,crack}/*.webp', {
  query: '?inline',
  import: 'default',
  eager: true,
});
const files: Record<string, string> = {};
if (import.meta.env.DEV) {
  const preview = './preview-maps.ts';
  Object.assign(files, (await import(/* @vite-ignore */ preview)).default);
}
export function surfaceMaps(name: 'oak' | 'marble' | 'pool' | 'metal') {
  const preview = Object.keys(files).filter((p) => p.startsWith('./scans/' + name + '/'));
  const sources = preview.length ? files : gameFiles;
  const paths = preview.length
    ? preview
    : Object.keys(gameFiles).filter((p) => p.startsWith('./scans/game/' + name + '/'));
  const textures: T.Texture[] = [];
  const loader = new T.TextureLoader();
  function load(pattern: RegExp) {
    const key = paths.find((p) =>
      pattern.test(
        p
          .split('/')
          .pop()!
          .replace(/[^a-z0-9.]/gi, ''),
      ),
    );
    if (!key) return null;
    const tex = loader.load(sources[key]);
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    textures.push(tex);
    return tex;
  }
  const map = load(/(albedo|basecolor)\./i);
  const normalMap = load(/normal(gl|dx)?\./i);
  const roughnessMap = load(/roughness\./i);
  const normalY = paths.some((p) => /normal[_-]?dx\./i.test(p)) ? -1 : 1;
  function apply(m: T.MeshStandardMaterial) {
    if (map) {
      map.colorSpace = T.SRGBColorSpace;
      m.map = map;
      m.color.setHex(0xffffff);
    }
    if (normalMap) {
      m.normalMap = normalMap;
      m.normalScale.set(0.5, 0.5 * normalY);
    }
    if (roughnessMap) {
      m.roughnessMap = roughnessMap;
      m.roughness = 1;
    }
  }
  return {
    map,
    normalMap,
    roughnessMap,
    normalY,
    apply,
    dispose() {
      textures.forEach((tex) => tex.dispose());
    },
  };
}
export const crackMask = gameFiles['./scans/game/crack/seznlkg_mask.webp'];
