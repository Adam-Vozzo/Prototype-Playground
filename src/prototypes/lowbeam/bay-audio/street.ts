import type {RoadsideSound} from '../freeway/foot/listen.ts';
import type {Texture} from './textures.ts';

type PlaceSound=(x:number,y:number,z:number,level:number,cutoff?:number,speed?:number)=>void;
type Source=(name:Texture,pitch:number,radius:number)=>PlaceSound;

// Everything in here is attached to something on the road. Looking left
// at the shutter should move a car behind the listener to the other ear.
export function streetVoices(source:Source){
  const lanes=Array.from({length:4},()=>({
    tyres:source('tyres',1,110),
    motor:source('fan',1,105),
  }));
  const strip=source('ballast',1,4.7), second=source('ballast',.998,5.3);
  const fan=source('fan',.83,5.9), cabinet=source('vending',.91,4.9);
  const street=source('duct',.91,19), deck=source('duct',1.22,14);
  const shore=source('wash',.89,19), crest=source('bluff',.77,12), gust=source('bluff',1.23,17);
  const rainA=source('rain',.79,11),rainB=source('rain',.96,10);
  const roll=source('fan',1.174,23),chain=source('tyres',.56,20);
  let last=-1;

  function update(s:RoadsideSound,clock:number,x:number,z:number,wet:number){
    const garage=s.kind==='garage',covered=garage||s.kind==='meet';
    const apron=s.kind==='rest',high=s.height>7.52;
    const swell=Math.sin(clock*.73)+.47*Math.cos(clock*1.73);
    const roof=covered?1:s.ceiling;
    const open=covered?.31+.52*s.shutter:high?.88:1-.17*roof;
    const filter=garage?1330+s.shutter*2270:high?3190:5650;
    // One tyre and one engine track share the same radial velocity. Fade
    // behind the deck slab and keep the two roads separate on the bridge.
    for(const [i,slot] of lanes.entries()){
      const car=s.voices[i],v=car.level*open;
      slot.tyres(car.x,car.height,car.z,v*(.086+.068*wet),filter,car.rate);
      slot.motor(car.x,car.height+.51,car.z,v*(car.lorry?.119:.074),filter*.47,car.rate);
    }
    if(covered){
      strip(-8.55,4.56,-2.5,.018);
      second(-12.55,4.56,2.5,.021);
      fan(-14.8,1.43,-7.5,.049+.008*swell);
      cabinet(-6.6,.85,2.53,.023);
      // Both shutters travel together. The near motor and chain rise
      // above the fluorescent ballast and settle after the last link.
      if(garage){
        const moving=last>=0&&last!==s.shutter;
        const rate=s.shutter>last?1.05:.84;
        roll(-11,4.42,-20.5,moving?.126:0,481,rate);
        chain(-11,4.13,20.5,moving?.042:0,1750,rate);
        last=s.shutter;
      }
    }else if(apron){
      const peer=s.counter>0?-1:1;
      strip(s.counter+1.83*peer,2.9,.22,s.id===10?.026:.013);
      second(5.7,10,0,high?.014:0);
      // The vending compressor has a much shorter reach than the wind
      // across the gallery. Keep it near the cabinet, on the correct bank.
      cabinet(s.counter+.64*peer,.33,-.66*peer,s.id===10?.047:.03);
      fan(s.counter+.28*peer,2.3,1.75*peer,s.id===3?.057:.015);
    }else if(s.summit){
      cabinet(-20.3,.61,-1.16,.017);
      fan(-21.2,2.92,.72,.023);
      strip(-20.04,2,0,.009);
    }
    const ridge=s.summit;
    const breeze=covered?.002:ridge?.026:high?.024:.009;
    const level=breeze*(1+.21*swell);
    crest(x-5,s.height+2,z-8,level,1320);
    gust(x+8,s.height+.6,z+6,level*(.87+.24*Math.cos(clock*1.49)),1980);
    if(!ridge){
      street(0,0,-11,.023*open,634);
      deck(11.4,0,16,.021*open,791);
      if(!covered&&!high)shore(s.counter-2,-5.5,6,.028+.007*swell,1843);
    }
    const rain=wet*(covered?.009:.019-.013*roof);
    rainA(x-7,s.height+1,z-4,rain*(1+.12*swell),filter);
    rainB(x+4,s.height+1,z+6,rain,filter);
    return {echo:covered?.47:high?.23:.045+roof*.14,wetness:wet*(1-roof),
      tread:apron&&s.height>.18&&!high};
  }
  return update;
}

export function streetAnchor(s:RoadsideSound,key:string,car:number){
  if(key==='can')return [s.counter+(s.counter>0?-1:1),0];
  if(key==='tea')return [-19.7,0];
  if(key==='stub'){
    // Counter-local +X follows the traffic, while walker +Z runs back
    // along it. Both axes turn with the far bank of the footbridge.
    if(s.summit)return [-19.69-.069,1.78];
    const bank=s.counter>0?-1:1;
    if(s.id===10)return [s.counter+.93*bank,2.28*bank];
  }
  if(key==='keys')return [-6.65,2.53];
  if(key==='door'||key==='handle')return [s.carX+.91*Math.cos(s.carYaw),s.carZ-.91*Math.sin(s.carYaw)];
  if(key==='catch'||key==='brace'||key==='latch')return [s.carX+(car===1?1.7:-1.75)*Math.sin(s.carYaw),s.carZ+(car===1?1.7:-1.75)*Math.cos(s.carYaw)];
}
