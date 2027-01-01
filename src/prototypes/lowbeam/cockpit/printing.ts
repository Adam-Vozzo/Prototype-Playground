import { CanvasTexture, SRGBColorSpace } from 'three'
import type { Pair } from './geometry'

type Ink = CanvasRenderingContext2D
const width = 1536, height = 1024
const jade = '#92edba', mint = '#b6f8cd', vermilion = '#ff4326', amber = '#ffa34d'
const radians = Math.PI / 180
export const sweep = (fraction: number) => (-132 + fraction * 264) * radians
export const artwork = {
  tach: region(10,10,620,620),
  speed: region(650,10,620,620),
  pressure: region(4,644,372,372),
  stereo: region(404,656,768,212),
  keys: region(404,880,768,120),
  gear: (n: number) => region(1312, 8 + n * 128, 96, 116),
  drum: (n: number, tenth: boolean) => region(tenth ? 1482 : 1428, 26 + n * 72, 44, 72),
  hazard: region(1210, 672, 84, 84),
  beam: region(1210, 784, 84, 84),
  white: region(1198, 654, 0, 0),
  stalk: region(1196, 904, 320, 104),
}

function region(x: number, y: number, w: number, h: number) {
  return (u: number, v: number): Pair => [(x + w * u) / width, 1 - (y + h * (1 - v)) / height]
}

// Condensed, slightly oblique dial numerals. Their outlines stay independent of system fonts.
const numbers = [
  'M2 3 Q2 1 4 1 H7 Q9 1 9 3 V11 Q9 13 7 13 H4 Q2 13 2 11 Z',
  'M3 3 L6 1 V13',
  'M2 4 V3 Q2 1 4 1 H7 Q9 1 9 3 V4 Q9 5.5 7 7 L3 10 Q2 11 2 13 H9',
  'M2 1 H9 L5 6 H7 Q9 6 9 8 V11 Q9 13 7 13 H4 Q2 13 2 11',
  'M8 13 V1 H7 L1 9 H10',
  'M9 1 H2 V6 H7 Q9 6 9 8 V11 Q9 13 7 13 H4 Q2 13 2 11',
  'M8 1 H5 Q2 1 2 5 V11 Q2 13 4 13 H7 Q9 13 9 11 V8 Q9 6 7 6 H5 Q3 6 2 8',
  'M2 1 H9 L4 13',
  'M4 6.7 Q2 6.7 2 4.7 V3 Q2 1 4 1 H7 Q9 1 9 3 V4.7 Q9 6.7 7 6.7 H4 Q2 6.7 2 8.7 V11 Q2 13 4 13 H7 Q9 13 9 11 V8.7 Q9 6.7 7 6.7',
  'M3 13 H6 Q9 13 9 9 V3 Q9 1 7 1 H4 Q2 1 2 3 V6 Q2 8 4 8 H6 Q8 8 9 6',
]

function digits(g: Ink, value: number, x: number, y: number, size: number, ink: string) {
  const text = String(value)
  g.save()
  g.translate(x,y)
  g.scale(size / 14, size / 14)
  g.transform(.9, 0, -.112, 1, .79 - text.length * 5.15, -7)
  g.lineWidth = 2
  g.lineCap = 'square'
  g.lineJoin = 'round'
  g.strokeStyle = ink
  for (const c of text) {
    g.stroke(new Path2D(numbers[Number(c)]))
    g.translate(11.45, 0)
  }
  g.restore()
}

function label(g: Ink, value: string, x: number, y: number, size: number, ink: string, italic = false) {
  g.font = (italic ? 'italic ' : '') + 'bold ' + size + 'px Arial,sans-serif'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillStyle = ink
  g.fillText(value, x,y)
}

function segment(g: Ink, value: number, x: number, y: number, height: number, ink: string) {
  g.save()
  g.translate(x, y)
  g.scale(height / 100,height / 100)
  g.transform(1,0,-.065,1,0,0)
  const pattern = ['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg'][value]
  for (const [id,dx,dy,angle] of [
    ['a',0,-44,0],['b',24,-22,1],['c',24,22,1],['d',0,44,0],
    ['e',-24,22,1],['f',-24,-22,1],['g',0,0,0],
  ] as const) {
    g.save()
    g.translate(dx,dy)
    g.rotate(angle * Math.PI / 2)
    g.fillStyle = pattern.includes(id) ? ink : '#131b18'
    g.fill(new Path2D('M-22 0 L-16 -6 H16 L22 0 L16 6 H-16Z'))
    g.restore()
  }
  g.restore()
}

function dial(g: Ink, cx: number, cy: number, type: 'tach' | 'speed' | 'pressure') {
  g.save()
  g.translate(cx, cy)
  const tach = type === 'tach', aux = type === 'pressure'
  if (aux) g.scale(.6,.6)
  const face = g.createRadialGradient(0, 34, 6, 0, 0, 312)
  face.addColorStop(0, '#121918')
  face.addColorStop(.24, '#0b1112')
  face.addColorStop(.78, aux ? '#160e10' : '#0a1314')
  face.addColorStop(.9, aux ? '#1b100a' : '#0c1815')
  face.addColorStop(1, '#040709')
  g.fillStyle = face
  g.fillRect(-315,-315,630,630)
  const arc = (r: number, a: number, b: number, line: number, color: string) => {
    g.lineWidth = line
    g.strokeStyle = color
    g.beginPath()
    g.arc(0,0,r,sweep(a) - Math.PI / 2,sweep(b) - Math.PI / 2)
    g.stroke()
  }
  const red = tach ? 7.5 / 9 : aux ? .875 : 2
  if (red < 1) {
    arc(275,red,1,47,'#631010')
    arc(300,red,1,7,vermilion)
  }
  arc(298,0,Math.min(1,red),3.4,aux ? '#cd652a' : '#58b593')
  const count = tach ? 90 : aux ? 40 : 72
  const major = tach || aux ? 10 : 8
  for (let i = 0; i <= count; ++i) {
    const f = i / count
    const big = i % major === 0 || i === count
    const mid = i % (major / 2) === 0
    const w = big ? 10 : mid ? 6 : 3.45
    const h = big ? 51 : mid ? 34 : 18
    const light = f >= red ? '#ff4126' : aux ? amber : big ? mint : jade
    g.save()
    g.rotate(sweep(f))
    g.fillStyle = light
    g.fillRect(-w/2,-296,w,h)
    g.restore()
    if (!big) continue
    const r = aux ? 186 : tach ? 199 : 203
    const x = Math.sin(sweep(f)) * r, y = -Math.cos(sweep(f)) * r
    if (aux) label(g,['−0.5','0','0.5','1','1.5'][i / 10],x,y,48,light,true)
    else digits(g, tach ? i / 10 : i * 5, x,y, tach ? 57 : 39, light)
  }
  if (aux) {
    label(g,'BOOST',0,172,46,amber,true)
    label(g,'bar',0,218,32,'#c57734')
  } else if (tach) {
    label(g,'×1000',0,92,33,'#76bf9e',true)
    label(g,'r/min',0,124,26,'#76bf9e',true)
    label(g,'26R',0,208,46,'#497864',true)
  } else {
    label(g,'km/h',0,93,39,'#9ad9ae',true)
    g.fillStyle = '#020604'
    g.fillRect(-115,156,230,58)
    label(g,'km',0,244,20,'#57826e')
  }
  g.restore()
}

function receiver(g: Ink) {
  g.save()
  g.translate(404,656)
  const screen = g.createLinearGradient(0,0,0,212)
  screen.addColorStop(0,'#07100f')
  screen.addColorStop(.38,'#102620')
  screen.addColorStop(1,'#07100e')
  g.fillStyle = screen
  g.fillRect(0,0,768,212)
  label(g,'FM',64,74,50,jade)
  label(g,'ST',65,133,38,amber)
  segment(g,8,185,99,119,jade)
  segment(g,6,282,99,119,jade)
  g.fillStyle = jade
  g.fillRect(336,142,16,17)
  segment(g,4,404,99,119,jade)
  label(g,'MHz',511,130,36,jade)
  label(g,'2',508,65,42,amber)
  for (let i = 0; i < 8; i++) {
    const peak = [3,5,4,6,3,2,4,2][i]
    for (let j = 0; j < 7; ++j) {
      g.fillStyle = j >= peak ? '#122619' : j > 4 ? amber : '#79d59d'
      g.fillRect(587 + i * 19,149 - 17 * j,14,12)
    }
  }
  g.fillStyle = '#478662'
  g.fillRect(32,184,704,3)
  g.restore()
  for (let i = 0; i < 6; ++i) {
    const x = 404 + (i + .5) * 128
    label(g,String(i + 1),x,931,51,'#eca85c')
    g.fillStyle = '#956333'
    g.fillRect(x-30,973,60,5)
  }
  label(g,'OFF    INT    LO',1356,956,38,'#95a49b')
  g.strokeStyle = '#f44725'
  g.lineWidth = 6
  g.lineJoin = 'round'
  g.stroke(new Path2D('M1218 738 L1252 682 L1286 738Z'))
  g.lineWidth = 4
  g.stroke(new Path2D('M1232 731 L1252 699 L1272 731Z'))
  g.strokeStyle = '#a7b7ab'
  g.lineWidth = 6
  g.stroke(new Path2D('M1255 806 C1297 806 1297 846 1255 846Z M1245 808 L1220 818 M1245 821 L1220 831 M1245 834 L1220 844'))
}

export function dialAtlas(extraHeight=0) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height + extraHeight
  const g = canvas.getContext('2d')!
  g.fillStyle = '#020505'
  g.fillRect(0,0,width,height)
  dial(g,320,320,'tach')
  dial(g,960,320,'speed')
  dial(g,190,830,'pressure')
  receiver(g)
  g.fillStyle = '#fff'
  g.fillRect(1190,646,16,16)
  for (let i = 0; i <= 6; i++) segment(g,i,1360,66 + i * 128,99,'#ffab51')
  // Each odometer drum wraps independently. Duplicate zero beyond the ninth position.
  for (let i = 0; i <= 10; ++i) {
    const y = 26 + 72 * i
    g.fillStyle = '#0d1914'
    g.fillRect(1428,y,44,72)
    g.fillStyle = '#ae9d77'
    g.fillRect(1482,y,44,72)
    label(g, String(i%10),1450,y+38,54,'#85b594')
    label(g, String(i%10),1504,y+38,54,'#09170f')
  }
  const map = new CanvasTexture(canvas)
  map.name = 'Aster / silk screen and receiver'
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 4
  return map
}
