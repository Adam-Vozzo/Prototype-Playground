import * as T from 'three';
import {smooth} from '../../route.ts';

// Pose in metres relative to the eyes. The can opens towards us and the
// cigarette points away, so each grip rotates about a different contact.
export function gesture(){
  const rim=new T.Vector3(),start=new T.Vector3(),lip=new T.Vector3();
  return function place(root:T.Group,camera:T.PerspectiveCamera,q:T.Quaternion,target:T.Quaternion,
    elapsed:number,motion:number,tea=false,smoke=false){
    const up=smooth(elapsed/(smoke?.61:.65)),down=smooth((elapsed-(smoke?1.15:1.18))/(smoke?.64:.72));
    const lift=(up-down)*(motion>.2?1:.105);
    if(lift>0){
      const arc=4*lift*(1-lift),side=smoke?-1:1;
      if(smoke)rim.set(0,0,-.016);
      else rim.set(0,tea?.112:.123,tea?.034:.028);
      start.copy(rim).applyQuaternion(q).add(root.position);
      lip.set(side*(smoke?.012:.006),-.078,-.132);
      start.lerp(lip,lift);
      start.y+=arc*(smoke?.034:.025);
      start.x+=side*arc*(smoke?.012:.026);
      start.z-=.022*arc;
      q.slerp(target,lift);
      root.position.copy(start).sub(rim.applyQuaternion(q));
    }
    root.position.multiplyScalar(.49).applyQuaternion(camera.quaternion).add(camera.position);
    root.quaternion.copy(camera.quaternion).multiply(q);
    return lift;
  };
}
