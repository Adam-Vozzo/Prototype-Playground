import { species } from './bestiary.ts';
import type { Game } from './game.ts';
import type { Vista } from './horizon.ts';
import { forms } from './wild.ts';

export const sceneFor=(g:Game):Vista=>g.winter?'ice':g.tide?'harbour':
  g.echo?'echo':g.lantern?'glow':g.phase==='won'?'bloom':'night';

function many(n:number,one:string,others=one+'s'){
  return n===1?'one '+one:n+' '+others;
}
export function trailName(g:Game) {
  if(g.tide)return 'Tide trail';
  if(g.lantern)return 'Lantern trail';
  if(g.echo)return g.echo.family+' echo';
  if(g.wild?.form)return forms[g.wild.form].name;
  return 'Woodland trail';
}

/** Pick one true, specific memory of the run. Prefer things that distinguish
 * the chosen trail. A lost winter hunt still carries the previous three watches. */
export function memory(g:Game) {
  const w=g.watches.at(-1);
  if(g.winter&&w?.kind==='stag')return w.defeated?
    'Defeated Rimeheart in '+w.seconds.toFixed(1)+'s':'Outlasted Rimeheart until dawn';
  const t=g.tide;
  if(t?.turns)return t.turns===1?'Turned Glintsaw back into the tide':'Turned Glintsaw '+t.turns+' times';
  if(t?.pearls)return t.pearls===4?'Found all four tidal pearls':'Gathered '+many(t.pearls,'tidal pearl');
  const l=g.lantern;
  if(l?.gold)return l.gold===6?'Carried gold light to all six kits':'Carried gold light to '+many(l.gold,'kit');
  if(l?.lit)return l.lit===6?'Woke all six sleeping kits':'Lit '+many(l.lit,'shelter')+' in the dark';
  const e=g.echo;
  if(e?.count)return 'Scattered the '+e.family+' echo '+(e.count===1?'once':e.count+' times');
  const r=g.refuge;
  if(r?.saved){
    if(r.saved===1&&r.guests[0])return 'Came to a '+species[r.guests[0]].name+'’s rescue';
    return 'Sheltered '+many(r.saved,'animal')+' from hunters';
  }
  if(g.flock.length)return g.flock.length===2?'Brought both hatchlings home':'Led a lost hatchling home';
  if(g.wild?.form)return 'Took the shape of '+forms[g.wild.form].name;
  if(g.comet.reward!=='none')return 'Crossed the rings with Cometwing';
  if(w)return w.defeated?'Defeated '+species[w.kind].name+' in '+w.seconds.toFixed(1)+'s':
    'Outlasted '+species[w.kind].name+' until dawn';
  if(g.score.parries)return 'Countered '+many(g.score.parries,'attack');
  if(g.score.hunts)return 'Defeated '+many(g.score.hunts,'hunter');
  if(g.hero.level)return 'Grew through '+many(g.hero.level,'molt');
  if(g.score.fruit)return 'Gathered '+many(g.score.fruit,'fruit','fruit');
  return 'Entered the grove as a sprout';
}
