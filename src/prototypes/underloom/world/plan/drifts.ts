import type { RegionPlan } from '../types';

/** Rule: cold. Out in the wind your thread stiffens; warmth is braziers, animals, and later a flame of your own. */
const drifts: RegionPlan = {
  id: 'drifts',
  title: 'The Drifts',
  subtitle: 'Forty years of fluff',
  palette: 'drifts',
  music: 'drifts',
  tint: 0xbcc8d8,
  rule: 'Cold. In open wind your thread stiffens and stops coming back. Warmth is braziers, animals, and later a flame of your own.',
  was: 'Carders and pickers, who made the thread soft. When the loom stopped nobody told the carding engine, and it has carded the mill, the yard and the road. The Fleeces moved in for the quiet.',
  mood: 'Almost nothing: wind, and very large animals breathing. White going to lilac, no edges.',
  flip: '#carder: the wind drops. The lint settles two metres in field, walk, thicket and mill: buried roofs and doors come clear, Fleeces go out to graze, Ermines have nowhere to swim and turn up in the Thrums.',
  sees: ['field: the Creel\'s racks, north-west and high', 'vent: the red light of the Dyeworks, straight down', 'whiteout: nothing, on purpose'],
  box: { min: [90, -110, -90], max: [270, 0, 90] },
  rooms: {
    lintgate: {
      name: 'Lint Gate', role: 'way', mins: 3, secs: 12,
      idea: 'Green stops and white starts, on a line you can stand across. Sound goes first.',
      life: { nib: 3 },
    },
    field: {
      name: 'First Field', role: 'vista', open: true, mins: 5, secs: 20,
      idea: 'A field of lint to the horizon, with chimneys sticking out of it. The big soft shapes are asleep. When the Toll goes they all stand up at once and walk to the same wall.',
      items: [{ id: 'dr-lint-1', kind: 'lint', what: 35 }],
      life: { fleece: 5, nib: 3 },
    },
    fold: {
      name: 'Wray\'s Fold', role: 'rest', mins: 6, secs: 12, bed: 'fold',
      idea: 'A hut, a stove, and Teasel Wray, who combs the Fleeces and knows every one by its complaint. She will tell you how to stand on the lee side of an animal.',
      items: [{ id: 'dr-page-wray', kind: 'page', what: 'wray' }],
      life: { fleece: 2 },
    },
    thicket: {
      name: 'Teasel Thicket', role: 'test', mins: 4, secs: 16,
      idea: 'Burrs taller than you, and some of them roll. Everything snags: you, your scarf, whatever is chasing you.',
      items: [{ id: 'dr-patch-thicket', kind: 'patch', needs: 'running' }],
      life: { teasel: 5 },
    },
    walk: {
      name: 'The Fleece Walk', role: 'way', open: true, mins: 5, secs: 26,
      idea: 'A wind that takes the thread out of your hands. You cross it in the shelter of the herd, at the speed of the herd, and hope nothing frightens the herd.',
      life: { fleece: 6, ermine: 1 },
    },
    ermineden: {
      name: 'White Den', role: 'fight', mins: 4, secs: 14,
      idea: 'The lint moves. A Shuttlejaw gone white, that swims under the surface and comes up where you stop.',
      items: [{ id: 'dr-notion-thimble', kind: 'notion', what: 'thimble' }],
      life: { ermine: 2 },
    },
    mill: {
      name: 'The Buried Mill', role: 'way', mins: 5, secs: 18, bed: 'mill',
      idea: 'In through an attic window. The mill is all there underneath, desks and all, with the drift pressed against the glass like a face.',
      items: [{ id: 'dr-page-mill', kind: 'page', what: 'mill' }],
      life: { nib: 3, teasel: 2 },
    },
    drums: {
      name: 'Carding Drums', role: 'test', mins: 5, secs: 16,
      idea: 'Rollers with teeth, still turning. Slide under, wait on top, and ride the last one round.',
      items: [{ id: 'dr-lint-2', kind: 'lint', what: 90, needs: 'bias' }],
    },
    needleroom: {
      name: 'The Needle Room', role: 'story', mins: 4, secs: 12,
      idea: 'Coat hooks, a clock, forty coats. Two pins in the pocket of the last one, and a cork board that turns out to be the way on.',
      items: [{ id: 'tacking', kind: 'stitch', what: 'tacking' }],
    },
    pickerhall: {
      name: 'Picker Hall', role: 'test', mins: 5, secs: 18,
      idea: 'Four storeys of cork pillars with nothing between them but what you throw.',
      items: [{ id: 'dr-notion-quilt', kind: 'notion', what: 'patchwork', needs: 'tacking' }],
      life: { teasel: 3, nib: 2 },
    },
    blowroom: {
      name: 'The Blow Room', role: 'boss', mins: 3, secs: 12,
      idea: 'Where the lint comes from. It is still being made, at a tremendous rate, out of the room\'s own walls.',
      events: [{ flag: '#carder', what: 'Boss: the Carder, a combing engine that thinks you are tangled. Pins through its gears stop one arm at a time. When it stops, the wind stops, all over the Drifts.', needs: 'tacking', mins: 9 }],
      items: [{ id: 'dr-patch-blow', kind: 'patch', needs: '#carder' }],
    },
    belt: {
      name: 'The Roving Belt', role: 'way', mins: 3, secs: 12,
      idea: 'A band of combed fleece as wide as a road, going up into the back of the world. Pin the drive wheel and it runs.',
    },
    sortingloft: {
      name: 'The Sorting Loft', role: 'secret', mins: 4, secs: 14,
      idea: 'Everything pulled out of the lint in forty years, sorted and labelled by someone with time: buttons, teeth, letters, one shoe of every pair.',
      items: [
        { id: 'head-teasel', kind: 'head', what: 'teasel', needs: 'tacking' },
        { id: 'dr-page-loft', kind: 'page', what: 'loft' },
      ],
    },
    vent: {
      name: 'The Warm Vent', role: 'shaft', mins: 4, secs: 16,
      idea: 'A hole in the snow, breathing. Animals that eat each other sit round it side by side. The chain goes down into red.',
      life: { fleece: 2, nib: 3, ermine: 1 },
    },
    whiteout: {
      name: 'White-Out', role: 'secret', open: true, mins: 5, secs: 24,
      idea: 'No ground, no sky, no edges. With a flame you can see one step. Someone else had the same idea, and is still sitting there.',
      items: [
        { id: 'dr-temper-white', kind: 'temper', needs: 'wick' },
        { id: 'dr-page-white', kind: 'page', what: 'white', needs: 'wick' },
      ],
      life: { ermine: 2 },
    },
  },
  doors: [
    { id: 'dr-road', a: 'thrums.fringe', b: 'lintgate', kind: 'shutter', looks: 'The lit road.' },
    { id: 'dr-1', a: 'lintgate', b: 'field', kind: 'arch' },
    { id: 'dr-2', a: 'field', b: 'fold', kind: 'shutter' },
    { id: 'dr-3', a: 'field', b: 'thicket', kind: 'arch' },
    { id: 'dr-4', a: 'field', b: 'walk', kind: 'arch' },
    { id: 'dr-5', a: 'walk', b: 'ermineden', kind: 'arch' },
    { id: 'dr-6', a: 'walk', b: 'mill', kind: 'shutter', looks: 'An attic window, level with the ground.' },
    { id: 'dr-7', a: 'mill', b: 'drums', kind: 'shutter', needs: 'running', back: '' },
    { id: 'dr-8', a: 'drums', b: 'needleroom', kind: 'shutter' },
    { id: 'dr-9', a: 'needleroom', b: 'pickerhall', kind: 'arch', needs: 'tacking', back: '', looks: 'A cork wall.' },
    { id: 'dr-10', a: 'pickerhall', b: 'blowroom', kind: 'shutter', needs: 'tacking' },
    { id: 'dr-11', a: 'blowroom', b: 'belt', kind: 'seal', needs: '#carder', looks: 'A shutter held down by the wind.' },
    { id: 'dr-12', a: 'belt', b: 'fold', kind: 'latch', from: 'belt', looks: 'A coal hatch behind Wray\'s stove.' },
    { id: 'dr-13', a: 'pickerhall', b: 'sortingloft', kind: 'arch', needs: 'tacking+running|catch' },
    { id: 'dr-14', a: 'mill', b: 'vent', kind: 'shutter' },
    { id: 'dr-15', a: 'thicket', b: 'whiteout', kind: 'arch', needs: 'wick', looks: 'The path goes on. Your thread is already stiff, and so is the Nib by the post.' },
    { id: 'dr-16', a: 'ermineden', b: 'thicket', kind: 'latch', from: 'ermineden' },
    { id: 'dr-wool', a: 'lintgate', b: 'selvage.undercroft', kind: 'lift', needs: '#carder', looks: 'Wray\'s wool lift. She will not run it in that wind.' },
  ],
};
export default drifts;
