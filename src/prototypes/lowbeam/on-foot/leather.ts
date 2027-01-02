import * as T from 'three';
import type {Press} from './tin.ts';

// Millimetres. Cut through each joint perpendicular to the finger. The
// broad face stays on the pad even where the last phalanx rolls under.
// The grip is rigid relative to its prop and only built once.
export type Section=[x:number,y:number,z:number,wide:number,deep:number];
type Axis=[number,number,number];
export const charcoal=0x35373a,hide=0x454548,suede=0x292b2f;
const tau=2*Math.PI;
export function leather(hand:Press,mm:number,palm:number,cloth:number){
  function shape(rows:Section[],colour:number,axis:Axis,part=palm,count=16){
    const xyz:number[]=[],uv:number[]=[],index:number[]=[];
    const along=new T.Vector3(),across=new T.Vector3(),out=new T.Vector3();
    const round=(n:number)=>Math.sign(n)*Math.pow(Math.abs(n),.83);
    for(let j=0;j<rows.length;j++){
      const [x,y,z,w,d]=rows[j],a=rows[j-1]??rows[j],b=rows[j+1]??rows[j];
      along.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();
      across.fromArray(axis);
      across.addScaledVector(along,-along.dot(across)).normalize();
      out.crossVectors(across,along);
      for(let i=0;i<count;i++){
        const angle=tau*i/count,u=round(Math.cos(angle))*w,v=round(Math.sin(angle))*d;
        xyz.push((x+u*across.x+v*out.x)*mm,(y+u*across.y+v*out.y)*mm,(z+u*across.z+v*out.z)*mm);
        uv.push(i/count,j/(rows.length-1));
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

  // The two hands share the short ribbed cuff and its turned canvas hem.
  function cuff(wrist:Axis,elbow:Axis,axis:Axis){
    const row=(n:number,w:number,d:number):Section=>[
      wrist[0]+n*elbow[0],wrist[1]+n*elbow[1],wrist[2]+n*elbow[2],w,d
    ];
    shape([row(-5,33,23),row(-3,37,27),row(1,38,28),row(14,37,28),row(24,39,30),row(39,42,32)],suede,axis,cloth,28);
    shape([row(2,38,28),row(3,39,29),row(10,38.5,28.5),row(11,37.5,28)],0x706755,axis,cloth,28);
    shape([row(4,39.3,29.4),row(5.6,39.2,29.3)],0xcfaf75,axis,cloth,28);
    shape([row(19,37,28),row(21,43,34),row(25,46,36),row(32,44,34),row(42,49,40),
      row(58,51,43),row(64,50,42),row(71,53,44),row(125,54,48),row(213,58,52)],0x30383f,axis,cloth,28);
    shape([row(25,46.3,36.3),row(29,45.1,35.1)],0x1f2228,axis,cloth,28);
    shape([row(48,50.2,41.8),row(52,50.6,42.3)],0xaab8a7,axis,cloth,28);
    shape([row(55,51,43),row(57,51.3,43.3)],0xba732e,axis,cloth,28);
  }
  return {shape,cuff};
}
