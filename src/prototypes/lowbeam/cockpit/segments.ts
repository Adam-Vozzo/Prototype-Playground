import { tau } from './geometry'

// The radio and instrument displays share clipped segment ends and a faint,
// unlit anode. Index 10 is the blank mask for leading zeroes.
export function segment(g:CanvasRenderingContext2D,n:number,x:number,y:number,h:number,color:string,unlit:string) {
  g.save()
  g.translate(x,y)
  g.transform(h*.0086,0,-h*.00078,h*.01,0,0)
  const on=['abcdef','bc','abged','abgcd','fgbc','afgcd','afgecd','abc','abcdefg','abcdfg',''][n]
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
