import { back } from '../fate/back';
import { courses } from '../fate/choose';
import type { Loom } from '../game/game';
import type { Game } from '../game/types';
import { now } from '../story/now';
import { atlasOf, hereOf } from './known';

/** One sentence per destination of the Thread. Keep the choice of road in fate/choose. */
const lines: Record<string, string> = {
  ladder: 'Find the Case-Makers in Mothwood for a lesson in wall climbing.',
  tacking: 'Ask Teasel Wray in the Drifts for a climbing pin.',
  dowager: 'Get past the Dowager in the Creel for the dropped stitch.',
  catch: 'Catch the loose stitch at the far end of the Creel.',
  bell: 'Find the Bell in the Harness for gliding.',
  tuned: 'Hush all four voices in the Tuning Room for the Provost’s door.',
  provost: 'Free the loom’s strings from the Provost in the Harness.',
  toll: 'Take Small Toll from the Provost’s court for a bell of your own.',
  reader: 'Ask the Reader in the cliff of cards for the last card.',
  unpick: 'Learn Unpick at the Last Card for doors sewn shut in red.',
  pumps: 'Start the pumps at the Woad Vat for the Steam Lift.',
  wick: 'Find Lampwick in the Dyeworks for the wax seals.',
  dyer: 'Ask Master Murrey in the Dyeworks for the thread around the fire.',
  plumb: 'Find Plumb in the Diving Bell for walking under water.',
  left: 'Cut both ropes on the Left Treadle.',
  right: 'Open the vent on the Right Treadle.',
  treadler: 'Free the Last Pedal from the Treadler.',
  truth: 'Look for your name in the Roll.',
  row: 'Let go of the stitch in the Core.',
  kite: 'Get past the Old Kite in the Crown for its feather.',
  bias: 'Take the feather at the Roost for a second jump.',
  finisher: 'Stop Mr Snell’s last cut at the Reed.',
  end: 'Choose the fate of the cloth at the last hook.',
  back: 'Tie the cloth together at the last hook.',
};

export function purpose(game: Game): string {
  const room = hereOf(game);
  if (!room) return '';
  const n = now(game);
  if (!n.is('#arrived') && room.startsWith('thrums.')) {
    if (n.is('running')) return 'Follow the Toll Road into town.';
    if (n.is('#snarl')) return 'Pick up the Running Stitch in Knot Hall for dashing.';
    return 'Get past the Snarl in Knot Hall for the road to town.';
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
      return 'Ask Mother Oakum in Selvage about a climbing pin.';
  } else if (!n.hands && !n.said('quillon', 'four') && !n.been('cards') && !n.been(goal.room.split('.')[0])) {
    return 'Ask Quillon in Selvage why the loom keeps hitting the town.';
  }
  if (goal.id.startsWith('back.')) {
    const where = atlas.rooms.get(goal.room)!.plan.name;
    const help: Record<string, string> = {
      farthing: 'Lift the cup off Farthing',
      pim: 'Talk Pim down one step at a time',
      sixth: n.is('toll') ? 'Ring Small Toll for the stray Fleece' : 'Collect Small Toll for the stray Fleece',
      murrey: n.page('tide') ? 'Show Master Murrey the note' : 'Find the note for Master Murrey',
      provost: n.page('stopped') ? 'Tell the Provost about the letter' : 'Ring the bell with the letter inside',
      treadler: n.page('lowroad') ? 'Tell the Treadler about the flower' : 'Find the page about the Treadler’s flower',
      reader: n.page('misfile') ? 'Ask the Reader about the folded cards' : 'Find the page about the folded cards',
    };
    return `${help[goal.id.slice(5)]} in ${where}.`;
  }
  return lines[goal.id] ?? '';
}
