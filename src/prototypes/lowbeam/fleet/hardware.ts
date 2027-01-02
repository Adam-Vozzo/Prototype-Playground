import { coat, end, side, sides, unit, up, type Finish, type Panels, type Point } from './mesh';
import { lerp, normal, pressing, sheet, type Die } from './press';
import { cabTile } from './atlas';
import { deckY } from './coachwork';
import type { Shape } from './dimensions';

// The spindle, bent arm, blade carrier and rubber reference the same bowed
// glass as the surround. Heights are measured outwards from the pane.
export function wipers(m:Panels,s:Shape,e:number,at:Die) {
  const rear=e>0, van=s.kind===4;
  if(!rear) {
    sheet(m,(u,v)=>at(.056+.888*u,.922+.065*v,.016),end(e),coat.seal,12,2);
    sheet(m,(u,v)=>at(.069+.862*u,.952+.007*v,.018),end(e),coat.plastic,12,1);
  }
  for(let i=0;i<(rear?1:2);i++){
    const a=rear?(van?.554:.467):i?.439:.072;
    const w=rear?(van?.351:.382):i?.473:.402;
    const base=rear?.848:i?.849:.883;
    const t=(u:number)=>base-(rear?.126:i?.065:.081)*u+.012*u*u;
    const pivot=rear?(van?.611:.456):a+.072;
    const pin=at(pivot,rear?.894:.945,.018);
    const boss=at(pivot,rear?.894:.945,.034);
    m.tube(pin,boss,.018,coat.seal,8,coat.plastic);
    const joint=at(lerp(pivot,a+.51*w,.42),rear?.853:.904,.037);
    const carrier=at(a+.51*w,t(.51),.034);
    m.tube(boss,joint,.008,coat.plastic,5);
    m.tube(joint,carrier,.0062,coat.seal,5);
    m.tube(carrier,at(a+.51*w,t(.51),.022),.011,coat.seal,5);
    // Tapered blade with a narrow upper spine and two sprung supports.
    const blade:Die=(u,v,d)=>at(a+u*w,t(u)+(.5-v)*.011,d);
    for(let j=0;j<6;j++){
      const x=j/6,y=(j+1)/6;
      const l=blade(x,0,.015),r=blade(y,0,.015);
      const b=blade(x,1,.026),c=blade(y,1,.026);
      m.patch(l,r,c,b,coat.void,end(e));
      m.patch(blade(x,1,.015),blade(y,1,.015),c,b,coat.seal,up);
    }
    m.tube(blade(.21,.5,.019),carrier,.0036,coat.plastic,4);
    m.tube(carrier,blade(.81,.5,.019),.0036,coat.plastic,4);
  }
}

export function doorMirror(m:Panels,s:Shape,k:number) {
  const taxi=s.kind===2,truck=s.kind===5,van=s.kind===4;
  const x=s.w+(truck?.186:taxi?.024:.082);
  const z=taxi?-1.62:truck?-3.255:s.screen+.328;
  const y=taxi?1.00:s.waist+(truck?.476:van?.215:.116);
  const w=truck?.184:taxi?.159:.205;
  const h=truck?.341:van?.154:taxi?.108:.127;
  const l=truck?.128:taxi?.114:.147;
  if(!taxi&&!truck) {
    const foot:Point=[k*(s.w-.048),s.waist+.021,z-.026];
    const rear:Point=[foot[0],foot[1]+.009,z+.108];
    const tip:Point=[k*(s.w-.073),s.waist+(van?.213:.147),z+.047];
    const nose:Point=[k*(s.w-.066),s.waist+.011,z-.167];
    m.patch(nose,foot,rear,tip,coat.seal,side(k));
    const face:Point=[tip[0]-k*.043,tip[1],tip[2]];
    m.patch(nose,tip,face,face,coat.rubber,end(-1));
  }
  const footX=k*(s.w-(taxi?.164:.095));
  const root:Point=[footX,taxi?deckY(s,footX,z)-.011:y-.087,z-.007];
  const knee:Point=[k*(x-w*.29),y-.36*h,z-.004];
  if(truck){
    for(const t of sides){
      const upper=t>0;
      const mount=upper?2.192:1.531;
      const station=upper?-3.303:-3.435;
      const base:Point=[k*(s.w-(upper?.132:.111)),mount,station];
      const bend:Point=[k*(s.w+.023),mount,station];
      const joint:Point=[k*(x-.048),y+t*.121,z];
      m.tube(base,bend,.023,coat.plastic,8,coat.seal);
      m.tube(bend,joint,.015,coat.gunmetal,8,coat.seal);
      m.tube(base,[k*(s.w-.046),mount,station],.036,coat.seal,8,coat.rubber);
    }
  }else {
    m.tube(root,knee,taxi?.015:.026,coat.seal,8,coat.rubber);
    if(taxi)m.tube(root,[footX,root[1]+.032,z],.034,coat.seal,10,coat.plastic);
  }
  const skin:Finish=truck?coat.plastic:taxi?coat.bright:coat.body;
  const shell:Die=(u,v,d)=>{
    const tilt=truck?.012:.041;
    const px=x+(u-.5)*w+(truck?0:.012*(.5-v));
    const py=y+(.5-v)*h+(u-.5)*(truck?0:.019);
    return [k*px,py,z+l*.44+(u-.5)*tilt-d];
  };
  // A superelliptical cup rolls into the leading point of the fairing.
  // Both the silver and its black surround use the same rim as the cup.
  const arc=(u:number)=>u*Math.PI*2;
  const power=(v:number)=>Math.sign(v)*Math.abs(v)**(truck?.43:.71);
  const ring=(u:number,radius:number,depth:number)=>
    shell(.5+.5*power(Math.cos(arc(u)))*radius,.5+.5*power(Math.sin(arc(u)))*radius,depth);
  const cap:Die=(u,v)=>ring(u,power(Math.cos(v*Math.PI*.5)),l*Math.sin(v*Math.PI*.5));
  const lens:Finish=[...coat.mirror,[0,0,0]];
  const layers=[0,.095,.121,.314,.497,.68,.828,.944];
  const steps=24;
  const center=ring(0,0,l),reflection=ring(0,0,-.002);
  let prev:Point[]=[],ns:Point[]=[];
  for(let i=0;i<=steps;i++){
    const u=i/steps;
    const pos:Point[]=[],norms:Point[]=[];
    for(let j=0;j<layers.length;j++){
      const t=layers[j];
      const out=unit(k*Math.cos(arc(u)),-Math.sin(arc(u)),-t);
      pos.push(cap(u,t,0));
      norms.push(normal(cap,u,t,out));
      if(i&&j){
        const finish=j===1?coat.seal:j===2?coat.rubber:skin;
        m.patch(prev[j-1],pos[j-1],pos[j],prev[j],finish,out,undefined,
          [ns[j-1],norms[j-1],norms[j],ns[j]]);
      }
    }
    if(i) {
      const last=pos.length-1;
      m.patch(prev[last],pos[last],center,center,skin,end(-1),undefined,[ns[last],norms[last],end(-1)]);
      const a=(i-1)/steps;
      const left=ring(a,.91,-.005),right=ring(u,.91,-.005);
      const p=ring(a,.855,.002),q=ring(u,.855,.002);
      m.patch(prev[0],pos[0],right,left,coat.plastic,end(1));
      m.patch(left,right,q,p,coat.seal,end(1));
      const mirror=unit(-k*.24,.044,1);
      m.patch(p,q,reflection,reflection,lens,end(1),undefined,[mirror,mirror,mirror]);
    }
    prev=pos;ns=norms;
  }
}

function lamp(m:Panels,s:Shape) {
  const h=s.height;
  const base=m.section(0,h-.029,.061,.547,.225,.044);
  const foot=m.section(0,h+.007,.061,.55,.219,.046);
  const lower=m.section(0,h+.017,.061,.531,.207,.049);
  const edge=m.section(0,h+.128,.061,.465,.156,.039);
  const top=m.section(0,h+.145,.061,.434,.127,.035);
  m.connect(base,foot,coat.seal);
  m.connect(foot,lower,coat.satin);
  m.connect(lower,edge,coat.sign);
  m.connect(edge,top,coat.sign);
  m.cap(top,coat.sign);
  for(const k of sides){
    const lettering:Die=(u,v)=>[k*(u-.5)*.349,h+.126-v*.099,.061+k*(.080+.023*v)];
    sheet(m,lettering,end(k),coat.letters,1,1,cabTile);
  }
}

function spoiler(m:Panels,s:Shape) {
  const z=s.crown-.004, h=s.height;
  const blade:Die=(u,v,d)=>{
    const x=u*2-1;
    return [x*(.663-.032*v),h-.018-.033*x*x+.013*v+.008*4*v*(1-v)+d,z+.19*v-.056*x*x];
  };
  sheet(m,blade,up,coat.body,10,3);
  sheet(m,(u,v)=>blade(u,v,-.035),[0,-1,0],coat.recess,10,3);
  for(const k of sides){
    sheet(m,(u,v)=>blade((k+1)/2,u,-v*.035),side(k),coat.body,3,1);
    sheet(m,(u,v)=>blade(u,(k+1)/2,-v*.035),end(k),coat.lip,10,1);
    const leg:Die=(u,v,d)=>[k*(.548+u*.071),h-.063-v*.082+d,z-.045+.151*v];
    sheet(m,leg,up,coat.recess,1,1);
    for(const endCap of sides){
      sheet(m,(u,v)=>leg((endCap+1)/2,u,-.018*v),side(endCap*k),coat.recess,1,1);
    }
    sheet(m,(u,v)=>leg(u,1,-.018*v),end(1),coat.seal,1,1);
  }
  const stop:Die=(u,v,d)=>{
    const p=blade(.345+.31*u,1,-v*.031-.003);
    return [p[0],p[1],p[2]+d];
  };
  pressing(m,stop,end(1),.389,.031,.012,[
    [0,.001,coat.seal],[.004,.005,coat.reflector],[.008,.006,coat.stop],
  ],4);
}

export function roofTrim(m:Panels,s:Shape) {
  if(s.kind===0)spoiler(m,s);
  if(s.kind===2)lamp(m,s);
  if(s.kind===3||s.kind===4)for(const k of sides){
    const x=k*(s.w-.277),h=s.height,front=s.brow+.147,back=s.crown-.083;
    for(const t of [.038,.5,.962]){
      const z=lerp(front,back,t);
      const foot=m.section(x,h-.079,z,.078,.20,.031);
      const top=m.section(x,h+.046,z,.052,.104,.022);
      m.connect(foot,top,coat.seal);
    }
    const p=(u:number):Point=>[x,h+.04+.024*4*u*(1-u),lerp(front,back,u)];
    for(let i=0;i<4;i++)m.tube(p(i/4),p((i+1)/4),.023,coat.gunmetal,8,coat.plastic);
    if(s.kind===4)for(const z of [front+.412,back-.392])
      m.tube([0,h+.085,z],[x+k*.041,h+.081,z],.026,coat.satin,8,coat.seal);
  }
  if(s.kind<4&&s.kind!==2){
    const z=s.crown-.184,y=s.height-.024;
    m.tube([0,y,z],[0,y+.049,z+.024],.023,coat.seal,8,coat.plastic);
    m.tube([0,y+.046,z+.022],[0,y+.187,z+.237],.004,coat.rubber,5,coat.seal);
  }
}
