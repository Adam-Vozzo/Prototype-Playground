import * as T from 'three';
import {Press} from '../../on-foot/tin.ts';

// Millimetres, with +Z pointing along the paper from the filter to the ash.
// The right glove in tin.ts wraps around a 67 mm can. On the left, the two
// finger pads meet an 8 mm filter at x = ±4, with the knuckles behind them.
// The hand and roll share a draw. Only the white paper and ash move.
type Section=[x:number,y:number,z:number,wide:number,deep:number];
const tau=2*Math.PI;
export const coal=60,travel=42;
export function grip(){
  const hand=new Press();
  // Sections turn with each joint. Rounded squares give the fingers flatter
  // contact faces and let the leather gather where the joints flex.
  function shape(rows:Section[],colour:number,part=0){
    const xyz:number[]=[],uv:number[]=[],index:number[]=[];
    const count=part===1?36:20;
    const tangent=new T.Vector3(),across=new T.Vector3(),out=new T.Vector3();
    const round=(n:number)=>Math.sign(n)*Math.pow(Math.abs(n),.78);
    for(let j=0;j<rows.length;j++){
      const [x,y,z,w,d]=rows[j],a=rows[j-1]??rows[j],b=rows[j+1]??rows[j];
      tangent.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();
      across.set(1,0,0).addScaledVector(tangent,-tangent.x).normalize();
      out.crossVectors(across,tangent);
      for(let i=0;i<count;i++){
        const t=tau*i/count,u=round(Math.cos(t))*w,v=round(Math.sin(t))*d;
        xyz.push(x+u*across.x+v*out.x,y+u*across.y+v*out.y,z+u*across.z+v*out.z);
        uv.push(i/count,j);
        if(j){
          const l=j*count+i,r=j*count+(i+1)%count;
          index.push(l-count,l,r-count,r-count,l,r);
        }
      }
    }
    const end=(rows.length-1)*count;
    for(let i=1;i<count-1;i++)index.push(0,i,i+1,end,end+i+1,end+i);
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(index);g.computeVertexNormals();hand.add(g,part,colour);
  }
  // Palm, staggered knuckles and the fold just short of each padded tip.
  shape([[-12,-148,4,33,22],[-12,-124,0,36,24],[-11,-98,-2,43,24],
    [-12,-74,-3,46,19],[-10,-59,-4,44,16],[-7,-48,-5,32,12],[-5,-40,-6,14,5]],0x333336);
  function finger(s:number){
    const x=s*14;
    const len=s<0?4:0;
    shape([[x*.8,-67,-4,12.6,14],[x*.82,-54,0,12,14],[x*.9,-46,4,11.6,12],
      [x*.943,-29,5,10.6,11],[x,-24,5,10,10.4],[x,-21,5,11.3,11.65],
      [x,-17,5,11,11.6],[x,-11,3,10.4,10.7],[x,-5,1,10.2,10.4],
      [x,0,0,10.1,10],[x,6,-2,10.2,10.6],[x,10,-4,9.4,9.2],
      [x,12+len,-6-len,10,10],[x,18+len,-13-len,9.3,9.6],
      [x,21+len,-18-len,7.7,8],[x,23+len,-21-len,4.8,4.8],
      [x,24+len,-22-len,1,1]],0x454447);
  }
  finger(1);finger(-1);
  for(const small of [0,1]){
    const x=-33-16*small,y=-27-13*small,r=10-small;
    shape([[x*.81,-85,-4,6,7],[x*.91,-70,-1,11,13],[x,-56-9*small,0,11,13],
      [x-2,y-9,-8,r,11],
      [x-1,y-4,-11,r*.92,10],[x,y,-15,r,11],[x+1,y+2,-21,r,10],
      [x+4,y,-30,r*.92,9],[x+6,y-7,-36,r*.86,8],[x+8,y-13,-37,7,7],
      [x+9,y-16,-37,3,3]],0x39393d);
  }
  // The soft reinforcement follows the crown of the hand into the cuff.
  shape([[-12,-113,20,22,3],[-12,-102,18,32,6],[-12,-87,15,35,7],
    [-11,-78,13,35,7],[-10,-71,11,32,6],[-9,-66,9,28,4]],0x24272c);
  shape([[7,-112,-11,21,15],[21,-91,-15,21,16],[32,-74,-21,17,15],
    [38,-64,-27,14,14],[40,-56,-31,13,13],[39,-49,-37,14,13],
    [32,-40,-43,13,12],[24,-34,-48,11,10],[19,-32,-49,7,7],[17,-32,-49,3,3]],0x3a3737);
  shape([[-13,-295,25,60,52],[-12,-186,10,55,48],[-12,-159,6,58,50],
    [-12,-154,6,58,50],[-12,-148,5,50,46],[-12,-139,4,46,39],[-12,-111,0,42,34]],0x30383f,1);
  for(const [y,h,c,r] of [[-131,12,0x756f61,47],[-128,3,0xcbb67d,47.6],[-147,8,0x212526,53]]){
    shape([[-12,y-h*.5,4,r, r-6],[-12,y+h*.5,3,r-.5,r-6.5]],c,1);
  }
  // Slightly uneven shell around the burnt end, in the same coordinates
  // as the visible paper. Vertex displacement uses Z as the burn weight.
  const roll=new T.LatheGeometry([[-16,0],[-16,3.7],[-15.6,4],[9.5,4],[10,3.92],
    [coal-1,3.92],[coal,3.63],[coal+1,3.75],[coal+3,4.04],[coal+6.7,3.78],
    [coal+8,3.38],[coal+8.6,1.9],[coal+8,0]].map(([z,r])=>new T.Vector2(r,z)),32);
  roll.rotateX(Math.PI/2);
  const points=roll.getAttribute('position');
  for(let i=0;i<points.count;i++){
    const x=points.getX(i),y=points.getY(i),z=points.getZ(i);
    if(z<coal)continue;
    const wave=Math.sin(3*x+2*y+.49*z)+.5*Math.cos(3*y-2*x);
    const k=1+.058*wave;
    points.setXYZ(i,x*k,y*k,z+.54*wave);
  }
  roll.computeVertexNormals();
  hand.add(roll,2,0xffffff);
  return hand.finish();
}
