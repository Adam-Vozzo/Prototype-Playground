import type { Block } from '../../harbour/geometry.ts'
import { dye, HOTEL, SEA, type RGB, type V } from '../../harbour/surfaces.ts'
import { arc, sodium, type Lamps } from '../../harbour/water.ts'

const hull:RGB=[.011,.029,.041],deck:RGB=[.042,.058,.063],red:RGB=[.207,.039,.011]
const enamel:RGB=[.137,.178,.183]

// A gas carrier at anchor outside the fairway. The raised forecastle,
// tank covers and high wheelhouse read separately from the upper deck.
export function carrier(b:Block,lights:Lamps) {
  const y=SEA+11.5
  const stations=[[-103,13.4,0],[-94,17,0],[-71,18,0],[63,18,0],[81,16.3,.43],[99,9.1,2.49],[114,.3,4.1]]
  const point=([x,w,h]:number[],side:number,k:number):V=>
    [x-(1-k)*Math.max(0,x-80)*.39,SEA-1.5+(13+h)*k,w*side*(.91+.09*k)]
  for (let i=1;i<stations.length;i++) {
    const a=stations[i-1],c=stations[i]
    b.face(point(a,1,1),point(c,1,1),point(c,-1,1),point(a,-1,1),deck)
    for(const s of [-1,1]) {
      const l=s>0?a:c,r=s>0?c:a
      for (const [u,v,k] of [[0,.27,0],[.27,.91,1],[.91,1,2]]) {
        b.face(point(l,s,u),point(r,s,u),point(r,s,v),point(l,s,v),[red,hull,deck][k],undefined,.67)
      }
    }
  }
  b.face([-103,SEA-2,-13.4],[-103,SEA-2,13.4],[-103,y,13.4],[-103,y,-13.4],hull)
  for (let i=0;i<4;i++) {
    const x=-48+i*35
    b.cylinder(x,y,0,15.5,7.4,deck,16)
    for(let j=0;j<5;j++) {
      const a=j*Math.PI*.1,c=a+Math.PI*.1
      b.cylinder(x,y+7.4+15*Math.sin(a),0,15*Math.cos(a),
        15*(Math.sin(c)-Math.sin(a)),dye(enamel,.67+.12*j),16,15*Math.cos(c))
    }
    b.cylinder(x,y+7.27,0,15.64,.71,red,16)
    b.cylinder(x,y+22.17,0,1.79,1.94,deck,8)
    for(const s of [-1,1]) {
      b.box(x,y,s*16.84,.31,10.4,.32,deck)
      b.box(x,y+9.82,s*16.84,2.14,.72,.72,dye(sodium,1.6))
      lights.lamp([x,y+10.03,s*16.76],sodium,3.71,5.7,true)
    }
  }
  b.box(-84,y,0,22,21,25,enamel,{style:HOTEL,rows:6,cols:6,u:5,v:4,gain:1.05})
  b.box(-84,y+21,0,23.3,1.47,34,hull,undefined,true)
  b.box(-84,y+22.4,0,21,3.52,33,dye(arc,.14),{style:HOTEL,rows:1,cols:7,u:1,v:14,gain:1.27})
  b.box(-84,y+25.91,0,23,.89,34.2,enamel)
  b.box(-86,y+26.78,0,.86,13.72,.86,enamel)
  b.box(-86,y+34.21,0,.58,.77,12.45,enamel)
  b.box(-99,y,0,7.3,27.3,12.6,red)
  b.box(-99,y+27.3,0,7.4,3.51,12.7,hull)
  b.box(96,y+1.99,0,.62,16.31,.59,enamel)
  lights.lamp([-86,y+41.13,0],arc,5.39,6.72,true)
  lights.lamp([96,y+18.41,0],arc,4.73,6.73,true)
  for (const s of [-1,1]) {
    b.box(-8,y+2.27,s*16,151,.77,.71,deck)
    lights.lamp([-84,y+22.84,s*16.83],s<0?[1,.047,.011]:[.034,1,.52],3.56,5.1,true)
  }
}
