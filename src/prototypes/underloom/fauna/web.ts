/**
 * The food web: who is what to whom, and how much it matters, 0..1. Whoever isn't mentioned is ignored. This is the only
 * place an animal's attitude to a kind is written down, and the hero is one name among the others.
 */
import type { Species } from '../game/types';

export type Kind = Species | 'hero' | 'people';
export type Bond =
  | 'eats'
  | 'fears'
  | 'rivals' // drives it off, or fights it
  | 'mobs' // gangs up to harass it
  | 'curious' // comes to look
  | 'tolerates' // may stand near
  | 'ignores';

export const web: Record<Species, Partial<Record<Bond, Partial<Record<Kind, number>>>>> = {
  nib: {
    tolerates: { nib: 0.6, heddle: 0.9, people: 0.3, fleece: 0.9, quill: 0.3, scald: 0.3, kermes: 0.2 },
    fears: { shuttlejaw: 1, snips: 0.3, beadle: 0.4, hero: 0.5, ermine: 1, linkman: 0.9, spinner: 0.6, shears: 0.6, deckle: 1, pike: 1, tangle: 0.3, verger: 0.3 },
  },
  shuttlejaw: {
    eats: { nib: 0.8, snips: 0.35, hero: 0.85, quill: 0.3, mordant: 0.4, teasel: 0.2, tatter: 0.5 },
    rivals: { shuttlejaw: 0.7, ermine: 0.8, spinner: 0.5 },
    fears: { beadle: 0.35, linkman: 0.3, pike: 0.8 },
  },
  snips: {
    mobs: { shuttlejaw: 0.75, linkman: 0.5, deckle: 0.5 },
    tolerates: { snips: 0.5 },
    curious: { heddle: 0.3, hero: 0.5, quill: 0.4, tatter: 0.4, kite: 0.3 },
    fears: { shears: 0.9, spinner: 0.7, kite: 0.2 },
  },
  heddle: {
    tolerates: { nib: 0.4, heddle: 0.4, hero: 0.2, people: 0.2, chorister: 0.8, moth: 0.3 },
  },
  // A Beadle minds nobody until they make a noise; see hears() in beadle.ts.
  beadle: {
    tolerates: { nib: 0.1, shuttlejaw: 0.1, snips: 0.1, heddle: 0.3, beadle: 0.8, hero: 0.1, people: 0.6, verger: 0.9, chorister: 0.05 },
  },
  tangle: {
    eats: { nib: 0.8, snips: 0.7, hero: 0.7, shuttlejaw: 0.5, quill: 0.4, mordant: 0.8, kermes: 0.2, moth: 0.6, tatter: 0.6, chorister: 0.5, eel: 0.6, glim: 0.3, grub: 0.2 },
  },
  fleece: {
    tolerates: { fleece: 0.8, nib: 0.7, hero: 0.3, people: 0.6, teasel: 0.4, snips: 0.2 },
    rivals: { ermine: 0.7, shuttlejaw: 0.5, linkman: 0.5 },
  },
  teasel: {
    tolerates: { teasel: 0.5, fleece: 0.9, nib: 0.3 },
    rivals: { hero: 0.35, ermine: 0.4, shuttlejaw: 0.4 },
    fears: { shears: 0.5, linkman: 0.5 },
  },
  ermine: {
    eats: { nib: 0.9, fleece: 0.25, hero: 0.85, teasel: 0.3, snips: 0.3, quill: 0.3 },
    tolerates: { ermine: 0.5 },
    rivals: { shuttlejaw: 0.7 },
    fears: { beadle: 0.2 },
  },
  quill: {
    tolerates: { nib: 0.3, heddle: 0.3, spinner: 0.1 },
    rivals: { quill: 0.5 },
    curious: { people: 0.2 },
    fears: { shears: 1, shuttlejaw: 0.7, hero: 0.3, snips: 0.4, ermine: 0.8, linkman: 0.7 },
  },
  spinner: {
    eats: { snips: 0.8, moth: 0.9, nib: 0.7, hero: 0.6, chorister: 0.6, teasel: 0.2 },
    rivals: { spinner: 1, shuttlejaw: 0.4, shears: 0.4 },
  },
  shears: {
    eats: { quill: 0.8, snips: 0.5, nib: 0.6, hero: 0.7, chorister: 0.4 },
    tolerates: { shears: 0.6 },
    rivals: { kite: 0.4, spinner: 0.3 },
  },
  mordant: {
    eats: { kermes: 1, nib: 0.3, glim: 0.3 },
    tolerates: { mordant: 0.4, scald: 0.2 },
    rivals: { hero: 0.55 },
    fears: { tangle: 0.8, pike: 1, linkman: 0.5, shuttlejaw: 0.5 },
  },
  kermes: {
    tolerates: { kermes: 1 },
    fears: { mordant: 0.3 },
  },
  scald: {
    tolerates: { scald: 0.6, mordant: 0.2 },
  },
  grub: {
    tolerates: { grub: 0.4, tatter: 0.8, moth: 0.6 },
    fears: { hero: 0.3, shuttlejaw: 0.5, spinner: 0.5, linkman: 0.4 },
  },
  moth: {
    tolerates: { moth: 0.7, grub: 0.5, hero: 0.2 },
    curious: { linkman: 0.9, verger: 0.6, filament: 0.5 },
    fears: { spinner: 0.5 },
  },
  tatter: {
    tolerates: { tatter: 0.9, grub: 0.7, hero: 0.3, people: 0.4, nib: 0.3 },
    fears: { linkman: 1, shuttlejaw: 0.9, deckle: 0.8, beadle: 0.3 },
    mobs: { snips: 0.4 },
  },
  linkman: {
    eats: { tatter: 0.8, nib: 0.7, hero: 0.85, people: 0.3, grub: 0.3 },
    rivals: { linkman: 0.5, verger: 0.6 },
    tolerates: { moth: 0.4 },
  },
  verger: {
    tolerates: { verger: 0.8, beadle: 0.9, people: 0.6, chorister: 0.05, nib: 0.1 },
    rivals: { hero: 0.4, linkman: 0.5, snips: 0.2 },
  },
  chorister: {
    tolerates: { chorister: 0.8, heddle: 0.9, hero: 0.3 },
    fears: { snips: 0.6, beadle: 0.6, verger: 0.4, shears: 0.9, spinner: 0.7, kite: 0.3 },
  },
  glim: {
    tolerates: { glim: 1, scald: 0.2 },
    fears: { eel: 0.8, pike: 1, hero: 0.3, mordant: 0.3 },
  },
  eel: {
    eats: { glim: 0.9, nib: 0.4, hero: 0.5, mordant: 0.4 },
    tolerates: { eel: 0.6 },
    fears: { pike: 1 },
  },
  pike: {
    eats: { eel: 0.9, hero: 0.9, nib: 0.6, mordant: 0.6, shuttlejaw: 0.3 },
    rivals: { pike: 1 },
  },
  deckle: {
    eats: { nib: 0.6, hero: 0.8, tatter: 0.6, moth: 0.3 },
    tolerates: { deckle: 0.8 },
    fears: { scald: 0.5, beadle: 0.2 },
  },
  punch: {},
  kite: {
    eats: { filament: 0.6, snips: 0.4, chorister: 0.3 },
    tolerates: { kite: 0.8, hero: 0.2 },
    rivals: { shears: 0.7 },
  },
  filament: {
    curious: { hero: 0.6, verger: 0.5, beadle: 0.6, punch: 0.4 },
    fears: { kite: 0.6 },
  },
  bristletail: {
    eats: { rubbing: 0.5 },
    tolerates: { bristletail: 0.8 },
    fears: { hero: 0.3, verger: 0.4 },
  },
  rubbing: {
    curious: { hero: 0.6, people: 0.5 },
    tolerates: { rubbing: 0.9 },
    fears: { bristletail: 0.9 },
  },
};
