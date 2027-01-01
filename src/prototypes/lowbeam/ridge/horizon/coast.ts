import * as T from 'three';
import { airGLSL } from '../air.ts';
import { valleyGLSL } from './light.ts';

// Each spine is surveyed from the final straight. Angle in degrees from
// north, horizontal range in kilometres, elevation in metres. Draw
// distant spines first. From the lower road the neighbouring capes cross
// in front of one another, opening a different stretch of water.
type Spine = [number, number, number][];
const ranges: [number, Spine][] = [
  [540, [
    [-225,28,0],[-210,28,1550],[-194,26,2130],[-164,29,1710],[-143,23,2550],
    [-132,22,2310],[-117,26,3480],[-113,27,2580],[-91,32,2230],[-73,22,2720],
    [-66,21,3480],[-55,22,2540],[-36,26,1870],[-22,25,2670],[-9,23,2410],
    [4,27,3110],[16,24,1890],[29,23,2230],[36,23,1390],[45,25,1800],
    [61,27,1360],[68,24,950],[73,24,1070],[77,26,643],[84,26,0],
  ]],
  // A broken caldera, with a lower spur on the shaded side.
  [142, [
    [21,18,0],[27,16,940],[32,16,1040],[39,17,1330],[42,16,1220],
    [46,16.4,1550],[49,16.8,1820],[53.7,17.3,2550],[54.9,17.4,2660],
    [55.7,17.4,2610],[56.4,17.3,2670],[57.6,17.2,2490],[62,17,1640],
    [65,16.5,1330],[69,16.1,889],[73,16.8,610],[76,17.2,280],[81,17.5,0],
  ]],
  // The steep southern wall clears the right verge at Sunrise Point.
  [244, [
    [87,21,0],[92,21,490],[94,20,607],[98,18.7,1250],[99,18.3,1270],
    [102.8,17.8,1860],[104.5,17.6,1980],[105.1,17.7,2130],[106.4,17.7,2070],
    [107.7,17.9,1810],[110.4,18.3,2000],[111,18.3,2160],[112.5,18.6,1930],
    [116,18.2,1400],[119,19.6,1050],[121,19,1130],[124,18,730],[136,20,0],
  ]],
  [360, [
    [-234,13,0],[-227,13,670],[-222,14,590],[-208,12,1080],[-200,13,1210],
    [-183,12,880],[-164,11,1410],[-159,11,1180],[-143,10,1570],[-120,12,1090],
    [-113,14,1660],[-99,12,1710],[-90,12,1280],[-73,11,1420],[-67,11,810],
    [-56,11,1100],[-38,13,1680],[-30,12,1180],[-22,10,1430],[-10,10,1180],
    [-4,11,1390],[7,9,730],[16,10,930],[25,11,630],[32,10,810],[43,12,835],
    [50,12,561],[55,12,600],[59,11,387],[64,12,323],[67,12,120],[68,12,0],
  ]],
  [120, [
    [97,13,0],[101,13,350],[105,12,420],[109,12,590],[113,11,807],
    [116,11,950],[120,10,741],[127,11,490],[132,10,240],[137,10,0],
  ]],
  [212, [
    [-221,7,0],[-216,7,469],[-206,8,562],[-197,7,360],[-179,8,712],
    [-162,7,660],[-143,7,1120],[-128,6,735],[-112,6,950],[-100,5,672],
    [-86,6,956],[-73,7,820],[-47,7,1002],[-26,6,493],[-18,6,787],
    [1,7,612],[9,7,798],[15,7,537],[26,6,570],[33,6,360],[39,7,411],
    [44,7,176],[49,7,226],[52,7,115],[54,7,0],
  ]],
  [55, [
    [115,7,0],[117,7,132],[122,6.5,197],[128,7,139],[132,7,241],
    [135,7,220],[146,8,385],[156,7.5,221],[163,8,257],[168,8,0],
  ]],
  [46, [
    [60,6.4,0],[61,6.3,59],[63.2,6.2,68],[64,6.2,111],[67,6.4,129],
    [68,6.4,96],[70,6.5,43],[72.5,6.6,0],
  ]],
  [37, [[98,5.2,0],[99,5.17,28],[101.7,5.1,76],[102.2,5.1,61],[103.7,5.1,38],[104,5.1,0]]],
  [84, [
    [14,4,0],[18,4,218],[23,4.3,410],[29,4.2,288],[32,4.4,185],[36,4.5,172],
    [39,4.4,111],[42,4.7,203],[47,4.6,118],[51,4.5,82],[55,4.5,0],
  ]],
];

function hash(i: number) {
  let s = Math.imul(i, 1597334677);
  s = Math.imul(s^(s>>>16), 0x7feb352d);
  return (s^(s>>>15))/2147483648;
}

function relief(x: number) {
  const n = Math.floor(x), f = x-n;
  const a = hash(n);
  return a+(hash(n+1)-a)*f*f*(3-2*f);
}

function shape() {
  const positions: number[] = [], folds: number[] = [], full: number[] = [], fast: number[] = [];
  for (const [rough, spine] of ranges) {
    let previous = -1, coarse = -1;
    for (let i=1; i<spine.length; i++) {
      const [a,r,h] = spine[i-1], [b,s,k] = spine[i];
      const n = Math.ceil((b-a)*(a>0 && a<150 ? 11 : 4));
      for (let j=i===1 ? 0 : 1; j<=n; j++) {
        const t = j/n, u = t*(.76+.24*t*(3-2*t));
        const angle = a+(b-a)*t, bearing = angle*Math.PI/180;
        const distance = (r+(s-r)*u)*1000;
        const x = angle+rough*13;
        const large = relief(x*.54), medium = relief(x*1.65), fine = relief(x*4.29);
        const teeth = .26*large+.13*medium+.07*fine+.044*relief(x*8.42);
        const base = h+(k-h)*u;
        const top = Math.max(0,base+rough*teeth*Math.min(1,base/rough));
        const facet = .48*large+.27*medium+.25*fine;
        const next = positions.length/3;
        const dx = Math.sin(bearing), dz = -Math.cos(bearing);
        for (let row=0; row<3; row++) {
          // The third edge runs below the waterline. It only modulates
          // a short, broken reflection in the bay beneath that headland.
          const f = row-1;
          // Keep the waterline monotone in azimuth from both ends of the
          // pass. High-frequency crest noise in this setback can double the
          // reflected triangles back on themselves from the lower road.
          const range = distance-base*(1-Math.max(0,f))*.38;
          const y = f<0 ? -Math.min(top*.76,125) : top*f;
          positions.push(-1000+dx*range,y,-3450+dz*range);
          folds.push(f,facet,angle);
          if (previous>=0 && row>0) {
            const l = previous+row, r = next+row;
            full.push(l-1,l,r-1,l,r,r-1);
          }
        }
        // Fast mode keeps every surveyed point and skips the reflections.
        if (j===n || j%2===0) {
          if (coarse>=0) fast.push(coarse+1,coarse+2,next+1,coarse+2,next+2,next+1);
          coarse = next;
        }
        previous = next;
      }
    }
  }
  return {
    positions: new Float32Array(positions), folds: new Float32Array(folds),
    index: new Uint16Array(full.concat(fast)), full: full.length, fast: fast.length,
  };
}

let data: ReturnType<typeof shape> | undefined;
export const prepareCoast = () => data ??= shape();

const vertexShader = /* glsl */ `
attribute vec3 fold;
varying vec3 p, flank;
void main() {
  p = position;
  flank = fold;
  gl_Position = projectionMatrix * viewMatrix * vec4(position,1.);
  gl_Position.z = gl_Position.w;
}
`;
const fragmentShader = airGLSL + valleyGLSL + /* glsl */ `
varying vec3 p, flank;
uniform sampler2D grain;
void main() {
  vec3 delta = p-cameraPosition;
  float range = length(delta);
  vec3 d = delta/range;
  float warm = pow(max(dot(d,rSun),0.),5.);
  float haze = smoothstep(2600.,mix(13500.,21200.,rDawn),range);
  float peak = 1.-smoothstep(4.,11.,abs(flank.z-55.5));
  float t = rDawn;

  // Ash and exposed basalt fan out down the flanks. The toe catches
  // the cool low fog, and only the high broken rim sees direct sunlight.
  float crest = max(flank.x,.0);
  float angle = (flank.z-55.5)*(1.+.54*crest*peak);
  vec2 st = vec2(angle*.0036+p.y*.0000024,p.y*.000014-angle*.00058);
  vec3 relief = texture2D(grain,st).rgb-.5;
  vec3 cuts = texture2D(grain,st*4.9+relief.rg*.012).rgb-.5;
  float gully = relief.r*.41+cuts.g*.44;
  if (fast<.5) gully += (texture2D(grain,st*16.4+cuts.gb*.018).r-.5)*.36;
  float lit = smoothstep(-.21,.36,gully+flank.y*.25);
  float mist = exp(-max(0.,p.y+relief.b*178.+cuts.b*44.)*.0029);
  float mass = .088+.912*haze;
  vec3 lo = mix(vec3(.001,.006,.064),vec3(.006,.013,.032),t);
  vec3 air = mix(vec3(.097,.089,.198),vec3(.119,.109,.155),t);
  vec3 col = mix(lo,air,haze);
  col += mix(vec3(.013,.004,.006),vec3(.139,.043,.011),t)*warm*mass;
  col *= 1.+(.20*lit-.08+flank.y*.1)*(.94-.5*haze)-crest*.16;
  col += mist*mix(vec3(.021,.014,.026),vec3(.099,.06,.045),t)*(.13+.87*smoothstep(3100.,11500.,range));
  float dust = peak*smoothstep(2080.,2590.,p.y+gully*1200.+flank.y*240.);
  col += dust*(vec3(.012,.014,.028)+rKey*vec3(.149,.083,.024))*(.17+.83*lit);
  float opacity = clamp(.14+(1.-crest)/max(.00001,fwidth(flank.x)),0.,1.);
  float ripples = texture2D(grain,vec2(flank.z*.007,p.y*.0018-rClock*.0008)).r;
  if (flank.x<0.) {
    opacity = (.22+.35*ripples)*smoothstep(-.96,.14,flank.x);
    col *= .63;
  }
  gl_FragColor = vec4(valley(col,d,range),opacity);
}
`;

export function coast(uniforms: Record<string,T.IUniform>) {
  const {positions,folds,index,full,fast} = prepareCoast();
  const geo = new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(positions,3));
  geo.setAttribute('fold',new T.BufferAttribute(folds,3));
  geo.setIndex(new T.BufferAttribute(index,1));
  geo.setDrawRange(0,full);
  const mesh = new T.Mesh(geo,new T.ShaderMaterial({
    uniforms,vertexShader,fragmentShader,side:T.DoubleSide,depthWrite:false,toneMapped:false,
    blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,
  }));
  mesh.name = 'Nami / outer caldera and capes';
  return { mesh, select(low: boolean) { geo.setDrawRange(low ? full : 0,low ? fast : full); } };
}
