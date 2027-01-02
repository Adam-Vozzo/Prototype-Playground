import { spur } from '../freeway/spur.ts';
import { Vector3 } from 'three';
import type { Drive } from '../drive.ts';
import type { Link } from '../freeway/layout/index.ts';
import type { Navigation } from '../freeway/navigation.ts';
import { clamp, LANE, mod } from '../route.ts';
import { approach, drawApproach, parking, sign } from './approach.ts';
import { chart } from './chart.ts';
import { casework, createCase, diode, keycap, panel, screw, windowGlass } from './hardware.ts';
import { black, dot, hot, label, line, mint, mute, paper, rad, range, ring, shape, sodium, stamp, stops, trip, type Ink } from './ink.ts';

function survey(nav:Navigation){
  // At 16 m per pixel, the two decks would be less than a pixel apart.
  // Follow the connected side and keep the survey indices for GPS paths.
  // A sparse list lets the chart index these links without renumbering.
  const reachable:Link[]=[];
  const side=new Set([nav.link.id]);
  if(nav.links[spur.road])side.add(spur.road);
  if(nav.link.id===spur.road)side.add(spur.from);
  for(const id of side){
    const road=nav.links[id];
    reachable[id]=road;
    for(const next of road.next)side.add(next);
  }
  const active=chart(reachable,nav.places),point=new Vector3();
  const pins=active.pins.map(pin=>{
    const {place}=pin;
    const {x,z}=nav.links[place.link].tangent(place.s,point);
    return {...pin,leftX:z,leftZ:-x,u:0,v:0,r:0};
  });
  // A chosen stop has first use of the glass. Reorder only on a turn or
  // a new GPS selection, not as marks enter and leave the moving chart.
  let road=-1,goal=-1;
  function directory(nav:Navigation){
    if(road!==nav.link.id||goal!==(nav.target?.id??-1)){
      road=nav.link.id;goal=nav.target?.id??-1;
      const priority=({place}:typeof pins[number])=>place.id===goal?-1:
        place.link===road?place.s:nav.link.length+place.id;
      pins.sort((a,b)=>priority(a)-priority(b));
    }
    return pins;
  }
  // At reversing speed there is room for both surveyed carriageways and
  // the actual lateral offset. Reuse the same directory in either view.
  let street:ReturnType<typeof chart>|undefined;
  function draw(c:Ink,nav:Navigation,position:Vector3,scale:number){
    const plan=scale>.5||nav.steps?.some(s=>s.turn)?(street??=chart(nav.links,[])):active;
    plan.draw(c,nav,position,scale);
  }
  return {links:nav.links,places:nav.places,directory,draw};
}

function encoder(c:Ink,x:number,y:number){
  c.save();c.translate(x,y);
  dot(c,0,0,10.3,'#090b0f');
  dot(c,0,0,9.1,stops(c.createLinearGradient(-5,-9,6,9),
    '#6b7379','#e0dfd5','#737d8b','#2b353e','#8a969a'));
  for(let i=0;i<30;i++){
    const a=12*i*rad,x=Math.cos(a),y=Math.sin(a);
    line(c,9*x,9*y,7.3*x,7.3*y,.68,'#151b22');
  }
  dot(c,0,0,6.9,'#080d11');
  dot(c,0,0,5.7,stops(c.createLinearGradient(-4,-5,3,5),'#636d78','#242c35','#0f161b'));
  line(c,-3,-4,-1,-1,1.45,mint);
  c.restore();
}

function receiver(c:Ink,w:number,h:number){
  casework(c,w,h,[12,12,15,14]);
  const trim=stops(c.createLinearGradient(0,155,2,174),'#576370','#343e4c','#10161c');
  panel(c,2,150,w-4,21,[0,0,12,12],trim);
  windowGlass(c,8,8,172,145,5);
  const glass=stops(c.createLinearGradient(0,8,7,153),'#071621','#132b3a','#0f2131','#081421');
  panel(c,8,8,172,145,5,glass);
  screw(c,5,6,-.6);screw(c,w-5,6,.35);
  encoder(c,19,163);
  keycap(c,36,158,23,10,'–');
  keycap(c,62,158,23,10,'+');
  stamp(c,93,166,'#d2d5d1',.62);
  label(c,'NAVI',107,166,9.5,'#c7d1cf','left',28,.21);
  for(let i=0;i<7;i++){
    const x=142+i*5;
    line(c,x+1,166,x+3.5,159,2,'#647280');
    line(c,x,166,x+2.5,159,2.5,'#0a1016');
  }
}

const bearings=['N','NE','E','SE','S','SW','W','NW'];
function compass(c:Ink,angle:number,yaw?:number){
  c.save();c.translate(yaw===undefined?-66:66,-60);
  dot(c,0,0,16.8,'#040e1ce8');ring(c,15.7,0,Math.PI*2,1,'#accbd5a3');
  c.rotate(angle);
  shape(c,'#718395',-4,0,0,12,4,0);
  shape(c,paper,-4,0,0,-12,4,0);shape(c,'#a5d7dd',0,0,0,-12,4,0);
  dot(c,0,0,1.9,'#0b1822');c.restore();
  if(yaw!==undefined){
    // The needle points to map north. The bearing reads the nose of
    // the car, including its yaw, even while backing up.
    const heading=bearings[mod(Math.round(-(angle+yaw)/(45*rad)),8)];
    panel(c,23,-69,26,18,2,'#071421ed');
    label(c,heading,36,-55,14,paper,'center',24);
    return;
  }
  panel(c,-49,-68,13,15,3,'#071421f5');
  label(c,'N',-42.5,-56,12.4,paper,'center',10);
}

function beam(c:Ink,x:number,y:number,angle:number,sprint:boolean,selected:boolean,span:number){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(span/13,1);
  const tone=selected?mint:sprint?hot:sodium;
  if(sprint){
    c.fillStyle=black;c.fillRect(-14,-6,28,12);
    c.fillStyle=tone;
    for(let i=0;i<6;i++)c.fillRect(-12+i*4,i%2?-4:0,4,4);
  }else{
    line(c,-11,0,11,0,6,black);line(c,-10,0,10,0,2,tone);
    for(const p of [-10,10]){
      panel(c,p-4,-7,8,14,1,black);
      c.fillStyle=tone;c.fillRect(p-2,-5,4,10);
    }
  }
  c.restore();
}

function chequer(c:Ink,x:number,y:number){
  c.fillStyle=black;c.fillRect(x-10,y-8,20,16);
  c.fillStyle=paper;
  for(let j=0;j<3;j++){
    for(let i=j%2;i<4;i+=2)c.fillRect(x-8+i*4,y-6+j*4,4,4);
  }
}

const purpose={garage:'GARAGE',meet:'CAR MEET',sprint:'SPRINT',toll:'TOLL GATE',
  vista:'VISTA',rest:'REST STOP',fuel:'NIGHT OWL'};

function location(c:Ink,d:Drive,nav:Navigation|undefined,units:number,tiny:boolean,
    stop?:ReturnType<typeof approach>,detail?:ReturnType<typeof drawApproach>){
  const code=nav?.link.code??(d.rally?'NP':'Q6');
  const name=nav?.link.id===spur.road?d.road.district(d.s):nav?.link.district??d.road.district(d.s);
  const gps=nav?.target,subject=gps??stop?.place,y=subject?41:60;
  const turn=nav?.steps?.[0];
  const crossing=turn?.turn?Math.max(0,turn.to-nav!.s):Infinity;
  const nami=nav?.steps?.[1]?.link===spur.road;
  const clue=nami&&spur.station-nav!.s<440?'↖ TERN PA  '+range(Math.max(0,spur.station-nav!.s),units)
    :nav?.link.id===spur.road?(turn?.to===0?'↓ DOWNHILL':undefined):crossing<440?'↷ U-TURN  '+range(crossing,units):d.roadSpeed< -1&&!d.reverse?'ONCOMING':undefined;
  const title=subject?.name===name?purpose[subject.kind]:name.toUpperCase();
  c.fillStyle='#04101af7';c.fillRect(-86,y-16,172,81-y);
  line(c,-86,y-16,86,y-16,1.2,'#638692');
  panel(c,-83,y-14,34,17,2,'#1b4e4d');
  label(c,code,-66,y,14.8,mint,'center',29,.09);
  label(c,detail?.cue??clue??title,-44,y,tiny?16:14.5,detail||clue?sodium:paper,'left',126,.09);
  if(nav&&subject){
    const nearby=stop&&stop.place.id===subject.id&&(!gps||nav.path.length===1||d.reverse);
    const metres=nearby?Math.abs(stop.ahead):nav.remaining;
    const tone=gps?mint:paper;
    const distance=nearby&&detail?.done?'':metres<500?range(metres,units):trip(metres,units);
    // Give the name back the extra digit cells on the last few metres.
    const width=Math.min(62,distance.length*(tiny?9.5:8.8));
    label(c,subject.name.toUpperCase(),-81,y+19,tiny?15:13,tone,'left',distance?158-width:162,.06);
    if(distance)label(c,distance,81,y+19,tiny?15:13.5,tone,'right',width,.06);
  }
}

function dart(c:Ink,d:Drive,x:number,y:number,local=false){
  c.save();c.translate(x,y);c.rotate(-d.yaw);
  if(local)c.scale(.68,.68);
  shape(c,'#050b14',0,-16,11.5,12,0,8,-11.5,12);
  shape(c,sodium,0,-12,8,9,0,5,-8,9);
  shape(c,'#fff1ab',0,-12,0,5,-8,9);
  if(d.reverse){
    // The nose still shows the car's attitude. Light the tail and give
    // the road behind us more glass instead of turning the chart over.
    shape(c,black,-10,9,0,13,10,9,10,18,0,24,-10,18);
    shape(c,paper,-8,13,0,17,8,13,8,17,0,21,-8,17);
  }
  c.restore();
}

export function createMap(){
  const position=new Vector3(),tangent=new Vector3(),q=new Vector3();
  const housing=createCase(receiver),screen=new Path2D();
  screen.roundRect(-86,-80,172,145,5);
  let network:ReturnType<typeof survey>|undefined;
  const placed:{u:number;v:number;r:number}[]=[];
  let course:Drive['road']|undefined,outline:Path2D;
  return (c:Ink,d:Drive,nav:Navigation|undefined,units:number,pixels:number,tiny:boolean)=>{
    c.transform(1,-.012,.018,1,1,0);
    c.save();c.translate(-94,-88);housing(c,188,174,pixels);c.restore();
    diode(c,40,75,nav?.target?mint:sodium);
    const stop=nav&&approach(nav,d);
    const lower=nav?.target||stop?25:44;
    const offset=d.reverse?-36:4;
    const road=nav?.link??d.road;
    const s=nav?.s??d.s;
    road.at(s,d.x,0,position);road.tangent(s,tangent);
    const angle=Math.atan2(-tangent.x,-tangent.z),cos=Math.cos(angle),sin=Math.sin(angle);
    const scale=nav?(d.reverse?.94:.0625):d.rally?.212:.104;
    function marker(px=q.x,pz=q.z){
      const dx=(px-position.x)*scale,dz=(pz-position.z)*scale;
      const x=dx*cos-dz*sin,y=offset+dx*sin+dz*cos;
      return Math.abs(x)<82&&y>-76&&y<lower-3?{x,y}:null;
    }

    c.save();c.clip(screen);
    if(nav&&stop?.detail){
      const detail=drawApproach(c,d,stop,tiny);
      compass(c,angle,d.yaw);
      dart(c,d,detail.car,detail.y,true);
      location(c,d,nav,units,tiny,stop,detail);
      c.restore();
      return;
    }
    c.save();c.translate(0,offset);c.rotate(angle);
    const spacing=scale*(nav?(d.reverse?32:500):d.rally?100:250);
    const dx=mod(-position.x*scale,spacing),dz=mod(-position.z*scale,spacing);
    c.beginPath();
    for(let i=-5;i<5;i++){
      const x=i*spacing+dx,y=i*spacing+dz;
      c.moveTo(x,-120);c.lineTo(x,120);c.moveTo(-120,y);c.lineTo(120,y);
    }
    c.strokeStyle='#9ce4e522';c.lineWidth=.8;c.stroke();
    ring(c,spacing*2,0,Math.PI*2,1,'#96e1ec29');
    c.scale(scale,scale);c.translate(-position.x,-position.z);
    c.lineCap='round';c.lineJoin='round';
    if(nav){
      if(network?.links!==nav.links||network.places!==nav.places)network=survey(nav);
      network.draw(c,nav,position,scale);
    }else{
      if(course!==d.road){
        course=d.road;outline=new Path2D();
        for(let i=0;i<=course.length;i+=8){
          course.at(i,0,0,q);outline.lineTo(q.x,q.z);
        }
      }
      c.strokeStyle='#070d15';c.lineWidth=10/scale;c.stroke(outline);
      c.strokeStyle='#607784';c.lineWidth=5.5/scale;c.stroke(outline);
      const reach=Math.min(d.remaining,138/scale);
      c.beginPath();
      for(let j=0;j<reach;j+=8){
        road.at(s+j,0,0,q);c.lineTo(q.x,q.z);
      }
      road.at(s+reach,0,0,q);c.lineTo(q.x,q.z);
      c.strokeStyle=mint;c.lineWidth=5.8/scale;c.stroke();
    }
    c.restore();
    if(nav){
      placed.length=0;
      for(const pin of network!.directory(nav)){
        const {place,x,z,leftX,leftZ}=pin;
        const same=place.link===nav.link.id;
        if(same&&place.s<s&&!d.reverse)continue;
        const current=place.id===nav.target?.id&&(!same||nav.path.length===1);
        const p=marker(x,z);if(!p)continue;
        const dx=leftX*cos-leftZ*sin,dy=leftX*sin+leftZ*cos;
        const park=parking(place);
        let u=p.x,v=p.y,room=same||current?13:5;
        if(park){
          room=tiny?15:13;
          const reach=same?33:22;
          u+=reach*dx;v+=reach*dy;
          if(same||current){
            u=clamp(u,-85+room,85-room);v=clamp(v,-79+room,lower-room);
            // Lead gently round the receiver and driver, without a
            // threshold that can throw a pin across the glass in one tick.
            const corner=clamp((u+room-4)/19);
            v+=Math.max(0,-42+room-v)*corner;
            if(same)u-=Math.max(0,u+room+16)*clamp((room+31-Math.abs(v-offset))/18);
          }
          if(Math.abs(u)+room>86||v-room < -80||v+room>lower||
            (v-room < -43&&u+room>23)||Math.hypot(u,v-offset)<room+12)continue;
          if(!same&&!current&&Math.abs(u)<room+6)continue;
        }else if(same){
          // Keep both ends of the gantry visible beside the dart as it
          // crosses the line. The gate stays at its surveyed position.
          room+=7*clamp((22-Math.hypot(u,v-offset))/16);
        }
        if(placed.some(q=>Math.abs(u-q.u)<room+q.r&&Math.abs(v-q.v)<room+q.r))continue;
        pin.u=u;pin.v=v;pin.r=room;
        placed.push(pin);
        if(park){
          const tone=current?mint:place.kind==='fuel'?'#82ebff':mute;
          line(c,p.x,p.y,u,v,1.6,tone);
          if(same&&(current||!nav.target)){
            c.save();c.translate(p.x,p.y);c.rotate(Math.atan2(v-p.y,u-p.x));
            shape(c,tone,9,-5,18,0,9,5);c.restore();
          }
          sign(c,place,u,v,current,tiny);
        }else if(current||same){
          beam(c,p.x,p.y,Math.atan2(-dy,-dx),place.kind==='sprint',current,room);
        }else{
          const colour=place.kind==='sprint'?hot:sodium;
          dot(c,p.x,p.y,5,black);dot(c,p.x,p.y,3.1,colour);
        }
      }
      compass(c,angle,d.yaw);
    }else{
      compass(c,angle);
      if(d.rally){
        for(const bend of d.rally.corners){
          if(bend.apex<s-45||bend.apex>s+760)continue;
          road.at(bend.apex,bend.side*3.5,0,q);
          const p=marker();if(!p)continue;
          dot(c,p.x,p.y,5,black);dot(c,p.x,p.y,3.4,sodium);
        }
      }
      const gate=d.relay?.next;
      if(gate&&gate.at-d.distance<1080){
        road.at(d.start+gate.at,gate.lane*LANE,0,q);
        const p=marker();
        if(p){
          c.save();c.translate(p.x,p.y);
          shape(c,black,-12,-7,12,-7,12,4,0,10,-12,4);
          const x=gate.lane*6;
          line(c,-8,-3,8,-3,2,mute);
          shape(c,mint,x-5,-1,x,2,x+5,-1,x+5,3,x,6,x-5,3);
          c.restore();
        }
      }
      if(d.remaining<132/scale){
        road.at(s+d.remaining,0,0,q);
        const p=marker();if(p)chequer(c,p.x,p.y);
      }
      if(d.mode==='duel'&&Math.abs(d.rivalS-s)<1460){
        road.at(d.rivalS,d.rivalX,0,q);
        const p=marker();
        if(p){
          // Keep exactly one marker visible in close quarters, biased
          // to the rival's side of the lane when running side by side.
          const near=Math.abs(p.y-offset)<23&&Math.abs(p.x)<12;
          if(near){
            const across=(d.rivalX-d.x)*8,along=s-d.rivalS;
            const norm=Math.hypot(across,along)||1;
            p.x+=16*across/norm*(1-Math.abs(p.y-offset)/23);
            p.y=offset+Math.sign(along)*Math.max(Math.abs(along)/norm*22,Math.abs(p.y-offset));
          }
          dot(c,p.x,p.y,7.4,black);dot(c,p.x,p.y,5.6,hot);
          dot(c,p.x-1,p.y-1,1.6,'#ffdac8');
        }
      }
    }
    dart(c,d,0,offset);
    location(c,d,nav,units,tiny,stop);
    c.restore();
  };
}
