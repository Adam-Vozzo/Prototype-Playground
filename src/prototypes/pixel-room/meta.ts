import type { PrototypeMeta } from '../../types';

// Keep this file tiny – it's bundled into the library index.
export default {
  title: 'Pixel Room',
  description: 'One lantern-lit room of a procedural pixel platformer. No sprites: every pixel is painted in code and lit by real-time 2D global illumination in WebGL2.',
  icon: '🕯️',
  tags: ['game', 'webgl2', 'pixel art', 'lighting'],
  accent: 'linear-gradient(90deg, #e0772c, #6fd6c4)',
  order: 5,
  created: '2026-12-03',
} satisfies PrototypeMeta;
