import { links, type Link } from '../layout/index.ts';
import { offset, type Span } from './plan.ts';
import { Station, type Stock, iron, zinc } from './stock.ts';
import { edgeGirders, foundation } from './foundation.ts';
import { lanternTower } from './stays.ts';
import { mast, mastBase } from './masts.ts';
import { suspension, saddle } from './suspension.ts';
import { arch } from './bows.ts';
import { lattice } from './lattice.ts';

export function landmark(stock: Stock, road: Link, model: Span) {
  // Both decks share one tower and cable system. Reference it to the
  // median while the four longitudinal webs follow their own surveys.
  if (road.id >= links.length) return;
  const link: Link = {
    ...road, half: s => road.half(s) + offset,
    frame(s) {
      const frame = road.frame(s);
      frame.p.addScaledVector(frame.r, offset);
      return frame;
    },
  };
  const span = { ...model, edge: model.edge + offset };
  const { design, feet, edge } = span;
  const end = feet.length - 1;
  const towers = design === 'lantern' || design === 'flats' || design === 'ridge' ||
    design === 'inlet' || design === 'spur';
  const leg = design === 'lantern' ? 10.81 + offset : design === 'flats' ? saddle : mastBase;
  edgeGirders(stock, link, span, towers ? zinc : iron);
  for (let i = 0; i <= end; i++) {
    const active = towers && i > 0 && i < end && (design !== 'ridge' || i !== 2);
    foundation(new Station(stock, link, feet[i]), edge, leg, active);
    if (active) {
      if (design === 'lantern') {
        const before = (feet[i] - feet[i - 1]) * (i === 1 ? 1 : .5);
        const after = (feet[i + 1] - feet[i]) * (i === end - 1 ? 1 : .5);
        lanternTower(stock, link, feet[i], before, after, edge);
      } else if (design !== 'flats') mast(stock, link, span, i);
    } else if (!towers && i > 0) {
      if (design === 'longwater' || design === 'customs') arch(stock, link, span, i);
      else lattice(stock, link, span, i);
    }
  }
  if (design === 'flats') suspension(stock, link, span);
}
