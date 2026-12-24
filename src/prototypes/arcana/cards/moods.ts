/** The few cards whose drawing alone lifts or sinks the heart, −1 … 1. It gives the sound of turning them a small lilt; every other card is 0. */
import type { CardId } from '../contracts';

const MOODS: Partial<Record<CardId, number>> = {
  'major-19': 1, 'major-21': 1, 'major-17': 0.8, 'major-06': 0.7, 'major-03': 0.5,
  'cups-10': 1, 'cups-09': 0.8, 'cups-03': 0.8, 'cups-02': 0.7, 'cups-01': 0.7, 'wands-04': 0.8, 'wands-06': 0.8, 'pentacles-10': 0.8, 'pentacles-09': 0.6,
  'major-16': -1, 'major-15': -0.8, 'major-13': -0.6,
  'swords-10': -1, 'swords-09': -0.9, 'swords-03': -0.9, 'swords-08': -0.6, 'swords-05': -0.5, 'cups-05': -0.7, 'pentacles-05': -0.7,
};
export const moodOf = (id: CardId): number => MOODS[id] ?? 0;
