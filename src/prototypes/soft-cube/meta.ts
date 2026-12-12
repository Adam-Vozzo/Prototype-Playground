import type { PrototypeMeta } from '../../types';

// Keep this file tiny – it's bundled into the library index.
export default {
  title: 'Soft Cube',
  description: 'A soft cube floating in a quiet room. Tilt or shake your phone to rock it around; it always drifts back to the middle.',
  icon: '🧊',
  tags: ['3d', 'three.js', 'motion', 'ambient'],
  accent: 'linear-gradient(90deg, #f0876a, #f6c9a8)',
  order: 8,
  created: '2026-12-12',
} satisfies PrototypeMeta;
