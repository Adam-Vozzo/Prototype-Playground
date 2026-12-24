import type { CardNotes } from '../../contracts';

const notes: CardNotes = {
  whisper: 'While he counted, a vine grew round his wrist.',
  notes: [
    {
      name: 'The coin under his hand',
      upright: 'He rests a hand on it as you would on a good dog. It isn’t going to run away.',
      reversed: 'His hand never leaves it. He’ll tell you that it’s only resting there.',
      spots: [{ at: [0, 0, 1], r: 18.5, on: 'coin' }, { at: [38, 190, 42], r: [13, 13] }],
    },
    {
      name: 'The sceptre',
      upright: 'Held loosely, like a walking stick. He doesn’t have to wave it to be listened to.',
      reversed: 'It has started to come down on the arm of the chair when people disagree.',
      spots: [{ at: [0, 38, 4], r: [11, 11], on: 'rod.s' }, { at: [-48, 164, 43], r: [13, 26] }],
    },
    {
      name: 'His heavy eyelids',
      upright: 'A brave face, and a sleepy one. He has earned the second by way of the first.',
      reversed: 'He isn’t asleep. He’s working out what you’re worth.',
      spots: [{ at: [-1, 6, 7], r: [8, 8], on: 'q.face' }],
    },
    {
      name: 'The flowered crown',
      upright: 'Roses and leaves have all but hidden the gold, and that suits him.',
      reversed: 'The gardener knows what each of these is called. He only knows what they cost.',
      spots: [{ at: [-2, 5, 8], r: [15, 11], on: 'crown.gold' }],
    },
    {
      name: 'The armoured foot',
      upright: 'Steel, under all that velvet. He fought for this garden before he sat down in it.',
      reversed: 'Still in armour, at home, among his own roses. Who is he expecting?',
      spots: [{ at: [-3, -3, 5], r: [14, 7], on: 'sabaton' }, { at: [46, 98, 53], r: [11, 30] }],
    },
    {
      name: 'The stone boar',
      upright: 'His own appetite, tamed and used as a footstool. Now and then it opens an eye.',
      reversed: 'He keeps a foot on it and calls that peace. It still wants the grapes.',
      spots: [{ at: [60, 47, 82], r: [25, 14] }, { at: [27, 36, 74], r: [13, 13] }],
    },
    {
      name: 'The bulls on his throne',
      upright: 'Taurus, on every corner: patient, strong, and very fond of its own field.',
      reversed: 'He has made up his mind, four times over. You could try again tomorrow.',
      spots: [{ at: [-50, 260, -72], r: [27, 28] }, { at: [58, 260, -72], r: [24, 28] }, { at: [-69, 92, -8], r: [20, 52] }, { at: [77, 100, -8], r: [12, 44] }],
    },
    {
      name: 'His robe of grapes',
      upright: 'Every grape was a small, sensible decision, made years ago and kept to.',
      reversed: 'He can’t move without crushing something, so he stays where he is.',
      spots: [{ at: [-15, 88, 58], r: [42, 54] }, { at: [-2, 172, 10], r: [46, 44] }, { at: [6, 218, -14], r: [34, 18] }, { at: [58, 200, 20], r: [18, 24] }, { at: [32, 128, 50], r: [30, 22] }, { at: [56, 104, 20], r: [18, 34] }],
    },
    {
      name: 'The castle',
      upright: 'Thick walls, red roof, all paid for. Given the choice, he sits in the garden.',
      reversed: 'One more tower every year, and fewer people that he’d care to put in it.',
      spots: [{ at: [130, 216, -315], r: [32, 64] }],
    },
    {
      name: 'The vines and the roses',
      upright: 'Planted small, tied up with string, and left to get on with it. That was the trick.',
      reversed: 'First they had the wall, then the chair. He hasn’t noticed how little he moves.',
      spots: [{ at: [-104, 178, -88], r: [34, 54] }, { at: [-112, 100, -60], r: [28, 60] }, { at: [-82, 56, 80], r: [18, 22] }, { at: [97, 90, 30], r: [22, 72] }, { at: [112, 156, -90], r: [36, 18] }],
    },
    {
      name: 'The stone floor',
      upright: 'Laid level, and laid once. The grandchildren can build on this.',
      reversed: 'Green is coming up between the stones. He has had it pulled out twice.',
      spots: [{ at: [0, 30, 152], r: [90, 36] }],
    },
    {
      name: 'The golden sky',
      upright: 'Ripe yellow, the colour of a field on the day before it’s cut.',
      reversed: 'Another fine evening. He’ll look up as soon as he has finished the accounts.',
      spots: [{ at: [0.01, 0.26, -0.97], r: [0.21, 0.11], on: 'sky' }, { at: [0.01, 0.17, -0.98], r: [0.22, 0.12], on: 'sky' }],
    },
  ],
};
export default notes;
