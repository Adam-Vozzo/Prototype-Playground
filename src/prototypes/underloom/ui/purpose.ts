import { back } from '../fate/back';
import { courses } from '../fate/choose';
import type { Loom } from '../game/game';
import type { Game } from '../game/types';
import { now } from '../story/now';
import { atlasOf, hereOf } from './known';

/** One direction per destination of the Thread. Keep the choice of road in fate/choose. */
const lines: Record<string, string> = {
  ladder: 'Find the Case-Makers in Mothwood. They can teach you to climb walls.',
  tacking: 'Borrow a pin from Teasel Wray in the Drifts. You can stand on it.',
  dowager: 'Get past the Dowager in the Creel to reach the loose stitch.',
  catch: 'Catch the loose stitch in the Creel before the tear reaches town.',
  bell: 'Find the Bell in the Harness. Glide on the rising air.',
  tuned: 'Hush all four sounds in the Tuning Room to open the court.',
  provost: 'Ask the Provost in the Harness to let the strings go.',
  toll: 'Pick up Small Toll in the court to ring your own bell.',
  reader: 'Find the Reader in the cliff of cards. Ask for the last card.',
  unpick: 'At the Last Card, learn to unpick doors sewn shut in red.',
  pumps: 'Start the pumps at the Woad Vat to open the Steam Lift.',
  wick: 'Lampwick melts wax. Look for it in the Dyeworks.',
  dyer: 'Ask Master Murrey to free the fire in the Dyeworks.',
  plumb: 'Take Plumb in the Diving Bell to walk under water.',
  left: 'Cut both ropes to free the Left Treadle.',
  right: 'Open the vent to lift the Right Treadle.',
  treadler: 'The Treadler still holds the Last Pedal. Ask her to let go.',
  truth: 'Look up your name in the Roll to see where you came from.',
  row: 'Let go of the stitch in the Core so the loom can move.',
  kite: 'Get past the Old Kite in the Crown. You’ll need its feather.',
  bias: 'Take the feather at the Roost to jump again in mid-air.',
  finisher: 'Stop Mr Snell at the Reed before he cuts the cloth.',
  end: 'Decide what happens to the cloth at the last hook.',
  back: 'Tie the cloth together at the last hook.',
};

export function purpose(game: Game): string {
  const room = hereOf(game);
  if (!room) return '';
  const n = now(game);
  if (!n.is('#arrived') && room.startsWith('thrums.')) {
    if (n.is('running')) return 'Follow the Toll Road into town.';
    if (n.is('#snarl')) return 'Learn to dash with the Running Stitch in Knot Hall.';
    return 'Get past the Snarl in Knot Hall to reach town.';
  }
  const atlas = atlasOf(game), p = game.player;
  // The thread only runs while worn. Ask the same question without putting it on or writing to the save.
  const course = (p.notions.has('fate') && (game as Loom).fate?.course) ||
    courses(atlas, { room, has: (term) => p.has(term), open: (door) => !!game.save.doors[door] }, undefined, back(n) ?? undefined)[0];
  if (!course) return '';
  const { goal } = course;
  // Only send someone to a guide while the guide is home and still has directions to give.
  if (!n.is('#caught')) {
    if (goal.id === 'ladder' && !n.been('moth') && !n.said('oakum', 'first') && !n.is('#treadler'))
      return 'Ask Mother Oakum in Selvage about the loose stitch.';
    if (goal.id === 'tacking' && !n.been('drifts') && !n.flag('told.wray') && !n.is('#treadler') && !n.flag('wray.down'))
      return 'Ask Mother Oakum in Selvage where to borrow a pin.';
  } else if (!n.hands && !n.said('quillon', 'four') && !n.been('cards') && !n.been(goal.room.split('.')[0])) {
    return 'Ask Quillon in Selvage why the loom keeps hitting the town.';
  }
  if (goal.id === 'back' && goal.room !== 'reed.hook') {
    const stop = atlas.rooms.get(goal.room)!.plan.name.replace(/^The /, 'the ');
    return `Ring the shuttle bell at ${stop}. Your friends will pull you up to the last hook.`;
  }
  if (goal.id.startsWith('back.')) {
    const where = atlas.rooms.get(goal.room)!.plan.name.replace(/^The /, 'the ');
    const help: Record<string, string> = {
      farthing: 'Farthing’s trapped under a cup in Mothwood. Lift it off.',
      pim: `Talk Pim down from ${where}, one foot at a time.`,
      sixth: n.is('toll') ? 'Ring Small Toll on the Fleece Walk to call the stray back.' : 'Pick up Small Toll in the Provost’s Court to call the stray Fleece.',
      murrey: n.page('tide') ? 'Show Murrey the note in the Red Room.' : 'Look in Tidemark Street for the note Murrey missed.',
      provost: n.page('stopped') ? 'Bring the letter to the Provost’s Court. Show it to the Provost.' : 'Ring a bell in the Gallery of Stopped Bells. A letter will fall out.',
      treadler: n.page('lowroad') ? 'Tell the Treadler at the Last Pedal about the flower.' : 'Look on the Low Road for the page about the Treadler’s flower.',
      reader: n.page('misfile') ? 'In the Reading, ask the Reader about the folded cards.' : 'Look in Misfiled for the page about the folded cards.',
    };
    return help[goal.id.slice(5)];
  }
  return lines[goal.id] ?? '';
}
