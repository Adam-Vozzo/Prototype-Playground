import type { Block, Skin } from './geometry'

export const SIGNS = 6
export const SHIOJI = 0, HAMAKAZE = 1, HOTEL_SIGN = 2, MARKET = 3, MILL = 4, SLIP = 5

// The port operators painted on the traffic also occupy buildings here.
// One extra layer in the frontage atlas. Drawing it once keeps the signs
// mip-filtered and in the same batch as their steel backing and supports.
export function lettering(pixels: Uint8Array, width: number, height: number) {
  if (typeof document === 'undefined') return
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d',{willReadFrequently:true})
  if (!ctx) return
  const panels = [
    ['汐 路 運 輸','S H I O J I    F R E I G H T','#58b1a9'],
    ['浜 風 便','H A M A K A Z E    E X P R E S S','#dc7835'],
    ['汐凪ホテル','S H I O N A G I    H O T E L','#f0a057'],
    ['北 港 市 場','N O R T H    Q U A Y','#66a7c8'],
    ['港 南 製 鉄','M I N A T O    S T E E L','#e99056'],
    ['第 三 船 台','S L I P    N º   0 3','#efbb71'],
  ]
  ctx.scale(1,-1)
  ctx.textAlign='center'
  for (let i=0; i<panels.length; i++) {
    const [top,bottom,colour]=panels[i]
    ctx.save()
    ctx.translate(0,-(i+1)*96)
    ctx.fillStyle='#010102'
    ctx.fillRect(0,0,width,96)
    ctx.fillStyle=colour
    ctx.fillRect(12,12,6,71)
    ctx.fillRect(width-18,12,6,71)
    ctx.shadowColor=colour
    ctx.shadowBlur=6
    ctx.font='bold 46px sans-serif'
    ctx.fillStyle=i===SLIP?'#fdf2c3':colour
    ctx.fillText(top,width/2,54,width-58)
    ctx.font='bold 16px Arial, sans-serif'
    ctx.fillStyle='#c1ccc9'
    ctx.fillText(bottom,width/2,79,width-75)
    ctx.restore()
  }
  pixels.set(ctx.getImageData(0,0,width,height).data,width*height*4*SIGNS)
}

// (u,v) is the signed half-width of a sign in the horizontal plane.
export function sign(b: Block, x: number, y: number, z: number, u: number, v: number,
                     h: number, id: number, gain: number) {
  const skin: Skin={style:SIGNS,u:.25,v:id*6+.25,cols:23.5,rows:5.5,gain}
  b.face([x-u,y,z-v],[x+u,y,z+v],[x+u,y+h,z+v],[x-u,y+h,z-v],[.004,.008,.009],skin)
}
