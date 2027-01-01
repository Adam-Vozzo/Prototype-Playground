import { DoubleSide, MeshBasicMaterial, type BufferAttribute, type Group, type Material } from 'three'
import { abs, chrome, gloss, hide, rubber, satin, shadow, vinyl } from './finishes'
import { Parts, signedPow, tau, type Finish, type Point } from './geometry'
import { artwork, dialAtlas, sweep } from './printing'

const luminous: Finish = [0xffffff,0,0,0,1.06]
const dim: Finish = [0xffffff,0,0,0,.61]
const stencil: Finish = [0xffffff,0,0,0,.18]
const indexMark: Finish = [0xf99f53,0,0,0,.46]
const orange: Finish = [0xff3417,0,0,0,2.36]
const stripe: Finish = [0xff7946,0,0,0,1.84]
const heel: Finish = [0xdc2710,0,0,0,1.7]
const black: Finish = [0x060608,0,0,0]
const centre: Point = [0,0,0]
const cluster: Point = [0,-287,-685]
const tilt: Point = [-.36,0,0]
const pod: Point = [-234,-204,-675]
const podTilt: Point = [-.24,.329,.02]

function binnacle(body: Parts) {
  body.at(cluster, tilt, () => {
    const hood = (f: Finish, profile: Point[], shade?: (u: number, v: number) => number) => {
      const end = profile.length - 1
      body.skin(68, end, f, (u, v) => {
        const [w,h,d] = profile[Math.round(v * end)]
        const x = signedPow(Math.cos(u * tau), .66), y = signedPow(Math.sin(u * tau), .65)
        return [w*x, y*h - 9 - 5*x*x, d + Math.max(0,y) * 27 - x*x * 9]
      }, undefined, shade, true)
    }
    hood(vinyl,[[194,56,-160],[206,81,-105],[205,98,-43],[202,105,-4],[196,106,25],
      [193,104,36],[190,99,40],[187,95,39]], (_, v) => .51 + .45 * v)
    hood(rubber,[[188,96,40],[181,93,38],[173,89,32],[169,87,23]])
    hood(shadow,[[169,87,23],[167,86,5],[163,84,-34],[0,0,-34]])
    body.block(shadow, [0,0,-15], [324,164,20], 62)
    body.block(abs,[0,-102,68],[111,66,130],26,12)
  })
  body.block(rubber, [-235,-246,-719], [78,14,84], 6, 2)
  body.rod(abs, [-235,-245,-716], [-246,-211,-710], 16, 10, 12)
  body.at(pod,podTilt,() => {
    body.turn(abs,centre,[[0,-71],[28,-67],[36,-58],[39,-49],[39,0],[38,4],[34,4]],48)
    body.turn(satin,centre,[[39,-11],[40,-10],[40,-7],[39,-6]],48)
  })
}

function well(body: Parts, r: number, small = false) {
  const a = small ? 3 : 5
  body.turn(gloss,centre,[[r+a+1,-10],[r+a+1,6],[r+a,8],[r+1,8],[r,6],[r,-1],[0,-1]],64)
  body.turn(small ? chrome : satin,centre,[[r+a,7],[r+a,8],[r+a-1.5,8.8],[r+a-2,7]],64)
  const size = small ? 5.2 : 8.6
  body.turn(abs,centre,[[size,3.8],[size,7.3],[size-.9,8.5],[size-2.5,9],[0,9.4]],32)
  body.turn(gloss,centre,[[size,7],[size+.2,7.5],[size-.3,8],[size-.8,8]],32)
}

function pointer(root: Group, light: MeshBasicMaterial, anchor: Point, angles: Point, length: number, name: string) {
  const part = new Parts()
  const r = length / 60
  // Opaque counterweight, a translucent-looking hot centre and a tapered luminous tip.
  part.block(black, [0,-9*r,.5], [7*r,19*r,.6], 1.5)
  part.block(heel, [0,-8*r,1], [3.8*r,16*r,.56], .65)
  part.quad(orange, [-2.18*r,0,1],[2.18*r,0,1],[.84*r,length,1],[-.84*r,length,1])
  part.quad(stripe, [-.7*r,0,1.22],[.7*r,0,1.22],[.3*r,length*.94,1.22],[-.3*r,length*.94,1.22])
  const mesh = part.mesh(root,light,name,'pointer')
  mesh.position.set(...anchor).multiplyScalar(.001)
  mesh.rotation.set(...angles,'YXZ')
  mesh.translateZ(.0021)
  return mesh
}

function vent(body: Parts, w: number, h: number) {
  body.block(rubber,centre,[w,h,17],6,2)
  body.block(shadow,[0,0,8.4],[w-6,h-5,3],4,1)
  for (let i = -3; i <= 3; ++i) body.block(abs,[i*w/9,0,10.6],[1.5,h-7,2])
  for (let i = -2; i <= 2; ++i) body.block(abs,[0,i*(h-8)/5,12],[w-9,2,6],1,.57)
  body.block(gloss,[0,0,16],[18,8,6],2,1)
  body.block(satin,[0,1,19],[13,1.3,1])
}

function consoleStack(body: Parts, print: Parts) {
  const position: Point = [-354,-309,-585], rotation: Point = [-.203,.32,0]
  body.at(position,rotation,() => {
    body.block(vinyl,[0,-34,-52],[235,214,104],17,9)
    body.block(rubber,[0,-33,0],[212,193,12],11,4)
    for (const s of [-1,1]) body.at([s*54,38,7], centre, () => vent(body,89,37))
    body.block(shadow,[0,38,11],[17,32,9],2)
    body.block([0x76291e,.44,.72,.14],[0,38,15],[14,27,8],2.8,1.6)
    body.block(gloss,[0,-20,8],[198,64,12],4,1.6)
    body.block(abs,[0,-20,14],[192,59,4],3,1)
    body.block(shadow,[9,-10,16],[128,34,3],3,1.4)
    body.block(gloss,[9,-32,16],[126,13,3],1)
    for (let i = 0; i < 6; i++) body.block(abs,[-41+i*20,-33,19],[19,13,6],1.5,1)
    for (const x of [-75,84]) {
      const r = x < 0 ? 14 : 8
      const p: Point = [x,-11,16]
      body.turn(shadow,p,[[r+4,0],[r+3,2],[0,2]],32)
      body.turn(satin,p,[[r+1,2],[r+1,5],[r,6],[0,6]],32)
      body.turn(abs,p,[[r,4],[r,14],[r-1,15],[r-2,15.5],[0,15.5]],32)
      body.block(chrome,[x,-11+r*.72,32],[1.3,4,1])
      const teeth = x < 0 ? 26 : 16
      for (let i = 0; i < teeth; ++i) {
        const dx = x + r * Math.cos(tau * i / teeth), dy = -11 + r * Math.sin(tau * i / teeth)
        body.rod(rubber,[dx,dy,21],[dx,dy,29],.44,.44,4)
      }
    }
    body.block(shadow,[0,-66,9],[183,16,7],2)
    body.block(abs,[0,-68,13],[168,9,3],1)
  })
  print.at(position,rotation,() => {
    print.quad(dim,[-50,-25,18],[68,-25,18],[68,5,18],[-50,5,18],artwork.stereo)
    for (let i = 0; i < 6; i++) {
      const x = -41+i*20
      print.quad(dim,[x-6,-38,22.2],[x+6,-38,22.2],[x+6,-28,22.2],[x-6,-28,22.2],
        (u,v) => artwork.keys((i + .2 + u*.6) / 6, v))
    }
    print.quad(dim,[-6,32,19.2],[6,32,19.2],[6,44,19.2],[-6,44,19.2],artwork.hazard)
    for (const x of [-75,84]) {
      const r = x < 0 ? 16.8 : 10.4
      print.skin(24,1,indexMark,(u,v) => {
        const a = tau * (u*.7 - .1)
        return [x + Math.cos(a)*(r+v*.83),-11+Math.sin(a)*(r+v*.83),18.4]
      },artwork.white)
    }
  })
  body.at([282,-289,-565],[-.22,-.16,0],() => vent(body,103,53))
  body.at([-670,-309,-615],[-.235,.04,0],() => vent(body,156,47))
  body.at([-732,-423,-627],[-.07,.11,0],() => {
    body.block(shadow,centre,[474,127,32],9,4)
    body.block(hide,[0,-2,9],[465,119,35],9,6)
    body.block(rubber,[0,27,27],[104,34,9],7,3)
    body.block(abs,[0,32,32],[99,18,8],4,2)
    body.turn(satin,[36,32,36],[[5,0],[4,1],[0,1]],16)
    body.block(shadow,[36,32,37],[5,1,1])
  })
}

function switches(body: Parts, print: Parts) {
  for (const side of [-1,1]) {
    const pin: Point = [side*173,-311,-562]
    const angles: Point = [-.29,-side*.09,side*.11]
    body.rod(rubber,[side*37,-355,-573],[side*142,-314,-562],10,7,10)
    body.at(pin,angles,() => {
      body.block(abs,centre,[78,22,24],8,6)
      body.block(rubber,[side*26,0,0],[3,23,25],1)
      body.block(gloss,[side*17,0,1],[2,23,26],.8)
      body.block(abs,[side*36,0,0],[13,24,25],5,3)
    })
    print.at(pin,angles,() => {
      const x = -side * 9
      const w = side === 1 ? 9 : 24
      print.quad(stencil,[x-w,-7,12.3],[x+w,-7,12.3],[x+w,7,12.3],[x-w,7,12.3],
        side === 1 ? artwork.beam : artwork.stalk)
    })
  }
}

function instrumentGlass(root: Group, glass: Material) {
  const cover = new Parts()
  const crystal = (x: number, r: number) => {
    const radial = (u: number, v: number): [number, number] =>
      [v * Math.cos(u * tau), v * Math.sin(u * tau)]
    cover.skin(48,3,gloss,(u,v) => {
      const [a,b] = radial(u,v)
      return [x + r * a,r * b,8.1 + r * .073 * (1 - v*v)]
    }, (u,v) => {
      const [a,b] = radial(u,v)
      return [.5 + .5 * a,.5 + .5 * b]
    })
  }
  cover.at(cluster,tilt,() => {
    crystal(-71,64.4)
    crystal(71,64.4)
  })
  cover.at(pod,podTilt,() => crystal(0,34.4))
  cover.mesh(root,glass,'Instrument cover glass','glass')
}

export function instruments(root: Group, body: Parts, glass: Material) {
  const map = dialAtlas()
  const ink = new MeshBasicMaterial({ vertexColors:true, map, side:DoubleSide, fog:false })
  const light = new MeshBasicMaterial({ vertexColors:true, side:DoubleSide, fog:false })
  const print = new Parts()
  binnacle(body)
  consoleStack(body,print)
  switches(body, print)
  instrumentGlass(root, glass)
  let gearBase = 0
  const drums: number[] = []
  body.at(cluster,tilt,() => {
    for (const x of [-71,71]) body.at([x,0,0],centre,() => well(body,64))
    body.block(abs,[0,49,-1],[30,35,14],4,1.6)
    body.block(shadow,[0,49,6],[25,30,3],3,1)
  })
  body.at(pod,podTilt,() => well(body,34,true))
  print.at(cluster,tilt,() => {
    print.disc(luminous,[-71,0,0],64,artwork.tach,72)
    print.disc(luminous,[71,0,0],64,artwork.speed,72)
    gearBase = print.quad(luminous,[-10,37,7.8],[10,37,7.8],[10,61,7.8],[-10,61,7.8],artwork.gear(1))
    for (let i = 0; i < 6; ++i) {
      const x = 71 + (2.5-i)*7.3
      drums.push(print.quad(luminous,[x-3.34,-43,.4],[x+3.34,-43,.4],
        [x+3.34,-33,.4],[x-3.34,-33,.4],artwork.drum(0,i===0)))
    }
  })
  print.at(pod,podTilt,() => print.disc(luminous,centre,34,artwork.pressure))
  const faces = print.mesh(root,ink,'Backlit dials and head unit','ink')
  const uv = faces.geometry.getAttribute('uv') as BufferAttribute
  const tach = pointer(root,light,[-71,cluster[1],cluster[2]],tilt,60,'Tachometer')
  const speed = pointer(root,light,[71,cluster[1],cluster[2]],tilt,60,'Speedometer')
  const boost = pointer(root,light,pod,podTilt,32,'Manifold pressure')
  let previous = 1
  let reading = 128637, last = -1
  function setFace(start: number, region: (u: number,v: number) => [number,number]) {
    for (let i = 0; i < 4; ++i) uv.setXY(start+i,...region(i % 2, i >> 1))
  }
  return {
    update(rpm: number, kmh: number, pressure: number, gear: number, metres: number) {
      tach.rotation.z = -sweep(rpm / 9000)
      speed.rotation.z = -sweep(kmh / 360)
      boost.rotation.z = podTilt[2] - sweep((pressure + .5) / 2)
      reading = (reading + metres / 100) % 1e6
      const whole = Math.floor(reading)
      const roll = Math.max(0, (reading - whole - .86) / .14)
      if (last === whole + roll && previous === gear) return
      previous = gear
      last = whole + roll
      setFace(gearBase,artwork.gear(gear))
      for (let i = 0; i < 6; ++i) {
        const place = 10**i, digit = Math.floor(whole / place) % 10
        const offset = whole % place === place - 1 ? roll : 0
        setFace(drums[i],artwork.drum(digit + offset,i===0))
      }
      // Seven consecutive quads. Bound the upload even if the car is off camera.
      uv.clearUpdateRanges()
      uv.addUpdateRange(gearBase * 2, 7 * 4 * 2)
      uv.needsUpdate = true
    },
    dispose() {
      ink.dispose()
      light.dispose()
      map.dispose()
    },
  }
}

