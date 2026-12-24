/**
 * The planetarium: a deep ink dome with engraved atlas circles, three depths of stars, and one
 * constellation whose stars regroup into whichever pack is under your hand. All of it moves, about as
 * fast as the hand of a clock: the graduated ring one way, the hours the other, planets on their circles.
 *
 * Sky units: y −1…1 is the full height of the stage, x uses the same scale.
 */
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, DoubleSide, DynamicDrawUsage, Group, LinearFilter, Mesh, OrthographicCamera, PlaneGeometry, Points, RepeatWrapping,
  Scene, ShaderMaterial, Vector2, Vector4, WebGLRenderTarget, type WebGLRenderer, type IUniform,
} from 'three';
import { CONSTELLATIONS, MAX_LINES, MAX_STARS } from './constellations';
import { NOISE, OUT } from './glsl';
import { clamp, ease, hash, Spring } from './spring';

const SKY_VERT = 'varying vec2 vN; void main(){ vN = position.xy*2.; gl_Position = vec4(vN, 0., 1.); }';

const BACKDROP = /* glsl */ `
${OUT}
varying vec2 vN; uniform float uAspect, uTime, uRings, uDim; uniform vec2 uCentre, uPan; uniform vec4 uPulse; uniform sampler2D uDust;
float ln(float d, float w, float aa){ return smoothstep(w+aa, w, abs(d)); }
vec2 spun(vec2 v, float t){ float c = cos(t), s = sin(t); return mat2(c,s,-s,c)*v; }
/** A planet on its circle: a small disc, open or filled, in a breath of light. It leaves a gap in the line it runs on. */
float planet(vec2 q, float R, float t, float size, float open, float px, inout float line){
  float d = length(q-R*vec2(cos(t),sin(t))), aa = px*1.1;
  line *= smoothstep(size+px*2., size+px*4., d);
  return smoothstep(size+aa,size,d)*(1.-open*smoothstep(size-px*1.1,size-px*2.2,d)) + exp(-d*d/(size*size*9.))*.16;
}
void main(){
  vec2 p = vec2(vN.x*uAspect, vN.y);
  float px = fwidth(p.y);
  // Night: lighter low down, as if a lamp stood behind the horizon.
  vec3 c = mix(vec3(.0052,.0092,.0205), vec3(.0024,.0034,.0082), smoothstep(-.9,.9,p.y));
  vec2 q = p-vec2(0.,-.15);
  c += vec3(.0034,.0072,.0145)*exp(-dot(q,q)*vec2(1.6,1.6).x);
  // A faint river of stars too small to see, grey-blue, never pink.
  float dust = texture2D(uDust, vec2(p.x*.22+uPan.x*.02+.3, p.y*.22+.1)).r;
  float along = p.y*.86-p.x*.50-.25;
  c += vec3(.0100,.0135,.0190)*dust*exp(-along*along*5.5);
  // Atlas circles.
  vec2 r2 = p-uCentre; float r = length(r2), a0 = atan(r2.y,r2.x)/6.2831853, a = a0-uTime*.0032;
  float g = 0., aa = px*1.1, w = px*.38;
  g += ln(r-.640,w,aa)*.8 + ln(r-.664,w,aa)*.55 + ln(r-.700,w,aa)*.4;
  float deg = abs(fract(a*360.)-.5)/360.*6.2831853*r, five = abs(fract(a*72.)-.5)/72.*6.2831853*r;
  g += smoothstep(px*1.0,px*.2,abs(deg))*step(.644,r)*step(r,.660)*.55;
  g += smoothstep(px*1.2,px*.3,abs(five))*step(.664,r)*step(r,.700)*.8;
  g += ln(r-1.120,w,aa)*.6 + ln(r-1.134,w,aa)*.35 + ln(r-1.62,w,aa)*.4;
  // Hour lines, leaving the middle quiet.
  float hr = abs(fract((a0+uTime*.0011)*12.)-.5)/12.*6.2831853*r;
  g += smoothstep(px*1.1,px*.2,abs(hr))*smoothstep(.70,.74,r)*.26;
  // The ecliptic and its twin, off-centre and dashed. Their middles go round the middle.
  vec2 e = r2-spun(vec2(.34,-.30),uTime*.011), e2 = r2-spun(vec2(-.52,.42),-uTime*.007); float er = length(e), ea = atan(e.y,e.x)/6.2831853;
  float l1 = ln(er-1.02,w,aa)*step(.35,fract((ea+uTime*.0014)*110.))*.75, l2 = ln(length(e2)-1.30,w,aa)*.32, l3 = ln(r-.452,w,aa)*.34, b = 0.;
  b += planet(r2,.452,uTime*.030+2.2,.0085,0.,px,l3) + planet(r2,.452,uTime*.030+4.9,.0060,1.,px,l3);
  b += planet(e,1.02,uTime*.021+2.7,.0100,1.,px,l1) + planet(e,1.02,uTime*.021+4.4,.0070,0.,px,l1);
  b += planet(e2,1.30,-uTime*.016-.9,.0090,0.,px,l2);
  g += l1 + l2 + l3 + b*2.6;
  c += vec3(.79,.60,.30)*g*.062*uRings*(1.-.55*smoothstep(.6,1.4,abs(p.y)));
  // The ring that runs out across the floor when a pack lands.
  float pr = length((p-uPulse.zw)*vec2(1.,1.12))-uPulse.x;
  c += vec3(1.,.74,.36)*uPulse.y*(.20*smoothstep(.010,.0,abs(pr)) + .050*exp(-abs(pr)*26.));
  c *= (1.-.38*smoothstep(.55,1.5,length(vN*vec2(.72,.86))))*uDim;
  gl_FragColor = vec4(encode(max(c,0.))+dither(gl_FragCoord.xy)*1.6, 1.);
}`;

const STAR_VERT = /* glsl */ `
attribute vec4 aS; attribute vec2 aT; // x, y, depth, magnitude ; phase, warmth
uniform float uTime, uDpr, uAspect, uTwinkle, uStars; uniform vec2 uPan;
varying float vA; varying float vWarm; varying float vBig;
void main(){
  float d = aS.z;
  vec2 q = fract(aS.xy + vec2(uTime*.00055*d,0.) + uPan*d*.035)*2.-1.;
  q *= 1.03;
  float m = aS.w;
  float tw = 1.-uTwinkle*.62*(.5+.5*sin(uTime*(.5+aT.x*1.5)+aT.x*60.))*(.4+.6*m);
  // Now and then one of the faint ones catches the eye, and is gone again.
  float glint = uTwinkle*step(.62,fract(aT.x*37.))*pow(max(0.,sin(uTime*(.16+.20*aT.y)+aT.x*251.)),40.);
  vA = ((.16+.84*m*m)*tw + .42*glint)*uStars; vWarm = aT.y; vBig = m;
  gl_PointSize = uDpr*(1.15+2.6*m*m+ (m>.93 ? 5.5 : 0.) + 1.1*glint);
  gl_Position = vec4(q, 1., 1.);
}`;
const STAR_FRAG = /* glsl */ `
varying float vA; varying float vWarm; varying float vBig;
void main(){
  vec2 p = gl_PointCoord*2.-1.; float r = length(p), a;
  if(vBig>.93){
    // The few bright ones are drawn, not blurred: a core with four short rays.
    a = smoothstep(.34,.18,r) + .55*smoothstep(.07,.0,min(abs(p.x),abs(p.y)))*smoothstep(1.,.1,r);
  } else a = smoothstep(1.,.35,r);
  vec3 c = mix(vec3(.70,.80,1.), vec3(1.,.86,.64), vWarm);
  gl_FragColor = vec4(c*a*vA, 1.);
}`;

// Lines and stars of figures. `aAB` is a segment in figure space, `aK` = end (0/1), side, order, figure.
const LINE_VERT = /* glsl */ `
attribute vec4 aAB; attribute vec4 aK; attribute vec3 aPlace;
uniform float uAspect, uPx, uDraw, uWide; uniform vec4 uAt; uniform float uLit[12];
varying float vT; varying float vSide; varying float vReach; varying float vA;
void main(){
  vec3 pl = aPlace.z>0. ? aPlace : uAt.xyz;
  vec2 a = pl.xy+aAB.xy*pl.z, b = pl.xy+aAB.zw*pl.z, d = b-a; float l = max(length(d),1e-4); vec2 u = d/l;
  float gap = min(uPx*7., l*.3); a += u*gap; b -= u*gap;
  vec2 p = mix(a,b,aK.x)+vec2(-u.y,u.x)*aK.y*uPx*uWide;
  float lit = aPlace.z>0. ? uLit[int(aK.w)] : uDraw;
  vT = aK.x; vSide = aK.y; vReach = clamp(lit*1.9-aK.z*.9,0.,1.); vA = aPlace.z>0. ? .16+.84*lit : 1.;
  if(aPlace.z>0.) vReach = 1.;
  gl_Position = vec4(p.x/uAspect, p.y, 1., 1.);
}`;
const LINE_FRAG = /* glsl */ `
uniform float uAlpha, uWide; varying float vT; varying float vSide; varying float vReach; varying float vA;
void main(){
  float a = smoothstep(1.,1.-1.4/uWide,abs(vSide))*smoothstep(vReach+.001,vReach-.04,vT)*step(.001,vReach);
  float head = exp(-abs(vT-vReach)*18.)*step(vReach,.995)*step(vT,vReach);
  gl_FragColor = vec4(vec3(.93,.72,.38)*(a*(.62+head*1.3))*uAlpha*vA, 1.);
}`;
const NODE_VERT = /* glsl */ `
attribute vec3 aN; attribute vec4 aPlace; // x,y,brightness ; place xy, scale, figure
uniform float uAspect, uPx, uDpr, uSize, uTime; uniform vec4 uAt; uniform float uLit[12];
varying float vB; varying float vA;
void main(){
  vec3 pl = aPlace.z>0. ? aPlace.xyz : uAt.xyz;
  vec2 p = pl.xy+aN.xy*pl.z;
  vB = aN.z; vA = (aPlace.z>0. ? .30+.70*uLit[int(aPlace.w)] : 1.)*step(.001,aN.z)*(.88+.12*sin(uTime*(.7+aN.z)+aN.x*19.+aN.y*31.));
  gl_PointSize = uDpr*(aPlace.z>0. ? 7.+7.*aN.z : (9.+17.*aN.z)*uSize);
  gl_Position = vec4(p.x/uAspect, p.y, 1., 1.);
}`;
const NODE_FRAG = /* glsl */ `
uniform float uAlpha; varying float vB; varying float vA;
void main(){
  // Engraver's stars: more points for brighter stars.
  vec2 p = gl_PointCoord*2.-1.; float r = length(p), a = atan(p.x,p.y);
  float n = vB>.42 ? 8. : vB>.28 ? 6. : 1.;
  float s;
  if(n<2.) s = smoothstep(.42,.28,r);
  else { float k = abs(fract(a/6.2831853*n+.5)-.5)*2.; float edge = mix(.92,.20,pow(1.-abs(1.-k),.62)); if(n>7.){ float alt = step(.5,fract((a/6.2831853*n+.5)*.5)); edge *= mix(1.,.66,alt); } s = smoothstep(edge+.07,edge-.05,r); }
  float glow = exp(-r*r*5.)*.22;
  gl_FragColor = vec4(mix(vec3(1.,.80,.46),vec3(1.,.93,.80),vB)*(s*.95+glow)*uAlpha*vA, 1.);
}`;

const quadLines = (n: number, dyn: boolean) => {
  const g = new BufferGeometry();
  const ab = new BufferAttribute(new Float32Array(n * 16), 4), k = new BufferAttribute(new Float32Array(n * 16), 4), pl = new BufferAttribute(new Float32Array(n * 12), 3);
  if (dyn) ab.setUsage(DynamicDrawUsage);
  const idx: number[] = [];
  for (let i = 0; i < n; i++) idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3);
  g.setAttribute('position', new BufferAttribute(new Float32Array(n * 12), 3));
  g.setAttribute('aAB', ab);
  g.setAttribute('aK', k);
  g.setAttribute('aPlace', pl);
  g.setIndex(idx);
  return { g, ab, k, pl };
};

/** Quiet figures around the edges; they brighten as a finger passes. x, y, size. */
const PLACES: [number, number, number, number][] = [
  // [constellation, x, y, scale]
  [6, -1.22, 0.62, 0.3], [0, 1.26, 0.5, 0.34], [4, 1.42, -0.42, 0.28], [1, -1.42, -0.12, 0.2], [2, -0.86, 0.12, 0.13], [10, 0.86, 0.86, 0.22],
  [13, 0.98, -0.1, 0.18], [7, -1.05, -0.62, 0.24], [16, -0.66, 0.88, 0.12],
];

export interface Sky {
  group: Group;
  /** Show constellation `i`; its stars travel to their new places and the lines are drawn again. */
  figure(i: number, now?: boolean): void;
  /** Where the figure hangs (sky units), its size and strength. */
  at: { x: Spring; y: Spring; scale: Spring; alpha: Spring };
  rings: Spring;
  dim: number;
  centre: { x: Spring; y: Spring };
  pan: Vector2;
  /** Finger in sky units, or null. */
  touch(x: number, y: number, on: boolean): void;
  pulse(x: number, y: number): void;
  resize(w: number, h: number, dpr: number): void;
  step(h: number): void;
  update(dt: number): void;
  dispose(): void;
}

export function createSky(renderer: WebGLRenderer, time: IUniform<number>, calm: boolean): Sky {
  const group = new Group();

  // Dust, painted once.
  const dust = new WebGLRenderTarget(256, 256, { depthBuffer: false, wrapS: RepeatWrapping, wrapT: RepeatWrapping, minFilter: LinearFilter, magFilter: LinearFilter });
  {
    const m = new ShaderMaterial({
      depthTest: false,
      vertexShader: SKY_VERT,
      fragmentShader: `${NOISE} varying vec2 vN; float per(vec2 p){ vec2 q = p*3.; vec2 f = p; float a = fbm(q), b = fbm(q-vec2(3.,0.)), c = fbm(q-vec2(0.,3.)), d = fbm(q-vec2(3.,3.)); return mix(mix(a,b,f.x),mix(c,d,f.x),f.y); }
        void main(){ vec2 u = vN*.5+.5; float n = per(u); gl_FragColor = vec4(vec3(smoothstep(.28,.82,n)*(.7+.6*vn(u*90.))),1.); }`,
    });
    const s = new Scene(), q = new Mesh(new PlaneGeometry(1, 1), m);
    q.frustumCulled = false;
    s.add(q);
    renderer.setRenderTarget(dust);
    renderer.render(s, new OrthographicCamera());
    renderer.setRenderTarget(null);
    q.geometry.dispose();
    m.dispose();
  }

  const still = calm ? { value: 0 } : time; // for whoever asked for less motion, the heavens stand still
  const aspect = { value: 1 }, px = { value: 0.002 }, dpr = { value: 1 }, pan = { value: new Vector2() };
  const back = new ShaderMaterial({
    depthTest: false, depthWrite: false, vertexShader: SKY_VERT, fragmentShader: BACKDROP,
    uniforms: { uAspect: aspect, uTime: still, uRings: { value: 1 }, uDim: { value: 1 }, uCentre: { value: new Vector2(0, 0.3) }, uPan: pan, uPulse: { value: new Vector4(0, 0, 0, 0) }, uDust: { value: dust.texture } },
  });
  const backMesh = new Mesh(new PlaneGeometry(1, 1), back);
  backMesh.renderOrder = -100;
  backMesh.frustumCulled = false;

  // Stars: ten faint ones for every one you would name.
  const N = 1500, s4 = new Float32Array(N * 4), t2 = new Float32Array(N * 2);
  for (let i = 0; i < N; i++) {
    s4.set([hash(i * 1.7), hash(i * 2.3 + 9), [0.35, 1, 2.2][i % 3], Math.pow(hash(i * 5.1 + 3), 5.2)], i * 4);
    t2.set([hash(i * 7.7), hash(i * 3.9) ** 2], i * 2);
  }
  const starGeo = new BufferGeometry();
  starGeo.setAttribute('position', new BufferAttribute(new Float32Array(N * 3), 3));
  starGeo.setAttribute('aS', new BufferAttribute(s4, 4));
  starGeo.setAttribute('aT', new BufferAttribute(t2, 2));
  const starMat = new ShaderMaterial({
    depthWrite: false, transparent: true, blending: AdditiveBlending, vertexShader: STAR_VERT, fragmentShader: STAR_FRAG,
    uniforms: { uTime: still, uDpr: dpr, uAspect: aspect, uTwinkle: { value: calm ? 0 : 1 }, uStars: { value: 1 }, uPan: pan },
  });
  const stars = new Points(starGeo, starMat);
  stars.renderOrder = -99;
  stars.frustumCulled = false;

  // Figures: one that travels, and quiet ones around the edges.
  const lit = Array.from({ length: 12 }, () => 0);
  const lineU = () => ({ uAspect: aspect, uPx: px, uDraw: { value: 0 }, uWide: { value: 1.6 }, uAt: { value: new Vector4(0, 0.5, 0.25, 0) }, uLit: { value: lit }, uAlpha: { value: 1 } });
  // Drawn on the far plane, so anything solid covers it.
  const add = { depthWrite: false, transparent: true, blending: AdditiveBlending, side: DoubleSide } as const;
  const heroLine = quadLines(MAX_LINES, true), hu = lineU();
  const heroLineMat = new ShaderMaterial({ ...add, vertexShader: LINE_VERT, fragmentShader: LINE_FRAG, uniforms: hu });
  const heroLines = new Mesh(heroLine.g, heroLineMat);
  const nodeGeo = new BufferGeometry(), nodes = new BufferAttribute(new Float32Array(MAX_STARS * 3), 3).setUsage(DynamicDrawUsage);
  nodeGeo.setAttribute('position', new BufferAttribute(new Float32Array(MAX_STARS * 3), 3));
  nodeGeo.setAttribute('aN', nodes);
  nodeGeo.setAttribute('aPlace', new BufferAttribute(new Float32Array(MAX_STARS * 4), 4));
  const nu = { uAspect: aspect, uPx: px, uDpr: dpr, uSize: { value: 1 }, uTime: still, uAt: hu.uAt, uLit: { value: lit }, uAlpha: hu.uAlpha };
  const nodeMat = new ShaderMaterial({ ...add, vertexShader: NODE_VERT, fragmentShader: NODE_FRAG, uniforms: nu });
  const heroNodes = new Points(nodeGeo, nodeMat);

  let ln = 0, sn = 0;
  for (const [c] of PLACES) { ln += CONSTELLATIONS[c].lines.length; sn += CONSTELLATIONS[c].stars.length; }
  const farLine = quadLines(ln, false), farGeo = new BufferGeometry(), fn = new Float32Array(sn * 3), fp = new Float32Array(sn * 4);
  const put = (q: typeof farLine, i: number, a: readonly number[], b: readonly number[], order: number, fig: number, place: readonly number[]) => {
    for (let j = 0; j < 4; j++) {
      q.ab.setXYZW(i * 4 + j, a[0], a[1], b[0], b[1]);
      q.k.setXYZW(i * 4 + j, j >> 1, j & 1 ? 1 : -1, order, fig);
      q.pl.setXYZ(i * 4 + j, place[0], place[1], place[2]);
    }
  };
  let li = 0, si = 0;
  PLACES.forEach(([c, x, y, s], fig) => {
    const con = CONSTELLATIONS[c];
    con.lines.forEach(([a, b], i) => put(farLine, li++, con.stars[a], con.stars[b], i / con.lines.length, fig, [x, y, s]));
    for (const st of con.stars) { fn.set(st, si * 3); fp.set([x, y, s, fig], si * 4); si++; }
  });
  farGeo.setAttribute('position', new BufferAttribute(new Float32Array(sn * 3), 3));
  farGeo.setAttribute('aN', new BufferAttribute(fn, 3));
  farGeo.setAttribute('aPlace', new BufferAttribute(fp, 4));
  const fu = { ...lineU(), uAlpha: { value: 0.5 } }, fnu = { ...nu, uAlpha: fu.uAlpha };
  const farLineMat = new ShaderMaterial({ ...add, vertexShader: LINE_VERT, fragmentShader: LINE_FRAG, uniforms: fu });
  const farNodeMat = new ShaderMaterial({ ...add, vertexShader: NODE_VERT, fragmentShader: NODE_FRAG, uniforms: fnu });
  const farLines = new Mesh(farLine.g, farLineMat), farNodes = new Points(farGeo, farNodeMat);
  for (const o of [heroLines, heroNodes, farLines, farNodes]) { o.frustumCulled = false; o.renderOrder = -98; }
  group.add(backMesh, stars, farLines, farNodes, heroLines, heroNodes);

  // The travelling figure: every star is a spring.
  const node = Array.from({ length: MAX_STARS }, (_, i) => ({ x: new Spring(0, 1.5 + hash(i) * 0.9, 0.85), y: new Spring(0, 1.5 + hash(i + 50) * 0.9, 0.85), b: new Spring(0, 2.4, 1) }));
  const at = { x: new Spring(0, 1.1, 0.95), y: new Spring(0.5, 1.1, 0.95), scale: new Spring(0.25, 1.1, 0.9), alpha: new Spring(1, 1.6, 1) };
  const rings = new Spring(1, 1.2, 1), centre = { x: new Spring(0, 0.8, 1), y: new Spring(0.3, 0.8, 1) };
  let current = -1, draw = 0, settle = 0;
  const t = { x: 0, y: 0, on: false };
  let pr = 0, pa = 0;

  const sky: Sky = {
    group, at, rings, centre, dim: 1, pan: pan.value,
    figure(i, now) {
      if (i === current && !now) return;
      current = i;
      const con = CONSTELLATIONS[i];
      node.forEach((n, j) => {
        const s = con.stars[j] ?? con.stars[j % con.stars.length];
        n.x.to = s[0]; n.y.to = s[1]; n.b.to = j < con.stars.length ? s[2] : 0;
        if (now) { n.x.snap(); n.y.snap(); n.b.snap(); }
      });
      draw = now ? 1 : 0;
      settle = now ? 0 : 0.26;
      for (let j = 0; j < MAX_LINES; j++) {
        const o = j < con.lines.length ? j / con.lines.length : 9;
        for (let k = 0; k < 4; k++) heroLine.k.setXYZW(j * 4 + k, k >> 1, k & 1 ? 1 : -1, o, 0);
      }
      heroLine.k.needsUpdate = true;
    },
    touch(x, y, on) { t.x = x; t.y = y; t.on = on; },
    pulse(x, y) { pr = 0.05; pa = 1; back.uniforms.uPulse.value.set(pr, pa, x, y); },
    resize(w, h, d) {
      aspect.value = w / h;
      px.value = 2 / h;
      dpr.value = d;
      starGeo.setDrawRange(0, Math.round(clamp((w * h) / 620, 480, N)));
      farLines.visible = farNodes.visible = w > h;
    },
    step(h) {
      for (const n of node) { n.x.step(h); n.y.step(h); n.b.step(h); }
      at.x.step(h); at.y.step(h); at.scale.step(h); at.alpha.step(h); rings.step(h); centre.x.step(h); centre.y.step(h);
    },
    update(dt) {
      const con = CONSTELLATIONS[Math.max(0, current)];
      node.forEach((n, j) => nodes.setXYZ(j, n.x.x, n.y.x, Math.max(0, n.b.x)));
      nodes.needsUpdate = true;
      con.lines.forEach(([a, b], i) => { for (let j = 0; j < 4; j++) heroLine.ab.setXYZW(i * 4 + j, node[a].x.x, node[a].y.x, node[b].x.x, node[b].y.x); });
      heroLine.ab.needsUpdate = true;
      settle -= dt;
      if (settle <= 0) draw = Math.min(1, draw + dt * 1.05);
      hu.uDraw.value = draw;
      hu.uAt.value.set(at.x.x, at.y.x, Math.max(0.001, at.scale.x), 0);
      hu.uAlpha.value = clamp(at.alpha.x) * sky.dim;
      hu.uWide.value = 1.5 + at.scale.x * 0.5;
      nu.uSize.value = 0.62 + at.scale.x * 1.15;
      fu.uAlpha.value = 0.42 * sky.dim;
      starMat.uniforms.uStars.value = sky.dim;
      back.uniforms.uRings.value = Math.max(0, rings.x);
      back.uniforms.uDim.value = sky.dim;
      back.uniforms.uCentre.value.set(centre.x.x, centre.y.x);
      if (pa > 0.001) {
        pr += dt * (1.5 - pr * 0.45);
        pa *= Math.exp(-dt * 2.6);
        const u = back.uniforms.uPulse.value;
        u.x = pr; u.y = pa;
      } else back.uniforms.uPulse.value.y = 0;
      PLACES.forEach(([, x, y, s], i) => {
        const d = Math.hypot(t.x - x, t.y - y);
        lit[i] = ease(lit[i], t.on ? clamp(1.25 - d / (s + 0.28)) : 0, t.on ? 5 : 0.9, dt);
      });
    },
    dispose() {
      dust.dispose();
      for (const g of [backMesh.geometry, starGeo, heroLine.g, nodeGeo, farLine.g, farGeo]) g.dispose();
      for (const m of [back, starMat, heroLineMat, nodeMat, farLineMat, farNodeMat]) m.dispose();
    },
  };
  return sky;
}
