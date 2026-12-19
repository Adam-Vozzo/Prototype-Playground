import * as T from 'three';

// One level stance in all three views. Only the upper-body presentation
// varies between the two paintings and the neutral wireframe.
type Rotation = [number, number, number];
const rest: Rotation = [0, 0, 0];
const stances: { twist: number; left: Rotation; right: Rotation }[] = [
  { twist: 0.225, left: [0.043, 0.052, 0.066], right: [0.19, -0.072, 0.024] },
  { twist: -0.181, left: [0.018, 0.012, 0.04], right: [0.166, -0.055, 0.016] },
  { twist: 0, left: rest, right: rest },
];

export function bindVesperStance(group: T.Group) {
  const suit = group.getObjectByName('Field_suit')!;
  const left = group.getObjectByName('Left_shoulder')!;
  const right = group.getObjectByName('Right_shoulder')!;
  const head = group.getObjectByName('Gaze')!;
  return (index: number) => {
    const stance = stances[index];
    suit.rotation.y = stance.twist;
    left.rotation.set(...stance.left);
    right.rotation.set(...stance.right);
    // The caller sets Gaze for the panel. Cancel the static body turn
    // without undoing the animated motion of the neck and spine.
    head.rotateOnWorldAxis(T.Object3D.DEFAULT_UP, -stance.twist);
  };
}
