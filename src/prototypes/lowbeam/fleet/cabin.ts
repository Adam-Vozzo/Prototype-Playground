import { coat, Panels, up, side, end, sides, unit, mix, down, type Finish, type Point } from './mesh';
import { cabTile, vanTile } from './atlas';
import type { Shape } from './dimensions';
import { greenhouse } from './greenhouse';

type Skin = (u:number,v:number)=>Point;
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;

// A single surface for the glass, rubber surround and pillars. The openings have
// their own normals and reflected light rolls across the crowned windscreen.
function pane(m:Panels, pos:Skin, out:Point, vertical:boolean, chrome:boolean, glass:Finish) {
  const edge=vertical?.017:.025;
  const pad=vertical?.03:.052;
  const u0=edge, u1=1-edge, v0=pad, v1=1-pad;
  function band(left:number,bottom:number,right:number,top:number,f:Finish) {
    m.patch(pos(left,top),pos(right,top),pos(right,bottom),pos(left,bottom),f,out);
  }
  const columns=vertical?4:2;
  for(let i=0;i<columns;i++){
    const a=i===0?0:lerp(u0,u1,i/columns), b=i===columns-1?1:lerp(u0,u1,(i+1)/columns);
    band(a,0,b,v0,coat.seal);
    band(a,v1,b,1,coat.seal);
    if(chrome) band(a,-.024,b,0,coat.bright);
  }
  for(const [a,b] of [[v0,.5],[.5,v1]]) {
    band(0,a,u0,b,coat.seal);
    band(u1,a,1,b,coat.seal);
  }
  function normal(u:number,v:number) {
    const a=pos(u+.001,v),b=pos(u-.001,v),c=pos(u,v+.001),d=pos(u,v-.001);
    const x=a[0]-b[0],y=a[1]-b[1],z=a[2]-b[2],i=c[0]-d[0],j=c[1]-d[1],k=c[2]-d[2];
    const n=unit(y*k-z*j,z*i-x*k,x*j-y*i);
    return n[0]*out[0]+n[2]*out[2]<0 ? unit(-n[0],-n[1],-n[2]):n;
  }
  for(let i=0;i<columns;i++) for(let j=0;j<2;j++) {
    const a=lerp(u0,u1,i/columns), b=lerp(u0,u1,(i+1)/columns);
    const c=lerp(v0,v1,j/2), d=lerp(v0,v1,(j+1)/2);
    m.patch(pos(a,d),pos(b,d),pos(b,c),pos(a,c),glass,out,
      [i/columns,1-(j+1)/2,(i+1)/columns,1-j/2],[normal(a,d),normal(b,d),normal(b,c),normal(a,c)]);
  }
}

function mirrors(m:Panels,s:Shape,sign:number) {
  const truck=s.kind===5, taxi=s.kind===2, van=s.kind===4;
  const dz=taxi?-1.62:truck?-3.278:s.screen+.27;
  const py=taxi?.99:s.waist+(truck?.476:van?.237:.139);
  const x=sign*(s.w+(truck?.191:taxi?.018:.071));
  const w=truck?.164:taxi?.155:.197,h=truck?.326:van?.158:.119;
  const l=truck?.134:.137;
  m.tube([sign*(s.w-.12),taxi?.823:py-.099,dz+.005],[x,py-.014,dz],truck?.023:.032,coat.seal);
  if (truck) m.tube([sign*(s.w-.095),py+.39,dz+.06],[x,py+.095,dz],.018,coat.plastic);
  const bottom=m.section(x,py-h*.50,dz,w*.87,l*.88,.027);
  const seam=m.section(x,py-h*.12,dz,w,l,.029);
  const top=m.section(x,py+h*.41,dz,w*.921,l*.92,.031);
  m.connect(bottom,seam,coat.seal);
  m.connect(seam,top,truck?coat.plastic:taxi?coat.bright:coat.body);
  m.cap(bottom,coat.tread,down);
  m.cap(top,truck?coat.plastic:taxi?coat.bright:coat.body);
  const front=dz+l*.5+.001;
  m.patch([x-w*.32,py+h*.34,front],[x+w*.32,py+h*.34,front],
    [x+w*.32,py-h*.37,front],[x-w*.32,py-h*.37,front],coat.mirror,end(1));
}

function roofGear(m:Panels,s:Shape) {
  const h=s.height;
  if(s.kind===2) {
    const a=m.section(0,h-.038,.061,.555,.223,.047);
    const b=m.section(0,h+.021,.061,.539,.211,.044);
    const d=m.section(0,h+.151,.061,.452,.145,.031);
    m.connect(a,b,coat.seal);
    m.connect(b,d,coat.sign);
    m.cap(d,coat.sign);
    for (const sign of sides) {
      const z=.061+sign*.109, q=.061+sign*.077;
      m.patch([-sign*.181,h+.143,q],[sign*.181,h+.143,q],[sign*.181,h+.033,z],[-sign*.181,h+.033,z],
        coat.letters,end(sign),cabTile);
    }
  }
  if(s.kind===3||s.kind===4) {
    for (const sign of sides) {
      const x=sign*(s.w-.275), front=s.brow+.164, rear=s.crown-.091;
      for(const z of [front+.045,(front+rear)/2,rear-.04]){
        m.box(x,h+.012,z,.064,.135,.124,coat.seal);
      }
      m.tube([x,h+.068,front],[x,h+.068,rear],.029,coat.gunmetal,6,coat.plastic);
      if(s.kind===4) for(const z of [front+.43,rear-.43])
        m.box(x*.5,h+.098,z,Math.abs(x)+.089,.046,.071,coat.satin);
    }
  }
  if(s.kind===0) {
    const z=s.crown-.027;
    m.patch([-.68,h-.035,z],[.68,h-.035,z],[.636,h-.025,z+.214],[-.636,h-.025,z+.214],coat.body,up);
    m.box(0,h-.045,z+.194,1.269,.043,.05,coat.lip);
    m.box(0,h-.053,z+.222,.39,.023,.015,coat.stop);
    for(const sign of sides) m.box(sign*.55,h-.076,z+.098,.088,.082,.157,coat.recess);
  }
}

// Right-hand front headrests in the same metre coordinates as the shell.
const rests:Point[]=[
  [.419,1.108,.02],[.418,1.114,.018],[.427,1.15,.008],
  [.423,1.125,.017],[.468,1.539,-.907],[.535,1.97,-2.42],
];

export function cabin(m:Panels,s:Shape) {
  if(m.near)return greenhouse(m,s,rests[s.kind]);
  const glazing:Finish=[...coat.windows,rests[s.kind]];
  const van=s.kind===4,truck=s.kind===5;
  const {w,waist,height,inset,screen,brow,crown,hatch}=s;
  const top=height-.068, base=waist+.001;
  const width=(t:number)=>lerp(w-.058,w-inset,t)+.013*t*(1-t)*4;
  const zFront=(t:number)=>lerp(screen+.059,brow+.021,t);
  const zBack=(t:number)=>lerp(hatch-.058,crown-.035,t);
  const flank=(sign:number,z:number,v:number):Point=>[sign*width(v),lerp(base,top,v),z];
  const corner=(sign:number,e:number,v:number):Point=>[sign*(width(v)-.068),lerp(base+.021,top+.011,v),
    e<0?lerp(screen,brow,v):lerp(hatch,crown,v)];
  for(const sign of sides) {
    const sideAt=(f:number,t:number)=>flank(sign,lerp(zFront(t),zBack(t),f),t);
    const out=side(sign);
    // Inside lining closes subpixel gaps where the curved trims meet the posts.
    const lining=(u:number,v:number):Point=>{
      const p=sideAt(u,v);
      p[0]-=sign*.034;
      return p;
    };
    m.patch(lining(0,0),lining(1,0),lining(1,1),lining(0,1),coat.void,out);
    for(const [v0,v1] of [[-.06,.032],[.935,1]]) {
      m.patch(sideAt(0,v0),sideAt(1,v0),sideAt(1,v1),sideAt(0,v1),coat.body,out);
    }
    for(const e of sides) {
      for(const [a,b] of [[-.045,.032],[.032,.5],[.5,.935],[.935,1]]) {
        const full=e<0?0:1;
        m.patch(sideAt(full,a),corner(sign,e,a),corner(sign,e,b),sideAt(full,b),coat.body,
          unit(sign,.23,e*.74));
      }
    }
    // A continuous side opening with model-specific B and C posts.
    const pillars=truck?[]:s.kind===0?[.475]:van?[-.60]:s.kind===3?[.108,1.056]:[.108];
    const stops=[(v:number)=>zFront(v), ...pillars.map(z=>(v:number)=>z+.035*v), (v:number)=>zBack(v)];
    for(let i=1;i<stops.length;i++) {
      const open=stops[i-1],close=stops[i];
      const d0=i===1?.037:.038, d1=i===stops.length-1?(truck?.069:s.kind===0?.159:.091):.04;
      const strip=(lo:(t:number)=>number,hi:(t:number)=>number,f:Finish)=>{
        for(const [a,b] of [[.032,.484],[.484,.935]]) {
          m.patch(flank(sign,lo(a),a),flank(sign,hi(a),a),flank(sign,hi(b),b),flank(sign,lo(b),b),f,out);
        }
      };
      const post=s.kind===2||van?coat.body:coat.seal;
      strip(open,t=>open(t)+d0,i===1?coat.body:post);
      strip(t=>close(t)-d1,close,i===stops.length-1?coat.body:post);
      if(van&&i===2) {
        strip(t=>open(t)+d0,t=>close(t)-d1,coat.body);
        // The vanTile emblem and wordmark sit on either side of the
        // sliding door's trailing edge. Leave the folded steel exposed.
        const join=.987;
        const at=(z:number,v:number,d=.01):Point=>[sign*(width(v)+d),lerp(base,top,v),join+z];
        const [u0,v0,u1,v1]=vanTile;
        const cut=lerp(u0,u1,.528);
        const graphic=(a:number,b:number,u:number,v:number)=>{
          m.patch(at(sign*a,.712),at(sign*b,.712),at(sign*b,.226),at(sign*a,.226),
            coat.vinyl,out,[u,v0,v,v1]);
        };
        graphic(1.03,.017,u0,cut);
        graphic(-.017,-.925,cut,u1);
        for(const [a,b] of [[.032,.48],[.48,.918]]) {
          m.patch(at(-.007,b,.004),at(.007,b,.004),at(.007,a,.004),at(-.007,a,.004),coat.seal,out);
          m.patch(at(-.016,b),at(-.007,b,.004),at(-.007,a,.004),at(-.016,a),coat.recess,out);
        }
      } else {
        const panel:Skin=(u,v)=>{
          const t=lerp(.032,.935,v);
          return flank(sign,lerp(open(t)+d0,close(t)-d1,u),t);
        };
        pane(m,panel,out,false,s.kind===1||s.kind===2,glazing);
      }
    }
    mirrors(m,s,sign);
  }
  for(const e of sides) {
    const glass:Skin=(u,v)=>{
      const p=mix(corner(-1,e,v),corner(1,e,v),u);
      const arch=4*u*(1-u);
      p[1]+=arch*lerp(.029,.025,v);
      p[2]+=e*arch*(van||truck?.024:.065);
      return p;
    };
    for(const [a,b] of [[-.055,.018],[.94,1]]) {
      for(let i=0;i<4;i++) {
        const u=i/4,v=(i+1)/4;
        m.patch(glass(u,a),glass(v,a),glass(v,b),glass(u,b),coat.body,end(e));
      }
    }
    const window:Skin=(u,v)=>glass(u,lerp(.018,.94,v));
    if(van&&e===1) {
      for (const sign of sides) {
        const offset=sign<0?0:.512;
        // The cargo bulkhead screens the front row.
        pane(m,(u,v)=>window(offset+.488*u,v),end(e),true,false,[...coat.windows,[0,0,0]]);
      }
      for(const [a,b] of [[.018,.483],[.483,.94]])
        m.patch(glass(.488,a),glass(.512,a),glass(.512,b),glass(.488,b),coat.seal,end(e));
    } else {
      pane(m,window,end(e),true,false,glazing);
    }
    if(e===1&&s.kind!==0&&s.kind!==5) {
      const p=window(.5,van?.895:.108);
      m.box(0,p[1],p[2]+.009,van?.227:.29,.025,.034,coat.stop);
    }
    if((e===1&&(s.kind===0||s.kind===3||van))||e===-1) {
      const half=e===-1 ? 2 : 1;
      for(let j=0;j<half;j++) {
        const u=half===1?(van?.54:.476):.09+j*.41;
        const a=window(u,.067),b=window(u+.151,.142),d=window(u+.346,.186);
        for(const pt of [a,b,d])pt[2]+=e*.017;
        m.tube(a,b,.012,coat.seal,4);
        m.tube(b,d,.011,coat.plastic,4);
      }
    }
  }
  // Cambered roof with a rolled gutter on each side.
  function roof(u:number,v:number):Point {
    const x=u*(w-inset-.068), q=1-u*u;
    return [x,top+.011+q*.025+.032*4*v*(1-v),lerp(brow-.065*q,crown+.065*q,v)];
  }
  for(const sign of sides) {
    for(let j=0;j<4;j++){
      const a=j/4,b=(j+1)/4;
      const edge=(v:number):Point=>[sign*(w-inset),top+.029*4*v*(1-v),lerp(zFront(1),zBack(1),v)];
      const lower=(v:number)=>flank(sign,lerp(zFront(1),zBack(1),v),1);
      m.patch(lower(a),lower(b),edge(b),edge(a),coat.body,side(sign));
      m.patch(edge(a),edge(b),roof(sign,b),roof(sign,a),coat.body,up);
      for(const u of [0,.5]) {
        const p=u*sign,q=(u+.5)*sign;
        const n=(x:number,t:number)=>unit(x*.086,1,(t-.5)*.18);
        m.patch(roof(p,a),roof(q,a),roof(q,b),roof(p,b),coat.body,up,undefined,
          [n(p,a),n(q,a),n(q,b),n(p,b)]);
      }
    }
  }
  roofGear(m,s);
}
