/**
 * Does it drag? One opponent in the real room, by the best script and by a middling player: how long, how much of that nothing gives, and
 * whether a part asks the same thing a third time.
 *
 *   node tools/underloom/shot.mjs --room thrums.knot --blind --script tools/underloom/boss/pace.js --query "who=snarl&style=middling&seed=9"
 *
 *   node tools/underloom/walk-node.mjs --room thrums.knot --visits 6 --script tools/underloom/boss/pace.js --query "who=snarl&style=careful,middling,masher"     (no browser)
 *
 * One fight for a page: once won, a room stays won.   knows: stitches with + between (- for none)   hp: how much they can take; what they lose is counted
 */
const q = new URLSearchParams(location.hash.split('?')[1]), who = q.get('who') ?? 'snarl';
const ALL = {
  snarl: ['thrums.knot', 'th-3', '-'], dowager: ['creel.dowager', null, 'running+tacking'], provost: ['harness.court', null, 'running+bell', ['#tuned']], murrey: ['dye.redroom', null, 'running+wick'],
  treadler: ['treadles.foot', 'tr-13', 'running+plumb'], reader: ['cards.reading', null, 'running+bell'], snell: ['reed.fell', null, 'running+catch+unpick'],
  carder: ['drifts.blowroom', null, 'running+tacking'], pike: ['treadles.pikepool', null, 'running+plumb'], tinea: ['moth.tinea', null, 'running+ladder'], kite: ['crown.roost', null, 'running+bell'],
};
const [room, at, knows, events = []] = ALL[who], kit = (q.get('knows') ?? knows).split(/[+ ]/).filter((k) => k !== '-'), HP = +(q.get('hp') ?? 40);
const { fightOf } = await import('/src/prototypes/underloom/bosses/index.ts'), { play } = await import('/src/prototypes/underloom/bosses/bot.ts'), { random } = await import('/src/prototypes/underloom/look/paint.ts');
const d = await drive({ god: false, budget: 560 }), { p, w } = d, door = at ?? w.atlas.rooms.get(room).doors[0].id;
g.drawing = false;
// Several at once in Node: --visits 6 with style=careful,middling,masher takes them in turn, and another seed each time round.
const nth = typeof visit === 'number' ? visit : 0, styles = (q.get('style') ?? 'middling').split(','), style = styles[nth % styles.length], seed = +(q.get('seed') ?? 9) + Math.floor(nth / styles.length);
Object.assign(g.save, { events: { '#opened': 1 }, taken: {} });
for (const e of events) g.done(e);
p.lent = false; p.stitches = new Set(kit); p.thread = 0; p.hpMax = p.hp = HP;
await d.start(room, door);
await d.until(() => fightOf(g)?.ring.id === room && !fightOf(g).shutDown, 60);
const f = fightOf(g), mid = () => f.ring.mark([who, who + '.floor'].find((m) => f.ring.has(m))).at.clone();
if (f.above) { await d.wait(1); await d.find([[7, 0], [-7, 0], [0, 7]].map(([a, b]) => mid().add(new T.Vector3(a, 0, b))), 'floor'); }
if (who === 'carder') { await d.wait(6); await d.find([mid().add(new T.Vector3(0, 0, 12.5))], 'edge'); }
p.hpMax = p.hp = HP;
f.rand = random(seed);
const o = await play(g, f, style, 420), often = Object.entries(o.asked).filter(([, n]) => n > 2).map(([k, n]) => `${k} ${n}x`);
return `${who} ${style} (${seed}): ${o.how} ${o.seconds} s, shut ${o.shut} s = ${Math.round((o.shut / o.seconds) * 100)} %, phases ${o.phases.join(' / ')}, lost ${o.lost} ${JSON.stringify(o.by)}, down ${o.downs}x; more than twice: ${often.join(', ') || 'nothing'}`;
