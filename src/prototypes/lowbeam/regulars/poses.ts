// Radians in shoulder space. The palm can stay vertical as the elbow bends.
// Each row describes the upper arm, forearm and hand, in that order.
type Angles=[spread:number,forward:number,roll:number];
type Pose=[Angles,Angles,Angles];
type Performance={rest:Pose;greet:Pose;offer:Pose;respect:Pose};

const wave:Pose=[[.48,.56,0],[.10,2.71,.83],[.05,3.02,1.51]];
const shake:Pose=[[.23,.56,0],[-.33,1.53,.015],[-.21,1.68,.05]];
const thumb:Pose=[[.29,.57,0],[-.45,2.28,.015],[-.29,1.65,.04]];

export const poses:Performance[]=[
 { // Mako leaves the right arm free of the hip loop.
  rest:[[.297,-.031,0],[.061,.456,.03],[.134,.267,.154]],
  greet:[[.48,.62,0],wave[1],wave[2]],
  offer:[[.23,.74,0],shake[1],shake[2]],
  respect:thumb
 },
 { // Tetsu offers the knuckles a little further out.
  rest:[[.38,-.16,0],[-.105,.47,.06],[-.06,.25,.14]],
  greet:[[.39,.64,0],[.10,2.34,.83],[.05,3.02,1.51]],
  offer:[[.32,.56,0],[-.394,1.53,.015],[-.21,1.68,.05]],
  respect:thumb
 },
 { // Kei angles the V sign inwards, then raises a fist.
  rest:[[.394,-.18,0],[-.02,.44,.06],[-.06,.25,.14]],
  greet:[[.66,.56,0],[-.13,2.71,.83],[-.15,3.02,1.51]],
  offer:shake,
  respect:[[.53,.79,0],[-.21,2.67,.015],[-.15,2.58,.04]]
 },
 { // Yuri signs off with a second turn of the palm.
  rest:[[.47,-.24,0],[-.191,.64,.06],[-.2,.32,.14]],
  greet:[[.57,.56,0],wave[1],wave[2]],
  offer:shake,
  respect:[thumb[0],[-.45,2.28,.74],[-.29,2.52,1.47]]
 },
 { // Rei uncrosses both hands before the short wave.
  rest:[[.26,.34,0],[-.79,.775,.46],[-1.29,.32,1.16]],
  greet:[[.4,.56,0],[.1,2.51,.83],[.05,2.78,1.51]],
  offer:[[.23,.42,0],shake[1],shake[2]],
  respect:thumb
 }
];
