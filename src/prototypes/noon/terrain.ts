/**
 * Ground, sea and the underside of tomorrow. All three ride the same nested
 * grids that follow the camera (geometry clipmaps), reading the height field in
 * the vertex shader and morphing between levels so nothing pops or cracks.
 */
import { BufferAttribute, BufferGeometry, CanvasTexture, DoubleSide, FrontSide, Group, LinearMipmapLinearFilter, Mesh, ShaderMaterial, Vector2, Vector4, type IUniform, type Side } from 'three';
import { AIR, COMMON, LIGHT } from './glsl';
import { CELL, NX, NZ, type Land } from './land';
import { U } from './materials';
import { NORTH, SEA, type Day } from './time';
import type { Pit } from './types';

const LEVELS = 5;

function gridGeometry(n: number, hole: boolean): BufferGeometry {
  const pos: number[] = [], idx: number[] = [];
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) pos.push(i - n / 2, 0, j - n / 2);
  const q = n / 4;
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      // One cell of overlap: the finer level snaps on a coarser step than this one.
      if (hole && i >= q + 1 && i < 3 * q - 1 && j >= q + 1 && j < 3 * q - 1) continue;
      const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1;
      if ((i + j) & 1) idx.push(a, c, b, b, c, d);
      else idx.push(a, c, d, a, d, b);
    }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(idx);
  return g;
}

/** 24 numerals, for the hour lines. */
function numerals(): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1536;
  c.height = 1024;
  const g = c.getContext('2d')!;
  g.fillStyle = '#000';
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#fff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '500 210px Jost, sans-serif';
  for (let i = 0; i < 24; i++) g.fillText(String(i || 24), 128 + (i % 6) * 256, 138 + Math.floor(i / 6) * 256);
  const t = new CanvasTexture(c);
  t.flipY = false;
  t.generateMipmaps = true;
  t.minFilter = LinearMipmapLinearFilter;
  t.anisotropy = 8;
  return t;
}

const GRID_VERT = /* glsl */ `
uniform float uCell,uHalf;uniform vec2 uAt;
uniform sampler2D uLand,uWalk;
const vec2 LSIZE=vec2(${NX}.,${NZ}.);
vec2 luv(vec2 p){return (vec2(p.x,p.y-(${NORTH.toFixed(1)}))/${CELL.toFixed(1)}+.5)/LSIZE;}
vec2 gridAt(){
  vec2 g=position.xz;
  /* slide odd vertices onto the coarser grid near the outer edge */
  vec2 w=g*uCell+uAt;
  vec2 d=abs(w-uCam.xz)/uHalf;
  float k=clamp((max(d.x,d.y)-.72)/.2,0.,1.);
  vec2 odd=mod(g+uHalf/uCell,2.);
  return (g-odd*k)*uCell+uAt;
}
`;

/** Everything about how the ground looks, as a function so the cliffs can use it too. */
const GROUND_LOOK = /* glsl */ `
uniform sampler2D uNum;uniform float uTrail,uHigh;
float band(float v,float e){float w=max(fwidth(v),1e-4)*.8;return smoothstep(e-w,e+w,v);}
vec3 groundColor(vec2 p,vec3 N,out float glow){
  float h=clamp(p.x*.01,.02,23.98);
  vec4 L=texture(uLand,luv(p));
  /* big fields of colour with cut edges, like paper laid on paper */
  float a=L.a*.7+vnoise(p/61.+4.)*.3;
  float b=vnoise(p/83.+31.)*.65+vnoise(p/37.+9.)*.35;
  vec3 A=pal(GA,h),B=pal(GB,h),C=pal(GC,h);
  vec3 c=A;
  c=mix(c,C,band(a,.56));
  c=mix(c,B,band(b,.6)*(1.-band(a,.7)));
  /* a thin seam where the fields meet */
  /* combed sand inside one of the colours */
  float comb=sin((p.x*.55+p.y*.84)*3.1+vnoise(p/19.)*9.);
  float near=smoothstep(90.,20.,distance(p,uCam.xz));
  c*=1.-.075*band(b,.6)*smoothstep(.55,.95,comb)*near;
  c*=.97+.06*vnoise(p*2.7)*near+.05*vnoise(p/7.);
  glow=0.;
  vec3 ink=pal(INK,h);
  float night=1.-smoothstep(4.3,5.6,h)*(1.-smoothstep(18.6,20.2,h));
  /* the hours, ruled across the land */
  float hx=(fract(p.x*.01+.5)-.5)*100.,fw=max(fwidth(p.x),.001);
  float w=max(.09,fw*.75),line=1.-smoothstep(w,w+fw*1.2,abs(hx));line*=min(1.,.18/w+.25);
  float hf=(fract(p.x*.01)-.5)*100.;
  float hw=max(.05,fw*.6),hline=(1.-smoothstep(hw,hw+fw*1.2,abs(hf)))*step(.5,fract(p.y/9.))*min(1.,.1/hw)*.7;
  /* and their numbers */
  float n=floor(p.x*.01+.5);vec2 q=vec2(hx+9.6,mod(p.y+70.,200.)-100.);
  float num=0.;
  if(abs(q.x)<7.&&abs(q.y)<7.&&n>.5&&n<23.5){
    vec2 cell=vec2(mod(n,6.),floor(n/6.));
    vec2 uv=vec2(q.y/14.+.5,.5-q.x/14.);
    num=smoothstep(.35,.65,textureGrad(uNum,(cell+uv)/vec2(6.,4.),dFdx(vec2(p.y,-p.x))/14./vec2(6.,4.),dFdy(vec2(p.y,-p.x))/14./vec2(6.,4.)).r);
  }
  float m=max(max(line,hline),num*.85);
  c=mix(c,mix(ink,c,.25),m*(1.-night)*.8);
  c=mix(c,c*.6,m*night*.4);
  glow+=m*night*.34;
  return c;
}
`;

const LAND_VERT = /* glsl */ `
out vec3 vP,vB;out vec2 vG;
${COMMON}${GRID_VERT}
void main(){
  vec2 q=gridAt();
  float h=textureLod(uLand,luv(q),0.).r;
  vP=vec3(q.x,h,q.y);
  #ifdef UNDER
    float k=textureLod(uWalk,luv(q),0.).g;
    float t=smoothstep(.45,1.,k);
    vP.y-=.35+t*(5.+15.*vnoise(q/17.)+4.*vnoise(q/5.));
  #endif
  vG=q;
  vB=bend(vP);
  gl_Position=projectionMatrix*viewMatrix*vec4(vB,1.);
}`;

const CUT = /* glsl */ `
  if(abs(p.y)>400.)discard;
  #ifndef KEPT
  if(uSea<0.)for(int i=0;i<PITS;i++){vec4 k=uPit[i];if(k.w<0.){if(distance(p,k.xy)<k.z)discard;}else if(abs(p.x-k.x)<k.z&&abs(p.y-k.y)<k.w)discard;}
  #else
    float keptAt=texture(uWalk,luv(p)).g;
    if(p.x<-86.||p.x>2486.||keptAt<.5-EDGE)discard;
  #endif
`;

const LAND_FRAG = /* glsl */ `
in vec3 vP,vB;in vec2 vG;out vec4 outColor;
${COMMON}${AIR}${LIGHT}
uniform sampler2D uLand,uWalk;uniform vec4 uPit[PITS];
const vec2 LSIZE=vec2(${NX}.,${NZ}.);
vec2 luv(vec2 p){return (vec2(p.x,p.y-(${NORTH.toFixed(1)}))/${CELL.toFixed(1)}+.5)/LSIZE;}
${GROUND_LOOK}
void main(){
  vec2 p=vP.xz;float cover=1.;
  ${CUT}
  #if defined(KEPT)&&!defined(UNDER)
    cover=clamp((keptAt-.5)/max(fwidth(keptAt),1e-4)+.5,0.,1.);if(cover<=0.)discard;
  #endif
  vec4 L=texture(uLand,luv(p));
  vec3 N=normalize(vec3(-L.g,1.,-L.b));
  float d=distance(vP,uCam);
  #ifdef UNDER
    vec3 g=normalize(cross(dFdx(vP),dFdy(vP)));if(g.y>0.)g=-g;
    float st=vP.y*.55+vnoise(p/9.)*1.6;
    float sw=clamp(fwidth(st),.02,.5);vec3 c=mix(pal(GB,vP.x*.01),pal(GC,vP.x*.01),mix(smoothstep(.5-sw,.5+sw,abs(fract(st)*2.-1.)),.5,smoothstep(.3,.5,sw)));
    c=mix(c,pal(GA,vP.x*.01),step(.86,fract(st*.5))*(1.-smoothstep(.1,.4,sw)))*.8;
    c=light(c,vP,g)+c*pal(HOR,clamp(vP.x*.01,.02,23.98))*.34;
    c=air(c,vP,vB);
    outColor=vec4(encode(c),cover);
  #else
    /* fine sand underfoot */
    float nr=smoothstep(26.,3.,d);
    if(nr>0.){float s=.11;vec2 e=vec2(s,0.);float n0=vnoise(p*5.)+.5*vnoise(p*13.);
      float low=.007+.045*clamp(sunDirAt(clamp(p.x*.01,.02,23.98)).y,0.,1.);
      N=normalize(N+nr*low*vec3(n0-vnoise((p+e)*5.)-.5*vnoise((p+e)*13.),0.,n0-vnoise((p+e.yx)*5.)-.5*vnoise((p+e.yx)*13.))/s*.35);}
    float glow;vec3 c=groundColor(p,N,glow);
    vec2 W=texture(uWalk,luv(p)).rg;
    float h=clamp(p.x*.01,.02,23.98);
    #ifdef KEPT
      /* your walk is a road now */
      float road=band(W.r,.42),kerb=band(W.r,.3)-road;
      c=mix(c,pal(GC,h)*1.1+.06,road*.85);c=mix(c,pal(INK,h),kerb*.5);
      float lip=1.-band(W.g,.56);c=mix(c,pal(INK,h)*.9,lip*.8);glow+=lip*.12+road*.05;
    #else
      c*=1.-.13*smoothstep(.05,.8,W.r)*uTrail;
      /* from high up: where you have been is lit, the rest waits */
      if(uHigh>.001){float been=band(W.g,.5),lip=been-band(W.g,.62);
        vec3 wait=mix(vec3(dot(c,vec3(.3,.5,.2)))*.42,pal(INK,h),.5);
        c=mix(c,wait,uHigh*(1.-been)*.85);c=mix(c,vec3(1.,.93,.78),uHigh*been*.72);glow+=uHigh*been*.34;
        c=mix(c,pal(INK,h),uHigh*max(lip*.8,smoothstep(.12,.4,W.r)*.5));}
    #endif
    float e0=min(p.x,2400.-p.x);
    /* in the dark the ground is polished black */
    float dark=(1.-smoothstep(90.,240.,e0))*uSeam;
    vec3 ink=pal(INK,h);
    c=mix(c,c*.35,dark);
    c=light(c,vP,N);
    c+=ink*glow;
    if(dark>0.){vec3 V=normalize(vP-uCam);vec3 R=reflect(V,vec3(0.,1.,0.));float fr=.05+.6*pow(1.-max(-V.y,0.),4.);
      vec2 sg=R.xz/(R.y+.25)*46.;vec2 si=floor(sg);float sr=h12(si);vec2 so=fract(sg)-.5-(vec2(h12(si+7.),h12(si+3.))-.5)*.7;
      c+=dark*fr*(vec3(.75,.85,1.)*step(.93,sr)*smoothstep(.16,.02,length(so)));}
    /* the seam between days */
    if(uSeam>0.){float s=abs(e0);c+=vec3(1.,.93,.78)*(smoothstep(.16,.05,s)*2.6+exp(-s*1.1)*.4+exp(-s*.22)*.05)*uSeam;}
    c=air(c,vP,vB);
    outColor=vec4(encode(c),cover);
  #endif
}`;

const SEA_VERT = /* glsl */ `
out vec3 vP,vB;
${COMMON}${GRID_VERT}
void main(){
  vec2 q=gridAt();vP=vec3(q.x,uSea,q.y);
  vB=bend(vP);gl_Position=projectionMatrix*viewMatrix*vec4(vB,1.);
}`;
const SEA_FRAG = /* glsl */ `
in vec3 vP,vB;out vec4 outColor;
${COMMON}${AIR}${LIGHT}
uniform sampler2D uLand;
const vec2 LSIZE=vec2(${NX}.,${NZ}.);
vec2 luv(vec2 p){return (vec2(p.x,p.y-(${NORTH.toFixed(1)}))/${CELL.toFixed(1)}+.5)/LSIZE;}
float wave(vec2 p){
  /* the sea only runs while the hour does */
  float t=uHour*9.+uTime*.12*(1.-uCalm);
  return vnoise(p*.32+vec2(t*.5,t*.2))+.5*vnoise(p*.9-vec2(t*.7,-t*.5))+.22*vnoise(p*2.6+vec2(-t,t));
}
void main(){
  vec2 p=vP.xz;if(abs(p.y)>400.)discard;
  float d=distance(vP,uCam);
  float depth=uSea-texture(uLand,luv(p)).r;
  float fall=exp(-d*.012);
  vec2 e=vec2(.12,0.);float w=wave(p);
  vec3 N=normalize(vec3((w-wave(p+e))*.55*fall,1.,(w-wave(p+e.yx))*.55*fall));
  vec3 V=normalize(vB-uCam);
  float h=clamp(p.x*.01,.02,23.98);
  float fr=.03+.97*pow(1.-max(dot(-V,N),0.),4.);
  vec3 R=reflect(V,N);R.y=abs(R.y);
  float sh=sunShadow(vP,vec3(0.,1.,0.));
  vec3 refl=skyCol(R,uHour);
  float sp=max(dot(R,uSun),0.);
  refl+=pal(SUN,uHour)*uSunOn*sh*(smoothstep(.9985,.9994,sp)*2.4+pow(sp,220.)*.5+pow(sp,18.)*.06);
  /* light on the skin of the water, so that shadows lie on it */
  vec3 milk=mix(pal(DEEP,h),pal(GB,h),.42);
  vec3 body=light(milk,vP,vec3(0.,1.,0.));
  float skin=mix(.34,.72,1.-sh*step(.5,uSunOn));
  /* rings of foam where it is shallow */
  float shore=1.-smoothstep(0.,2.2,depth);
  float foam=smoothstep(.72,.8,sin(depth*7.-uHour*40.)*.5+.5)*shore*(1.-smoothstep(1.4,2.,depth));
  body=mix(body,light(vec3(.95),vP,vec3(0.,1.,0.)),foam*.8);
  vec3 c=mix(body,refl,fr);
  float alpha=max(fr,max(skin,foam*.8));
  alpha=mix(alpha,1.,smoothstep(40.,300.,d));
  if(uSeam>0.){float s=abs(min(p.x,2400.-p.x));c+=vec3(1.,.93,.78)*(smoothstep(.16,.05,s)*2.6+exp(-s*1.1)*.4)*uSeam;alpha=max(alpha,smoothstep(.3,.1,s));}
  float hx=abs(fract(p.x*.01+.5)-.5)*100.,fw=max(fwidth(p.x),.001);
  c=mix(c,pal(INK,h),(1.-smoothstep(.08,.08+fw*1.5,hx))*.35*min(1.,.2/fw));
  c=air(c,vP+vec3(0.,.05,0.),vB);
  outColor=vec4(encode(c),alpha);
}`;

export interface Terrain {
  group: Group;
  /** Same grid, drawn into the shadow maps. */
  shadow: Group;
  setDay(day: Day): void;
  update(camX: number, camZ: number): void;
  dispose(): void;
}

export function createTerrain(land: Land, pits: Pit[], detail: number): Terrain {
  const n = detail; // cells across a level; multiple of 4
  const full = gridGeometry(n, false), ring = gridGeometry(n, true);
  const num = numerals();
  const pitU = pits.length ? pits : [{ shape: 'circle', x: -1e4, z: 0, r: 0 } as Pit];
  const shared: Record<string, IUniform> = {
    ...U,
    uLand: { value: land.tex },
    uWalk: { value: land.walked },
    uNum: { value: num },
    uTrail: { value: 1 },
    uPit: { value: pitU.map((p) => (p.shape === 'circle' ? new Vector4(p.x, p.z, p.r, -1) : new Vector4(p.x, p.z, p.hw, p.hd))) },
  };
  const defs = { PITS: pitU.length };
  const group = new Group(), shadow = new Group();
  const levels = Array.from({ length: LEVELS }, (_, i) => ({ cell: CELL * 2 ** i, at: new Vector2(), uniforms: null as unknown as Record<string, IUniform> }));
  for (const l of levels) l.uniforms = { ...shared, uCell: { value: l.cell }, uHalf: { value: (l.cell * n) / 2 }, uAt: { value: l.at } };

  const mats: ShaderMaterial[] = [];
  const make = (vs: string, fs: string, defines: Record<string, unknown>, side: Side, extra: Partial<ShaderMaterial> = {}) =>
    levels.map((l, i) => {
      const m = new ShaderMaterial({ glslVersion: '300 es', vertexShader: vs, fragmentShader: fs, defines: { ...defs, ...defines }, uniforms: l.uniforms, side });
      Object.assign(m, extra);
      mats.push(m);
      const mesh = new Mesh(i ? ring : full, m);
      mesh.frustumCulled = false;
      return mesh;
    });
  const DEPTH_FRAG = `in vec3 vP;out vec4 o;uniform float uSea;uniform sampler2D uWalk;uniform vec4 uPit[PITS];
    const vec2 LSIZE=vec2(${NX}.,${NZ}.);vec2 luv(vec2 p){return (vec2(p.x,p.y-(${NORTH.toFixed(1)}))/${CELL.toFixed(1)}+.5)/LSIZE;}
    void main(){vec2 p=vP.xz;${CUT}o=vec4(1.);}`;
  const DEPTH_VERT = LAND_VERT.replace('vB=bend(vP);', 'vB=vP;');

  const today = make(LAND_VERT, LAND_FRAG, {}, FrontSide);
  const kept = make(LAND_VERT, LAND_FRAG, { KEPT: 1, EDGE: '.2' }, FrontSide, { alphaToCoverage: true });
  const under = make(LAND_VERT, LAND_FRAG, { KEPT: 1, UNDER: 1, EDGE: '0.' }, DoubleSide);
  const sea = make(SEA_VERT, SEA_FRAG, {}, FrontSide, { transparent: true, depthWrite: true });
  sea.forEach((m) => (m.renderOrder = 5));
  const shToday = make(DEPTH_VERT, DEPTH_FRAG, {}, DoubleSide).slice(0, 4);
  const shKept = make(DEPTH_VERT, DEPTH_FRAG, { KEPT: 1, EDGE: '0.' }, DoubleSide).slice(0, 4);

  // Where the band ends: a clean cut, and then nothing.
  const cliff = new Group();
  const STEP = 4;
  for (const side of [-1, 1]) {
    const pos: number[] = [], idx: number[] = [];
    for (let i = 0; i <= 2400 / STEP; i++) {
      const x = i * STEP, z = side * 400;
      pos.push(x, land.height(x, z), z, x, -90, z);
      if (i) {
        const a = (i - 1) * 2;
        idx.push(...(side > 0 ? [a, a + 1, a + 2, a + 2, a + 1, a + 3] : [a, a + 2, a + 1, a + 2, a + 3, a + 1]));
      }
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    g.setIndex(idx);
    const m = new ShaderMaterial({
      glslVersion: '300 es',
      uniforms: U,
      vertexShader: `out vec3 vP,vB;${COMMON}void main(){vP=position;vB=bend(vP);gl_Position=projectionMatrix*viewMatrix*vec4(vB,1.);}`,
      fragmentShader: `in vec3 vP,vB;out vec4 outColor;${COMMON}${AIR}${LIGHT}
        void main(){float h=clamp(vP.x*.01,.02,23.98);float s=vP.y*.16+vnoise(vP.xy/40.)*2.;
        vec3 c=mix(pal(GB,h),pal(GA,h),smoothstep(.45,.5,fract(s)));c=mix(c,pal(GC,h),step(.8,fract(s*.37)));
        c=light(c,vP,vec3(0.,0.,${side.toFixed(1)}));
        if(uSea>0.&&vP.y<uSea){float f=vnoise(vec2(vP.x*2.2,vP.y*.12+uTime*2.));c=mix(c,pal(HOR,h)*(.7+.5*f),.75);}
        c=mix(c,skyCol(vec3(0.,-.25,${side.toFixed(1)}),h),smoothstep(-4.,-86.,vP.y));
        c=air(c,vec3(vP.x,max(vP.y,uSea),vP.z),vB);outColor=vec4(encode(c),1.);}`,
    });
    mats.push(m);
    const mesh = new Mesh(g, m);
    mesh.frustumCulled = false;
    cliff.add(mesh);
  }

  group.add(...today, ...kept, ...under, ...sea, cliff);
  shadow.add(...shToday, ...shKept);
  return {
    group,
    shadow,
    setDay(day) {
      const show = (ms: { visible: boolean }[], on: boolean) => ms.forEach((m) => (m.visible = on));
      show(today, day < 2);
      show(kept, day === 2);
      show(under, day === 2);
      show(sea, day === 0);
      show(shToday, day < 2);
      show(shKept, day === 2);
      cliff.visible = day < 2;
      group.visible = shadow.visible = day < 3;
      shared.uTrail.value = day === 1 ? 1 : 0;
      U.uSea.value = day === 0 ? SEA : -1e3;
    },
    update(camX, camZ) {
      for (const l of levels) {
        const s = l.cell * 2;
        l.at.set(Math.round(camX / s) * s, Math.round(camZ / s) * s);
      }
    },
    dispose() {
      full.dispose();
      ring.dispose();
      num.dispose();
      mats.forEach((m) => m.dispose());
      cliff.children.forEach((c) => (c as Mesh).geometry.dispose());
    },
  };
}
