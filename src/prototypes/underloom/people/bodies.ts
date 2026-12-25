import type { HitResult } from '../game/types';
import type { MakeActing } from './acting';

/**
 * Everybody's body: how big it is, what a blow lands on, and how to fetch it. Nothing here is loaded until somebody is
 * first stood in a room. `look` picks a variant: an outfit, a mood of the story, a head count.
 */
export type Who = 'oakum' | 'quillon' | 'threes' | 'hob' | 'wray' | 'pim' | 'madder' | 'snell' | 'farthing';

export interface Body {
  name: string;
  /** The model and what moves it. */
  load(look?: string): Promise<[url: string, make: MakeActing]>;
  /** Not made yet: somebody else's body in one plain colour, and how many times its size. */
  stand?: [k: number, color: number];
  radius: number;
  height: number;
  /** Room for the hero to stand and talk, beyond the body. */
  room: number;
  /** What a blow lands on: the sound it makes, and what flies off. */
  struck: [sound: string, pitch: number, burst: string, color: number];
  /** How it answers a blow, and whether you can bounce off it. */
  turned: HitResult;
  pogo: boolean;
  /** Extra light it catches, for dark coats in dark corners. */
  lift: number;
  /** Something of theirs to bump into: where it stands, how wide, how high. */
  prop?: [x: number, z: number, radius: number, height: number];
}
/** The model's address and the module that moves it, fetched together. */
const get =
  (url: () => Promise<{ default: string }>, make: () => Promise<MakeActing>): Body['load'] =>
  async () => {
    const [u, m] = await Promise.all([url(), make()]);
    return [u.default, m];
  };
const plain: Pick<Body, 'load' | 'struck' | 'turned' | 'pogo' | 'lift'> = {
  load: get(() => import('../models/Quillon.glb?url'), async () => (await import('./quillon')).quillon),
  struck: ['step-cloth', 1, 'lint', 0xd9d2c2], turned: 'none', pogo: true, lift: 1.2,
};

export const bodies: Record<Who, Body> = {
  oakum: {
    name: 'Mother Oakum', load: get(() => import('../models/Oakum.glb?url'), async () => (await import('./oakum')).oakum),
    radius: 1.15, height: 1.75, room: 1.5, struck: ['bell-low', 1.3, 'ember', 0xff8a3a], turned: 'clink', pogo: true, lift: 1.15, prop: [-0.04, 1.22, 0.29, 0.6],
  },
  quillon: {
    name: 'Quillon Tace', load: get(() => import('../models/Quillon.glb?url'), async () => (await import('./quillon')).quillon),
    radius: 0.36, height: 2.6, room: 1.9, struck: ['talk-quillon', 1.4, 'lint', 0xe2d8bd], turned: 'none', pogo: false, lift: 1.3,
  },
  threes: {
    name: 'The Ha’penny Three', load: get(() => import('../models/Threes.glb?url'), async () => (await import('./threes')).threes),
    radius: 0.42, height: 1.45, room: 1.7, struck: ['nib-alarm', 1, 'lint', 0x62695f], turned: 'none', pogo: true, lift: 1.35,
  },
  hob: {
    name: 'Sexton Hob', load: get(() => import('../models/Hob.glb?url'), async () => (await import('./hob')).hob),
    radius: 0.48, height: 2.3, room: 1.9, struck: ['bell-low', 0.8, 'dust', 0x9a8c78], turned: 'clink', pogo: true, lift: 1.6,
  },
  wray: {
    name: 'Teasel Wray', load: get(() => import('../models/Wray.glb?url'), async () => (await import('./wray')).wray),
    radius: 0.55, height: 1.25, room: 1.8, struck: ['talk-wray', 0.8, 'lint', 0xd9d2c2], turned: 'none', pogo: true, lift: 1.15,
  },
  pim: {
    name: 'Pim Latchet', load: get(() => import('../models/Pim.glb?url'), async () => (await import('./pim')).pim),
    radius: 0.5, height: 1.35, room: 1.8, struck: ['talk-pim', 1.3, 'dust', 0xb39a72], turned: 'none', pogo: true, lift: 1.25,
  },
  madder: { ...plain, name: 'Madder', stand: [0.62, 0xb0b0b0], radius: 0.36, height: 1.6, room: 1.8 },
  snell: {
    name: 'Mr Snell', load: get(() => import('../models/Snell.glb?url'), async () => (await import('./snell')).snell),
    radius: 0.4, height: 3, room: 2.2, struck: ['clink', 0.6, 'clink', 0xc3c9ca], turned: 'clink', pogo: false, lift: 1.25,
  },
  farthing: {
    name: 'Farthing', load: get(() => import('../models/Farthing.glb?url'), async () => (await import('./farthing')).farthing),
    radius: 0.18, height: 0.38, room: 1.6, struck: ['nib-alarm', 0.8, 'lint', 0x6f6a62], turned: 'none', pogo: true, lift: 1.35,
  },
};
