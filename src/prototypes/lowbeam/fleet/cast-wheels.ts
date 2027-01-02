import { coat, side, sides, surface, unit, type Finish, type Panels, type Point, type Rect } from './mesh';
import { pressing, type Die } from './press';
import type { Shape } from './dimensions';

const cast=(colour:number,sheen:number):Finish=>[colour,surface.alloy,sheen];
const silver=cast(0xbfc3c4,.91), machined=cast(0xd6d6cc,1.22), shadow=cast(0x4b5157,.31);
const steel=cast(0x999f9f,.52), lug=cast(0x979697,1.03);
const disc:Finish=[0x64645e,surface.metal,.36];
const swept:Finish=[0x7d7e79,surface.metal,.54];
const bead:Finish=[0x2b2c2c,surface.plain,.061];
const valve:Finish=[0x191b1e,surface.alloy,.04];

type Profile=[x:number,scale:number,finish:Finish,angle:number][];

// Only non-axisymmetric metal spins. Its hub travels through the existing
// UV pair, keeping the discs, calipers and contact patch stationary at speed.
export function castWheels(m:Panels,s:Shape) {
  const {radius:r,kind}=s;
  const truck=kind===5, steelie=kind===2||kind>=4;
  const tread=truck?.255:kind===4?.215:.198;
  const lip=steelie?.635:kind===3?.689:.672;
  const count=32;
  for(const z of s.axles)for(const k of sides){
    const tandem=truck&&z>0;
    const out=(tandem?1.164:s.w)-.023;
    const inside=out-tread;
    const hub:Rect=[r,z,r,z];
    function point(x:number,scale:number,a:number):Point {
      return [k*x,r+r*scale*Math.cos(a),z+r*scale*Math.sin(a)];
    }
    const norm=(t:number,a:number):Point=>[k*Math.sin(t),Math.cos(t)*Math.cos(a),Math.cos(t)*Math.sin(a)];
    function turn(profile:Profile,n=count) {
      for(let i=0;i<n;i++){
        const a=2*Math.PI*i/n,b=2*Math.PI*(i+1)/n;
        for(let j=1;j<profile.length;j++){
          const [x0,r0,f,t0]=profile[j-1],[x1,r1,,t1]=profile[j];
          const normals=[norm(t0,a),norm(t0,b),norm(t1,b),norm(t1,a)];
          m.patch(point(x0,r0,a),point(x0,r0,b),point(x1,r1,b),point(x1,r1,a),
            f,norm((t0+t1)*.5,a),hub,normals);
        }
      }
    }
    // Two circumferential rain grooves, a rolled shoulder, mould line and
    // seated bead. The rim turns back through the visible depth of the barrel.
    turn([
      [inside,0,coat.tread,-1.57],[inside,.84,coat.tread,-1.54],
      [inside+.012,.955,coat.tread,-.67],[inside+.036,1,coat.rubber,-.04],
      [out-.128,1,coat.void,0],[out-.121,.99,coat.rubber,0],
      [out-.079,.999,coat.void,0],[out-.072,.99,coat.rubber,0],
      [out-.037,1,coat.rubber,.12],[out-.020,.98,coat.rubber,.65],
      [out-.007,.933,bead,1.16],[out-.005,.907,coat.rubber,1.37],
      [out,.825,coat.rubber,1.57],[out-.004,lip+.064,bead,1.68],
      [out-.003,lip+.050,coat.tread,1.57],[out-.009,lip,coat.rim,1.73],
      [out-.004,lip-.012,coat.bright,1.23],[out-.005,lip-.034,coat.satin,1.94],
      [out-.013,lip-.050,coat.gunmetal,2.74],[out-.107,lip-.076,coat.tread,3.10],
      [out-.115,0,coat.tread,1.57],
    ]);
    if(tandem){
      const x=inside-.021;
      turn([[x-tread,0,coat.tread,-1.57],[x-tread,.936,coat.rubber,-1.44],
        [x-tread+.025,1,coat.tread,0],[x-.024,1,coat.rubber,0],
        [x,.934,coat.rubber,1.36],[x,0,coat.tread,1.57]],24);
    }
    // Rotor envelope and the stationary caliper behind the openings.
    if(!steelie) {
      turn([[out-.083,.464,coat.iron,.12],[out-.067,.464,coat.gunmetal,1.48],
        [out-.066,.448,swept,1.57],[out-.066,.343,disc,1.57],
        [out-.066,.319,coat.gunmetal,1.57],[out-.055,.26,coat.iron,1.22],
        [out-.055,0,coat.iron,1.57]],24);
      const caliper:Die=(u,v,d)=>{
        const swing=(v-.5)*.15;
        const dz=r*.414+(u-.5)*.064-.015*(swing/.075)**2;
        return [k*(out-.084+d),r+swing,z+(z<0?1:-1)*dz];
      };
      pressing(m,caliper,side(k),.064,.15,.024,[
        [0,0,coat.gunmetal],[.004,.031,coat.iron],[.011,.037,coat.gunmetal],
      ],1,3);
    }
    const dish=steelie?.315:.228;
    const hubX=out-(tandem?.061:steelie?.027:.014);
    const metal=steelie?steel:silver;
    turn([[out-.073,dish,shadow,.12],[hubX-.008,dish,metal,.68],
      [hubX,dish-.029,metal,1.47],[hubX,.123,shadow,1.57],
      [hubX-.002,.112,machined,1.12],[hubX+.004,.096,shadow,1.29],
      [hubX+.005,.086,steel,1.57],[hubX+.008,0,steel,1.57]],20);
    if(!steelie)for(const direction of sides) {
      const stamp=(u:number,v:number):Point=>[k*(hubX+.009),r+v*r,z+direction*u*r];
      m.patch(stamp(0,.042),stamp(.072,.016),stamp(.029,-.034),stamp(0,-.047),machined,side(k),hub);
      m.patch([k*(hubX+.0095),r+.006,z+direction*.001],
        [k*(hubX+.0095),r+.002,z+direction*.014],[k*(hubX+.0095),r-.005,z+direction*.006],
        [k*(hubX+.0095),r-.007,z+direction*.001],shadow,side(k),hub);
    }

    // A forged blade flares into the lip, with a rolled shoulder to each
    // side. The delivery vehicles have deeper pressed steel centres.
    const blades=[5,9,10,7,10,10][kind];
    for(let i=0;i<blades;i++){
      const a=i*2*Math.PI/blades;
      const cs=Math.cos(a),sn=Math.sin(a);
      const radial=(dist:number,across:number,x:number):Point=>
        [k*x,r+r*(dist*cs-across*sn),z+r*(dist*sn+across*cs)];
      const half=kind===0?.096:kind===1?.048:kind===3?.069:.089;
      const blade=[
        [dish-.04,half*1.07,hubX-.002],
        [steelie?.393:.365,half*.77,hubX+(steelie?-.012:.003)],
        [lip-.105,half*.84,out-(steelie?.029:.009)],
        [lip-.03,half*1.28,out-.013],
      ];
      let last:Point[]=[],ns:Point[]=[];
      for(let row=0;row<blade.length;row++) {
        const [dist,w,x]=blade[row];
        const before=blade[Math.max(row-1,0)],after=blade[Math.min(row+1,blade.length-1)];
        const pitch=(before[2]-after[2])/(r*(after[0]-before[0]));
        const norms=[-6,-1.55,-.092,.092,1.55,6]
          .map(t=>unit(k,pitch*cs-t*sn,pitch*sn+t*cs));
        const pts=[radial(dist,-w,x-.025),radial(dist,-w,x-.007),
          radial(dist,-w+.021,x),radial(dist,w-.021,x),
          radial(dist,w,x-.007),radial(dist,w,x-.025)];
        if(last.length){
          for(let j=1;j<pts.length;j++){
            const edge=j===1||j===5;
            const tangent=j<3?-1:j>3?1:0;
            const facing=unit(k*(edge?0:1),-sn*tangent,cs*tangent);
            const f=edge?shadow:j===3?metal:steelie?steel:machined;
            m.patch(last[j-1],last[j],pts[j],pts[j-1],f,facing,hub,
              [ns[j-1],ns[j],norms[j],norms[j-1]]);
          }
        }
        last=pts;ns=norms;
      }
    }
    const nuts=truck?6:5;
    for(let i=0;i<nuts;i++){
      const a=2*Math.PI*(i+.5)/nuts;
      const cy=r+r*(steelie?.209:.162)*Math.cos(a),cz=z+r*(steelie?.209:.162)*Math.sin(a);
      const at=(n:number,d:number,x:number):Point=>[k*x,cy+d*Math.cos(n),cz+d*Math.sin(n)];
      for(let j=0;j<6;j++) {
        const l=Math.PI*j/3,b=l+Math.PI/3,x=hubX+.001;
        const mid:Point=[k*(x+.008),cy,cz];
        m.patch(at(l,.013,x),at(b,.013,x),at(b,.008,x+.008),at(l,.008,x+.008),shadow,side(k),hub);
        m.patch(at(l,.008,x+.008),at(b,.008,x+.008),mid,mid,lug,side(k),hub);
      }
    }
    const angle=Math.PI/blades;
    const stem=(a:number,h:number):Point=>[k*(out-.026+h),
      r+(r*(lip-.054)-h*.266)*Math.cos(angle)+.004*Math.cos(a),
      z+(r*(lip-.054)-h*.266)*Math.sin(angle)+.004*Math.sin(a)];
    for(let j=0;j<5;j++){
      const a=j*2*Math.PI/5,b=(j+1)*2*Math.PI/5;
      m.patch(stem(a,0),stem(b,0),stem(b,.024),stem(a,.024),valve,[0,Math.cos(a),Math.sin(a)],hub);
    }
  }
}
