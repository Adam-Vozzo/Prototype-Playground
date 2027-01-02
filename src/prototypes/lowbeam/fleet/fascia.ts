import { coat, Panels, down, end, sides, side, type Point, type Finish, type Rect } from './mesh';
import { plateTile } from './atlas';
import type { Shape } from './dimensions';
import { noseZ, tailZ, width } from './body';
import { lampHousings } from './lamp-housings';

// Face-on markings use a common top-left UV origin, also on the oncoming side.
export function badge(m:Panels,dir:number,z:number,x:number,y:number,w:number,h:number,f:Finish,uv?:Rect) {
  const dx=dir*w*.5;
  m.patch([x-dx,y+h/2,z],[x+dx,y+h/2,z],[x+dx,y-h/2,z],[x-dx,y-h/2,z],f,end(dir),uv);
}

// The backing of one rear lamp per side doubles as its distant image.
// UV stores the corner offset in metres so the optical centre stays put.
export function rearCluster(m:Panels,z:number,x:number,y:number,w:number,h:number) {
  badge(m,1,z,x,y,w,h,coat.cluster,[-w*.5,h*.5,w*.5,-h*.5]);
}

export function plate(m:Panels,s:Shape,dir:number,z:number,y:number,x=0) {
  const scale=s.kind===5?1.13:1;
  m.box(x,y,z,.386*scale,.192*scale,.026,coat.seal);
  badge(m,dir,z+.014*dir,x,y,.354*scale,.168*scale,coat.plate,plateTile(s.kind));
  if(dir===1) m.box(x,y+.104*scale,z+dir*.008,.256,.016,.049,coat.bright);
}

function bumper(m:Panels,s:Shape,dir:number) {
  const van=s.kind===4, truck=s.kind===5;
  // The plate and reflector faces are the outermost points of the shell.
  const z=dir<0?s.front+.032:s.rear-.006;
  const length=truck?.331:van?.322:.364;
  const low=s.sill+.017, top=truck?.652:van?.553:dir===1?.505:.488;
  const dark=van||truck||s.kind===3;
  const middle=dark?coat.plastic:s.kind===2?coat.seal:coat.recess;
  const shell=dark?coat.cladding:coat.body;
  const sections:[number,number,number,Finish][]=[
    [low,.088,.054,coat.tread],[low+.053,.047,.014,shell],
    [top-.142,.009,.006,shell],[top-.117,.001,0,middle],
    [top-.058,.001,0,middle],[top-.044,.009,.004,s.kind===2?coat.bright:shell],
    [top,.038,.035,shell],
  ];
  let last:Point[]|undefined;
  for(const [y,inset,depth,f] of sections) {
    const ring=m.section(0,y,z-dir*(length+depth)*.5,2*(s.w-inset),length-depth,.119);
    if(last) m.connect(last,ring,f); else m.cap(ring,coat.tread,down);
    last=ring;
  }
  m.cap(last!,shell);
  if(dir===-1) {
    badge(m,dir,z-.003,0,low+.111,s.w*1.20,.113,coat.void);
    badge(m,dir,z-.005,0,low+.107,s.w*1.18,.012,coat.iron);
    for (const k of sides) {
      badge(m,dir,z-.002,k*s.w*.746,low+.105,.188,.087,coat.seal);
      badge(m,dir,z-.004,k*s.w*.746,low+.107,.149,.05,s.kind===3?coat.amber:coat.clear);
    }
    plate(m,s,dir,z-.018,truck?.485:van?.38:.345);
  } else {
    for (const k of sides) badge(m,dir,z+.006,k*s.w*.748,top-.09,.139,.039,coat.reflector);
  }
}

function headlights(m:Panels,s:Shape) {
  const z=noseZ(s), van=s.kind===4,truck=s.kind===5;
  const y=truck?.874:van?.735:s.nose-.125;
  const h=truck?.196:van?.174:.137;
  const w=truck?.406:van?.401:s.kind===2?.348:.445;
  const x=s.w-.097-w*.5, inner=x-w*.5-.027;
  const grille=truck?.357:van?.25:s.kind===0?.092:s.kind===2?.223:.153;
  const center=y+(truck?.094:van?.048:s.kind===2?-.018:0);
  const bright=s.kind===1||s.kind===2||truck;
  m.box(0,center,z-.012,inner*2+.041,grille+.03,.035,bright?coat.bright:coat.recess);
  badge(m,-1,z-.032,0,center,inner*2,grille,coat.void);
  if(s.kind===2) {
    for (let i=-7;i<=7;i++) badge(m,-1,z-.034,i*.049,center,.013,grille-.012,coat.satin);
  } else {
    const bars=truck?5:van?4:s.kind===0?1:3;
    for(let i=1;i<=bars;i++) badge(m,-1,z-.034,0,center+grille*(i/(bars+1)-.5),inner*2-.015,
      truck?.023:.012,bright?coat.satin:coat.plastic);
  }
  for(const k of sides) {
    m.box(k*x,y,z-.017,w+.035,h+.038,.044,coat.seal);
    badge(m,-1,z-.041,k*x,y,w+.008,h+.014,coat.satin);
    const lamp=w-.108;
    badge(m,-1,z-.044,k*(x-.054),y,lamp,h,coat.head);
    badge(m,-1,z-.047,k*(x-.083),y,.009,h,coat.iron);
    badge(m,-1,z-.046,k*(x+w*.5-.10),y,.014,h+.009,coat.seal);
    badge(m,-1,z-.045,k*(x+w*.5-.047),y,.087,h-.003,coat.turn);
    m.patch([k*(s.w-.084),y+h*.48,z-.037],[k*(s.w-.012),y+h*.47,z+.153],
      [k*(s.w-.013),y-h*.48,z+.153],[k*(s.w-.084),y-h*.48,z-.037],coat.turn,side(k));
    // Flush side repeater over the trailing edge of the wheel opening.
    const fy=truck?1.08:van?.896:.76, fz=s.axles[0]+s.radius*.68;
    const fx=width(s,fy,fz);
    m.box(k*fx,fy,fz,.034,.061,.149,coat.seal);
    const lens=k*(fx+.019);
    m.patch([lens,fy+.022,fz-.065],[lens,fy+.022,fz+.065],
      [lens,fy-.022,fz+.065],[lens,fy-.022,fz-.065],coat.turn,side(k));
  }
}

function tailLights(m:Panels,s:Shape) {
  const z=tailZ(s),van=s.kind===4,estate=s.kind===3;
  const y=[.682,.707,.706,.792,.771][s.kind];
  const w=[.389,.526,.461,.166,.151][s.kind], h=[.19,.154,.174,.393,.381][s.kind];
  const x=s.w-.086-w*.5;
  if(van||estate) {
    const half=s.w-.30;
    m.box(0,y-.008,z+.009,half*2,.339,.024,coat.recess);
    m.box(0,y+.115,z+.035,.469,.046,.058,coat.plastic);
    plate(m,s,1,z+.039,y-.019);
    badge(m,1,z+.022,0,y+.141,half*2,.016,coat.satin);
    if(van) {
      badge(m,1,z+.026,0,1.033,1.728,.099,coat.gold);
      badge(m,1,z+.027,0,.964,1.722,.03,coat.blue);
      badge(m,1,z+.033,0,.998,.016,.24,coat.seal);
    }
  } else {
    const gap=x-w*.5;
    m.box(0,y,z+.009,2*gap+.026,h+.032,.026,s.kind===0?coat.plastic:coat.recess);
    badge(m,1,z+.026,0,y+h*.5+.031,2*(s.w-.143),.016,s.kind===0?coat.seal:coat.bright);
    plate(m,s,1,z+.029,y-.017);
    badge(m,1,z+.024,0,y-h*.5-.025,gap*2+.013,.01,coat.seal);
    if(s.kind!==0) {
      // Small cast trim set into the folded edge of the boot lid.
      badge(m,1,z+.005,.481,y+h*.5+.077,.148,.028,coat.iron);
      for(let i=0;i<4;i++) badge(m,1,z+.007,.434+i*.031,y+h*.5+.079,.021,.016,coat.bright);
    }
  }
  for(const k of sides) {
    m.box(k*x,y,z+.019,w+.035,h+.034,.044,coat.seal);
    if(van||estate) {
      for(const [lo,hi,f] of [
        [-.48,-.26,coat.clear],[-.24,.06,coat.tail],[.084,.275,coat.turn],[.30,.49,coat.tail],
      ] as const) badge(m,1,z+.047,k*x,y+h*(lo+hi)*.5,w-.009,h*(hi-lo),f);
    } else if(s.kind===0) {
      badge(m,1,z+.046,k*x,y+.037,w-.009,.098,coat.tail);
      badge(m,1,z+.046,k*(x+w*.01),y-.052,w*.36,.063,coat.tail);
      badge(m,1,z+.046,k*(x+w*.344),y-.052,w*.282,.063,coat.turn);
      badge(m,1,z+.046,k*(x-w*.35),y-.052,w*.263,.063,coat.clear);
    } else {
      const outer=w*.195;
      const inset=w*.155;
      const lens=w-outer-inset-.033;
      badge(m,1,z+.047,k*(x+w*.5-outer*.5-.004),y,outer,h-.014,coat.turn);
      badge(m,1,z+.047,k*(x-w*.5+inset*.5+.005),y-.024,inset,h-.061,coat.clear);
      const dx=x+(inset-outer)*.5;
      badge(m,1,z+.047,k*dx,y+.027,lens,h-.067,coat.tail);
      badge(m,1,z+.047,k*dx,y-h*.34,lens,h*.238,s.kind===2?coat.tail:coat.marker);
      badge(m,1,z+.048,k*dx,y+.027,.012,h-.063,coat.reflector);
    }
    rearCluster(m,z+.043,k*x,y,w+.012,h+.01);
    // Thin side return keeps the lamps visible as the player draws level.
    const pt=(dz:number,v:number,lift:number):Point=>{
      const x=dz<=0 ? s.w-.064 : Math.max(s.w-.065,width(s,y-.28*h,z-dz));
      return [k*(x+lift),y+v*h*(1-dz*.49),z-dz];
    };
    const wrap=(lo:number,hi:number,f:Finish,lift:number)=>{
      const stops=[-.04,.002,.066,.126,.186];
      for(let j=1;j<stops.length;j++) {
        const a=stops[j-1],b=stops[j];
        m.patch(pt(a,hi,lift),pt(b,hi,lift),pt(b,lo,lift),pt(a,lo,lift),f,side(k));
      }
    };
    wrap(-.55,-.46,coat.seal,.008);
    if(van||estate) {
      wrap(-.46,-.236,coat.reflector,.009);
      wrap(-.236,.074,coat.marker,.009);
      wrap(.074,.285,coat.turn,.009);
      wrap(.285,.455,coat.marker,.009);
    } else {
      wrap(-.46,-.184,coat.turn,.009);
      wrap(-.184,.455,coat.marker,.009);
    }
    wrap(.455,.55,coat.seal,.008);
  }
}

export function fascia(m:Panels,s:Shape) {
  if(m.near)return lampHousings(m,s);
  bumper(m,s,-1);
  headlights(m,s);
  if(s.kind<5) {
    bumper(m,s,1);
    tailLights(m,s);
  }
}
