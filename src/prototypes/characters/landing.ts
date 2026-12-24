// Common anchors in GLB units for the library and the portable harbour viewer.
export const quayNames = ['Vey', 'Marrow', 'Rook', 'Sable', 'Wick', 'Brine', 'Mirren'] as const;
export type Resident = (typeof quayNames)[number];
type Point = [number, number, number];

function framing(
  y: number,
  span: number,
  width: number,
  portrait: Point,
  portraitSpan: number,
  neutralWidth: number,
  background: number,
  paper: number,
  neutralFace = portrait,
  x = 0,
  restX = x,
) {
  const center: Point = [x, y, 0];
  return {
    center,
    span,
    width,
    portrait,
    portraitSpan,
    neutral: { center: [restX, y, 0] as Point, portrait: neutralFace, width: neutralWidth, span },
    background,
    paper,
    ink: 0x211e1b,
  };
}

export const quayFrames = {
  Vey: framing(3.22, 7.02, 3.4, [0, 5.24, 0], 2.7, 6, 0x272b2a, 0xeadad2),
  Marrow: framing(3.36, 7.35, 7.38, [0, 5.27, 1.08], 3.34, 11.45, 0x233032, 0xe6d8bb, undefined, -0.18, -0.33),
  Rook: framing(3.8, 8.35, 6.15, [0, 6.21, 0.24], 3.36, 9.3, 0x343642, 0xf0e4cf),
  Sable: framing(3.47, 7.48, 3.6, [0.05, 5.76, 0], 2.86, 6.48, 0x342932, 0xead7d1, [0, 5.76, 0]),
  Wick: framing(4.01, 8.82, 5.8, [0, 6.93, 0.5], 3.1, 11, 0x23383e, 0xe9ddce),
  Brine: framing(2.49, 5.48, 5.6, [0, 3.6, 0.36], 3.23, 7.3, 0x342f28, 0xffe6bb),
  Mirren: framing(4.2, 9.28, 6.3, [0, 5.72, 0.13], 2.99, 10.3, 0x314a48, 0xf6ddd1),
} satisfies Record<Resident, ReturnType<typeof framing>>;

// Allow for the full arc of extended arms, weapons and steps. Keep one
// fixed scale across a sequence, so the background holds still at cuts.
export const stageSize = {
  Vey: { width: 5.6, height: 7.36, y: 3.24, portrait: 1.1 },
  Marrow: { width: 9.2, height: 7.65, y: 3.39, portrait: 1.27 },
  Rook: { width: 11.1, height: 9.38, y: 4.12, portrait: 1.21 },
  Wick: { width: 6.78, height: 9.14, y: 4.06, portrait: 1.3 },
  Mirren: { width: 7.33, height: 9.65, y: 4.29, portrait: 1.33 },
  Brine: { width: 5.43, height: 5.66, y: 2.49, portrait: 1.21 },
  Sable: { width: 6.3, height: 7.67, y: 3.49, portrait: 1.34 },
};
