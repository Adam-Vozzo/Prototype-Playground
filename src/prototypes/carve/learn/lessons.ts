import type { Move } from './coach.ts';
import type { FormName } from './forms.ts';

/** Where a label points. Front and back follow whichever foot you ride with. */
export type Spot = 'head' | 'chest' | 'hips' | 'kneeFront' | 'kneeBack' | 'handFront' | 'handBack' | 'footFront' | 'footBack' | 'nose' | 'tail' | 'toeEdge' | 'heelEdge';
export interface Label { at: Spot; text: string; side: -1 | 1; dy?: number }

/** Where the lens stands: `turn` in degrees round the rider, 0 facing their chest, 90 off the nose of the board. */
export interface View {
  turn: number;
  up: number;
  dist: number;
  aim: number;
  /** Metres that must fit across the picture, for tall screens. */
  span?: number;
}

export type Demo =
  | { kind: 'still'; form: FormName; sway?: FormName; even?: boolean }
  /** Board across the hill, slipping straight down it. */
  | { kind: 'slip'; edge: 'heel' | 'toe'; hold?: FormName }
  /** Drifting across the hill one way, then the other. */
  | { kind: 'drift' }
  | { kind: 'turns'; slow?: boolean };

export interface Step {
  title: string;
  text: string;
  view: View;
  demo: Demo;
  /** The common mistake, for the "Not like this" switch. */
  wrong?: { form: FormName; text: string };
  labels?: Label[];
  /** Ask which foot goes first. */
  pick?: boolean;
}
export interface Drill {
  /** What practising looks like, said before you start. */
  intro: string;
  /** Anything to know before you begin. */
  safety?: string;
  moves: Move[];
  /** Your own lean rides the board on screen. */
  live?: boolean;
  praise: string;
}
export interface Lesson { id: string; title: string; blurb: string; steps: Step[]; drill?: Drill; run?: boolean }
export interface Chapter { title: string; lessons: Lesson[] }

const again = (n: number, moves: Move[]) => Array.from({ length: n }, () => moves).flat();

export const CHAPTERS: Chapter[] = [
  {
    title: 'Before the snow',
    lessons: [
      {
        id: 'board',
        title: 'Meet your board',
        blurb: 'Nose, tail, two edges, and which foot goes first.',
        steps: [
          {
            title: 'You ride it sideways',
            text: 'The front of the board is the nose and the back is the tail. You stand side-on and slide towards the nose.',
            view: { turn: 38, up: 1.25, dist: 4.0, aim: 0.8 },
            demo: { kind: 'still', form: 'soft' },
            labels: [{ at: 'nose', text: 'Nose', side: 1, dy: 34 }, { at: 'tail', text: 'Tail', side: -1, dy: 34 }],
          },
          {
            title: 'Two edges do all the work',
            text: 'Tip the board onto the edge under your toes or the edge under your heels and it grips the snow. Lay it flat and it slides.',
            view: { turn: 74, up: 0.8, dist: 3.6, aim: 0.72 },
            demo: { kind: 'still', form: 'toes', sway: 'chair', even: true },
            labels: [{ at: 'toeEdge', text: 'Toe edge', side: -1, dy: 26 }, { at: 'heelEdge', text: 'Heel edge', side: 1, dy: 26 }],
          },
          {
            title: 'Which foot goes first?',
            text: 'Picture sliding across a shiny floor in socks. The foot you would put in front goes at the nose. There is no wrong answer, and you can change it any time.',
            view: { turn: 34, up: 1.05, dist: 3.8, aim: 0.8 },
            demo: { kind: 'still', form: 'ready' },
            labels: [{ at: 'footFront', text: 'Front foot', side: 1, dy: 30 }],
            pick: true,
          },
        ],
      },
      {
        id: 'stance',
        title: 'The ready stance',
        blurb: 'The shape everything else starts from.',
        steps: [
          {
            title: 'Build it from the feet up',
            text: 'Feet a little wider than your shoulders. Knees soft. Hands low and wide. Eyes on where you are going.',
            view: { turn: 14, up: 1.0, dist: 4.0, aim: 0.84 },
            demo: { kind: 'still', form: 'ready' },
            labels: [
              { at: 'head', text: 'Eyes up', side: -1, dy: -8 },
              { at: 'handFront', text: 'Hands low and wide', side: 1, dy: -30 },
              { at: 'kneeBack', text: 'Knees soft', side: -1, dy: 0 },
              { at: 'footFront', text: 'Feet apart', side: 1, dy: 22 },
            ],
          },
          {
            title: 'Bend your knees, not your waist',
            text: 'Soft knees soak up bumps and keep you over the board. Let your hips sink straight down.',
            view: { turn: 66, up: 0.95, dist: 3.9, aim: 0.82 },
            demo: { kind: 'still', form: 'ready' },
            wrong: { form: 'folded', text: 'Straight legs and a folded waist. The first bump tips you onto your face.' },
          },
          {
            title: 'Stay in the middle',
            text: 'Same weight on both feet. When it feels fast you will want to lean back. The board steers from the front, so leaning back makes it harder to turn.',
            view: { turn: 4, up: 0.95, dist: 3.9, aim: 0.82 },
            demo: { kind: 'still', form: 'ready' },
            wrong: { form: 'leanBack', text: 'Leaning on the back foot. It feels safer, but the board stops listening.' },
          },
        ],
        drill: {
          intro: 'Four moves to build your stance, one piece at a time.',
          moves: [
            { face: 'front', title: 'Step your feet apart', hint: 'A little wider than your shoulders.', form: 'tall', checks: ['apart'], hold: 1.2 },
            { face: 'front', title: 'Bend your knees', hint: 'Soft, as if you were about to catch a ball. Keep your back tall.', form: 'soft', from: 'tall', checks: ['apart', 'bend', 'upright'], hold: 2 },
            { face: 'front', title: 'Hands low and wide', hint: 'One over each end of your board. Stay there.', form: 'ready', from: 'soft', checks: ['apart', 'bend', 'upright', 'hands'], hold: 4 },
            { face: 'side', title: 'Now drop into it side-on', hint: 'Same stance, looking at the screen over your front shoulder.', form: 'ready', from: 'tall', checks: ['bend', 'tall', 'look'], hold: 4 },
          ],
          praise: 'That is your ready stance. Come back to it whenever you feel wobbly.',
        },
      },
      {
        id: 'fall',
        title: 'How to fall',
        blurb: 'Everyone does it. Small falls barely hurt.',
        steps: [
          {
            title: 'Fall small',
            text: 'Feel it going? Get low straight away and pull your fists in to your chest. Close to the snow, it is more of a sit than a fall.',
            view: { turn: 34, up: 0.95, dist: 3.8, aim: 0.8 },
            demo: { kind: 'still', form: 'small', sway: 'ready' },
            labels: [{ at: 'handFront', text: 'Fists in', side: 1, dy: -26 }, { at: 'hips', text: 'Hips low', side: -1, dy: 14 }],
            wrong: { form: 'stiff', text: 'Standing tall with your arms out. A long way down, and your wrists land first.' },
          },
          {
            title: 'Falling backwards',
            text: 'Sit down, then roll onto your back. Tuck your chin in so your head never touches the snow.',
            view: { turn: 62, up: 0.8, dist: 3.4, aim: 0.42, span: 2.0 },
            demo: { kind: 'still', form: 'sit' },
            labels: [{ at: 'head', text: 'Chin tucked', side: -1, dy: -20 }, { at: 'hips', text: 'Sit, don’t reach', side: 1, dy: 0 }],
          },
          {
            title: 'Falling forwards',
            text: 'Knees first, then forearms, with your fists closed. Wear a helmet and wrist guards. Wrists are what beginners hurt most.',
            view: { turn: 58, up: 0.75, dist: 3.5, aim: 0.42, span: 2.6 },
            demo: { kind: 'still', form: 'kneel' },
            labels: [{ at: 'kneeBack', text: 'Knees first', side: 1, dy: 98 }, { at: 'handFront', text: 'Fists closed', side: 1, dy: 54 }],
          },
        ],
        drill: {
          intro: 'Practise getting small, fast. Three times.',
          safety: 'Stay on your feet for this one. It is only the shape.',
          moves: [
            { face: 'front', title: 'Start in your ready stance', hint: 'Feet apart, knees soft.', form: 'soft', from: 'tall', checks: ['apart', 'bend'], hold: 0.8 },
            ...again(3, [
              { face: 'front', title: 'Falling! Get small', hint: 'Drop low and pull both fists in to your chest.', form: 'small', from: 'soft', checks: ['low', 'tuck'], hold: 0.7 },
              { face: 'front', title: 'And back up', hint: 'Ready for the next one.', form: 'tall', from: 'small', checks: ['stand'], hold: 0.5 },
            ]),
          ],
          praise: 'Low, tucked and quick. That habit will save your wrists.',
        },
      },
    ],
  },
  {
    title: 'Edges and stopping',
    lessons: [
      {
        id: 'heel',
        title: 'Heel side, your first brake',
        blurb: 'Sit back on your heels to slow down and stop.',
        steps: [
          {
            title: 'Turn the board across the hill',
            text: 'Face down the hill with the board sideways under you. Stand on your heel edge and it holds you still, even on a slope.',
            view: { turn: 40, up: 1.15, dist: 4.4, aim: 0.7 },
            demo: { kind: 'slip', edge: 'heel', hold: 'chair' },
            labels: [{ at: 'heelEdge', text: 'Heel edge grips', side: 1, dy: 34 }],
          },
          {
            title: 'Sit into an invisible chair',
            text: 'Hips back, knees bent, chest up, toes lifted. Your weight sits right over the edge.',
            view: { turn: 72, up: 0.95, dist: 3.8, aim: 0.78 },
            demo: { kind: 'still', form: 'chair' },
            labels: [{ at: 'hips', text: 'Hips back', side: 1, dy: -10 }, { at: 'toeEdge', text: 'Toes up', side: -1, dy: 26 }],
            wrong: { form: 'heelFold', text: 'Bent at the waist with straight legs. Your weight is off the edge, so it slips away.' },
          },
          {
            title: 'Ease off to slide, press to stop',
            text: 'Let your toes down a little and you slip down the hill. Pull them back up and you stop. That is your brake.',
            view: { turn: 52, up: 1.2, dist: 4.4, aim: 0.65 },
            demo: { kind: 'slip', edge: 'heel' },
          },
        ],
        drill: {
          intro: 'Find the chair, hold it, then work the brake.',
          safety: 'Have a wall or a sofa behind you if you feel wobbly.',
          moves: [
            { face: 'side', title: 'Ready stance', hint: 'Knees soft, chest up.', form: 'soft', from: 'tall', checks: ['bend', 'tall'], hold: 0.8 },
            { face: 'side', title: 'Sit back into a chair', hint: 'Hips back, weight on your heels, toes light.', form: 'chair', from: 'soft', checks: ['sit', 'bend', 'tall'], hold: 4 },
            ...again(3, [
              { face: 'side', title: 'Ease off', hint: 'Back over the middle. The board starts to slide.', form: 'soft', from: 'chair', checks: ['flat'], hold: 0.5 },
              { face: 'side', title: 'Press to stop', hint: 'Sit back on your heels.', form: 'chair', from: 'soft', checks: ['sit', 'bend'], hold: 1 },
            ]),
          ],
          praise: 'You have a brake. On snow, this is how you control your speed from the first minute.',
        },
      },
      {
        id: 'toe',
        title: 'Toe side, the other brake',
        blurb: 'The same idea, facing up the hill.',
        steps: [
          {
            title: 'Now face up the hill',
            text: 'Turn your back to the slope and stand on the edge under your toes. It feels odd at first because you cannot see where you are going.',
            view: { turn: 34, up: 1.05, dist: 4.4, aim: 0.75 },
            demo: { kind: 'slip', edge: 'toe', hold: 'toes' },
            labels: [{ at: 'toeEdge', text: 'Toe edge grips', side: -1, dy: 34 }],
          },
          {
            title: 'Press your shins into your boots',
            text: 'Hips forward, knees soft, weight on the balls of your feet. Look up at the hill, never down at your toes.',
            view: { turn: 74, up: 0.95, dist: 3.8, aim: 0.8 },
            demo: { kind: 'still', form: 'toes' },
            labels: [{ at: 'hips', text: 'Hips forward', side: -1, dy: -10 }, { at: 'heelEdge', text: 'Heels up', side: 1, dy: 26 }],
            wrong: { form: 'toeFold', text: 'Folded over, looking at your feet. Your weight drops back and the edge lets go.' },
          },
          {
            title: 'Ease and press',
            text: 'Drop your heels a little to slip. Lift them again to stop. Small movements are plenty.',
            view: { turn: 48, up: 1.15, dist: 4.4, aim: 0.7 },
            demo: { kind: 'slip', edge: 'toe' },
          },
        ],
        drill: {
          intro: 'Tip onto your toes, hold it, then work the brake.',
          safety: 'Small leans are enough. Your feet can stay flat on the floor.',
          moves: [
            { face: 'side', title: 'Ready stance', hint: 'Knees soft, chest up.', form: 'soft', from: 'tall', checks: ['bend', 'tall'], hold: 0.8 },
            { face: 'side', title: 'Press onto your toes', hint: 'Hips forward, weight on the balls of your feet.', form: 'toes', from: 'soft', checks: ['toes', 'tall'], hold: 3 },
            ...again(3, [
              { face: 'side', title: 'Ease off', hint: 'Back over the middle.', form: 'soft', from: 'toes', checks: ['flat'], hold: 0.5 },
              { face: 'side', title: 'Press to stop', hint: 'Forward onto your toes.', form: 'toes', from: 'soft', checks: ['toes'], hold: 1 },
            ]),
          ],
          praise: 'Both brakes work. Now you can stop facing either way.',
        },
      },
    ],
  },
  {
    title: 'Turning',
    lessons: [
      {
        id: 'steer',
        title: 'Go where you look',
        blurb: 'Your eyes and front hand steer the board.',
        steps: [
          {
            title: 'Lean on your front foot',
            text: 'Move your hips over your front foot and the nose swings down the hill. That is what starts every turn.',
            view: { turn: 8, up: 1.0, dist: 3.9, aim: 0.82 },
            demo: { kind: 'still', form: 'front', sway: 'ready' },
            labels: [{ at: 'kneeFront', text: 'This knee bends more', side: 1, dy: 6 }],
            wrong: { form: 'leanBack', text: 'Weight on the back foot. The nose lifts and the board runs off with you.' },
          },
          {
            title: 'Look, point, go',
            text: 'Look where you want to end up and point your front hand at it. Your shoulders follow your hand, and the board follows your shoulders.',
            view: { turn: 30, up: 1.5, dist: 5.2, aim: 0.7 },
            demo: { kind: 'drift' },
            labels: [{ at: 'handFront', text: 'Point', side: 1, dy: -24 }],
          },
        ],
        drill: {
          intro: 'Shift your weight along the board, then point the way.',
          moves: [
            { face: 'front', title: 'Ready stance', hint: 'Feet apart, knees soft, facing me.', form: 'ready', from: 'tall', checks: ['apart', 'bend'], hold: 0.8 },
            ...again(2, [
              { face: 'front', title: 'Over your front foot', hint: 'Slide your hips along the board. Keep your shoulders level.', form: 'front', from: 'ready', checks: ['forward', 'bend'], hold: 1.6 },
              { face: 'front', title: 'Point the way', hint: 'Front hand out along the board. Stay on that front foot.', form: 'point', from: 'front', checks: ['forward', 'point'], hold: 1.6 },
              { face: 'front', title: 'Back to the middle', hint: 'Same weight on both feet.', form: 'ready', from: 'point', checks: ['middle'], hold: 0.7 },
            ]),
          ],
          praise: 'Weight forward, then point. That is how every turn begins.',
        },
      },
      {
        id: 'turns',
        title: 'Link your turns',
        blurb: 'Heels, flat, toes, flat. That is snowboarding.',
        steps: [
          {
            title: 'Every turn has three parts',
            text: 'Ride on one edge, let the board go flat, then roll onto the other edge. Slowly at first.',
            view: { turn: 90, up: 1.5, dist: 5.6, aim: 0.6 },
            demo: { kind: 'turns', slow: true },
          },
          {
            title: 'Roll from the front foot',
            text: 'Press your front knee towards the new edge and the board follows. Your back foot comes along for the ride.',
            view: { turn: 118, up: 1.1, dist: 4.4, aim: 0.6 },
            demo: { kind: 'turns' },
            labels: [{ at: 'kneeFront', text: 'Front knee leads', side: -1, dy: -10 }],
          },
          {
            title: 'Too fast? Finish the turn',
            text: 'Hold the edge until the board points across the hill and it slows by itself. No need to panic, just keep turning.',
            view: { turn: -90, up: 3.4, dist: 6.4, aim: 0.3 },
            demo: { kind: 'turns' },
          },
        ],
        drill: {
          intro: 'Six turns, and your lean rides the board on screen.',
          safety: 'Lean only as far as feels steady.',
          live: true,
          moves: [
            { face: 'side', title: 'Ready stance', hint: 'Knees soft. The board is yours now, so try a lean.', form: 'soft', from: 'tall', checks: ['bend'], hold: 1 },
            ...again(3, [
              { face: 'side', title: 'Heels', hint: 'Sit back a little and hold the turn.', form: 'chair', from: 'soft', checks: ['heelside'], hold: 1.3 },
              { face: 'side', title: 'Toes', hint: 'Roll through the middle and hips forward.', form: 'toes', from: 'soft', checks: ['toeside'], hold: 1.3 },
            ]),
          ],
          praise: 'Six linked turns. You are ready for some snow.',
        },
      },
      {
        id: 'run',
        title: 'Your first run',
        blurb: 'A slow ride down a real slope, with flags to turn at.',
        run: true,
        steps: [
          {
            title: 'Put it all together',
            text: 'A gentle slope and eight flags. Ride out to each flag, then swap edges and head for the next one. There is a speed limit, so nothing can run away with you.',
            view: { turn: -90, up: 1.9, dist: 5.6, aim: 0.7 },
            demo: { kind: 'turns' },
          },
        ],
      },
    ],
  },
];
export const LESSONS: Lesson[] = CHAPTERS.flatMap((c) => c.lessons);
