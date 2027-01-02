import { coat, end, mix, side, sides, unit, up, type Finish, type Panels, type Point } from './mesh';
import type { Shape } from './dimensions';
import { belt } from './coachwork';
import { latch, trailing } from './door-skins';
import { clamp, lerp, pressing, sheet, type Die } from './press';
import { permitTile, vanTile } from './atlas';
import { doorMirror, roofTrim, wipers } from './hardware';

const arch=(t:number)=>4*t*(1-t);
const rake=(s:Shape,e:number,t:number)=>e<0?
  lerp(s.screen+.064,s.brow+.053,t)-.044*arch(t):
  lerp(s.hatch-(s.kind===4?.095:.060),s.crown-.045,t)+(s.kind===4?.021:.043)*arch(t);

// The glass bends both across the car and up it. Move the top edge inboard
// as the pillars turn onto the roof. Keep the lower corner buried in the
// pressed shoulder so there is no daylight under the base of the screen.
function flank(s:Shape,k:number,z:number,t:number,d=0):Point {
  const u=(z-rake(s,-1,t))/(rake(s,1,t)-rake(s,-1,t));
  const crown=arch(u);
  const x=lerp(s.w-.060,s.w-s.inset-.011,t)+.018*arch(t)-.016*(1-crown);
  const y=lerp(belt(s,z)-.039,s.height-.099,t)+.034*t*crown;
  return [k*(x+d),y+.18*d,z];
}

function post(s:Shape,k:number,e:number,t:number,u:number):Point {
  const p=flank(s,k,rake(s,e,t),t);
  const rise=lerp(.023,.036,t);
  // A rounded triangular section rather than a diagonal face. The last
  // sample is also the edge of the screen and of the rolled roof gutter.
  return [p[0]-k*(.067*u-.012*arch(u)),p[1]+rise*u,
    p[2]+e*(lerp(.066,.049,t)*u+.009*arch(u))];
}

function screen(s:Shape,e:number):Die {
  return (u,v,d)=>{
    const t=1-v,curve=arch(u);
    const p=post(s,1,e,t,1);
    const bow=s.kind===4&&e>0?.023:s.kind>3?.038:e<0?.094:.071;
    return [(u*2-1)*(p[0]+d*.18), p[1]+curve*lerp(.054,.029,t)+d*.53,
      p[2]+e*(curve*(bow+.026*arch(t))+.84*d)];
  };
}

function frame(m:Panels,s:Shape,k:number) {
  const wall:Die=(u,v,d)=>{
    const t=1-v;
    return flank(s,k,lerp(rake(s,-1,t),rake(s,1,t),u),t,d);
  };
  sheet(m,wall,side(k),coat.body,12,6);
  for(const e of sides){
    const toward=unit(k,.37,e*.84);
    sheet(m,(u,v)=>post(s,k,e,1-v,u),toward,coat.body,4,6);
  }
  const start=post(s,k,-1,1,1),finish=post(s,k,1,1,1);
  const roll:Die=(u,v,d)=>{
    const p=mix(post(s,k,-1,1,u),post(s,k,1,1,u),v);
    p[0]+=k*(.016*arch(v)+d*.7);
    p[1]+=.034*arch(v)+.006*arch(u)*arch(v)+.72*d;
    return p;
  };
  sheet(m,roll,unit(k,.83,0),coat.body,4,9);
  const root=(u:number,v:number,d:number)=>roll(.77+u*.123,v,d+.002);
  sheet(m,root,up,coat.seal,1,9);
  // Front and rear edges follow the actual header rails of the two panes.
  const roof:Die=(u,v,d)=>{
    const f=screen(s,-1)(.5+.5*k*u,0,0);
    const r=screen(s,1)(.5+.5*k*u,0,0);
    const p=mix(f,r,v);
    p[0]=lerp(start[0],finish[0],v)*u+k*.016*u*arch(v);
    p[1]+=.034*arch(v)+d;
    return p;
  };
  sheet(m,roof,up,coat.body,7,9);
}

function quarterLight(m:Panels,s:Shape,k:number,glass:Finish) {
  const van=s.kind===4,truck=s.kind===5,taxi=s.kind===2,wagon=s.kind===3;
  const top=truck?.938:.957;
  const mid=latch(s);
  const seam=(t:number)=>mid+(s.kind===0?.084:van?.009:.046)*t;
  const divider=(t:number)=>trailing(s)+.044*t;
  const open=(t:number)=>rake(s,-1,t)+.043;
  const back=(t:number)=>{
    if(s.kind===0)return rake(s,1,t)-lerp(.325,.139,t)+.053*arch(t);
    const returnWidth=truck?.096:van?.122:wagon?.138:.134;
    return rake(s,1,t)-lerp(returnWidth,returnWidth*.64,t);
  };
  const ends=truck?[open,back]:wagon?[open,seam,divider,back]:[open,seam,back];
  const bottom=(z:number)=>s.kind<4?.086+.028*(z-s.screen)/(s.hatch-s.screen)
    +(s.kind===0?.047*clamp(z/1.76)**3:0):.069;
  const run:Die=(u,v,d)=>{
    const z=lerp(open(.10),back(.138),u);
    return flank(s,k,z,bottom(z)-v*(s.kind<4?.036:.023),d+.012);
  };
  const trim=taxi?coat.bright:s.kind===1||wagon?coat.satin:coat.rubber;
  pressing(m,run,side(k),back(.138)-open(.10),s.kind<4?.020:.026,.009,[
    [0,-.008,coat.seal],[.002,.002,trim],[.005,.004,coat.seal],
  ],12,1);

  for(let j=1;j<ends.length;j++){
    if(van&&j===2){cargoSide(m,s,k);continue}
    const l=ends[j-1],r=ends[j];
    const padA=j===1?0:taxi?.049:.036;
    const padB=j===ends.length-1?0:taxi?.049:.036;
    const at:Die=(u,v,d)=>{
      const low=bottom(lerp(l(.1),r(.1),u));
      const t=lerp(top,low,v);
      const z=lerp(l(t)+padA,r(t)-padB,u);
      return flank(s,k,z,t,d);
    };
    const width=r(.5)-l(.5)-padA-padB;
    const radius=s.kind===0&&j===2?.112:s.kind===0?.058:taxi?.027:.048;
    pressing(m,at,side(k),width,s.height-s.waist-.087,radius,[
      [0,.001,coat.recess],[.005,.016,coat.seal],[.013,.018,coat.rubber],
      [.018,.010,coat.void],[.026,.010,glass],
    ],4,4,3);
    // A narrow rain deflector over the opening windows. Its return is
    // seated in the top seal. Leave the fixed rear light uncovered.
    if((s.kind===0&&j===1)||(wagon&&j<=2)||van){
      const lip:Die=(u,v,d)=>{
        const t=(.035+v*(van?.046:.072))+.047*(1-clamp(u*11))**2;
        return at(.058+.898*u,t,d+.011*v);
      };
      pressing(m,lip,side(k),width*.89,.035,.013,[
        [0,.012,coat.seal],[.004,.019,coat.rubber],[.008,.018,coat.plastic],
      ],6);
    }
  }
  if(truck)return;
  for(const zAt of wagon?[seam,divider]:[seam]){
    const post:Die=(u,v,d)=>flank(s,k,zAt(1-v)+(u-.5)*.079,1-v,d);
    if(!taxi&&!van)sheet(m,(u,v)=>post((u-.5)*1.34+.5,.039+.89*v,.006),side(k),coat.seal,2,6);
    sheet(m,(u,v)=>post(.468+.064*u,v,.008),side(k),coat.void,1,7);
  }
}

// Split the original delivery mark at the door return. Both sides read in
// the same direction and the panel gap runs between the emblem and type.
function cargoSide(m:Panels,s:Shape,k:number) {
  const join=trailing(s);
  const [x,y,r,b]=vanTile;
  const cut=lerp(x,r,.528);
  for(const [z0,z1,u0,u1] of [[1.03,.017,x,cut],[-.017,-.925,cut,r]]){
    sheet(m,(u,v)=>flank(s,k,join+k*lerp(z0,z1,u),lerp(.704,.225,v),.009),
      side(k),coat.vinyl,4,5,[u0,y,u1,b]);
  }
  for(const z of [latch(s)+.024,join]){
    sheet(m,(u,v)=>flank(s,k,z+.008*(u-.5),.939*(1-v),.007),side(k),coat.seal,1,7);
  }
  const rail:Die=(u,v,d)=>flank(s,k,lerp(-.48,2.002,u),.872-.061*v,d);
  pressing(m,rail,side(k),2.48,.06,.019,[[0,.003,coat.lip],[.007,.015,coat.recess]],6,1);
}

function windscreen(m:Panels,s:Shape,e:number,glass:Finish) {
  const die=screen(s,e);
  const rear=e>0,van=s.kind===4;
  const view:Point=[0,s.kind>3?.31:.78,e];
  sheet(m,die,view,coat.body,12,6);
  if(rear&&s.kind===5)return;
  const split=van&&rear;
  const h=Math.hypot(s.height-s.waist-.093,rear?s.hatch-s.crown:s.brow-s.screen);
  const panes=split?2:1;
  for(let i=0;i<panes;i++){
    const a=split?(i?.516:.031):.022;
    const b=split?(i?.969:.484):.978;
    const window:Die=(u,v,d)=>die(lerp(a,b,u),lerp(.045,.954,v),d);
    pressing(m,window,view,(2*s.w-s.inset-.17)*(b-a),h,.063,[
      [0,.002,coat.recess],[.006,.013,coat.seal],[.013,.014,coat.rubber],
      [.019,.009,coat.void],[.035,.009,split?[...coat.windows,[0,0,0]]:glass],
    ],split?5:10,5,3);
  }
  if(split)sheet(m,(u,v)=>die(.497+.006*u,v,.008),end(e),coat.seal,1,7);
  if(!rear){
    const width=.036/(2*s.w-s.inset-.17);
    const mark:Die=(u,v)=>die(.5+(.5-u)*width,.135+v*.036/h,.012);
    sheet(m,mark,end(-1),coat.vinyl,1,1,permitTile(s.kind));
  }
  if(rear&&s.kind!==0){
    const head=van||s.kind===3?.104:.842;
    const stop:Die=(u,v,d)=>die(.386+.228*u,head+.047*v,d);
    pressing(m,stop,end(e),.316,.032,.014,[
      [0,.011,coat.void],[.004,.015,coat.seal],[.008,.016,coat.stop],
    ],4);
  }
  if(!rear||s.kind===0||s.kind===3||van)wipers(m,s,e,die);
}

export function greenhouse(m:Panels,s:Shape,rest:Point) {
  const glass:Finish=[...coat.windows,rest];
  for(const k of sides) {
    frame(m,s,k);
    quarterLight(m,s,k,glass);
    windscreen(m,s,k,glass);
    doorMirror(m,s,k);
  }
  roofTrim(m,s);
}
