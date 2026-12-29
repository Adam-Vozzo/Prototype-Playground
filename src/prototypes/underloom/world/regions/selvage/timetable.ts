/** One stay starts the drum. Each stay lets it turn one stop further.
 * Keep the five places in dial order for saves with a journey selected. */
const stations = [
  { room: 'thrums.fringe', name: 'the Fringe', hand: '' },
  { room: 'creel.counting', name: 'the Counting House', hand: '#reader' },
  { room: 'dye.mixing', name: 'the Mixing Floor', hand: '#dyer' },
  { room: 'moth.moonroom', name: 'the Moon Room', hand: '#treadler' },
  { room: 'harness.moorhead', name: 'the Mooring Head', hand: '#provost' },
];

export const released = (flag: string) => !!flag && stations.some((s) => s.hand === flag);
export function timetable(has: (flag: string) => boolean) {
  // Ask about every stay, so the Berth is built afresh when any one comes out.
  const stops = stations.filter((s) => !s.hand || has(s.hand));
  return stops.length > 1 ? stops : [];
}
