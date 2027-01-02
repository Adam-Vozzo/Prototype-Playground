import * as T from 'three';
import {Press} from '../../on-foot/tin.ts';

import {charcoal,hide,leather,suede,type Section} from '../../on-foot/leather.ts';

// Left hand in cigarette space. +X runs from little finger to index,
// -Z is the palm side and the near end of the filter. Both pads meet the
// 8 mm cylinder. Only the paper and ash move as the cigarette burns down.
export const coal=60,travel=42;
export function grip(){
  const hand=new Press();
  const glove=leather(hand,1,0,1);
  const shape=(rows:Section[],colour:number)=>glove.shape(rows,colour,[1,0,0]);
  shape([[-17,-154,2,31,21],[-17,-129,2,33,22],[-16,-110,1,36,22],
    [-15,-92,-2,41,21],[-14,-73,-4,44,17],[-12,-61,-4,44,15],
    [-10,-53,-3,41,13],[-7,-45,-1,34,10],[-6,-39,-.6,29,8],[-5,-33,.12,23,5],[-5,-31,.5,17,3]],charcoal);

  for(const side of [-1,1]){
    const x=side*14,l=side<0?5:0;
    shape([[x*.86,-64,-3,12.5,13],[x*.83,-53,0,12,13],[x*.89,-45,2,11.5,11],
      [x*.944,-30,5,10.6,11],[x*.96,-24,5,10.2,10.2],[x*.98,-20,5,11.2,11.3],
      [x,-16,4.9,11,11.3],[x,-10,3.4,10.2,10.7],[x,-4,1.4,10,10.4],
      [x,0,0,10.1,10.2],[x,5,-2.2,10.2,10.1],[x,9,-4,9.4,9],
      [x,12+l,-7-l*.55,9.9,9.8],[x-.6,18+l,-14-l*.62,9.4,9.7],
      [x-1,21+l,-19-l*.75,7.8,8.1],[x-1.6,22+l,-22-l*.81,5,5.1],
      [x-2,22.5+l,-23.8-l*.81,1.2,1.2]],hide);
  }
  // Fold the two free fingers back into the palm at different depths.
  for(const little of [0,1]){
    const x=-32-16*little,y=-27-11*little,r=10.4-1.2*little;
    shape([[x*.8,-84,-5,7,7],[x*.92,-72,-2,r+1,13],[x,-56-8*little,0,r+1,12],
      [x-1,y-14,-5,r,11],[x-1,y-9,-9,r-1,r],[x,y-5,-12,r,10.1],
      [x+1,y-2,-17,r,10],[x+3,y-3,-25,r*.94,9.6],[x+5,y-7,-32,r*.88,8.7],
      [x+6,y-11,-35,r*.91,8.9],[x+10,y-21,-37,r*.87,8],
      [x+11,y-26,-36,7,7],[x+12,y-29,-35,4,4],[x+12,y-30,-34,1,1]],charcoal);
  }
  // The visible thumb pad runs diagonally across the folded fingers.
  glove.shape([[-4,-120,-9,14,11],[4,-106,-14,18,15],[12,-95,-19,19,16],
    [22,-82,-23,17,15],[29,-68,-27,14,13],[29,-57,-32,13.5,12.7],
    [24,-47,-38,12.5,11.9],[20,-42,-41,12.2,11.9],[17,-39,-43,11.2,10.8],
    [12,-35,-45,11.5,11.8],[5,-30,-45,11,10.5],[-1,-27,-44,9.1,9],
    [-5,-25.5,-43,6,6],[-7,-25,-42,1.6,1.5]],hide,[.65,1,-.22]);
  shape([[-22,-117,-17,9,2],[-21,-107,-21,17,3],[-24,-96,-23,18,2.5],
    [-25,-83,-21,18,2.7],[-28,-75,-20,14,2],[-30,-70,-19,10,1]],suede);
  glove.cuff([-17,-137,2],[-.09,-.983,.08],[1,0,0]);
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
