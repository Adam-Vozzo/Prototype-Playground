import { back } from '../fate/back';
import { courses } from '../fate/choose';
import type { Loom } from '../game/game';
import type { Game } from '../game/types';
import { now } from '../story/now';
import { atlasOf, hereOf } from './known';

/** One sentence per destination of the Thread. Keep the choice of road in fate/choose. */
const lines: Record<string, string> = {
  ladder: 'Find the Case-Makers in Mothwood to learn how to climb walls.',
  tacking: 'Find Teasel Wray in the Drifts to borrow a pin you can stand on.',
  dowager: 'Get past the Dowager to reach the dropped stitch.',
  catch: 'Catch the dropped stitch in the Creel to swing from rings.',
  bell: 'Find the Bell in the Harness to ride the rising air.',
  tuned: 'Quiet the bells to open the way to the Provost.',
  provost: 'Ask the Provost to let go so the loom can move.',
  toll: 'Take Small Toll from the court to ring your own bell.',
  reader: 'Ask the Reader to let go so the loom can move.',
  unpick: 'Learn to unpick red thread so you can open sewn doors.',
  pumps: 'Start the pumps to open the door to the Steam Lift.',
  wick: 'Find Lampwick in the Dyeworks to melt the wax.',
  dyer: 'Ask Master Murrey to let go so the loom can move.',
  plumb: 'Find Plumb in the diving bell to walk under water.',
  left: 'Free the left pedal to open the way to the Treadler.',
  right: 'Free the right pedal to open the way to the Treadler.',
  treadler: 'Ask the Treadler to let go so the loom can move.',
  truth: 'Read the list of names in the Roll to find yours.',
  row: 'Let go of the stitch in the Core so the loom can move.',
  kite: 'Find the Old Kite at the Roost in the Crown to free the way to the Reed.',
  bias: 'Take the feather at the Roost to jump again in the air.',
  finisher: 'Stop Mr Snell at the Reed before he cuts the cloth off the loom.',
  end: 'Go to the last hook to decide what becomes of the cloth.',
  back: 'Return to the last hook to tie the cloth together.',
};

export function purpose(game: Game): string {
  const room = hereOf(game);
  if (!room) return '';
  const n = now(game);
  if (!n.is('#arrived') && room.startsWith('thrums.')) {
    if (n.is('running')) return 'Follow the Toll Road to reach Selvage.';
    if (n.is('#snarl')) return 'Pick up the Running Stitch to dash through packed lint.';
    return 'Get past the Snarl in Knot Hall to reach the road to town.';
  }
  const atlas = atlasOf(game), p = game.player;
  // The thread only runs while worn. Ask the same question without putting it on or writing to the save.
  const course = (p.notions.has('fate') && (game as Loom).fate?.course) ||
    courses(atlas, { room, has: (term) => p.has(term), open: (door) => !!game.save.doors[door] }, undefined, back(n) ?? undefined)[0];
  if (!course) return '';
  const { goal } = course;
  if (goal.id.startsWith('back.')) {
    const where = atlas.rooms.get(goal.room)!.plan.name;
    const help: Record<string, string> = {
      farthing: 'lift the cup and free the missing merchant',
      pim: 'talk the climber down one step at a time',
      sixth: n.is('toll') ? 'ring Small Toll and call the stray Fleece home' : 'get Small Toll to call the stray Fleece home',
      murrey: n.page('tide') ? 'show Master Murrey the note from the blue door' : 'find the note that will put Master Murrey’s mind at rest',
      provost: n.page('stopped') ? 'tell the Provost about the letter in the bell' : 'ring a bell to find a letter for the Provost',
      treadler: n.page('lowroad') ? 'tell the Treadler about the flower' : 'find the page about the Treadler’s flower',
      reader: n.page('misfile') ? 'ask the Reader about the folded cards' : 'find out why the Reader folded the cards',
    };
    return `Go to ${where} to ${help[goal.id.slice(5)]}.`;
  }
  return lines[goal.id] ?? '';
}
