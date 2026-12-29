// Metres from the south posts. The hand ropes bow inward and sag at
// midspan. Both the bridge and the ranger's reach sample this same curve.
export function footropeRail(n: number) {
  return {
    width: 0.894 + 0.148 * Math.cos((n * Math.PI) / 9),
    height: 1.277 - 0.244 * Math.sin((n * Math.PI) / 18),
  };
}
