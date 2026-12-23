/**
 * The foil pack. One pouch model drives both the rack (instanced, art from a texture array) and the
 * pack in your hand (high-resolution art, and a tear that runs exactly where the finger is).
 *
 * The pouch is two flat sheets whose belly, folds and tear are computed in the shaders, so card
 * count, opening and tearing are only numbers.
 */
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, DataArrayTexture, DoubleSide, Group, HalfFloatType, InstancedBufferAttribute,
  InstancedMesh, LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh, NoBlending, OrthographicCamera, PlaneGeometry, RGBAFormat, RGFormat, Scene, ShaderMaterial,
  type Texture, UnsignedByteType, Vector4, WebGLRenderTarget, type WebGLRenderer, type IUniform,
} from 'three';
import { drawPackArt, FIN_BOT, FIN_TOP, MEDAL, PACK_H, PACK_W, TEAR_Y } from './art';
import { CONSTELLATIONS } from './constellations';
import { NOISE, OUT, ROOM, TONES } from './glsl';

const f = (n: number) => n.toFixed(5);
const DIMS = /* glsl */ `
#define PW ${f(PACK_W)}
#define PH ${f(PACK_H)}
#define FT ${f(FIN_TOP)}
#define FB ${f(FIN_BOT)}
#define TY ${f(TEAR_Y)}
#define MEDY ${f(MEDAL.y)}
#define MEDR ${f(MEDAL.r)}
`;

/** Half thickness of the card stack inside, exaggerated so four cards feel like four cards. */
export const thicknessFor = (count: number) => 0.018 + count * 0.0165;

// ------------------------------------------------------------- crumpled foil, baked once

/** Slope of the foil's folds and dents over the whole pack front (RG = d height / d x, y). */
export function bakeFoil(renderer: WebGLRenderer): WebGLRenderTarget {
  const target = new WebGLRenderTarget(560, 1024, { type: HalfFloatType, format: RGBAFormat, depthBuffer: false, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter });
  target.texture.anisotropy = 4;
  const mat = new ShaderMaterial({
    depthTest: false, depthWrite: false, blending: NoBlending,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy*2., 0., 1.); }',
    fragmentShader: /* glsl */ `
      ${DIMS}${NOISE}
      varying vec2 vUv;
      float ridge(float n){ n = 1.-abs(n*2.-1.); return n*n; }
      // Sharp V-shaped folds that start in the crimp and die out into the body.
      float folds(vec2 p, float d, float seed){
        float x = p.x*(1.+d*.35) + .05*(vn(vec2(p.x*5.+seed, d*5.))-.5);
        float a = ridge(vn1(x*8.5+seed))*exp(-d*5.2) + .55*ridge(vn1(x*19.+seed*3.))*exp(-d*10.) + .35*ridge(vn1(x*37.+seed*7.))*exp(-d*20.);
        return a*.020*smoothstep(-.005,.03,d);
      }
      // Creased foil: smooth ground broken by sharp folds, each crease one continuous line.
      float crease(vec2 p){ return abs(vn(p)-.5) + .5*abs(vn(mat2(1.5,1.3,-1.3,1.5)*p+17.)-.5); }
      float height(vec2 p){
        float dt = PH*.5-FT-p.y, db = p.y+PH*.5-FB, h = 0.;
        h += folds(p, dt, 3.1) + folds(p*vec2(-1.,1.), db, 11.7);
        // Crimped fins: tight vertical ridges between flat edges.
        float ft = smoothstep(-.006,-.016,dt)*smoothstep(-FT+.012,-FT+.022,dt), fb = smoothstep(-.006,-.016,db)*smoothstep(-FB+.012,-FB+.022,db);
        h += .0036*(ft+fb)*sin(p.x*6.28318*38.);
        // Slow tension across the body and a few honest dents.
        float body = smoothstep(.0,.25,dt)*smoothstep(.0,.25,db);
        vec2 w = p + .09*vec2(vn(p*4.+1.7), vn(p*4.+9.2));
        h += body*(.030*fbm(w*vec2(2.4,1.3)+5.) + .0130*crease(w*vec2(3.1,2.1)+3.) + .0030*crease(w*vec2(9.,6.5)+9.));
        // Long soft pulls running in from the corners of the seals.
        vec2 q = vec2(abs(p.x), abs(p.y)); float ang = atan(PW*.62-q.x, PH*.5-FT+.05-q.y), far = length(vec2(PW*.62-q.x, PH*.5-FT+.05-q.y));
        h += body*.0085*ridge(vn1(ang*7.+sign(p.x)*3.+sign(p.y)*11.))*smoothstep(1.15,.25,far)*smoothstep(.1,.35,far)*smoothstep(.0,.26,q.x)*smoothstep(.0,.34,q.y);
        // The edge of the cards shows through the foil.
        float e = abs(p.x)-.5; h += body*.0034*exp(-e*e/.00022);
        // Side seams.
        float s = PW*.5-abs(p.x); h += .004*ridge(vn1(p.y*13.+sign(p.x)*7.))*exp(-s*26.)*body;
        return h;
      }
      void main(){
        vec2 p = (vUv-.5)*vec2(PW,PH); const float e = .0011;
        gl_FragColor = vec4(height(p+vec2(e,0.))-height(p-vec2(e,0.)), height(p+vec2(0.,e))-height(p-vec2(0.,e)), 0., 0.)/(2.*e);
      }`,
  });
  const quad = new Mesh(new PlaneGeometry(1, 1), mat);
  quad.frustumCulled = false;
  const scene = new Scene();
  scene.add(quad);
  renderer.setRenderTarget(target);
  renderer.render(scene, new OrthographicCamera());
  renderer.setRenderTarget(null);
  quad.geometry.dispose();
  mat.dispose();
  return target;
}

/** All constellations' fronts for the rack, two channels each. */
export function makeArtArray(w = 384): DataArrayTexture {
  const n = CONSTELLATIONS.length;
  let data: Uint8Array | null = null, h = 0;
  CONSTELLATIONS.forEach((con, layer) => {
    const c = drawPackArt(con, w, null);
    h = c.height;
    data ??= new Uint8Array(w * h * n * 2);
    const px = c.getContext('2d')!.getImageData(0, 0, w, h).data;
    // Bottom row first, to match flipped canvas textures.
    for (let y = 0; y < h; y++) {
      let s = (h - 1 - y) * w * 4, d = (layer * h + y) * w * 2;
      for (let x = 0; x < w; x++, s += 4, d += 2) {
        data[d] = px[s];
        data[d + 1] = px[s + 1];
      }
    }
  });
  const t = new DataArrayTexture(data, w, h, n);
  t.format = RGFormat;
  t.type = UnsignedByteType;
  t.unpackAlignment = 1;
  t.minFilter = LinearMipmapLinearFilter;
  t.magFilter = LinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

// ------------------------------------------------------------- geometry

/** Two sheets, front (z = 1) and back (z = -1), outer faces front-facing. */
function pouch(nx: number, ny: number, y0: number, y1: number): BufferGeometry {
  const pos: number[] = [], idx: number[] = [];
  for (const side of [1, -1]) {
    const base = pos.length / 3;
    for (let j = 0; j <= ny; j++) {
      // More rows near the ends, where the belly curves fastest.
      const t = j / ny, v = t - Math.sin(t * Math.PI * 2) * 0.06;
      for (let i = 0; i <= nx; i++) {
        const s = i / nx, u = s - Math.sin(s * Math.PI * 2) * 0.09;
        pos.push((u - 0.5) * PACK_W, y0 + (y1 - y0) * v, side);
      }
    }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const a = base + j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
      if (side > 0) idx.push(a, b, d, a, d, c);
      else idx.push(a, d, b, a, c, d);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(idx);
  return g;
}

// ------------------------------------------------------------- shaders

const JAG = /* glsl */ `
uniform float uFront, uDir, uSeed;
/** Where the foil parts, at x. The same line cuts strip and body, so closed foil shows no seam. */
float jag(float x, float side){
  float s = uSeed + (side<0. ? 41. : 0.);
  float j = .017*(vn1(x*21.+s)-.5) + .013*(vn1(x*58.+s*2.)-.5) + .006*(vn1(x*150.+s*3.)-.5);
  return TY + j + (side<0. ? .022 : 0.);
}
float torn(float x){ return uDir==0. ? 0. : smoothstep(-.004,.012,uDir*(uFront-x)); }
`;

const VERT = /* glsl */ `
${DIMS}${NOISE}
#ifdef HERO
  ${JAG}
  uniform vec4 uA, uB;
  uniform float uOpen, uCurl, uLift, uBreath;
#else
  attribute vec4 iA, iB;
#endif
varying vec2 vP; varying vec2 vG; varying float vSide; varying vec3 vW; varying mat3 vBasis;
flat varying vec4 vA; varying vec4 vB4;
float belly(vec2 p, float T, float open){
  float u = clamp((PW*.5-abs(p.x))/.15, 0., 1.);
  float ax = u*(2.-u);
  float d = min(PH*.5-FT-p.y, p.y+PH*.5-FB);
  float v = clamp(d/.30, 0., 1.);
  float by = v*(2.-v);
  float x2 = 1.-4.*p.x*p.x/(PW*PW);
  float h = T*ax*by + .020*x2*by + .0025;
  return h + open*(.052*x2*x2 + .012)*exp(-(TY-p.y)*4.2)*step(p.y,TY+.05);
}
void main(){
  #ifdef HERO
    vA = uA; vB4 = uB;
  #else
    vA = iA; vB4 = iB;
  #endif
  vec2 p = position.xy; float side = position.z, T = vB4.x, open = 0.;
  #ifdef HERO
    #ifdef STRIP
      open = 0.;
    #else
      open = uOpen*torn(p.x)*smoothstep(0., .35, uDir*(uFront-p.x)+.02);
    #endif
  #endif
  float h = belly(p,T,open);
  const float e = .006;
  vG = vec2(belly(p+vec2(e,0.),T,open)-belly(p-vec2(e,0.),T,open), belly(p+vec2(0.,e),T,open)-belly(p-vec2(0.,e),T,open))/(2.*e);
  vP = p; vSide = side;
  vec3 q = vec3(p, side*h);
  // Sides pull in a little where the pouch is full, as real pouches do.
  q.x *= 1.-.10*T*smoothstep(0.,.5,1.-abs(p.y)/(PH*.5));
  mat3 b = mat3(1.);
  #ifdef STRIP
    float s = uDir*(uFront-p.x);
    if(uDir!=0. && s>0.){
      // Roll the freed length towards the viewer, then swing it up around the tear front.
      float k = uCurl*(1.+.5*s), a = min(k*s, 5.2), sa = sin(a), ca = cos(a);
      float R = 1./max(k,.05);
      vec3 c = vec3(-uDir*sa*R, 0., (1.-ca)*R);
      vec3 tx = vec3(ca, 0., -uDir*sa), nz = vec3(uDir*sa, 0., ca);
      vec3 r = vec3(0., p.y-TY, 0.) + c + nz*(side*h);
      float th = -uDir*uLift*smoothstep(0.,.85,s), cz = cos(th), sz = sin(th);
      mat3 rz = mat3(cz,sz,0., -sz,cz,0., 0.,0.,1.);
      q = vec3(uFront, TY, 0.) + rz*r;
      b = rz*mat3(tx, vec3(0.,1.,0.), nz);
    }
  #endif
  #ifdef HERO
    mat4 m = modelMatrix;
  #else
    mat4 m = modelMatrix*instanceMatrix;
  #endif
  mat3 m3 = mat3(m);
  vBasis = mat3(normalize(m3*b[0]), normalize(m3*b[1]), normalize(m3*b[2]));
  vec4 w = m*vec4(q,1.);
  vW = w.xyz;
  gl_Position = projectionMatrix*viewMatrix*w;
}`;

const FRAG = /* glsl */ `
${DIMS}${NOISE}${ROOM}${TONES}${OUT}
#ifdef HERO
  ${JAG}
  uniform sampler2D uArt; uniform float uGlow, uFlash;
#else
  uniform sampler2DArray uArt;
#endif
uniform sampler2D uFoil; uniform float uTime;
varying vec2 vP; varying vec2 vG; varying float vSide; varying vec3 vW; varying mat3 vBasis;
flat varying vec4 vA; varying vec4 vB4;
vec3 art(vec2 uv){
  #ifdef HERO
    return texture2D(uArt, uv).rgb;
  #else
    return vec3(texture(uArt, vec3(uv, vA.x)).rg, 0.);
  #endif
}
void main(){
  vec2 p = vP; float y = p.y, side = vSide;
  // Pinked edges, top and bottom.
  float tri = abs(fract(p.x/.034)-.5)*2.;
  float ed = PH*.5-.013*tri-abs(y);
  float al = clamp(ed/max(fwidth(y),1e-4)+.5, 0., 1.);
  bool inside = !gl_FrontFacing;
  float fibre = 0., lip = 0., open = 0.;
  #ifdef HERO
    float tl = jag(p.x, side), tn = torn(p.x);
    float wide = .010+.016*vn1(p.x*47.+uSeed*side)+.010*pow(vn1(p.x*190.),3.);
    #ifdef STRIP
      if(y < tl) discard;
      fibre = tn*smoothstep(wide*.65, wide*.5, y-tl); lip = tn*smoothstep(.014,.0,abs(y-tl-wide*.62));
    #else
      float hair = tn*.007*pow(vn1(p.x*260.+3.),5.);
      if(y > tl+hair) discard;
      fibre = tn*smoothstep(wide, wide*.8, tl-y); lip = tn*smoothstep(.012,.0,abs(tl-y-wide));
      open = tn;
    #endif
  #endif
  if(al<.02) discard;

  vec2 uv = vec2(side>0. ? p.x : -p.x, y)/vec2(PW,PH)+.5;
  vec3 a = art(uv);
  // The back keeps only the frame, and has the long heat-sealed seam every foil pack has.
  float seam = 0.;
  if(side<0.){
    a.rg *= smoothstep(.0,.004,max(abs(p.x)-.478, abs(p.y+.045)-.845));
    seam = smoothstep(.062,.058,abs(p.x-.03))*step(abs(p.y),PH*.5-FB);
  }
  float line = a.r, dark = a.g;
  // Gold and bone packs are printed in dark ink instead of gilt: heavier strokes, flat, not raised.
  float inked = step(2.5,vA.y)*step(vA.y,4.5);
  line = mix(line, 1.-(1.-line)*(1.-line), inked);
  vec2 fold = texture2D(uFoil, uv).xy;
  fold.x *= side;
  vec2 g = vG + fold*(1.-.6*seam);
  g.x += seam*.42*sin(p.x*6.28318*70.);
  if(side<0.) g.x += .9*(exp(-pow((p.x-.090)/.004,2.))-exp(-pow((p.x+.030)/.004,2.)));
  #ifdef HERO
    float e = 1.4/1024.;
    vec2 em = vec2(art(uv+vec2(e,0.)).r-art(uv-vec2(e,0.)).r, art(uv+vec2(0.,e*.55)).r-art(uv-vec2(0.,e*.55)).r);
    g -= em*(.55-.42*inked)*(side>0.?1.:0.);
  #endif
  vec3 n = normalize(vec3(-g, side));
  if(inside) n = -n;
  vec3 N = normalize(vBasis*n), V = normalize(cameraPosition-vW), R = reflect(-V,N);
  float nv = clamp(dot(N,V),0.,1.);

  // Which metal is this.
  float strip = smoothstep(-.002,.002, y-TY);
  float band = strip*smoothstep(-.02,.02, vA.z*1.3-.15-abs(p.x)/PW);
  vec3 foil = toneFoil(vA.y), ink = toneLine(vA.y);
  vec3 gold = vec3(.98,.690,.300);
  foil = mix(foil, gold, band);
  ink = mix(ink, vec3(.10,.065,.045), band);
  float darkFoil = vA.y>2.5 && vA.y<4.5 ? .40 : .62;
  foil *= 1.-dark*darkFoil;
  vec3 F = mix(foil, ink, line);
  float rough = mix(.17, .24, line);

  // A breath of thin-film colour, only at grazing turns of the foil.
  vec3 film = .5+.5*cos(6.28318*(nv*1.15+.12*vn(p*3.)+vec3(.02,.36,.70)));
  F *= mix(vec3(1.), .62+.95*film, .20*(1.-line*.6));

  vec3 env = room(R, rough);
  vec3 L1 = normalize(vec3(-.45,.62,.70));
  float wrap = clamp(dot(N,L1)*.55+.45, 0., 1.);
  vec3 c = F*(env*1.55 + vec3(.115,.112,.118)*wrap*(.55+line*(2.6-2.3*inked)) + .012);
  c += (1.-F)*env*pow(1.-nv,5.)*.55;
  c *= 1.-.45*line*inked;

  // Etched chart ground: circular micro-grooves catch light like the face of a watch.
  vec2 mp = p-vec2(0.,MEDY); float mr = length(mp);
  if(side>0. && mr<MEDR+.004 && !inside){
    vec3 Tn = normalize(vBasis*vec3(-mp.y,mp.x,0.)/max(mr,.001));
    vec3 H1 = normalize(L1+V), H2 = normalize(vec3(.75,.12,.62)+V);
    float s1 = dot(Tn,H1), s2 = dot(Tn,H2);
    float gr = .8+.2*sin(mr*900.);
    c += F*(1.-line*.7)*gr*smoothstep(.02,.12,mr)*(vec3(1.,.80,.55)*1.5*pow(max(1.-s1*s1,0.),60.)*wrap + vec3(.5,.7,.9)*.55*pow(max(1.-s2*s2,0.),80.));
  }
  // Mica sparkle in the printed metal.
  vec2 cell = floor(p*430.); float rk = h21(cell);
  float tw = pow(max(sin(rk*40.+dot(R.xy,vec2(23.,17.))*(1.+rk)),0.),36.);
  c += ink*line*step(.80,rk)*tw*1.8*wrap*(1.-inked);

  #ifdef HERO
    float cut = a.b*(1.-tn);
    c = mix(c, vec3(.012), cut*.65);
    vec3 warm = vec3(1.,.70,.32);
    if(inside){
      // Bright lining with the light coming up from the cards.
      vec3 lin = vec3(.62,.58,.52);
      c = lin*(room(R,.45)*.8+.05) + warm*uGlow*(.55+.9*exp(-(TY-y)*3.))*(.8+.2*nv);
    }
    // Torn edge: white fibre, lit from behind, with a rolled lip of foil below it.
    vec3 paper = vec3(.90,.87,.80)*(.72+.38*vn(vec2(p.x*240.,y*520.)))*(.30+.85*wrap);
    paper += warm*uGlow*.9*open;
    c = mix(c, paper, fibre);
    c += F*lip*(1.-fibre)*(env*1.2+.10);
    #ifndef STRIP
      c += warm*uGlow*open*F*.9*exp(-max(tl-y,0.)*9.);
    #else
      // Light from the opening washes over the underside of the strip.
      c += warm*uGlow*F*tn*.55*exp(-max(uDir*(uFront-p.x),0.)*1.6)*(inside?1.4:1.);
    #endif
    // The point being torn right now.
    vec2 hot = vec2(p.x-uFront, (y-TY)*1.2);
    c += warm*uGlow*step(.5,abs(uDir))*.5*exp(-dot(hot,hot)*90.);
    c *= 1.+uFlash;
  #else
    // Standing in the tray: tops catch the lamp, feet sink into shadow.
    float up = y+vB4.w;
    float sh = smoothstep(-.75,.95,up);
    c *= mix(.10,1.12,sh*sh) * (1.+vB4.y*.55);
    c *= vB4.z;
  #endif
  gl_FragColor = vec4(finish(c)+dither(gl_FragCoord.xy), al);
}`;

type U = Record<string, IUniform>;
export interface FoilShared { foil: Texture; sweep: IUniform<number>; time: IUniform<number> }

const material = (defines: Record<string, string>, uniforms: U) =>
  new ShaderMaterial({ defines, uniforms, vertexShader: VERT, fragmentShader: FRAG, side: DoubleSide, alphaToCoverage: true });

// ------------------------------------------------------------- rack

export function createRackMesh(count: number, artArray: DataArrayTexture, shared: FoilShared) {
  const geo = pouch(12, 18, -PACK_H / 2, PACK_H / 2);
  const a = new InstancedBufferAttribute(new Float32Array(count * 4), 4);
  const b = new InstancedBufferAttribute(new Float32Array(count * 4), 4);
  geo.setAttribute('iA', a);
  geo.setAttribute('iB', b);
  const mat = material({}, { uArt: { value: artArray }, uFoil: { value: shared.foil }, uSweep: shared.sweep, uTime: shared.time });
  const mesh = new InstancedMesh(geo, mat, count);
  mesh.frustumCulled = false;
  return {
    mesh,
    /** a = layer, tone, major 0-1, – ; b = thickness, glow, shade, lift */
    set(i: number, m: Matrix4, layer: number, tone: number, major: number, thick: number, glow: number, shade: number, lift: number) {
      mesh.setMatrixAt(i, m);
      a.setXYZW(i, layer, tone, major, 0);
      b.setXYZW(i, thick, glow, shade, lift);
    },
    commit(n: number) {
      mesh.count = n;
      mesh.instanceMatrix.needsUpdate = a.needsUpdate = b.needsUpdate = true;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
      mesh.dispose();
    },
  };
}

// ------------------------------------------------------------- the pack in your hand

export interface PackLook { layer: number; tone: number }

export function createHeroPack(shared: FoilShared, artWidth: number) {
  const u = {
    uArt: { value: null as Texture | null },
    uFoil: { value: shared.foil },
    uSweep: shared.sweep,
    uTime: shared.time,
    uA: { value: new Vector4(0, 0, 0, 0) },
    uB: { value: new Vector4(0.05, 0, 1, 1) },
    uFront: { value: 0 },
    uDir: { value: 0 },
    uSeed: { value: 1 },
    uOpen: { value: 0 },
    uCurl: { value: 3.1 },
    uLift: { value: 0.55 },
    uGlow: { value: 0 },
    uFlash: { value: 0 },
    uBreath: { value: 0 },
  };
  const bodyGeo = pouch(44, 56, -PACK_H / 2, TEAR_Y + 0.05);
  const stripGeo = pouch(150, 10, TEAR_Y - 0.03, PACK_H / 2);
  const bodyMat = material({ HERO: '' }, u);
  const stripMat = material({ HERO: '', STRIP: '' }, u);
  const body = new Mesh(bodyGeo, bodyMat);
  const strip = new Mesh(stripGeo, stripMat);
  body.frustumCulled = strip.frustumCulled = false;

  // Light standing in the opening.
  const beamMat = new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide,
    uniforms: { uTime: shared.time, uGlow: u.uGlow, uFront: u.uFront, uDir: u.uDir },
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: /* glsl */ `
      ${DIMS}${NOISE}
      uniform float uTime, uGlow, uFront, uDir; varying vec2 vP;
      void main(){
        float d = vP.y-TY; // height above the opening
        // Rays fan out from a point deep in the pack.
        float a = vP.x/(d+.95);
        float src = a*.95;
        float on = uDir==0. ? 0. : smoothstep(-.02,.10,uDir*(uFront-src));
        on *= smoothstep(.60,.44,abs(src));
        float r = .45+.55*vn(vec2(a*11., uTime*.22)); r *= .55+.45*vn(vec2(a*31.+4., -uTime*.3));
        float fall = exp(-max(d,0.)*2.7)*smoothstep(-.14,.0,d);
        float near = exp(-abs(d)*13.);
        vec3 c = mix(vec3(1.,.60,.22), vec3(1.,.86,.60), near)*(r*fall*1.05 + near*.85)*on*uGlow;
        gl_FragColor = vec4(c, 1.);
      }`,
  });
  const beamGeo = new PlaneGeometry(2.6, 1.5).translate(0, TEAR_Y + 0.6, 0);
  const beam = new Mesh(beamGeo, beamMat);
  beam.renderOrder = 6;
  beam.frustumCulled = false;

  const group = new Group();
  group.rotation.order = 'XYZ';
  group.add(body, strip, beam);
  group.visible = false;
  let art: CanvasTexture | null = null;

  return {
    group, body, strip, beam, u,
    /** Print the front for this constellation, count and deck. */
    print(look: PackLook, count: number, major: boolean) {
      art?.dispose();
      art = new CanvasTexture(drawPackArt(CONSTELLATIONS[look.layer], artWidth, { count, major }));
      art.anisotropy = 8;
      u.uArt.value = art;
      u.uA.value.set(look.layer, look.tone, major ? 1 : 0, 0);
      u.uB.value.set(thicknessFor(count), 0, 1, 1);
    },
    dispose() {
      art?.dispose();
      for (const g of [bodyGeo, stripGeo, beamGeo]) g.dispose();
      for (const m of [bodyMat, stripMat, beamMat]) m.dispose();
    },
  };
}
export type HeroPack = ReturnType<typeof createHeroPack>;
