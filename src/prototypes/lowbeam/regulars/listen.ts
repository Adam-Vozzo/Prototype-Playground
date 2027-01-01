import * as T from 'three';
import {chestY,shoulderY,upper,lower} from './cut.ts';
import {v,max} from './pattern.ts';
import type {Rig} from './rig.ts';

// Keep Yuri's fingertips on the outside of the left headphone. The wrist
// target and palm orientation travel with the ear. The elbow is free to
// circle the shoulder-to-wrist axis, held outside the coat by its pole.
export function listeningHand(r:Rig){
 const shoulder=v(r.cut.shoulder,shoulderY-chestY),wrist=v(),pole=v(),ray=v(),elbow=v(),dir=v();
 const bend=new T.Euler(),twist=new T.Quaternion();
 const neck=r.bones[r.neck],head=r.bones[r.head];
 const palmAngle=new T.Quaternion().setFromEuler(new T.Euler(-4.27,0,-.36-Math.PI/2,'XYZ'))
   .multiply(twist.setFromAxisAngle(v(1),.08));
 const pivot=v(0,36,0),slip=new T.Quaternion();
 const angles=(out:T.Quaternion,d:T.Vector3,roll:number)=>{
  const f=Math.atan2(d.z,-d.y);
  const spread=Math.atan2(d.x,Math.hypot(d.y,d.z));
  out.setFromEuler(bend.set(-f,0,spread-Math.PI/2));
  out.multiply(twist.setFromEuler(bend.set(roll,0,0)));
 };
 return (arm:T.Quaternion,forearm:T.Quaternion,palm:T.Quaternion)=>{
  // Let the fingers roll on the round ear cushion on a nod. Following the
  // whole nod with the wrist would pinch the hand against the shoulder.
  const pitch=neck.rotation.x+head.rotation.x;
  slip.setFromEuler(bend.set(-.79*pitch,0,0));
  // The raised signal bars come under a fingertip at a steep upward glance.
  const reach=199.4+max(0,-pitch-.16)*2;
  wrist.set(reach,-61,159).applyQuaternion(slip).add(pivot).applyQuaternion(head.quaternion).add(head.position)
   .applyQuaternion(neck.quaternion).add(neck.position);
  ray.subVectors(wrist,shoulder);
  const length=ray.length();
  ray.divideScalar(length);
  const along=(upper**2-lower**2+length**2)/(2*length);
  const high=Math.sqrt(max(0,upper**2-along**2));
  pole.set(1,-1.32,.4);
  pole.addScaledVector(ray,-pole.dot(ray)).normalize();
  elbow.copy(shoulder).addScaledVector(ray,along).addScaledVector(pole,high);
  angles(arm,dir.subVectors(elbow,shoulder),.33);
  angles(forearm,dir.subVectors(wrist,elbow),.13);
  palm.copy(neck.quaternion).multiply(head.quaternion).multiply(slip).multiply(palmAngle);
 };
}
