/** Every surface in the game is a vertex colour multiplied by one of these 64 × 64 texels. See atlas.ts for the painting. */
export const TILES = [
  'plain', // flat white: colour only
  'grime', // plain with stains, the default for painted metal and plaster
  'concrete',
  'panel', // prefab wall panel with seams and pebbles
  'halfwall', // stairwell wall: gloss paint below, distemper above (map 0–1 vertically)
  'lino',
  'terrazzo',
  'tilefloor',
  'asphalt',
  'puddle',
  'brick',
  'mosaic',
  'plate', // checker plate
  'corrugated',
  'rust',
  'steel',
  'grating',
  'pipe',
  'vent',
  'plank',
  'parquet',
  'door',
  'window', // dark window
  'windowlit',
  'curtain',
  'carpet', // the rug everyone has
  'quilt', // padded jacket
  'canvas',
  'webbing',
  'fur',
  'knit',
  'leather',
  'rubber',
  'paper',
  'notice', // a page of tiny type
  'poster',
  'screen', // CRT
  'dial',
  'speaker',
  'hazard',
  'snow',
  'ice',
  'roofing',
  'gravel',
  'grass',
  'leaf',
  'cable',
  'cage',
  'glass',
  'ember',
  'radiator',
  'cardboard',
  'enamel',
  'chrome',
  'feather',
  'bone',
  'sign',
  'arrow',
  'number',
  'wallpaper',
  'lace',
  'slab',
  'drain',
  'void',
] as const;
export type Tile = (typeof TILES)[number];
export const ATLAS_COLS = 8;
export const TILE_PX = 64;
export const tileIndex = (t: Tile): number => TILES.indexOf(t);
