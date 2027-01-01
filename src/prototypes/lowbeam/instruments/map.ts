import { Vector3 } from 'three';
import type { Drive } from '../drive.ts';
import type { Navigation } from '../freeway/navigation.ts';
import { LANE, mod } from '../route.ts';
import { chart } from './chart.ts';
import { station } from './service.ts';
import { casework, createCase, diode, keycap, panel, screw, windowGlass } from './hardware.ts';
import { black, dot, hot, label, line, mint, mute, paper, rad, range, ring, shape, sodium, stamp, stops, trip, type Ink } from './ink.ts';

const offset=4;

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

function compass(c:Ink,angle:number){
  c.save();c.translate(-66,-60);
  dot(c,0,0,16.8,'#040e1ce8');ring(c,15.7,0,Math.PI*2,1,'#accbd5a3');
  c.rotate(angle);
  shape(c,'#718395',-4,0,0,12,4,0);
  shape(c,paper,-4,0,0,-12,4,0);shape(c,'#a5d7dd',0,0,0,-12,4,0);
  dot(c,0,0,1.9,'#0b1822');c.restore();
  panel(c,-49,-68,13,15,3,'#071421f5');
  label(c,'N',-42.5,-56,12.4,paper,'center',10);
}

function chequer(c:Ink,x:number,y:number){
  c.fillStyle=black;c.fillRect(x-10,y-8,20,16);
  c.fillStyle=paper;
  for(let j=0;j<3;j++){
    for(let i=j%2;i<4;i+=2)c.fillRect(x-8+i*4,y-6+j*4,4,4);
  }
}

function location(c:Ink,name:string,code:string,nav:Navigation|undefined,units:number,tiny:boolean){
  const gps=nav?.target,y=gps?41:60;
  c.fillStyle='#04101af7';c.fillRect(-86,y-16,172,81-y);
  line(c,-86,y-16,86,y-16,1.2,'#638692');
  panel(c,-83,y-14,34,17,2,'#1b4e4d');
  label(c,code,-66,y,14.8,mint,'center',29,.09);
  label(c,name.toUpperCase(),-44,y,tiny?16:14.5,paper,'left',126,.09);
  if(nav&&gps){
    label(c,gps.name.toUpperCase(),-81,y+19,tiny?15:13,mint,'left',97,.06);
    label(c,nav.remaining<500?range(nav.remaining,units):trip(nav.remaining,units),81,y+19,13.5,mint,'right',62,.06);
  }
}

export function createMap(){
  const position=new Vector3(),tangent=new Vector3(),q=new Vector3();
  const housing=createCase(receiver),screen=new Path2D();
  screen.roundRect(-86,-80,172,145,5);
  let network:ReturnType<typeof chart>|undefined;
  let course:Drive['road']|undefined,outline:Path2D;
  return (c:Ink,d:Drive,nav:Navigation|undefined,units:number,pixels:number,tiny:boolean)=>{
    c.transform(1,-.012,.018,1,1,0);
    c.save();c.translate(-94,-88);housing(c,188,174,pixels);c.restore();
    diode(c,40,75,nav?.target?mint:sodium);
    const lower=nav?.target?25:44;
    const road=nav?.link??d.road;
    const s=nav?.s??d.s;
    road.at(s,d.x,0,position);road.tangent(s,tangent);
    const angle=Math.atan2(-tangent.x,-tangent.z),cos=Math.cos(angle),sin=Math.sin(angle);
    const scale=nav?.054:d.rally?.212:.104;
    function marker(px=q.x,pz=q.z){
      const dx=(px-position.x)*scale,dz=(pz-position.z)*scale;
      const x=dx*cos-dz*sin,y=offset+dx*sin+dz*cos;
      return Math.abs(x)<82&&y>-76&&y<lower-3?{x,y}:null;
    }

    c.save();c.clip(screen);
    c.save();c.translate(0,offset);c.rotate(angle);
    const spacing=scale*(nav?500:d.rally?100:250);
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
      if(network?.links!==nav.links)network=chart(nav.links,nav.places);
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
    compass(c,angle);
    if(nav){
      for(const {place,x,z} of network!.pins){
        const current=place.id===nav.target?.id;
        const p=marker(x,z);if(!p)continue;
        if(place.kind==='fuel'){
          // The slip is on the left. Keep the pump off the driver's dart
          // at the few metres where the pull-in control can be used.
          const near=place.link===nav.link.id&&Math.abs(p.x)<20&&Math.abs(p.y-offset)<22;
          const room=tiny?16:13;
          if(!near&&(p.y+room>lower||p.y-room<-80||Math.abs(p.x)+room>86))continue;
          if(near)line(c,p.x,p.y,-24,offset-7,1.7,'#82ebff');
          station(c,near?-24:p.x,near?offset-7:p.y,current,tiny);
        }else if(current){
          dot(c,p.x,p.y,9,black);dot(c,p.x,p.y,7,mint);dot(c,p.x,p.y,3,black);
        }else{
          const colour=place.kind==='sprint'?hot:place.kind==='toll'?sodium:mute;
          dot(c,p.x,p.y,5,black);dot(c,p.x,p.y,3.1,colour);
        }
      }
    }else{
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
    c.save();c.translate(0,offset);c.rotate(-d.yaw);
    shape(c,'#050b14',0,-16,11.5,12,0,8,-11.5,12);
    shape(c,sodium,0,-12,8,9,0,5,-8,9);
    shape(c,'#fff1ab',0,-12,0,5,-8,9);
    c.restore();
    location(c,nav?.link.district??d.road.district(s),nav?.link.code??(d.rally?'NP':'Q6'),nav,units,tiny);
    c.restore();
  };
}
