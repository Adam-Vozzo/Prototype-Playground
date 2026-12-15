// The mesh, refracted rays and froth all follow the same steepening wave.
// uPhase wraps after 100 turns, so fractional rates must wrap there too.
export const surfWave = /* glsl */ `
float surfAngle(vec3 rv) {
  return atan(dot(rv,uB2),dot(rv,uB1)+1e-6);
}

float surfPhase(float a, float r) {
  float twist = 3.*a - 7.*log(r+.09) - uPhase;
  // The asymmetric shoulder overtakes the slower wave ahead of it.
  return twist + .72*sin(2.*a+5.*r-.42*uPhase) + .35*sin(a-8.*r-.53*uPhase);
}

float swellHeight(vec3 rv, float r, float action) {
  float a = surfAngle(rv);
  float crest = surfPhase(a,r);
  float roll = cos(crest) + .29*sin(2.*crest);
  float shoulder = sin(a+9.*r+.28*uPhase);
  float edge = smoothstep(.07,.36,r)*(1.-smoothstep(.70,1.18,r));
  return edge*((.044+.041*action)*roll + (.017+.035*action)*shoulder);
}
`;

// A rotating, sheared coordinate system avoids a seam through the vortex.
// Two sizes of aeration break up each crest into lace and small flecks.
export const surfFoam = /* glsl */ `
float surfHash(vec2 cell) {
  vec3 v = fract(cell.xyx*vec3(.1031,.1030,.0973));
  v += dot(v,v.yzx+33.33);
  return fract((v.x+v.y)*v.z);
}

float surfNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f*f*(3.-2.*f);
  return mix(mix(surfHash(i),surfHash(i+vec2(1.,0.)),f.x),
             mix(surfHash(i+vec2(0.,1.)),surfHash(i+1.),f.x),f.y);
}

vec3 whitewater(vec3 col, vec3 rv, float r, float face, float action) {
  float a = surfAngle(rv);
  float phase = surfPhase(a,r);
  float spin = a-.21*uPhase-1.15*log(r+.17);
  vec2 current = (r+.08)*vec2(cos(spin),sin(spin));
  current += .035*sin(current.yx*13.+vec2(.24,-.26)*uPhase);

  float eddy = surfNoise(current*10.);
  float fine = surfNoise(current*43.+eddy*2.);
  float grain = surfNoise(current*110.);
  float detail = 1.-smoothstep(.65,1.7,110.*length(fwidth(current)));
  grain = mix(.5,grain,detail);

  // Concentrate foam on the spilling lip, with scattered froth behind
  // the crest and a darker trough visible through the clear gaps.
  float bend = phase-.41+(eddy-.5)*1.7+(fine-.5)*.82;
  float crest = .5+.5*cos(bend);
  float froth = .34*eddy+.38*fine+.28*grain;
  float breakage = smoothstep(.90,1.15,.63*crest+froth+.17*action);
  float flecks = smoothstep(.69,.83,froth)*(.42+.58*action);
  float zone = face*smoothstep(.055,.19,r)*(1.-smoothstep(.65+.22*action,1.16+.17*action,r));
  float foam = zone*min(1.,breakage*(.48+.46*grain)+flecks);
  // Let one crest overtake the others, leaving clear gaps at rest.
  float shoulder = .72+.27*sin(a-.35*uPhase+3.*r+eddy);
  foam *= mix(shoulder,1.,action);
  float trough = smoothstep(.5,1.,sin(bend))*zone*(1.-breakage);
  col *= 1.-trough*vec3(.28,.21,.17);
  return mix(col,vec3(1.35,1.43,1.46)*(.8+.52*grain),foam);
}
`;
