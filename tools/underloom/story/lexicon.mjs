// What a line gives away or takes for granted by the words in it. The game's own rules (story/truth.ts) are for things it checks as it goes;
// these are for whoever writes the lines. `if(n, about)`: when it may be said. about = { who, room, label, speaker, scene }.
const any = (...f) => (n, a) => f.some((x) => (typeof x === 'string' ? n.is(x) : x(n, a)));
const been = (...r) => (n) => r.some((x) => n.been(x));
const page = (...p) => (n) => p.some((x) => n.page(x));
const met = (who) => (n) => n.met(who) > 0;
const flag = (f) => (n) => !!n.flag(f);
const by = (...who) => (_n, a) => who.includes(a.speaker);
const during = (s) => (_n, a) => !!a.scene?.startsWith(s);
const hand = (n) => n.hands > 0;
/** [words, when they may be said, what is wrong otherwise] */
const rules = [
  [/\bDowager\b/, any('#dowager', been('creel.dowager', 'creel.workroom')), 'not yet met the Dowager'],
  [/Dam Tinea|\bthe Dam\b/, any('#tinea', been('moth.tinea'), page('garden', 'eaves')), 'not yet met Dam Tinea'],
  [/Old Kite\b/, any('#kite', been('crown.roost'), page('kite')), 'not yet met the Old Kite'],
  [/\bCarder\b/, any('#carder', been('drifts'), page('mill')), 'not yet heard of the Carder'],
  [/\bOld Pike\b/, any('#pike', been('treadles')), 'not yet heard of Pike'],
  [/Finisher/i, any('#truth', hand), 'nobody has said what he is'],
  [/finished cloth|cloth is (done|cut)|cut (it )?off|cut away|\brolled (it )?up\b/i, any('#truth', hand, during('murrey.after'), during('provost.after'), during('treadler.after'), during('reader.after'), by('snell')), 'gives away what happens to a finished cloth'],
  [/\b(the|four|one|a|your|my) stays?\b(?! (put|here|there|in|shut|where|still|out|at|on|up))/i, any(flag('quillon.sent'), hand, during('')), 'nobody has said what a stay is'],
  [/last row|the row (went|came)|four degrees/i, any('#row', hand, flag('quillon.sent'), by('snell'), during('')), 'the last row is still to come'],
  [/bunting|HAPPY RETURNS/, any('#caught'), 'the bunting is for the stitch'],
  [/thread on (my|your) wrist|round your (left )?wrist/i, any('#caught'), 'there is no thread on the wrist yet'],
  [/\bTidemark\b/, any(page('tide', 'count'), been('dye'), '#dyer'), 'not yet heard of Tidemark Street'],
  [/\bLow Road\b/i, any(page('lowroad', 'lamps'), been('treadles'), '#treadler'), 'not yet heard of the Low Road'],
  [/\bthe Roll\b|ten cloths|eleventh cloth|other cloths/i, any(been('roll'), '#truth', hand, by('snell')), 'gives away the Roll'],
  [/\bElsie\b/, () => true, ''],
  [/\bthe Knot Wife\b|\bWeft Knot\b/, () => true, ''],
];
/** What the hero may not say of animals and places they've never seen. */
const seen = [
  [/Fleece/, any(been('drifts'), (n) => n.beast('fleece'), met('wray')), 'fleeces'],
  [/Heddle/, any((n) => n.beast('heddle'), been('harness', 'creel')), 'Heddles'],
  [/Beadle/, any((n) => n.beast('beadle'), been('harness'), met('hob'), flag('been.sampler')), 'Beadles'],
  [/Shuttlejaw/, any((n) => n.beast('shuttlejaw')), 'Shuttlejaws'],
  [/Tatter/, any(been('moth')), 'Tatters'],
  [/Mothwood/, any(been('moth')), 'Mothwood'],
  [/Dyeworks/, any(been('dye'), flag('quillon.sent')), 'the Dyeworks'],
  [/Harness/, any(been('harness'), flag('quillon.sent'), met('hob')), 'the Harness'],
  [/Treadles/, any(been('treadles'), flag('quillon.sent')), 'the Treadles'],
  [/\bCards\b/, any(been('cards'), flag('quillon.sent')), 'the Cards'],
  [/Crown/, any(been('crown'), met('pim')), 'the Crown'],
  [/Creel/, any(been('creel'), met('quillon')), 'the Creel'],
];
/** Why this can't be said now, or null. */
export function more(text, n, a) {
  for (const [re, ok, why] of rules) if (why && re.test(text) && !ok(n, a)) return why;
  if (a.label) for (const [re, ok, what] of seen) if (re.test(text) && !ok(n, a)) return `the hero has never heard of ${what}`;
  return null;
}
