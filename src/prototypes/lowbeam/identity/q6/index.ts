import * as T from 'three';
import {lid} from './casting.ts';
import {enamel} from './finish.ts';
import {Press} from './mould.ts';
import {keypad} from './pad.ts';
import {barrel,aerial} from './pin.ts';
import {printSheet} from './print.ts';

export {LCD} from './casting.ts';
export {keys,capNumber} from './pad.ts';

// A single physical object for the game, bench viewer and asset library.
// Hinge at (0,0,0), +Y up, +Z towards the viewer. All measures in mm.
export function createQ6(standby=true){
 const {texture,marks}=printSheet();
 const material=enamel(texture);
 const upper=new Press(),lower=new Press(),axle=new Press();
 lid(upper,marks,standby);barrel(upper,true);
 keypad(lower,marks);aerial(lower);barrel(axle,false);
 const face=upper.object('Q6 · display assembly',material);
 const hand=lower.object('Q6 · keyboard and radio',material);
 const pin=axle.object('Q6 · camera bearing',material);
 const root=new T.Group();
 root.name='Kogane Q6';root.add(face,hand,pin);
 const u=material.uniforms;
 function pose(open:number){
  const a=Math.min(1.03,Math.max(0,open));
  face.rotation.x=(1-a)*Math.PI+a*.058;
  hand.rotation.x=-.116*a;
  u.fold.value=1-a;
 }
 function press(hot:number,key:number,depth:number){
   u.hot.value=hot;u.button.value=key;u.travel.value=depth;
 }
 function dispose(){
   root.removeFromParent();
   for(const mesh of [face,hand,pin])mesh.geometry.dispose();
   material.dispose();texture.dispose();
 }
 pose(1);
 return {root,face,hand,pin,pose,press,dispose};
}
