/**
 * The Fitter's measurements. Kit is modelled against these, so change them only with every kit file open.
 * Metres, +Y up, facing +Z. The hero stands about 1.95 tall: big boots, thin legs, a boxy quilted jacket, a bendy
 * gooseneck and an inspection lamp in a cage where a head would be.
 */
export const FRAME = {
  hipY: 0.74,
  hipX: 0.16,
  thigh: 0.35,
  shin: 0.33,
  /** Jacket: hem to shoulders. */
  body: { y0: 0.66, y1: 1.38, wTop: 0.66, wHem: 0.56, dTop: 0.4, dHem: 0.44 },
  shoulder: { x: 0.38, y: 1.24 },
  upperArm: 0.3,
  foreArm: 0.32,
  neck: { y: 1.38, len: 0.2 },
  /** Glass jar: radius and height. */
  lamp: { r: 0.19, h: 0.34 },
} as const;

/**
 * Where each slot's model hangs, and which way is which:
 *
 * tool   origin in the right fist. The shaft runs along +Y, business end up. Leading edge faces +Z.
 *        Typical length above the fist 0.7–1.3, below it up to 0.25.
 * arm    replaces the left arm from the elbow down. Origin at the elbow, hangs along -Y, the "palm" faces +Z.
 *        The ordinary forearm is 0.32 long and about 0.09 thick; bolt-ons can be up to 0.9 long and 0.5 wide.
 * gun    on a swivel on the left shoulder. Origin at the swivel, barrel along +Z, up to 0.7 long.
 * head   origin at the top centre of the lamp. The glass is a jar of radius 0.19 reaching 0.34 below the origin.
 *        Hats may wrap it, but leave at least the front half of the glass open, or let light through.
 * back   origin on the jacket's back between the shoulder blades (y 1.12 in the body). -Z is away from the body.
 *        The jacket back is 0.62 wide and 0.7 high. Packs may rise 1.2 above and stick out 0.7.
 * legs   either `object` alone (a chassis replacing both legs: origin on the ground between the feet, hips at y 0.74 + lift),
 *        or `object` + `right` (a pair of shin-and-foot pieces: origin at the ankle, 0.1 above the ground, toes +Z).
 * device a charm on the belt, no bigger than 0.24 in any direction; origin at the clip on top. Big things it puts
 *        into the world are built separately in use().
 */
export const SOCKET_NOTE = true;
