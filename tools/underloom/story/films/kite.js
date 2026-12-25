// --room crown.roost. The Old Kite hears the lost chick's note.
late();
delete E['#kite'];
await go('crown.roost');
const { fightOf } = await import('/src/prototypes/underloom/bosses/index.ts');
const f = fightOf(g);
await film('kite', () => { f.to('roam'); F['kite:chick'] = 1; f.hear(); return new Promise((r) => { const i = setInterval(() => f.stage !== 'talks' && (clearInterval(i), r(f.stage)), 50); }); }, { every: 1, most: 30, cols: 8 });
log.push(`#kite ${E['#kite']}, scene seen ${F['scene.kite.found']}`);
