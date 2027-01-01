// Hemispherical stereographic projection, with more texels on the east side.
// No longitude wrap, pole, branch cuts or camera-dependent texture coordinates.
export const sheetGLSL = /* glsl */ `
uniform sampler2D sheet;
vec2 cloudUv(vec3 d) {
  const float bend = .36;
  const float k = .9329523;
  return .5 + .5*vec2(d.x-bend,k*d.z)/(1.-bend*d.x+k*d.y);
}
vec2 cloudUvAt(vec3 d, vec3 eye, float seconds, float upper) {
  vec3 offset = vec3(eye.x+600.,-eye.y,eye.z+1900.);
  vec3 wind = vec3(-1.4,0.,-2.35)*(1200.*sin(seconds/1200.));
  vec2 scale = mix(vec2(.000014,.000063),vec2(.000008,.000026),upper);
  vec3 look = normalize(d + (offset+wind*mix(1.,3.5,upper))*(scale.x+scale.y*max(d.y,0.)));
  look.y = max(.0,look.y);
  return cloudUv(look);
}
`;

// The warm, open side of the bay and the inland inversion share the same
// air as the forest. Fade towards its limiting colour where the coast
// disappears into the valley, allowing the upper ridges to break through.
export const valleyGLSL = /* glsl */ `
uniform float fast;
float sqr(float x) { return x*x; }
vec3 seaMist(float east) {
  vec3 base = mix(vec3(.114,.087,.166),vec3(.23,.154,.148),rDawn);
  return base + east*vec3(.53,.164,.012)*smoothstep(-.004,.04,rSun.y);
}
vec3 valley(vec3 rgb, vec3 d, float range) {
  float inland = 1.-smoothstep(.12,.78,d.x);
  float depth = 1.-exp(-sqr(rFog*range));
  float pool = inland*depth*(.62+.33*rDawn)*(1.-smoothstep(.008,.236,d.y));
  return mix(rgb,ridgeMist(d),pool);
}
`;
