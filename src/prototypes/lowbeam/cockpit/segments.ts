import { tau } from './geometry'

// Custom phosphor mask. A seven-segment r loses its leg at driving size.
// Use the same bevels, pitch and slight rake as the lit numerals.
export function reverseGlyph(g:CanvasRenderingContext2D,x:number,y:number,h:number,color:string) {
  g.save()
  g.translate(x,y)
  g.scale(h/100,h/100)
  g.transform(1,0,-.052,1,0,0)
  g.fillStyle=color
  g.fill(new Path2D('M-29 47V-47L-26-50H15L29-36V-6L16 7H9L31 47L29 50H16L-7 8H-15V47L-18 50H-26Z '+
    'M-15-36H10L15-31V-11L10-6H-15Z'),'evenodd')
  g.restore()
}

// The radio and instrument displays share clipped segment ends and a faint,
// unlit anode. Index 10 blanks leading zeroes, 11 is a muted radio dash.
export function segment(g:CanvasRenderingContext2D,n:number,x:number,y:number,h:number,color:string,unlit:string) {
  g.save()
  g.translate(x,y)
  g.transform(h*.0086,0,-h*.00078,h*.01,0,0)
  const on=['abcdef','bc','abged','abgcd','fgbc','afgcd','afgecd','abc','abcdefg','abcdfg','','g'][n]
  const stroke = new Path2D('M-21.3 0L-15.8-5.5H15.8L21.3 0L15.8 5.5H-15.8Z')
  for (const [c,a,b,rot] of [
    ['a',0,-44,0],['b',22.5,-22,1],['c',22.5,22,1],['d',0,44,0],
    ['e',-22.5,22,1],['f',-22.5,-22,1],['g',0,0,0],
  ] as const) {
    g.save()
    g.translate(a,b)
    g.rotate(rot*tau/4)
    g.fillStyle=on.includes(c)?color:unlit
    g.fill(stroke)
    g.restore()
  }
  g.restore()
}
