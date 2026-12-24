/**
 * A tarot card as an object: rounded stock with gilt edges, an engraved foil back, a foil-lined
 * frame, and a window whose picture is re-rendered every frame from where you are looking.
 *
 * Nothing here tints, covers or lights the picture: foil belongs to the frame, the edges and the back.
 * While a card is read, its back can carry the scan of the printed card instead of the foil. If its world
 * can't be had, the scan takes the place of the whole front until it can.
 */
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, CustomBlending, DoubleSide, Group, LinearFilter, Mesh, OneFactor, OneMinusSrcAlphaFactor, PlaneGeometry,
  RGBAFormat, ShaderMaterial, type Texture, Vector2, Vector3, Vector4, WebGLRenderTarget, type WebGLRenderer, type IUniform, type PerspectiveCamera,
} from 'three';
import { CARD_H, CARD_W, type Diorama, hasTitle, PORTAL_MARGIN, type Pull, TITLE_STRIP, WINDOW_VOXELS, windowFor, type WindowRect } from '../contracts';
import { BEAD, drawCardBack, drawCardFace, RIM } from './art';
import { NOISE, OUT, ROOM } from './glsl';
import { clamp, Pose, Spring } from './spring';

export const CARD_T = 0.02;
const f = (n: number) => n.toFixed(5);

/** Faces, chamfers and edge in one mesh. `part`: 0 back, 1 front, 2 gilt edge. */
function cardGeometry(): BufferGeometry {
  const R = 0.052, C = 0.0035, seg = 10, out: [number, number, number, number][] = [];
  for (const [cx, cy, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]] as const) {
    for (let i = 0; i <= seg; i++) {
      const a = (a0 + i / seg) * (Math.PI / 2), nx = Math.cos(a), ny = Math.sin(a);
      out.push([cx * (CARD_W / 2 - R) + nx * R, cy * (CARD_H / 2 - R) + ny * R, nx, ny]);
    }
  }
  const pos: number[] = [], nor: number[] = [], part: number[] = [], idx: number[] = [];
  const add = (x: number, y: number, z: number, nx: number, ny: number, nz: number, p: number) => {
    pos.push(x, y, z);
    nor.push(nx, ny, nz);
    part.push(p);
    return pos.length / 3 - 1;
  };
  const n = out.length;
  for (const [z, nz, p] of [[0, 1, 1], [-CARD_T, -1, 0]] as const) {
    const c = add(0, 0, z, 0, 0, nz, p), first = c + 1;
    for (const [x, y, nx, ny] of out) add(x - nx * C, y - ny * C, z, 0, 0, nz, p);
    for (let i = 0; i < n; i++) nz > 0 ? idx.push(c, first + i, first + ((i + 1) % n)) : idx.push(c, first + ((i + 1) % n), first + i);
  }
  const rows = [[0, C, 0.7], [-C, 0, 0.25], [-CARD_T + C, 0, -0.25], [-CARD_T, C, -0.7]];
  const start = pos.length / 3;
  for (const [z, inset, nz] of rows) for (const [x, y, nx, ny] of out) add(x - nx * inset, y - ny * inset, z, nx, ny, nz, 2);
  for (let r = 0; r < 3; r++) for (let i = 0; i < n; i++) {
    const a = start + r * n + i, b = start + r * n + ((i + 1) % n), c = a + n, d = b + n;
    idx.push(a, c, b, b, c, d);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3));
  g.setAttribute('part', new BufferAttribute(new Float32Array(part), 1));
  g.setIndex(idx);
  return g;
}

const CARD_VERT = /* glsl */ `
attribute float part; varying vec3 vP; varying vec3 vN; varying vec3 vW; varying mat3 vM; flat varying float vPart;
void main(){ vP = position; vPart = part; vN = normal; mat3 m = mat3(modelMatrix); vM = mat3(normalize(m[0]),normalize(m[1]),normalize(m[2]));
  vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`;

const CARD_FRAG = /* glsl */ `
#define CW ${f(CARD_W)}
#define CH ${f(CARD_H)}
${NOISE}${ROOM}${OUT}
#define RIM ${f(RIM)}
#define BEAD ${f(BEAD)}
uniform sampler2D uFace, uBack, uPrint; uniform vec4 uWin, uStrip; uniform vec3 uStock;
uniform float uShade, uTime, uShine, uGold, uPrinted, uFront;
varying vec3 vP; varying vec3 vN; varying vec3 vW; varying mat3 vM; flat varying float vPart;
float box(vec2 p, vec4 r){ vec2 d = abs(p-r.xy)-r.zw*.5; return length(max(d,0.))+min(max(d.x,d.y),0.); }
float edge(vec2 p){ vec2 d = abs(p)-vec2(CW,CH)*.5+.052; return length(max(d,0.))+min(max(d.x,d.y),0.)-.052; }
const vec3 GOLD = vec3(1.,.705,.310);
const float TAU = 6.2831853;
/** The printed card, just as it was scanned: only a thin gloss slides over it as it tips. */
vec3 print(vec2 uv, float side, vec3 V){
  vec3 N = normalize(vM*vec3(0.,0.,side));
  vec3 ink = texture2D(uPrint, vec2(uv.x, .5-(uv.y-.5)*${f((CARD_H / CARD_W) * (840 / 1400))})).rgb;
  return ink*mix(.6,1.,smoothstep(.0,.6,dot(N,V))) + room(reflect(-V,N),.10)*.035;
}
void main(){
  vec3 V = normalize(cameraPosition-vW);
  vec3 L1 = normalize(vec3(-.45,.62,.70));
  vec3 c;
  if(vPart>1.5){
    // Gilt edge: burnished gold leaf over a stack of paper.
    vec3 n = normalize(vN+vec3(0.,0.,.22*(vn(vec2(vP.z*900., (vP.x+vP.y)*14.))-.5)));
    vec3 N = normalize(vM*n), R = reflect(-V,N);
    c = GOLD*(room(R,.20)*2.2+.22*clamp(dot(N,L1)*.5+.5,0.,1.)+.02);
  } else {
    float side = vPart>.5 ? 1. : -1.;
    vec2 p = vP.xy, uv = vec2(side*p.x, p.y)/vec2(CW,CH)+.5;
    if(side<0. ? uPrinted>.5 : uFront>.999){
      gl_FragColor = vec4(print(uv,side,V)*uShade,1.);
      return;
    }
    const vec2 e = vec2(1.3/1024., 1.3/1761.);
    vec3 a; vec2 em;
    if(side>0.){
      a = texture2D(uFace,uv).rgb;
      em = vec2(texture2D(uFace,uv+vec2(e.x,0.)).r-texture2D(uFace,uv-vec2(e.x,0.)).r, texture2D(uFace,uv+vec2(0.,e.y)).r-texture2D(uFace,uv-vec2(0.,e.y)).r);
    } else {
      a = texture2D(uBack,uv).rgb;
      em = vec2(texture2D(uBack,uv+vec2(e.x,0.)).r-texture2D(uBack,uv-vec2(e.x,0.)).r, texture2D(uBack,uv+vec2(0.,e.y)).r-texture2D(uBack,uv-vec2(0.,e.y)).r);
      em.x *= -1.;
    }
    float line = a.r, bead = 0., plate = 0., gilt = side<0. ? uGold : 0.;
    // Small on screen, engraving is finer than a pixel: ease the relief off so it doesn't shimmer.
    float fine = clamp(1.25-fwidth(uv.x)*420., .12, 1.);
    vec2 g = em*.85*fine; // pressed in: slopes towards the middle of each line
    // Paper: a slow warp and a fine tooth.
    g += .020*(vec2(vn(p*3.1),vn(p*3.1+17.))-.5) + .055*fine*(vec2(vn(p*260.),vn(p*260.+9.))-.5)*(1.-line);
    if(side>0.){
      // Engine-turning: waved lines cut in the lacquer that only show as they catch the lamp.
      float dw = box(p,uWin), ds = uStrip.z>0. ? box(p,uStrip) : 9.;
      vec2 gw = vec2(box(p+vec2(.001,0.),uWin), box(p+vec2(0.,.001),uWin))-dw; gw /= .001;
      float along = abs(gw.x)>abs(gw.y) ? p.y : p.x;
      float ph = ds<0. ? (p.y-uStrip.y+.0030*sin(p.x*TAU/.043))/.0062 : (dw+.0018*sin(along*TAU/.024))/.0056;
      float cut = cos(ph*TAU)*smoothstep(.62,.22,fwidth(ph))*(1.-line);
      g += (ds<0. ? vec2(0.,1.) : gw)*cut*.15;
      // A raised gilt bead runs around the picture and the name; the rim of the card is a wider one.
      float d = min(dw,ds); bead = smoothstep(BEAD+.0011,BEAD,d)*step(0.,d);
      if(ds<dw) gw = (vec2(box(p+vec2(.001,0.),uStrip), box(p+vec2(0.,.001),uStrip))-ds)/.001;
      g = mix(g, gw*(d/BEAD*2.-1.)*1.15, bead);
      float dr = -edge(p), rim = smoothstep(RIM+.0011,RIM,dr);
      g = mix(g, (vec2(edge(p+vec2(.001,0.)), edge(p+vec2(0.,.001)))+dr)/.001*(1.-dr/RIM*2.)*.85, rim);
      bead = max(bead, rim);
      line = max(line, bead);
      plate = step(ds,0.);
    }
    if(gilt>.5){
      // Engine-turned gold: rays in waves, cut from the middle to the rim. They run round as the card tips.
      float r = length(p), ph = atan(p.y,p.x)*180./TAU+.55*sin(r*TAU/.105);
      float cut = cos(ph*TAU)*smoothstep(.55,.2,fwidth(ph))*smoothstep(.39,.41,r)*smoothstep(-.074,-.078,edge(p))*(1.-line)*(1.-a.b);
      g += vec2(-p.y,p.x)/max(r,.01)*cut*.20 + .05*fine*(1.-a.b)*(vec2(vn(p*vec2(30.,900.)),vn(p*vec2(30.,900.)+7.))-.5);
    }
    vec3 n = normalize(vec3(-g.x, -g.y, side));
    vec3 N = normalize(vM*n), R = reflect(-V,N), flat0 = normalize(vM*vec3(.03*(vn(p*2.3)-.5),.03*(vn(p*2.3+5.)-.5),side));
    float nv = clamp(dot(N,V),0.,1.), wrap = clamp(dot(N,L1)*.55+.45,0.,1.);
    // Stock: lacquered ink. The back is a deep blue foil, so it answers the light more than the frame does.
    vec3 stock = side>0. ? uStock : mix(vec3(.0085,.0185,.054), vec3(.0050,.0095,.027), smoothstep(.25,.95,length(p*vec2(1.,.62))));
    // Under the gold: ink in the lines, blue-black enamel in the inlays.
    if(gilt>.5) stock = mix(vec3(.020,.0075,.004), vec3(.0045,.0075,.026), a.b);
    stock *= 1.-a.g*.55*(1.-gilt);
    float tooth = .9+.2*vn(p*vec2(420.,300.));
    c = stock*tooth*(wrap*(side>0.?1.05:1.5)+.18);
    c *= side>0. ? .62-plate*.14 : 1.;
    float gloss = side>0. ? .10 : .13;
    c += mix(vec3(1.), stock*(side>0.?22.:18.), .90)*room(R, side>0.?.16:.26)*gloss*(1.+2.*pow(1.-nv,4.))*(1.-a.g*.4);
    // A clear coat over everything but the foil: one clean reflection that slides as it tilts.
    c += room(reflect(-V,flat0),.07)*(.022+.5*pow(1.-clamp(dot(flat0,V),0.,1.),5.));
    if(side<0. && gilt<.5){
      // Circular grain in the wheel.
      float mr = length(p); vec3 Tn = normalize(vM*vec3(-p.y,p.x,0.)/max(mr,.001));
      vec3 H1 = normalize(L1+V), H2 = normalize(vec3(.75,.12,.62)+V);
      float s1 = dot(Tn,H1), s2 = dot(Tn,H2), in1 = smoothstep(.402,.398,mr)*smoothstep(.03,.12,mr);
      c += in1*(.8+.2*sin(mr*800.))*(vec3(.20,.24,.42)*.9*pow(max(1.-s1*s1,0.),70.) + vec3(.10,.22,.34)*.7*pow(max(1.-s2*s2,0.),90.));
    }
    // Foil line-work.
    vec3 film = .5+.5*cos(6.28318*(nv*1.4+.10*vn(p*4.)+vec3(.0,.34,.68)));
    vec3 F = GOLD*mix(vec3(1.), .62+.9*film, .13);
    // On a golden back the lines are ink and all the rest is leaf, but for the inlays, where it is the other way about.
    float leaf = gilt*(1.-a.b), foil = mix(line, 1.-line, leaf);
    vec3 seen = room(R,.17+.13*leaf);
    // Gold leaf is warm even where the night is all it has to reflect.
    seen = mix(seen, dot(seen,vec3(.34,.46,.20))*vec3(1.10,.90,.62), leaf*.8);
    vec3 m = F*(seen*(2.7-.45*leaf) + vec3(.46,.44,.41)*mix(vec3(1.),vec3(.80,.60,.36),leaf)*wrap + .03);
    vec2 cell = floor(p*520.); float rk = h21(cell);
    m += F*step(.80,rk)*2.2*pow(max(sin(rk*50.+dot(R.xy,vec2(27.,19.))*(1.+rk)),0.),40.)*wrap*fine*(1.-bead);
    c = mix(c, m, foil*mix(.93,1.,max(bead,leaf)));
    c *= 1.+uShine;
    if(side>0.){
      if(box(p,uWin)<0.) c = vec3(.004,.005,.010);
    }
  }
  c = finish(c);
  if(vPart>.5 && vPart<1.5 && uFront>0.) c = mix(c, print(vP.xy/vec2(CW,CH)+.5,1.,V), uFront);
  gl_FragColor = vec4(c*uShade+dither(gl_FragCoord.xy),1.);
}`;

const PORTAL_VERT = /* glsl */ `
varying vec2 vUv; varying vec2 vP;
void main(){ vUv = uv; vP = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position.z -= .0016*gl_Position.w; }`;
const PORTAL_FRAG = /* glsl */ `
${NOISE}
uniform sampler2D uMap; uniform vec2 uSize; uniform vec4 uWin; uniform float uReady, uShade, uTime, uAlpha;
varying vec2 vUv; varying vec2 vP;
void main(){
  // Sharp-bilinear: flat pixels with one screen pixel of smoothing between them.
  vec2 px = vUv*uSize, fw = max(fwidth(px),vec2(1e-4)), sm = floor(px+.5);
  px = sm+clamp((px-sm)/fw,-.5,.5);
  vec2 d = abs(vP-uWin.xy)-uWin.zw*.5;
  float win = step(max(d.x,d.y),0.);
  // The window rarely ends on a whole art pixel: carry the outermost ones up to the frame.
  vec2 lo = ceil(uSize*${f(PORTAL_MARGIN)}/(uWin.zw+${f(PORTAL_MARGIN * 2)}))+1.;
  vec4 t = texture2D(uMap,mix(px,clamp(px,lo,uSize-lo),win)/uSize);
  // Until the world is ready: a patch of quiet night.
  vec2 g = (vP-uWin.xy)*46., i = floor(g), o = h22(i)-.5;
  float r = h21(i+3.), st = smoothstep(.16,.0,length(fract(g)-.5-o*.7))*step(.80,r)*(.35+.65*r)*(.6+.4*sin(uTime*(1.+r*2.)+r*40.));
  vec3 sky = mix(vec3(.030,.043,.085),vec3(.060,.092,.160),smoothstep(-.8,.8,vP.y)) + vec3(.92,.86,.70)*st;
  vec4 wait = vec4(sky,1.)*win;
  vec4 c = mix(wait, t, uReady);
  gl_FragColor = vec4(c.rgb*uShade, c.a)*uAlpha;
}`;

const SHADOW_FRAG = /* glsl */ `
varying vec2 vUv; uniform vec4 uS; uniform float uA;
void main(){ vec2 p = (vUv-.5)*uS.xy; vec2 q = abs(p)-uS.zw+.05; float d = length(max(q,0.))+min(max(q.x,q.y),0.)-.05;
  float a = smoothstep(uS.x*.5-uS.z, -.06, d); gl_FragColor = vec4(0.,0.,.012,a*a*uA); }`;

export function createShadow(w: number, h: number, spread = 0.36) {
  const mat = new ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uS: { value: new Vector4(w + spread * 2, h + spread * 2, w / 2, h / 2) }, uA: { value: 0.5 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: SHADOW_FRAG,
  });
  const mesh = new Mesh(new PlaneGeometry(w + spread * 2, h + spread * 2), mat);
  mesh.renderOrder = -5;
  return { mesh, set alpha(a: number) { mat.uniforms.uA.value = a; }, dispose() { mesh.geometry.dispose(); mat.dispose(); } };
}

const RAY_FRAG = /* glsl */ `
${NOISE}
varying vec2 vP; uniform float uT, uTime, uAlpha;
void main(){
  // A sunburst cut with a graver: long and short lines that swell and taper.
  float r = length(vP), a = atan(vP.y,vP.x)/6.2831853;
  float n = 72., i = floor(a*n), fr = abs(fract(a*n)-.5)*2.;
  float k = mod(i,2.), len = mix(1.10,1.55,k)*(.80+.28*h11(i+3.))*uT;
  float w = (.10+.10*k)*smoothstep(len,.35,r)*smoothstep(.45,.75,r);
  float aa = fwidth(a*n)*2.;
  float l = smoothstep(w+aa,w,1.-fr)*step(.45,r)*step(r,len);
  float ringD = abs(r-1.02*uT); float rg = smoothstep(.007,.002,ringD)*.8;
  float tick = step(.45,1.-abs(fract(a*180.)-.5)*2.)*smoothstep(.020,.016,abs(r-1.05*uT));
  float glow = exp(-r*r*1.6)*.12;
  // Leave the sky clear where the card's name is set, just below it.
  vec2 q = abs(vP-vec2(0.,${f(-CARD_H / 2 - 0.15)}))-vec2(.40,.09);
  float name = 1.-.9*smoothstep(.16,.0,length(max(q,0.)));
  gl_FragColor = vec4(vec3(1.,.77,.42)*((l*.75+rg+tick*.5)*(.8+.2*sin(uTime*2.+i))*name+glow)*uAlpha,1.);
}`;

export type CardKit = ReturnType<typeof createCardKit>;

/** Things every card shares. */
export function createCardKit(sweep: IUniform<number>, time: IUniform<number>, artWidth: number) {
  const geo = cardGeometry();
  const back = new CanvasTexture(drawCardBack(artWidth)), gold = new CanvasTexture(drawCardBack(artWidth, true));
  back.anisotropy = gold.anisotropy = 8;
  const rays = new PlaneGeometry(3.4, 3.4);
  return { geo, back, gold, sweep, time, artWidth, rays, dispose() { geo.dispose(); back.dispose(); gold.dispose(); rays.dispose(); } };
}

const STOCK: Record<string, Vector3> = {
  major: new Vector3(0.012, 0.021, 0.05),
  wands: new Vector3(0.055, 0.009, 0.010),
  cups: new Vector3(0.008, 0.038, 0.036),
  swords: new Vector3(0.011, 0.021, 0.039),
  pentacles: new Vector3(0.044, 0.029, 0.011),
};

export class CardView {
  readonly group = new Group();
  /** Turns over and turns upright. */
  private readonly turn = new Group();
  readonly pose = new Pose();
  /** 0 face down, 1 face up, 2 on round to the back again, with the original on it. */
  readonly flip = new Spring(0, 1.9, 0.72);
  /** Reversed cards lie upside down; falling into one rights it. */
  readonly roll: Spring;
  readonly win: WindowRect;
  /** Which way up it is being read: as drawn, unless someone turns it. */
  way: boolean;
  /** How far it is thrown back while it spins round, so that it clears the sides of the screen. */
  dip = 0;
  faceUp = false;
  /** Far enough round for its name to be shown. */
  named = false;
  diorama: Diorama | null = null;
  failed: string | null = null;
  /** Its world didn't come, or is slow about it: the scan stands in for the picture, frame and all, as soon as it is here. */
  lost = false;
  /** Seconds it has lain face up without a world. */
  waited = 0;
  /** The scan of the printed card, once it is here. */
  original: Texture | null = null;
  target: WebGLRenderTarget | null = null;
  shine = 0;
  shade = 1;
  /** Portal opacity, used when handing over to the full-screen world. */
  alpha = 1;
  rays = 0;
  readonly shadow;
  private readonly mat: ShaderMaterial;
  private readonly portalMat: ShaderMaterial;
  private readonly portal: Mesh;
  private readonly body: Mesh;
  private readonly rayMat: ShaderMaterial;
  private readonly rayMesh: Mesh;
  private readonly face: CanvasTexture;
  private readonly eye = new Vector3();
  private ready = 0;
  private front = 0;

  constructor(readonly pull: Pull, kit: CardKit, artWidth = kit.artWidth) {
    const { card, reversed } = pull;
    this.win = windowFor(card);
    this.way = reversed;
    this.roll = new Spring(reversed ? 1 : 0, 1.6, 0.9);
    this.face = new CanvasTexture(drawCardFace(card, artWidth));
    this.face.anisotropy = 8;
    const strip = hasTitle(card) ? new Vector4(TITLE_STRIP.x, TITLE_STRIP.y, TITLE_STRIP.w, TITLE_STRIP.h) : new Vector4(0, 0, 0, 0);
    const win = new Vector4(this.win.x, this.win.y, this.win.w, this.win.h);
    this.mat = new ShaderMaterial({
      vertexShader: CARD_VERT, fragmentShader: CARD_FRAG,
      uniforms: {
        uFace: { value: this.face }, uBack: { value: card.arcana === 'major' ? kit.gold : kit.back }, uGold: { value: card.arcana === 'major' ? 1 : 0 },
        uWin: { value: win }, uStrip: { value: strip }, uStock: { value: STOCK[card.suit ?? 'major'] }, uShade: { value: 1 }, uShine: { value: 0 }, uTime: kit.time, uSweep: kit.sweep,
        uPrint: { value: null }, uPrinted: { value: 0 }, uFront: { value: 0 },
      },
    });
    this.body = new Mesh(kit.geo, this.mat);
    this.portalMat = new ShaderMaterial({
      vertexShader: PORTAL_VERT, fragmentShader: PORTAL_FRAG, transparent: true, depthWrite: false,
      blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
      uniforms: { uMap: { value: null }, uSize: { value: new Vector2(1, 1) }, uWin: { value: win }, uReady: { value: 0 }, uShade: { value: 1 }, uAlpha: { value: 1 }, uTime: kit.time },
    });
    const pg = new PlaneGeometry(this.win.w + PORTAL_MARGIN * 2, this.win.h + PORTAL_MARGIN * 2).translate(this.win.x, this.win.y, 0);
    this.portal = new Mesh(pg, this.portalMat);
    this.portal.renderOrder = 2;
    this.rayMat = new ShaderMaterial({
      transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide,
      uniforms: { uT: { value: 0 }, uAlpha: { value: 0 }, uTime: kit.time },
      vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: RAY_FRAG,
    });
    this.rayMesh = new Mesh(kit.rays, this.rayMat);
    this.rayMesh.renderOrder = -4;
    this.rayMesh.visible = false;
    this.shadow = createShadow(CARD_W, CARD_H);
    this.turn.add(this.body, this.portal);
    this.group.add(this.shadow.mesh, this.rayMesh, this.turn);
  }

  /** Face up, or turned over to the original. */
  get turnedOver() { return Math.abs(this.flip.to) > 1.5; }
  turnOver(over: boolean) {
    this.flip.to = (this.flip.to < 0 ? -1 : 1) * (over ? 2 : 1);
  }

  /** Forget whole turns: a card that went right round lies as it did before. */
  rollHome() {
    const whole = 2 * Math.floor((this.roll.x + 0.5) / 2);
    this.roll.x -= whole;
    this.roll.to -= whole;
  }
  /** Turn it upright or upside down, always on round in the same direction. */
  rollTo(reversed: boolean) {
    this.rollHome();
    const home = reversed ? 1 : 0;
    this.roll.to = home > this.roll.x - 0.5 ? home : home + 2;
  }

  /** Hand its printed face to the graphics card ahead of time. */
  upload(r: WebGLRenderer) { r.initTexture(this.face); }
  /** For a rehearsal: every part of it showing at once. */
  show() {
    this.group.position.set(0, 0, 0);
    this.portal.visible = this.rayMesh.visible = true;
  }

  /** The scan is what its front shows. */
  get standsIn() { return this.lost && !!this.original; }

  attach(d: Diorama) {
    this.diorama = d;
    this.failed = null;
    this.lost = false;
  }

  step(h: number) {
    this.pose.step(h);
    this.flip.step(h);
    this.roll.step(h);
  }

  /** Copy springs to the scene graph and uniforms. */
  update(dt: number, lift = 0) {
    this.pose.apply(this.group);
    this.turn.rotation.set(0, Math.PI * (1 + this.flip.x), Math.PI * this.roll.x);
    if (this.dip > 0.001) {
      const side = Math.sin(Math.PI * this.roll.x);
      this.group.position.z -= this.dip * side * side;
      this.group.rotation.y += 0.42 * side;
      this.group.rotation.x -= 0.16 * side * side;
    }
    const u = this.mat.uniforms, p = this.portalMat.uniforms, turned = Math.abs(this.flip.x);
    if (turned > 1) {
      // On its way over to the original: back a little, or its near edge would run off the screen.
      const side = Math.sin(Math.PI * turned) ** 2;
      this.group.position.z -= 0.75 * this.pose.s.x * side;
      this.group.rotation.x -= 0.1 * side;
    }
    // The foil gives way to the scan while nobody can see that side.
    if (this.original) u.uPrint.value = this.original;
    if (this.original && Math.abs(turned - 1) < 0.3) u.uPrinted.value = 1;
    if (this.diorama && this.ready < 1 && this.target) this.ready = Math.min(1, this.ready + dt * 2.2);
    if (!this.diorama) this.ready = 0;
    const k = this.ready * this.ready * (3 - 2 * this.ready);
    p.uReady.value = k;
    // The scan comes up over the empty window, and stays until the living picture has been drawn behind it.
    this.front = clamp(this.front + (this.standsIn ? dt * 2.5 : k > 0 ? -dt * 1.6 : 0));
    const front = this.front * this.front * (3 - 2 * this.front);
    u.uFront.value = front;
    p.uAlpha.value = this.alpha * (1 - front);
    u.uShade.value = p.uShade.value = this.shade;
    u.uShine.value = this.shine;
    this.portal.visible = turned > 0.45 && turned < 1.55 && this.alpha > 0.001 && front < 0.999;
    this.rayMesh.visible = this.rays > 0.001;
    if (this.rayMesh.visible) {
      this.rayMat.uniforms.uT.value = Math.min(1, 0.4 + this.rays);
      this.rayMat.uniforms.uAlpha.value = Math.min(1, this.rays * 1.4) * this.shade;
    }
    // Whatever lies behind the card stays clear of its far edge as it turns.
    const s = 1 + lift * 0.5, swing = (CARD_W / 2) * Math.abs(Math.sin(Math.PI * this.flip.x));
    this.rayMesh.position.z = -0.12 - swing;
    this.shadow.mesh.position.set(0.03 + lift * 0.1, -0.05 - lift * 0.16, -0.06 - lift * 0.1 - swing);
    this.shadow.mesh.scale.set(s, s, 1);
    this.shadow.alpha = 0.55 * this.shade * (1 - lift * 0.4);
  }

  /** Draw nothing but the picture, at `alpha`, while it dissolves into the full-screen world. */
  windowOnly(v: boolean, alpha: number) {
    this.body.visible = this.shadow.mesh.visible = !v;
    if (v) this.rayMesh.visible = false;
    this.alpha = alpha;
    this.portalMat.uniforms.uAlpha.value = alpha;
    this.portal.visible = alpha > 0.001;
  }

  /** Where the camera is, in card units, from this card's point of view. */
  eyeFrom(camera: PerspectiveCamera): Vector3 {
    this.group.updateWorldMatrix(true, true);
    return this.portal.worldToLocal(this.eye.copy(camera.position));
  }

  /** Redraw the picture as seen from `eye`. `density` is art pixels per voxel. */
  renderWindow(r: WebGLRenderer, eye: Vector3, time: number, density: number) {
    // Looking from the side or behind there is nothing to see through the window.
    if (!this.diorama || eye.z < 0.12) return;
    const k = (WINDOW_VOXELS / this.win.w) * density;
    const w = Math.round((this.win.w + PORTAL_MARGIN * 2) * k), h = Math.round((this.win.h + PORTAL_MARGIN * 2) * k);
    if (!this.target || this.target.width !== w || this.target.height !== h) {
      this.target?.dispose();
      this.target = new WebGLRenderTarget(w, h, { format: RGBAFormat, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: true, stencilBuffer: false });
      this.portalMat.uniforms.uMap.value = this.target.texture;
      this.portalMat.uniforms.uSize.value.set(w, h);
    }
    this.diorama.renderPortal(r, this.target, eye, time);
  }

  dispose() {
    this.target?.dispose();
    this.face.dispose();
    if (this.original) {
      (this.original.image as ImageBitmap).close();
      this.original.dispose();
    }
    this.mat.dispose();
    this.portalMat.dispose();
    this.portal.geometry.dispose();
    this.rayMat.dispose();
    this.shadow.dispose();
    this.group.removeFromParent();
  }
}
