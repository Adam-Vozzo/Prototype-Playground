import {Vector3} from 'three';
import {clamp,randomStream} from '../../route.ts';

export type Vertex=(x:number,y:number,z:number,u:number,v:number,tile:number,value:number,pivot?:number,arm?:number)=>void;
const V=Vector3;
const point=(radius:number,y:number,angle:number)=>new V(radius*Math.cos(angle),y,radius*Math.sin(angle));

// Boughs have their own axes. A tier of Cryptomeria needles hangs from
// short, nearly horizontal arms. A maple forks, then carries groups of
// smaller palmate sprays at the tips of the two rising leaders.
export function crown(broad:boolean,vertex:Vertex,quad:()=>void){
  const random=randomStream(broad?3938:363);
  let arm=0;
  function limb(a:Vector3,b:Vector3,base:number,tip:number){
    const axis=b.clone().sub(a).normalize();
    const tangent=new V(-axis.z,0,axis.x).normalize();
    const up=new V().crossVectors(tangent,axis);
    for(let i=0;i<3;i++){
      quad();
      for(const j of [i,i+1]){
        const theta=j*2.0943951;
        const r=tangent.clone().multiplyScalar(Math.sin(theta)).addScaledVector(up,Math.cos(theta));
        for(const p of [a,b]){
          const w=p===a?base:tip;
          vertex(p.x+w*r.x,p.y+w*r.y*.41,p.z+w*r.z,p===a?0:1,.5,-1,.76+.22*r.y,p.y,arm);
        }
      }
    }
  }
  function spray(a:Vector3,b:Vector3,width:number,lift:number,angle:number){
    const d=b.clone().sub(a);
    const n=new V(-d.z,0,d.x).normalize(),tile=broad?10+Math.floor(2*random()):random()<.78?8:9;
    const brightness=.74+.47*random();
    const root=broad?.398:.506;
    const tilt=.33+1.06*random(),facing=random()<.5?-1:1;
    const fold=(random()-.5)*.19;
    // The fold at the second fork stops a grazing bough from vanishing
    // into an edge-on line as the car passes underneath.
    for(const half of [0,.5]){
      quad();
      for(const v of [0,1])for(const u of [half,half+.5]){
        const turn=tilt+(u-.5)*facing*.63;
        const f=2*(v-root)*(u*.38+.67);
        const fan=width*Math.sin(turn)*f*facing;
        const mid=4*u*(1-u);
        const q=a.clone().lerp(b,u).addScaledVector(n,mid*fold+fan);
        const y=q.y+f*lift*Math.cos(turn)+mid*angle;
        vertex(q.x,clamp(y,.012,.999),q.z,u,v,tile,brightness*(.82+.22*u),a.y,arm);
      }
    }
  }
  if(broad){
    for(let i=0;i<10;i++){
      arm=i+1;
      const t=i/10,angle=i*2.399+random()*.68;
      const base=point(0,.024+t*.49,angle);
      const joint=point(.18+random()*.123,.17+t*.48+random()*.06,angle-.24);
      const fork=point(.36+random()*.16,.22+t*.53+random()*.07,angle);
      limb(base,joint,.036-.017*t,.022-.008*t);
      limb(joint,fork,.023-.008*t,.011);
      const radius=(.84+.19*Math.sin(t*3.3))*(.81+.21*random());
      for(let j=0;j<4;j++){
        const side=j%2?1:-1;
        const theta=angle+side*(.08+random()*.52);
        const y=clamp(fork.y+random()*.32-.14,.14,.91);
        const tip=point(radius*(.94+random()*.19),y,theta);
        spray(j===2?joint:fork,tip,.29+.18*random(),.121+.081*random(),-.05+random()*.071);
      }
      const spine=point(.31+random()*.41,fork.y+.08,angle+1.03);
      spray(base,spine,.41,.16,.025);
    }
  }else{
    for(let i=0;i<8;i++){
      arm=i+101;
      const h=-.51+.055*i+random()*.08;
      const a=i*2.4,c=Math.cos(a),s=Math.sin(a),r=.45+random()*.28;
      quad();
      for(const v of [0,1])for(const u of [0,1]){
        const f=v-.49,w=.32*f;
        vertex(c*r*u-s*w,h+.22*f-.046*u,s*r*u+c*w,u,v,9,.91,h,arm);
      }
    }
    for(let i=0;i<25;i++){
      arm=i+1;
      const t=(i+random())/25,angle=i*2.39996+random()*.63;
      const r=(1-.46*t-.44*t*t)*(.84+.27*random());
      const h=.115+.825*t;
      const base=point(0,h,angle);
      const spur=point(.27*r,h-.046,angle+.16);
      if(i<7)limb(base,spur,.024,.011);
      const tip=point(r,h-.068+.13*t+.068*(random()-.5),angle);
      const spread=.42*r,lift=.142-.065*t;
      spray(base,tip,spread,lift,-.032);
      if(i<19){
        const end=point(r*.94,h+.03,angle-.45);
        spray(i<7?spur:base,end,spread*.74,lift*.76,-.032);
      }
    }
  }
}

