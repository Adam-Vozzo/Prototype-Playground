import { spur } from '../freeway/spur.ts';
import { parkedCars, parkedInRow, parkingOffset, plaza as lot } from '../parking-area/plan.ts';
import type { Roadside } from '../freeway/service-sites.ts';
import type { Drive } from '../drive.ts';
import type { Navigation, Place } from '../freeway/navigation.ts';
import { parkingCentre,inParkingBox,parkingBox } from '../freeway/parking-box.ts';
import { clamp, smooth } from '../route.ts';
import { panel } from './hardware.ts';
import { black, label, line, mint, paper, shape, sodium, type Ink } from './ink.ts';
import { station } from './service.ts';

export const parking=(p:Place)=>p.kind!=='toll'&&p.kind!=='sprint';
const hall=(p:Place)=>p.kind==='garage'||p.kind==='meet';
const blue='#82ebff';

// A parking sign takes the same space as a Night Owl lens. The pump and
// the P remain different shapes even when both are lit in the GPS colour.
export function sign(c:Ink,p:Place,x:number,y:number,selected:boolean,tiny:boolean){
  if(p.kind==='fuel')return station(c,x,y,selected,tiny);
  c.save();c.translate(x,y);
  if(tiny)c.scale(1.15,1.15);
  panel(c,-11,-11,22,22,4,black);
  panel(c,-9,-9,18,18,2,selected?mint:paper);
  if(!selected)panel(c,-7.5,-7.5,15,15,1,'#1e5360');
  label(c,'P',0,5.6,16,selected?black:paper,'center',13);
  c.restore();
}

export function approach(nav:Navigation,d:Drive){
  if(nav.steps?.[1]?.link===spur.road||nav.link.id===spur.road&&(nav.steps?.[0]?.to===0||d.roadSpeed< -1))return;
  for(const place of nav.places){
    if(place.link!==nav.link.id||!parking(place))continue;
    const ahead=place.s-nav.s,fuel=place.kind==='fuel';
    const limit=fuel?160:116;
    if(ahead>(fuel?310:240)||ahead < -limit)continue;
    // Leave the ordinary map up on a drive past, including the launch on
    // Quay Line. A destination behind us may be a full lap away.
    const selected=nav.target?.id===place.id;
    const chosen=selected&&nav.path.length===1;
    const aisle=d.x < -4.8||d.freeway?.visit?.inside;
    if(!aisle&&(d.reverse?ahead>0:ahead<0&&!chosen))continue;
    const slowing=!nav.target&&d.x<0&&d.speed<11&&ahead<74;
    const backing=d.reverse&&d.x<0&&(!nav.target||selected);
    const detail=ahead<limit&&(aisle||chosen||backing||slowing);
    if(!detail&&(nav.target||ahead<0))continue;
    return {place,ahead,detail,selected,limit};
  }
}

type Approach=NonNullable<ReturnType<typeof approach>>;

// A road-relative lane diagram. The centre stripe remains fixed while the
// dart moves across the deck. Compress distance further from the car so
// the mouth and the stopping box fit on one small LCD at the same time.
// Dimensions in road metres from service-sites.ts and visit.ts. Keep the
// survey and its traffic simulation out of the initial instrument import.
export function drawApproach(c:Ink,d:Drive,stop:Approach,small:boolean){
  const {place,ahead,selected,limit}=stop,building=hall(place),fuel=place.kind==='fuel';
  const visit=d.freeway?.visit;
  const park=place.kind==='rest',across=park?1.84:4;
  const stall=park&&parkedInRow(d.x,ahead,d.yaw);
  const centre=parkingCentre(building),half=parkingBox.length;
  const x=centre*across,car=d.x*across;
  const y=d.reverse?-51:Math.min(5,-21+Math.abs(ahead)*.62);
  const at=(s:number)=>{
    const m=ahead+s;
    return y-m*(.18+50/(25+Math.abs(m)));
  };
  const linedUp=building?d.x>=-13.68&&d.x<=-7.72:Math.abs(d.x-centre)<parkingBox.width;
  const aligned=stall||(!building||visit?.inside)&&inParkingBox(building,d.x,ahead);
  const closed=place.kind==='garage'&&(visit?.shutter??0)*4.22<1.96;
  const travel=d.reverse?-1:1,remaining=ahead*travel;
  const past=remaining<=-half;
  const missed=building&&visit?.alongside&&!visit.inside||past&&d.x>=-4.8;
  const leaving=visit?.stopped||past&&!stall;
  const tone=leaving?'#92abb7':mint;
  const side=-4.8*across;

  // The opposing deck stays on the right even on the return journey.
  c.fillStyle='#213949';c.fillRect(6.6*across,-80,9.6*across,106);
  c.fillStyle='#335663';c.fillRect(side,-80,-side*2,106);
  line(c,-side,-80,-side,25,1.8,paper);
  line(c,6.6*across,-80,6.6*across,25,1.4,'#5c798a');
  c.setLineDash([6,5]);
  line(c,11.4*across,-80,11.4*across,25,1.2,'#7f9ba8');
  line(c,0,-80,0,25,1.6,'#c7dbdc');
  c.setLineDash([]);
  for(const lane of (park?[17,26]:[36,55]))shape(c,'#78969f',lane-4,-12,lane,-9,lane+4,-12,lane+4,-9,lane,-5,lane-4,-9);
  if(!park)shape(c,'#a5c5c9',5,-55,10,-61,15,-55,15,-51,10,-56,5,-51);

  // Follow the left flare to the island or through the open-ended hall.
  c.beginPath();c.moveTo(side,at(-limit));
  for(let s=-limit;s<=limit;s+=4){
    const t=fuel?(limit-Math.abs(s))/108:Math.min((s+limit)/68,(limit-s)/67);
    const width=park?Math.min(-lot.kerb-4.8,36*smooth(t)):Math.min(building?10.4:6.65,11.2*smooth(t));
    c.lineTo(side-width*across,at(s));
  }
  c.fillStyle='#185253';c.fill();
  c.lineWidth=1.8;c.strokeStyle='#a9dddd';c.stroke();
  line(c,side,-80,side,at(limit),1.6,paper);
  line(c,side,at(-limit),side,25,1.6,paper);
  c.setLineDash([3,4]);line(c,side,at(limit),side,at(-limit),1.4,'#a7d4cc');c.setLineDash([]);
  if(park){
    const lhs=(lot.row-lot.stall/2)*across,span=lot.stall*across;
    const row=parkedCars(place as Roadside);
    for(const k of [-1,1])for(let j=1;j<=lot.count;j++){
      const slot=j*k,z=parkingOffset(slot);
      const top=at(-z+lot.step/2),h=at(-z-lot.step/2)-top;
      if(h<1.08||top>25||top+h< -80)continue;
      c.fillStyle=row.some(car=>car.slot===slot)?'#58747f':'#113041';
      c.fillRect(lhs,top,span,h);
      line(c,lhs,top,lhs+span,top,.61,'#bbd6d5');
    }
    c.fillStyle='#6c5b41';
    c.fillRect((lot.kerb-4.5)*across,at(39),4.5*across,at(-39)-at(39));
    for(const s of [-4.4,4.4]){
      c.setLineDash([1.6,1.6]);
      line(c,lot.kerb*across,at(s),-12*across,at(s),2.5,'#b5d8d6');
      c.setLineDash([]);
    }
  }
  if(building){
    const outer=-15.2*across,inner=-6.15*across;
    for(const edge of [outer,inner])line(c,edge,at(-20.5),edge,at(20.5),3.5,paper);
    if(closed){
      for(const end of [-20.5,20.5])line(c,outer,at(end),inner,at(end),3,sodium);
    }
  }
  const top=at(half),bottom=at(-half),width=parkingBox.width*across;
  c.fillStyle=aligned?'#439b87':'#173444';
  c.fillRect(x-width,top,width*2,bottom-top);
  c.strokeStyle=tone;c.lineWidth=2;c.strokeRect(x-width,top,width*2,bottom-top);
  const bay=at(0);
  if(bay>=-80&&bay<=25){
    const sy=clamp(bay,-65,9);
    if(!park)line(c,-71,sy,x-width,bay,1.5,fuel?blue:tone);
    sign(c,place,-71,sy,!leaving&&selected,small);
  }

  if(!missed&&!aligned&&(!park||d.x> -12)&&(leaving?d.x < -4.8:!linedUp&&d.x>centre)){
    // The workshop side wall is solid. Both turns belong beyond its posts.
    const move=leaving?1:-1;
    const bend=clamp(move*(14-remaining),building?39:0,fuel?80:60);
    c.save();c.translate((x+side)/2,at(move*travel*bend));c.scale(-move,travel);
    shape(c,leaving?paper:mint,11,10,11,5,0,-6,5,-6,5,-10,-10,-10,-10,5,-6,5,-6,0,4,10);
    c.restore();
  }
  let cue=d.x>0?'KEEP LEFT':d.x<centre?'ALIGN RIGHT':'PARK LEFT';
  if(linedUp&&Math.abs(d.x-centre)<parkingBox.width)cue=d.reverse?'BACK IN':'EASE IN';
  if(aligned)cue='STOP';
  if(leaving)cue=building&&visit?.inside?'EXIT':'MERGE RIGHT';
  if(past&&!visit?.stopped&&!visit?.departing&&d.x<-4.8&&Math.abs(ahead)<18)cue=d.reverse?'PULL UP':'BACK UP';
  if(park&&d.x< -12.6&&!stall)cue=visit?.departing?'EXIT AT ENDS':'FIND A SPACE';
  if(stall)cue='STOP';
  if(visit?.stopped&&d.speed<parkingBox.stopSpeed)cue='PARKED';
  if(missed)cue='MISSED';
  // A bumper contact can last only one tick. Wait for usable clearance
  // before telling a driver at the threshold to continue.
  if(closed&&linedUp&&remaining>0&&remaining<28)cue='HOLD';
  if(visit?.blocked&&!linedUp)cue='CLEAR POST';
  return {car,y,cue,done:leaving||missed};
}
