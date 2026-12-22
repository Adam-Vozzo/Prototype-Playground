// World names. Any text works as a name; these are for when you'd rather be surprised.
const FIRST = 'quiet slow hollow pale amber broken drowned gentle salt iron mossy late cold bright lost patient low still wide lone soft faded deep tall small old sunken rusted silver paper distant humming'.split(' ');
const SECOND = 'copper lantern moth orchard harbour bell cistern thistle furnace gull ladder willow cellar comet heron kettle marsh tower loom ember root bridge fern tide quarry chimney sparrow gate well barley clock vault'.split(' ');

export const newName = () => {
  const r = crypto.getRandomValues(new Uint32Array(3));
  return `${FIRST[r[0] % FIRST.length]} ${SECOND[r[1] % SECOND.length]} ${1 + (r[2] % 99)}`;
};
export const clean = (s: string) => s.replace(/\s+/g, ' ').trim().slice(0, 40);
/** Neighbours of a typed name: the name itself, then numbered relatives. */
export const family = (name: string): string[] => {
  const base = name.replace(/ \d+$/, '') || name;
  const n = Number(/ (\d+)$/.exec(name)?.[1] ?? 0);
  return [name, `${base} ${n + 1}`, `${base} ${n + 2}`, `${base} ${n + 3}`];
};
