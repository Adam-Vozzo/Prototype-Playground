import * as T from 'three';
import { type Actor } from '../../fight';
import { centre } from '../../court';
import type { Gesture } from '../gesture';
import { poseSampler } from './poses';
import { floorHeight } from './camera';
import { block, form, group, oval, pi, sweep } from './studio3d';

const ink='#161538', gold='#ffb720',sun='#ffe357', ivory='#fffcd9';
const inkLine=new T.MeshBasicMaterial({color:'#180e32',side:T.BackSide});
inkLine.onBeforeCompile=shader=>{
  shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',
    'vec3 transformed=position+normalize(normal)*1.85/vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz));');
};
// Rounded horizontal sections, closed at the axis. The visor, the belt
// and the folds of the scarf each sit around the full form below them.
function shell(profiles:number[][],depth=1){
  const path=profiles.map(([h,r])=>new T.Vector2(r,h));
  const shape=new T.LatheGeometry(path,24);
  shape.scale(1,1,depth);
  return shape;
}

export function makeDuelist(scene:T.Scene,id:Actor['id']) {
  const self=id==='player',heavy=id==='warden';
  const color=self?'#00c8c3':heavy?'#ef2936':'#f4206c';
  const dark=self?'#066397':heavy?'#972042':'#892465';
  const light=self?'#63ffeb':heavy?'#ff7622':'#ff828e';
  const cloth=self?'#186ad5':'#bb2339';
  const root=group(scene,0,0,0);
  const body=group(root,0,0,0);
  const shadow=new T.Mesh(new T.CircleGeometry(48,40),new T.MeshBasicMaterial({color:'#180c43',transparent:true,opacity:.42,depthWrite:false}));
  shadow.rotation.x=-pi/2;shadow.position.set(8,2,6);root.add(shadow);
  const ring=new T.Mesh(new T.RingGeometry(46,53,48),new T.MeshBasicMaterial({color:self?'#58ffee':'#ff4c3d',side:T.DoubleSide}));
  ring.rotation.x=-pi/2;ring.position.y=3;root.add(ring);
  const fill=new T.Mesh(new T.CircleGeometry(46,48),new T.MeshBasicMaterial({color,transparent:true,opacity:.31,depthWrite:false}));
  fill.rotation.x=-pi/2;fill.position.y=2.5;root.add(fill);

  const torso=group(body,0,31,0);
  form(torso,shell([[-9,0],[-9,20],[-6,25],[4,24],[20,30],[26,29],[35,19],[35,0]],.78),cloth,0,0,0);
  form(torso,shell([[0,20],[0,25],[7,26],[9,21]],.82),ink,0,0,0);
  form(torso,block(17,11,9,2),gold,0,5,20);
  form(torso,block(10,6,5,2),ink,0,5,23);
  const scarf=group(torso,0,29,-22);
  form(scarf,sweep([[0,0,5],[-10,0,-15],[-15,4,-33],[-28,14,-55],[-40,13,-68]],[11,11,9,7,1],8,.46),self?gold:color,0,0,0);
  form(scarf,sweep([[0,0,5],[13,-3,-13],[16,-8,-36],[10,-2,-51]],[10,10,9,1],8,.52),self?'#ff7623':dark,0,0,0);
  form(torso,shell([[22,21],[23,30],[27,31],[35,29],[38,20]],.85),self?gold:dark,0,0,0);
  const head=group(torso,0,49,2);
  // The visor is a real curved band between shell and face guard.
  form(head,shell([[-25,0],[-24,24],[-19,30],[-12,33],[11,33],[24,26],[26,0]],.93),ink,0,0,0);
  form(head,shell([[-25,10],[-24,24],[-20,31],[-15,34],[-10,34],[-9,31]],.96),color,0,0,0);
  form(head,shell([[8,19],[8,34],[10,36],[19,35],[25,32],[33,22],[36,10],[36,0]],.96),color,0,0,0);
  form(head,shell([[7,31],[7,37],[12,37],[13,33]],.98),dark,0,0,0);
  for(const s of [-1,1]){
    const eye=form(head,block(12,14,4,2),ivory,s*12,-1,29);
    eye.rotation.order='YXZ';eye.rotation.y=s*.35;eye.rotation.z=-s*.23;
    form(head,block(10,26,23,4),dark,32*s,1,3);
    const stud=oval(head,gold,s*38,2,3,4,7,7);stud.rotation.y=-s*.1;
    if(heavy) {
      form(head,sweep([[s*20,18,8],[s*32,22,9],[s*44,34,7],[s*45,51,2]],[10,12,8,.9],10),gold,0,0,0);
    } else if(self){
      form(head,sweep([[s*12,18,-6],[s*14,29,-14],[s*18,38,-24],[s*22,36,-38]],[10,10,7,.8],9),light,0,0,0);
    } else {
      form(head,sweep([[s*21,17,3],[s*29,30,0],[s*31,45,-4]],[12,10,1],6),color,0,0,0);
    }
  }
  if(heavy) {
    form(head,block(10,39,10,3),gold,0,12,32);
    form(head,block(17,17,9,3),sun,0,21,34).rotation.z=.785;
    form(head,sweep([[0,29,3],[0,43,-4],[0,44,-22],[0,27,-45]],[9,16,13,1],9),dark,0,0,0);
  } else {
    const mark=form(head,block(13,21,7,3),gold,0,20,31);mark.rotation.x=-.53;mark.rotation.z=.69;
    form(head,block(6,10,3,1),ivory,0,20,35).rotation.z=.68;
  }
  const arms:T.Group[]=[], forearms:T.Group[]=[], legs:T.Group[]=[], hands:T.Group[]=[];
  const sample = poseSampler();
  let secondBlade: T.Group | undefined;
  const blade = new T.Vector3(), down = new T.Vector3(0,-1,0), forward = new T.Vector3(0,0,1);
  const elbow = new T.Vector3(), reach = new T.Vector3(), pole = new T.Vector3();
  const inverse = new T.Quaternion();
  for(const s of [-1,1]){
    const leg=group(body,s*15,30,1);
    form(leg,shell([[-21,6],[-19,12],[-2,13],[4,10],[5,0]]),ink,0,0,0);
    form(leg,block(24,17,35,7),dark,0,-20,4);
    form(leg,block(25,7,36,3),ink,0,-26,4);
    form(leg,block(24,6,21,2),color,0,-13,3);
    legs.push(leg);
    const arm=group(torso,s*25,22,0);
    form(arm,shell([[-24,7],[-20,11],[-4,14],[4,13],[9,6],[10,0]]),dark,0,0,0);
    form(arm,block(heavy?33:27,21,33,8),color,0,1,0);
    if(heavy)form(arm,block(35,7,35,3),gold,0,-6,0);
    const forearm=group(torso,0,0,0);
    // The rolled sleeve and its band travel with the elbow. The palm shares
    // a wrist pivot with the hilt even when the forearm points the other way.
    oval(forearm,dark,0,0,0,11,11,11);
    form(forearm,shell([[-20,8],[-11,13],[-4,12],[1,9],[1,0]]),dark,0,0,0);
    form(forearm,shell([[-16,10],[-15,14],[-9,14],[-8,11]]),self?gold:light,0,0,0);
    forearms.push(forearm);
    const grip=group(torso,0,0,0);
    form(grip,block(23,24,24,8),ink,0,0,0);
    oval(grip,dark,-s*8,3,8,6,8,7);
    hands.push(grip);
    if(s===(self?1:-1)||id==='hunter'){
      const weapon=group(grip,0,0,0);
      if(id==='hunter' && s===1)secondBlade=weapon;
      form(weapon,new T.CylinderGeometry(4,4,36,8),dark,0,0,0).rotation.x=pi/2;
      form(weapon,block(9,31,7,3),gold,0,0,15);
      const blade=form(weapon,sweep([[0,0,17],[0,0,37],[0,4,61],[0,10,75]],[10,11,8,.6],6,.63),ivory,0,0,0);
      if(id==='hunter')blade.scale.z=.76;
    }
    arms.push(arm);
  }
  // A small diamond tip rises from the throwing glove during the wind-up.
  // Hunter already carries a second blade in that hand.
  const throwingHand=hands[self?0:1];
  const knife=group(throwingHand,0,0,0);
  if(id!=='hunter'){
    form(knife,block(5,19,5,2),gold,0,0,13);
    form(knife,sweep([[0,0,13],[0,0,24],[0,0,48]],[5,10,.6],5,.65),light,0,0,0);
    form(knife,sweep([[1,3,16],[1,5,24],[0,0,46]],[3,5,.6],5,.7),ivory,0,0,0);
  }
  const solids:T.Mesh[]=[];
  body.traverse(obj=>{if(obj instanceof T.Mesh)solids.push(obj);});
  for(const m of solids){
    m.castShadow=false;
    const outline=new T.Mesh(m.geometry,inkLine);
    m.add(outline);
  }
  // Raise only the drawing depth of the striking fist and its weapon.
  // The actual joints and their projection stay fixed, but a nearer helmet
  // or the impact flash can no longer erase the edge on its way through.
  const priority={value:0};
  const layers=new Map<T.Material,T.Material>();
  hands[self?1:0].traverse(mesh=>{
    if(!(mesh instanceof T.Mesh))return;
    const source:T.Material=mesh.material;
    let layer=layers.get(source);
    if(!layer){
      layer=source.clone();
      layer.onBeforeCompile=(shader,r)=>{
        source.onBeforeCompile(shader,r);
        shader.uniforms.cutDepth=priority;
        shader.vertexShader='uniform float cutDepth;\n'+shader.vertexShader.replace(
          '#include <project_vertex>',
          '#include <project_vertex>\n gl_Position.z += projectionMatrix[3][2]*cutDepth/(gl_Position.w-cutDepth);');
      };
      layers.set(source,layer);
    }
    mesh.material=layer;
  });
  return {
    root,body,
    throwingTip() {
      const p=throwingHand.localToWorld(new T.Vector3(0,0,46)).sub(root.position);
      return { x:p.x, y:p.z, height:p.y+3 };
    },
    pose(a:Actor,t:number,g:Gesture) {
      const moving=!!(a.goal || (a.target && !a.cast && !a.meleeCooldown));
      const stride=moving?Math.sin(a.walk/21):0;
      const side=self?1:-1;
      const key=sample(g,moving,stride);
      const [pitch,yaw,roll,lift,shift,silk]=key.torso;
      root.position.set(a.x-centre.x,floorHeight(a)+3,a.y-centre.y);
      body.rotation.y=pi/2-a.facing;
      // Pivot above planted boots. Head counterturns to keep watching the target.
      torso.position.set(side*shift,31+lift+Math.cos(t*3)*1.05,Math.sin(pitch)*9);
      torso.rotation.set(pitch,yaw*side,roll*side,'YXZ');
      head.rotation.set(-.41-pitch*.57,-yaw*side*.68+.07*Math.sin(a.walk/28),-roll*side*.53,'YXZ');
      scarf.rotation.set(.38*(g.drive+g.land)+.19*g.follow-.28*g.seal,
        .25*Math.sin(t*6+a.walk*.074)+side*(silk*.64-yaw*.44),-.31*roll*side,'YXZ');
      // Keep the ends of the scarf inside the closing stone shell.
      const tuck=1-.85*g.seal;
      scarf.scale.set(tuck,1,tuck);
      knife.visible=a.cast?.kind==='dagger';
      if(secondBlade) {
        // Hunter throws the blade in the open hand and draws another as
        // the wrist comes home. Leave the release and the flight distinct.
        const draw=g.action==='dagger' && !a.cast ? Math.max(0,1-2*(g.drive+g.follow)) : 1;
        secondBlade.visible=draw>0;
        secondBlade.scale.setScalar(draw);
      }
      const cutting=g.action==='melee';
      priority.value=cutting ? Math.min(1,(g.drive+g.follow)*2)*205 : 0;
      const brace=Math.min(1,Math.max(g.load+g.drive+(cutting?g.follow:0),g.follow,g.guard,g.land,g.seal,g.rise));
      const stepping=g.action==='dagger'?-side:side;
      inverse.copy(torso.quaternion).invert();

      for(let i=0;i<2;i++){
        const s=i?1:-1;
        const leg=legs[i];
        // Transfer weight onto one step. The rear boot stays planted and
        // a new run takes over immediately, even during the follow-through.
        const plant=s===stepping&&!moving?brace:0;
        // The front boot lands during the draw and stays down through the
        // cut. The low finish and the shorter parry share the same pivot.
        leg.position.set(s*(15+plant*10),30+Math.sin(plant*pi)*4,1+plant*(cutting?20:11));
        leg.rotation.set(stride*.65*s,s*plant*.24,0);
        const arm=arms[i], lower=forearms[i], palm=hands[i];
        const [out,up,front,edge,tilt,tip]=s===side?key.sword:key.free;
        arm.position.y=22+Math.max(0,up)*.16;
        // Solve two links of 21 and 20 units in chest space. Project the
        // outward bend onto the plane perpendicular to shoulder-to-wrist.
        reach.set(s*out,up,front);
        const distance=Math.min(40.92,reach.length());
        reach.normalize();
        palm.position.copy(arm.position).addScaledVector(reach,distance);
        pole.set(s*.82,-1,-.48);
        pole.addScaledVector(reach,-pole.dot(reach)).normalize();
        const along=(distance*distance+41)/(2*distance);
        elbow.copy(reach).multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,441-along*along)));
        lower.position.copy(arm.position).add(elbow);
        arm.quaternion.setFromUnitVectors(down,elbow.normalize());
        lower.quaternion.setFromUnitVectors(down,elbow.subVectors(palm.position,lower.position).normalize());
        // Aim in the fighter's frame, independent of the torso twist and lens.
        blade.set(s*edge,tilt,tip).normalize();
        palm.quaternion.setFromUnitVectors(forward,blade).premultiply(inverse);
      }
    }
  };
}
