import {Vector3} from 'three';
import {spur} from '../spur.ts';
import {plaza} from '../../parking-area/plan.ts';
import {clamp,smooth} from '../../route.ts';
import type {Drive} from '../../drive.ts';
import type {BayAudioState} from '../../bay-audio/index.ts';
import type {Walker} from '../../on-foot/path.ts';
import type {Deck} from './deck.ts';

export type RoadsideSound={
  id:number;kind:Deck['site']['kind'];summit:boolean;
  ceiling:number;height:number;shutter:number;counter:number;
  carX:number;carZ:number;carYaw:number;voices:ReturnType<typeof passing>[];
};

function passing(){
  return {id:-1,active:false,x:0,z:0,height:0,level:0,rate:1,lorry:false};
}

// A fixed number of voices keeps each passing car on the same pair of
// play heads all the way under the gallery, even when two cross below it.
export function roadsideListener(d:Drive,deck:Deck,p:Walker){
  const j=d.freeway!,site=deck.site;
  const measure=new Vector3(),ear=new Vector3(),tangent=new Vector3();
  const voices=[passing(),passing(),passing(),passing()];
  const street={
    id:site.id%34,kind:site.kind,summit:site.link===spur.road,
    ceiling:0,height:0,shutter:0,counter:0,carX:0,carZ:0,carYaw:0,
    voices
  };
  const audio:BayAudioState={x:0,z:0,yaw:0,speed:0,step:0,walk:true,height:0,wet:0,car:d.car,street};
  return (wet:number):BayAudioState=>{
    const {link,at,x,height,turn}=deck.ground(p);
    const peer=turn!==0;
    const frame=link.frame(at);
    const sign=peer?-1:1;
    link.at(at,x,height+p.height,ear);
    street.height=height;
    street.carX=d.x;street.carZ=site.s-j.s;street.carYaw=d.yaw;
    street.counter=peer?2*plaza.median-plaza.booth:plaza.booth;
    street.shutter=j.visit.shutter;
    // Deck height includes the kerb. Only the covered gallery itself
    // shades the road, not the open stairs leading up to it.
    street.ceiling=deck.meet?smooth((x+16.1)/1.38)*(1-smooth(height/3)):height>=plaza.top-.01?1:site.kind==='rest'?
      smooth((-x-32)/4)*smooth((7-Math.abs(p.z))/2):0;
    audio.x=p.x;audio.z=p.z;audio.speed=p.speed;audio.yaw=p.yaw;
    audio.height=height+p.height;audio.sealed=p.sealed;audio.step=p.step;
    audio.car=d.car;audio.wet=wet;

    for(const voice of voices)voice.active=false;
    for(const car of j.flow.nearby){
      if(car.speed<2)continue;
      car.link.at(car.s,car.x,.31,measure).sub(ear);
      const square=measure.lengthSq();
      if(square>=78**2)continue;
      const dy=measure.dot(frame.u);
      if(Math.abs(dy+audio.height)>4.1)continue;
      const distance=Math.sqrt(square);
      const lorry=car.kind>=4;
      const power=clamp((car.speed-2)/23)*smooth((78-distance)/26)*(lorry?1.23:1);
      const level=power/(1+square/182);
      if(level<.0001)continue;
      let voice=voices.find(slot=>slot.id===car.id);
      if(!voice){
        // Reuse forgotten voices first. Two drivers arriving in the same
        // frame should not inherit one another's bearings.
        let oldest=voices[0];
        for(const slot of voices)if(slot.level<oldest.level||slot.id<0)oldest=slot;
        if(oldest.level>level)continue;
        voice=oldest;
      }
      voice.active=true;voice.id=car.id;voice.lorry=lorry;voice.level=level;
      voice.x=p.x+measure.dot(frame.r)*sign;
      voice.z=p.z-measure.dot(frame.f)*sign;
      voice.height=dy+audio.height;
      const radial=car.link.tangent(car.s,tangent).dot(measure)*car.speed/Math.max(1,distance);
      voice.rate=(lorry?.78:1)*(.79+.009*car.speed)*343/(343+radial);
    }
    for(const voice of voices)if(!voice.active){voice.id=-1;voice.level=0;}
    return audio;
  };
}
