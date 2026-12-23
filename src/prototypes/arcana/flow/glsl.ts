/** Shader pieces shared by the packs, the cards, the tray and the sky. */

export const NOISE = /* glsl */ `
float h11(float p){ p = fract(p*.1031); p *= p+33.33; p *= p+p; return fract(p); }
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 h22(vec2 p){ vec3 q = fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q += dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
float vn1(float x){ float i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(h11(i),h11(i+1.),f); }
float fbm(vec2 p){ float a = .5, s = 0.; for(int i=0;i<4;i++){ s += a*vn(p); p = mat2(1.6,1.2,-1.2,1.6)*p+7.3; a *= .5; } return s; }
`;

/**
 * The room everything reflects: a dark dome, one warm lamp up and to the left, a tall cool window to
 * the right and a low brass glow. `uSweep` slides a thin bar of light across for flips and landings.
 */
export const ROOM = /* glsl */ `
uniform float uSweep;
float softBox(float v, float h, float s){ return smoothstep(h+s, h-s, abs(v)); }
vec3 room(vec3 d, float r){
  float s = .05 + r*.85;
  vec3 c = mix(vec3(.010,.014,.026), vec3(.040,.062,.112), smoothstep(-.7,.9,d.y));
  // Warm lamp: a wide box up and to the left, with a dim shade around it.
  vec3 n1 = vec3(-.470,.560,.682);
  float f1 = max(dot(d,n1),.02);
  vec2 q1 = vec2(dot(d,vec3(.823,0.,.567)), dot(d,vec3(.318,.829,-.461)))/f1;
  float g1 = step(.03,f1);
  c += g1*vec3(1.,.79,.52)*(2.5*softBox(q1.x,.46,s)*softBox(q1.y,.17,s)/(1.+1.6*r) + .22*exp(-dot(q1,q1)*1.1));
  // Tall cool window to the right.
  vec3 n2 = vec3(.800,.080,.594);
  float f2 = max(dot(d,n2),.02);
  vec2 q2 = vec2(dot(d,vec3(.596,0.,-.803)), d.y-.05)/f2;
  float g2 = step(.03,f2);
  c += g2*vec3(.50,.70,.86)*(1.35*softBox(q2.x,.10,s*.7)*softBox(q2.y,.85,s) + .10*exp(-dot(q2,q2)*1.4))/(1.+r);
  // Behind the viewer: the dome fades from moonlit above to dark at the floor, crossed by two long
  // battens. This is what a flat pack or card facing you reflects.
  float z = smoothstep(.15,.85,d.z);
  c += z*vec3(.215,.265,.360)*(.10+.90*smoothstep(-.30,.42,d.y+d.x*.10));
  float t = d.y + d.x*.16;
  c += z*vec3(1.,.90,.74)*1.55*softBox(t-.335,.050,s*.45)*smoothstep(.62,.30,abs(d.x+.06))/(1.+r*1.4);
  c += z*vec3(.74,.86,1.)*.62*softBox(t-.150,.012,s*.30)*smoothstep(.55,.20,abs(d.x-.08))/(1.+r*2.);
  // Brass glow from below, a pale line at the horizon behind the viewer.
  c += vec3(.62,.42,.18)*.34*smoothstep(-.05,-.75,d.y);
  c += vec3(.75,.80,.90)*.16*softBox(d.y+.18,.03,s*.6)*smoothstep(-.2,.5,d.z);
  // Travelling bar.
  float b = d.x*.82 + d.y*.57 - uSweep;
  c += vec3(1.,.93,.80)*2.6*exp(-b*b/(.012+r*.12))*smoothstep(-.1,.4,d.z);
  return c;
}
`;

export const OUT = /* glsl */ `
vec3 encode(vec3 c){ return mix(c*12.92, 1.055*pow(max(c,vec3(1e-5)), vec3(1./2.4))-.055, step(.0031308, c)); }
vec3 finish(vec3 c){
  c = max(c, 0.);
  c = c*(1.+c*.12)/(1.+c*.62); // soft shoulder, keeps highlights from clipping to flat white
  return encode(c);
}
float dither(vec2 p){ return (fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))))-.5)/255.; }
`;

/** Foil tones, linear: ink blue, verdigris, oxblood, aged gold, bone; and the metal printed on each. */
export const TONES = /* glsl */ `
vec3 toneFoil(float t){
  return t<.5 ? vec3(.070,.135,.360) : t<1.5 ? vec3(.085,.340,.235) : t<2.5 ? vec3(.420,.040,.034) : t<3.5 ? vec3(.860,.555,.200) : vec3(.930,.760,.500);
}
vec3 toneLine(float t){
  return t<2.5 ? vec3(1.,.735,.365) : t<3.5 ? vec3(.030,.016,.010) : vec3(.050,.026,.018);
}
`;
