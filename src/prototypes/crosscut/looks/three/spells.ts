import * as T from 'three';
import { centre } from '../../court';
import type { Actor, Effect, Fight, Point, Projectile } from '../../fight';
import type { Tuning } from '../../tuning/tuning.js';
import { floorHeight } from './camera';
import { gesture, type thrownBlade } from '../gesture';

type Vertex = [number, number, number]; // world x, world y, height
type Palette = { shade: number, mid: number, light: number, white: number };
const tide = { shade: 0x1748e5, mid: 0x08cde4, light: 0x5dffdc, white: 0xf3ffff };
const sun = { shade: 0xd31267, mid: 0xff4324, light: 0xffb329, white: 0xfff8c9 };
const shield = { shade: 0xed6317, mid: 0xffb419, light: 0xffec68, white: 0xfffee1 };
const slate = { shade: 0x263660, mid: 0x627da8, light: 0xb7d9ef, white: 0xe4fbff };
const tau = 2 * Math.PI;
const { cos, sin, pow, max, min } = Math;
const fract = (n: number) => n - Math.floor(n);
const seed = (n: number) => fract(sin(n * 122.31 + 5.71) * 5069.47);
const point = (p: Point, h: number): Vertex => [p.x, p.y, floorHeight(p) + h];
const add = (p: Vertex, x: number, y: number, z: number): Vertex => [p[0]+x, p[1]+y, p[2]+z];
const radial = (p: Vertex, r: number, angle: number, h = 0) => add(p, r*cos(angle), r*sin(angle), h);
const team = (id: string) => id === 'player' ? tide : sun;

// One bounded dynamic mesh for the whole duel. World-space triangles are
// depth-tested against the fighters, stair treads and groves.
export function createSpells(scene: T.Scene, settings: Tuning['values']) {
  const capacity = 36000;
  const positions = new T.BufferAttribute(new Float32Array(capacity*3), 3).setUsage(T.DynamicDrawUsage);
  const colors = new T.BufferAttribute(new Float32Array(capacity*4), 4).setUsage(T.DynamicDrawUsage);
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', positions);
  geo.setAttribute('color', colors);
  const mat = new T.MeshBasicMaterial({
    vertexColors: true, transparent: true, side: T.DoubleSide, depthWrite: false, toneMapped: false,
  });
  mat.forceSinglePass = true;
  const mesh = new T.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.position.set(-centre.x,0,-centre.y);
  mesh.renderOrder = 4;
  scene.add(mesh);
  // Backlit, transparent at the centre so the facing and weapon survive.
  const dome = new T.SphereGeometry(1,32,18);
  const glass = new T.ShaderMaterial({
    transparent:true, depthWrite:false,
    vertexShader:`varying vec3 n;
      void main(){
        n=normalMatrix*normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec3 n;
      void main(){
        vec3 v=normalize(n);
        float edge=pow(1.-max(v.z,0.),2.);
        float highlight=smoothstep(.963,.992,dot(v,normalize(vec3(-.48,.68,.52))));
        vec3 gold=mix(vec3(1.,.36,.016),vec3(1.,.96,.54),clamp(edge+highlight,0.,1.));
        gl_FragColor=vec4(gold,.025+.68*edge+.41*highlight);
        #include <colorspace_fragment>
      }`,
  });
  const domes = [new T.Mesh(dome,glass),new T.Mesh(dome,glass)];
  for(const d of domes){d.renderOrder=3;scene.add(d);}
  const palette = new Map<number,T.Color>();
  let count = 0, rich = true, now = 0;

  function vertex(p: Vertex, rgb: number, alpha: number) {
    let c = palette.get(rgb);
    if (!c) { c = new T.Color(rgb); palette.set(rgb,c); }
    positions.setXYZ(count,p[0],p[2],p[1]);
    colors.setXYZW(count++, c.r,c.g,c.b, alpha);
  }
  function tri(a: Vertex,b: Vertex,c: Vertex,tint: number,alpha = 1,tip = alpha) {
    if (count + 3 > capacity || (alpha <= 0 && tip <= 0)) return;
    vertex(a,tint,alpha); vertex(b,tint,alpha); vertex(c,tint,tip);
  }
  function quad(a: Vertex,b: Vertex,c: Vertex,d: Vertex,tint: number,alpha = 1,end = alpha) {
    tri(a,b,c,tint,alpha,end); tri(c,d,a,tint,end,alpha);
  }
  function halo(p: Vertex,r: number,tint: number,alpha: number,stretch = 1) {
    const edge = (a: number) => add(p,r*cos(a),r*sin(a)*stretch,0);
    for(let i=0;i<24;i++) tri(edge(tau*i/24),edge(tau*(i+1)/24),p,tint,0,alpha);
  }
  function arc(p: Vertex,r: number,width: number,tint: number,alpha: number,angle=0,span=tau,tilt=0) {
    const step = span / Math.ceil(span * 7);
    const v = (a: number,d: number) => radial(p,d,a,tilt*sin(a-angle));
    for(let a=angle;a<angle+span-.0001;a+=step) {
      quad(v(a,r),v(a+step,r),v(a+step,r-width),v(a,r-width),tint,alpha);
    }
  }
  function spark(p: Vertex, size: number, tint: number, alpha = 1, slant = 0) {
    const dx = size*.27;
    const top=add(p,slant,-size*.75,size*.64), bottom=add(p,-slant,size*.75,-size*.64);
    const left=add(p,-dx,0,0), right=add(p,dx,0,0);
    quad(left,top,right,bottom,tint,alpha);
    quad(add(p,-size*.72,0,0),add(p,0,-dx,dx*.3),add(p,size*.72,0,0),add(p,0,dx,-dx*.3),tint,alpha);
  }
  function spray(p: Vertex,pal: Palette,age: number,amount: number,speed: number,scale = 1) {
    if (!rich) return;
    for (let i=0;i<amount;i++) {
      const t=age/(.19+seed(i+5)*.31);
      if(t>=1)continue;
      const a=i*2.39996, reach=speed*(.3+seed(i)*.72)*(1-(1-t)**2);
      const h=(1-t)*(18+4*t*(25+95*seed(i+14)));
      const s=radial(p,reach,a,h);
      const w=(1-t)*scale*(3+4*seed(i+9));
      tri(radial(s,w,a+1.56),radial(s,w,a-1.56),radial(s,-w*7,a,-w*3),
        i%3 ? pal.light : pal.mid, 1-t*.45,0);
      if(i%3===0)spark(s,w*2.7,pal.white,1-t*.6);
    }
  }
  function crystal(p: Vertex,r: number,h: number,a: number,pal: Palette,alpha=1) {
    const top=add(p,-r*.3,0,h), bottom=add(p,r*.25,0,-h);
    for (let i=0;i<4;i++) {
      const l=radial(p,r,a+i*tau/4), b=radial(p,r,a+(i+1)*tau/4);
      tri(l,b,top,i%2===0 ? pal.light : pal.white,alpha);
      tri(l,b,bottom,i%2===0 ? pal.shade : pal.mid,alpha);
    }
  }

  // Six revolving plates close around the fighter. The gold rim lives in
  // the scene, so the fighter hides the back plates but stays visible.
  function guard(a: Actor, strength: number) {
    const t = rich ? now : 0, p = point(a,55);
    const r = 77 + (rich ? 8 * pow(1-strength,3) : 0);
    const shell = domes[a.id==='player'?0:1];
    shell.visible=rich;
    shell.position.set(p[0]-centre.x,p[2],p[1]-centre.y);
    shell.scale.setScalar(r+5);
    halo(point(a,8),115,shield.mid,.55);
    for(let j=0;j<6;j++) {
      const angle=t*2.3+j*tau/6;
      const plate=(offset:number,h:number,scale:number) => radial(p,r*scale,angle+offset,h);
      const l=plate(-.46,0,1), b=plate(.46,0,1);
      const m=plate(0,-51,.78), top=plate(0,64,.62);
      const lip=plate(0,0,1.07);
      tri(l,lip,top,shield.light,.08,.32);
      tri(lip,b,top,shield.mid,.05,.28);
      tri(l,b,m,shield.mid,.18,.05);
      for (const side of [-1,1]) {
        const end = side===-1 ? l : b;
        tri(end,add(end,0,0,-6),top,shield.light,.84,1);
        tri(end,add(end,0,0,4),m,shield.mid,.65,.3);
      }
      const gem=plate(0,6,1.08);
      crystal(gem,6,12,angle+t*3,shield);
      if(rich && j%2===0) spark(add(gem,0,0,17),8+4*sin(7*t+j),shield.white);
    }
    arc(p,r+3,3,shield.light,.76,t,tau,14);
    arc(p,r+4,2,shield.white,.9,-t,.4*tau,14);
  }

  // A carved shell with an illuminated visor. The crown settles in from
  // above, the base rises to meet it, and the same chips break free on exit.
  function stone(a: Actor,seal: number) {
    const t = rich ? Math.min((settings['stone.time'] - a.stone)/.15,1) : 1;
    const base = point(a,5);
    const pal = team(a.id);
    const height=.06+.94*seal;
    const peak = add(base,-10,-8,(117+27*(1-t))*height);
    halo(base,99,0x131037,.95);
    const at = (i:number,layer:number) => {
      const angle=(i+.5)*tau/7;
      const h=([0,44,88][layer]+9*sin(angle*2+layer))*height;
      const r=[52,69,47][layer]*(1+(1-t)*.18);
      return radial(base,r,angle + layer*.08,h);
    };
    for (let i=0;i<7;i++) {
      const l=at(i,0), r=at(i+1,0), m=at(i,1), n=at(i+1,1), u=at(i,2), v=at(i+1,2);
      const front=sin((i+1)*tau/7)>-.01;
      if(front){
        tri(l,r,m,0x344675); tri(r,n,m,0x485e91);
        tri(m,n,v,i%2?0x7892bc:0x6074a3); tri(m,v,u,0x93b4d3);
        tri(m,n,add(m,0,0,5),pal.light);
        tri(u,v,add(u,0,0,-6),slate.white);
      }
      tri(u,v,peak,[0xb0cce7,0x85a3c9,0x9ebcda,0xcce2f2,0xecffff,0xd5eefa,0xa6bfe0][i]);
    }
    if(seal<.73)return;
    const slit=add(base,0,60,70*height);
    quad(add(slit,-36,-8,10),add(slit,35,-7,12),add(slit,19,5,-13),add(slit,-16,5,-12),0x0e1434);
    for(const s of [-1,1])tri(add(slit,5*s,8,-4),add(slit,26*s,2,5),add(slit,14*s,8,-7),pal.light);
    if(rich) for(let i=0;i<7;i++){
      const b=radial(base,81+5*sin(i+now*5),now*.8+i*tau/7,14+10*cos(now*5+i*11));
      crystal(b,5+seed(i)*6,11,now*3+i,slate);
    }
  }

  // Each section curls up behind the exact collision line. Sections thin
  // and split into ribbons and free droplets as they lose energy.
  function wave(s: Projectile,pal: Palette) {
    const w = settings['wave.radius'];
    const a = Math.atan2(s.dir.y,s.dir.x);
    const reach = min(1, s.spent/136);
    const clock = rich ? s.age*14 : 0;
    // On the far side of a crest, perspective otherwise hides the trail
    // directly behind the hot lip. Drift the foam down and back.
    const away = max(0, -s.dir.y);
    const power = s.boosted ? 1.26 : 1;
    const at = (x:number,y:number,h:number): Vertex => {
      const back = min(0,x+12);
      x=max(-s.spent, x+back*(away*.89+(power-1)));
      h*=1-away*.49;
      const u=s.x+x*cos(a)-y*sin(a), v=s.y+x*sin(a)+y*cos(a);
      return [u,v,floorHeight({x:u,y:v})+h];
    };
    const bloom = s.boosted ? shield : pal;
    halo(at(-16,0,8),w*1.14,pal.mid,rich ? .64 : .26);
    const tile = (i:number,j:number) => {
      const f = i/26, k = f*2-1;
      const shape = sin(f*Math.PI);
      const curl = 1 + .27*sin(i*.79+clock)+.16*sin(i*1.92-clock)+.25*sin(i*.26+clock*.7);
      const high = reach*(17+pow(shape,.65)*52*curl)*power;
      const span = reach*(45+shape*78+29*sin(9*f+clock))*curl;
      const side = k*w;
      switch(j) {
        case 0: return at(0,side,9);
        case 1: return at(-7*reach,side,13+high*.21);
        case 2: return at(-29*reach,side,11+high*.66);
        case 3: return at(-span*.55,side*.99,9+high);
        default:return at(-span,side*.91,7+high*(.97+.32*sin(i+clock*.8)));
      }
    };
    const colors=[pal.white,bloom.light,pal.mid,pal.shade];
    for(let j=3;j>=0;j--){
      for(let i=0;i<26;i++){
        const l=tile(i,j), r=tile(i+1,j), u=tile(i+1,j+1), v=tile(i,j+1);
        quad(l,r,u,v,colors[j],j===3 ? .72 : 1,j===3?0:j===2 ? .86 : 1);
        if(j===1 && seed(i+36)>.73)tri(l,r,v,pal.white,.87,.16);
        if(j===2 && seed(i+42)>.63)tri(l,u,v,bloom.light,.75,.03);
      }
    }
    // Two flared, upturned tips read even when the wave crosses the screen sideways.
    for(const side of [-1,1]){
      const y=w*side;
      const wing=at(-(s.boosted?122:69)*reach,y*.82,(42+12*sin(side+clock))*reach+9);
      tri(at(0,y,7),at(-17*reach,y*.65,22),wing,pal.mid,1,0);
      tri(at(0,y,10),at(-4*reach,y*.82,21),wing,pal.white,1,.6);
      spark(at(-5,y,16),s.boosted?27:13,bloom.white);
      if(s.boosted) {
        const long=at(-133*reach,y*.68,58*reach);
        tri(at(-14,y,14),at(-56,y*.67,41),long,shield.light,1,.18);
        tri(at(-10,y*.96,15),at(-25,y*.85,23),long,pal.white);
      }
    }
    if (rich) for(let j=0;j<42;j++){
      const f=fract(seed(j)+s.age*3.9);
      const y=w*(seed(j+14)*2-1);
      const h=(15+seed(j+31)*80+f*50)*(1-f*.25);
      const v=at(-min(s.spent,32+f*(s.boosted?168:135)),y,h*reach);
      const size=(1-f)*(5+seed(j+7)*10)*power;
      tri(add(v,-size*sin(a),size*cos(a),0), add(v,size*sin(a),-size*cos(a),0),
        radial(v,-size*4,a,12),j%3 ? pal.mid : bloom.light,1-f,0);
      if(j%3===0)spark(v,size*1.42,bloom.white,1-f*.7);
      if(s.boosted && j%4===1)crystal(v,size*.76,size*1.2,clock+j,shield,1-f);
    }
    // The coloured rim at the ground is the part the player has to clear.
    for(let i=0;i<16;i++){
      const l=w*(i/8-1),r=l+w/8;
      quad(at(-12,l,6),at(-12,r,6),at(3,r,6),at(3,l,6),pal.shade);
      quad(at(-10,l,11),at(-10,r,11),at(0,r,11),at(0,l,11),bloom.white);
    }
  }

  // Record only observed positions. A reflection or a gap in visibility
  // starts a fresh ribbon rather than drawing a line through unseen ground.
  const paths = new WeakMap<Projectile, (Vertex & { stamp: number })[]>();
  function dagger(s: Projectile, pal: Palette, pos: ReturnType<typeof thrownBlade>) {
    const path = paths.get(s) ?? [];
    if(!paths.has(s))paths.set(s,path);
    const last=path[path.length-1];
    if(last && (s.age<last.stamp || last.stamp+.11<s.age))path.length=0;
    const p:Vertex=[pos.x,pos.y,floorHeight(s)+pos.height], a=Math.atan2(s.dir.y,s.dir.x);
    if(!last || last.stamp!==s.age)path.push(Object.assign(p,{stamp:s.age}));
    while(path.length>20 || (path[0] && s.age-path[0].stamp>.19))path.shift();
    const flare=s.reflected ? shield : pal;
    const cross = (along:number,side:number,z:number)=>
      add(p,(along*cos(a)-side*sin(a))*pos.size,(along*sin(a)+side*cos(a))*pos.size,z*pos.size);
    if(rich) {
      for(const k of [-1,0,1]) {
        let prev=cross(-50,0,0);
        for(let i=path.length-2;i>=0;i--){
          const d=s.age-path[i].stamp;
          if(d*s.speed<53)continue;
          const f=max(0,1-d/.19), phase=d*41+s.age*13;
          const u=radial(path[i],k*13*sin(phase),a+1.57,10*k*cos(phase));
          const w=(k===0?13:4)*f, tint=k===0?pal.mid:flare.light;
          quad(radial(prev,w,a+1.57),radial(prev,-w,a+1.57),
            radial(u,-w,a+1.57),radial(u,w,a+1.57),tint,f,f*.78);
          if(i%4===1 && k===1)spark(u,6*f,flare.white);
          prev=u;
        }
      }
    }
    halo(point(pos,7),49*pos.size,pal.shade,.85);
    const tip=cross(0,0,0),mid=cross(-31,0,10),tail=cross(-81,0,0);
    // The brightest point belongs to the nose, even at the instant a
    // reflection has reset its direction and erased the previous trail.
    if (s.reflected) {
      const span=-min(123,s.spent);
      for(const side of [-1,1]){
        tri(cross(-11,0,0),cross(-44,side*22,3),cross(span,side*12,6),shield.light,.9,0);
        tri(cross(-25,side*14,0),cross(-49,side*13,5),cross(span,side*31,5),tide.light,.88,.05);
      }
    }
    for(const side of [-1,1]) tri(cross(5,0,0),cross(-64,side*25,0),cross(-87,0,0),0x151334);
    for(const side of [-1,1]) {
      const h=rich ? side*7*sin(s.age*29) : 0;
      const wing=cross(-55,side*19,h);
      tri(tip,wing,mid,side===1 ? flare.white : pal.light);
      tri(wing,mid,tail,pal.shade);
      tri(cross(-42,0,6),cross(-64,side*23,h),tail,flare.mid);
      tri(cross(-42,0,6),cross(-55,side*15,h+3),mid,flare.light);
    }
    crystal(tail,8*pos.size,9*pos.size,a,flare);
    if (s.reflected || rich) spark(cross(-9,0,8),s.reflected?26:12,flare.white);
    if (s.reflected) crystal(mid,9,16,s.age*4,shield);
  }

  function blinkGate(end: Point, pal: Palette, age: number, facing: number, arrival: boolean) {
    const t=age/.34;
    if(t>=1)return;
    const base=point(end,7), fade=(1-t)**2;
    const r=arrival?42+60*(1-fade):95*pow(1-t,.6);
    halo(base,r*1.5,pal.mid,fade*.78);
    arc(base,r,7,pal.white,1-t);
    if(!rich)return;
    const sign=arrival?-1:1;
    for (let i=0; i<6; i++){
      const a=i*tau/6+t*sign;
      const b=radial(base,r*1.12,a);
      const top=radial(b,r*.45,a,78+seed(i)*91);
      tri(radial(b,10,a-1.57),radial(b,10,a+1.57),top,pal.light,fade*.85,0);
      spark(radial(b,15,a,25+t*142),fade*23,pal.white,1-t);
    }
    for(let i=0;i<9;i++){
      const angle=i*tau/9+sign*3*t;
      const tip=radial(base,r*.83,angle);
      const high=radial(base,r*.64,angle+sign*.74,(arrival?66:138)*(.5+seed(i))*(1-t*.6));
      const v=radial(base,r*.96,angle+sign*.55);
      tri(tip,v,high,pal.mid,fade*.82,0);
      tri(tip,radial(base,r*.80,angle+sign*.19),high,pal.white,fade,.08);
      const p=radial(v,sign*77*t,facing,22+seed(5+i)*64);
      spark(p,(1-t)*15,pal.light,1-t,cos(facing)*6);
    }
  }

  function impact(f: Effect, game: Fight, parried: boolean, contact: boolean) {
    const p=point(f,7), pal=team(f.owner), t=f.age;
    if(f.type==='blink' && f.from){
      const departure=f.owner==='player'||game.canSee(game.player,f.from);
      const a=departure?Math.atan2(f.y-f.from.y,f.x-f.from.x):f.facing;
      blinkGate(f,pal,t,a,true);
      if(departure) {
        blinkGate(f.from,pal,t,a,false);
        if(rich && t<.2) {
          const from=point(f.from,36);
          for(let i=0;i<9;i++){
            const offset=(i-4)*10, start=radial(from,offset,a+1.57,seed(i)*53);
            const target=radial(p,offset*.37,a+1.57,41);
            const u=fract(i*.36+t*3.8);
            const pos: Vertex=[start[0]*(1-u)+target[0]*u,start[1]*(1-u)+target[1]*u,start[2]*(1-u)+target[2]*u];
            tri(radial(pos,4,a+1.57),radial(pos,-4,a+1.57),radial(pos,-min(117,Math.hypot(f.x-f.from.x,f.y-f.from.y)*u),a),
              i%3 ? pal.light : pal.white, (1-t/.2)*.93,0);
          }
        }
      }
    } else if(f.type==='block'||f.type==='reflect'||f.type==='guard') {
      const cast=f.type==='guard';
      spray(p,shield,t,cast?12:33,cast?97:166);
      if(t<.26) {
        const fade=1-t/.26;
        arc(p,56+98*(1-fade),14*fade,shield.white,fade);
        if(!cast) {
          spark(add(p,0,0,74),fade*97,shield.white,fade);
          halo(p,150,shield.light,fade*.67);
        }
      }
    } else if(f.type==='stone'||f.type==='break'){
      const opening=f.type==='break';
      const fade=max(0,1-t/.45);
      if(t<.28) arc(p,44+90*t/.28,6,slate.light,1-t/.28);
      if(!rich || !fade)return;
      for(let i=0;i<17;i++){
        const reach=opening?24+(93+133*seed(i+3))*pow(1-fade,.58):64+57*fade;
        const h=(opening?485:130)*seed(i+22)*fade*(1-fade)+14;
        const q=radial(p,reach,i*2.4,h), size=(opening?10+seed(i)*21:8+seed(i)*10)*fade;
        crystal(q,size,size*1.59,t*10+i,slate,fade);
        halo(radial(p,reach,i*2.4),28,slate.white,fade*.47);
      }
    } else if(f.type==='wave'||f.type==='dagger'||f.type==='evade'){
      spray(p,pal,t,f.type==='wave'?18:10,103,.76);
    } else if(f.type==='fall'){
      spray(p,pal,t,36,208,1.45);
      if (rich && t<.47) for (let i=0;i<12;i++) {
        const f=t/.47, u=radial(p,(43+136*seed(i+4))*(1-(1-f)**3),i*2.4,25+(85+seed(i)*210)*f*(1-f));
        const size=(1-f)*(.6+seed(i)*.55);
        crystal(u,size*16,size*24,i+t*9,pal,1-f*f);
        if (i%2===0)spark(u,24*size,pal.white);
      }
      const k=max(0,1-t/.34);
      if(k>0){
        arc(p,34+(1-k)*99,10*k,pal.light,k);
        // Keep the contact silhouette intact before the burst expands.
        const opening=contact ? min(1,.28+max(0,t-.04)*17) : 1;
        spark(add(p,0,0,52),k*92*opening,pal.white,k);
      }
    } else if(f.type==='melee' && t<.16){
      // The edge descends from the sword shoulder, mirrored for the rivals.
      // A parry stops the streak at the guard instead of passing through it.
      const side=f.owner==='player'?1:-1;
      const sweep=parried || !rich ? 0 : min(1,t/.085);
      const head=1.23*sweep*sweep*(3-2*sweep);
      const fade=1-t/.16;
      const span=(parried ? 1 : 1.65)*fade;
      const edge=(u:number, inset:number) => {
        const a=head-u*span;
        return radial(p,116-inset,f.facing+side*a,47-29*sin(a));
      };
      for(let i=0;i<14;i++){
        const u=i/14, v=(i+1)/14;
        const a=edge(u,0), b=edge(v,0);
        const w=fade*(1-u), z=fade*(1-v);
        quad(a,b,edge(v,32*z),edge(u,32*w),pal.mid,.68*w,0);
        quad(a,b,edge(v,8*z),edge(u,8*w),pal.white,w);
      }
    }
  }

  function update(game: Fight, actors: Actor[], detail: boolean, blades: Map<Projectile,ReturnType<typeof thrownBlade>>) {
    count=0;
    rich=detail;
    now=rich ? game.time : 0;
    for(const d of domes)d.visible=false;
    for (const [i,fx] of game.effects.entries()) {
      if (fx.age>=.52 || (fx.owner!=='player' && !game.canSee(game.player,fx))) continue;
      impact(fx, game, fx.type==='melee' && !!game.effects[i+1]?.meleeBlock,
        fx.type==='fall' && game.effects[i-1]?.type==='melee');
    }
    for(const a of actors) {
      if(!a.alive)continue;
      if(a.stone)stone(a,gesture(a,game.effects,rich).seal);
      else if(a.guard)guard(a, a.guard/settings['guard.time']);
      if(!rich || !a.cast || a.cast.kind==='melee') continue;
      const f=1-a.cast.remaining/max(.001,a.cast.duration);
      const pal=team(a.id);
      const p=point(a,12);
      if(a.cast.kind==='blink') {
        arc(p,120-f*91,6,pal.light,f);
        for(let i=0;i<6;i++)spark(radial(p,97-f*55,i*1.047+f,64*f),10,pal.white,f);
      }else{
        const u=radial(p,68,a.facing,47);
        const spread=a.cast.kind==='wave'?89:26;
        for(const sign of [-1,1]){
          const end=radial(u,sign*spread*f,a.facing+1.57);
          spark(end,9+13*f,pal.white);
          tri(u,add(u,0,0,13),end,pal.light,.27,1);
        }
      }
    }
    for(const shot of game.projectiles) {
      if(shot.kind==='wave') {
        if(game.canSee(game.player,shot))wave(shot,team(shot.owner));
      } else {
        const pos=blades.get(shot);
        if(pos)dagger(shot,team(shot.owner),pos);
        else paths.delete(shot);
      }
    }
    mesh.visible=count>0;
    if (!count) return;
    geo.setDrawRange(0,count);
    for(const attribute of [positions,colors]) {
      attribute.clearUpdateRanges();
      attribute.addUpdateRange(0,count*attribute.itemSize);
      attribute.needsUpdate=true;
    }
  }

  return {update,dispose(){geo.dispose();mat.dispose();dome.dispose();glass.dispose();}};
}
