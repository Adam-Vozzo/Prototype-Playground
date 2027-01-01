import * as T from 'three';
import { airGLSL } from '../air.ts';

// The first northbound crossing. At driving distance even a deck is only
// about one pixel high. Integrate the port elevation over a pixel to keep
// the pilothouse, mast light and cream rail from blinking on camera turns.
// The wake is a separate, flat wedge at sea level, in the same draw.
const vertexShader = /* glsl */ `
varying vec3 local;
varying float side;
attribute float port;
uniform float rClock;
void main() {
  local = position;
  side = port;
  vec3 p = position + vec3(2130.,0.,-2810.-rClock*6.9);
  gl_Position = projectionMatrix * viewMatrix * vec4(p,1.);
  gl_Position.z = gl_Position.w;
}
`;

const fragmentShader = airGLSL + /* glsl */ `
varying vec3 local;
varying float side;
uniform sampler2D grain;
float deck(vec2 p, vec2 centre, vec2 halfSize) {
  vec2 q = abs(p-centre)-halfSize;
  return max(q.x,q.y);
}
void main() {
  float fade = 1.-smoothstep(245.,344.,rClock);
  vec2 p = local.zy;
  vec3 px = max(vec3(.01),fwidth(local));
  float aa = max(px.y,px.z)*.57;
  if (side<.5) {
    float run = max(0.,p.x-26.);
    float edge = abs(local.x)/(9.+run*.122);
    float noise = texture2D(grain,(local.xz-vec2(0.,rClock*4.3))*.00056).g;
    float wake = (1.-smoothstep(.11,1.,edge))*.34
      + (1.-smoothstep(.03,.34,abs(edge-.83)))*.48;
    wake *= smoothstep(-3.,25.,p.x)*(1.-smoothstep(14.,213.,run));
    gl_FragColor = vec4(rSky*.98+rRose*.24,wake*fade*(.38+.62*noise));
    return;
  }
  float bow = 6.8+max(0.,-p.x-25.)*.15;
  float hull = max(max(p.y-bow,-p.y),max(-38.-p.x-p.y,p.x-41.-p.y*.27));
  float deck1 = deck(p,vec2(2.,9.),vec2(30.,3.6));
  float bridge = deck(p+vec2(.25*(p.y-12.),0.),vec2(-13.,14.),vec2(13.,3.3));
  float stack = deck(p-vec2(.26*(p.y-16.),0.),vec2(15.,16.),vec2(4.,4.7));
  float mast = deck(p,vec2(-15.,21.),vec2(1.1,5.2));
  float shape = min(hull,min(min(deck1,bridge),min(stack,mast)));
  float coverage = 1.-smoothstep(-aa,aa,shape);
  vec3 paint = mix(vec3(.011,.014,.04),vec3(.051,.037,.042),rDawn);
  float cabin = 1.-smoothstep(-aa,aa,min(deck1,bridge));
  paint += rSky*cabin*.27;
  float panes = 1.-smoothstep(.56,.9+aa,abs(p.y-10.));
  float windowRow = panes*(1.-smoothstep(19.,22.,abs(p.x)));
  float rails = 1.-smoothstep(1.,3.6,px.z);
  paint += vec3(.25,.098,.026)*windowRow*(.82+.56*rails*cos(p.x*1.8));
  float glass = deck(p,vec2(-15.,15.4),vec2(10.2,.78));
  paint *= .5+.5*smoothstep(-aa,aa,glass);
  paint.r += .068*(1.-smoothstep(-aa,aa,stack))*smoothstep(14.,18.,p.y);
  vec2 lamp = (p-vec2(-15.,26.))/max(2.45,aa);
  float spark = exp(-dot(lamp,lamp));
  paint += vec3(1.8,.906,.32)*spark;
  gl_FragColor = vec4(paint,max(spark,coverage)*fade);
}
`;

export function ferry(uniforms: Record<string,T.IUniform>) {
  const geo = new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute([
    -11,0,-4, 11,0,-4, 43,0,246, -43,0,246,
    -8,-8,-64, -8,-8,58, -8,41,58, -8,41,-64,
  ],3));
  geo.setAttribute('port',new T.Float32BufferAttribute([0,0,0,0, 1,1,1,1],1));
  geo.setIndex([0,1,2, 2,3,0, 4,5,6, 6,7,4]);
  const mesh = new T.Mesh(geo,new T.ShaderMaterial({
    uniforms, vertexShader, fragmentShader, side:T.DoubleSide, depthWrite:false, toneMapped:false,
    blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,
  }));
  mesh.name = 'Nami / first crossing';
  return mesh;
}

