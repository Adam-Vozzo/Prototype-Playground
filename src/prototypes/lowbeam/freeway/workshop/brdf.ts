// Tube reflections follow the viewing ray to the closest point on the
// glass. Only the specular term uses this representative point. Diffuse
// light uses the nearest part of the strip and softens at the two ends.
export const brdf=/* glsl */`
struct Finish {
  vec3 albedo;
  vec3 f0;
  float rough;
};
vec3 unit(vec3 a){return a*inversesqrt(max(1.e-18,dot(a,a)));}
float sq(float a){return a*a;}
vec3 schlick(vec3 f0,float facing){
  float u=1.-clamp(facing,0.,1.);
  return mix(f0,vec3(1.),u*sq(sq(u)));
}
void stripLight(vec3 centre,float halfSpan,float thickness,vec3 power,vec3 v,vec3 n,
                vec3 r,Finish material,inout vec3 lux,inout vec3 shine){
  vec3 off=centre-p;
  vec3 l=off;
  l.x-=clamp(l.x,-halfSpan,halfSpan);
  float d2=dot(l,l)+.001;
  float axial=sqrt(d2*(d2+sq(halfSpan)*.46));
  float irradiance=(.05+.95*max(0.,dot(n,l)*inversesqrt(d2)));
  lux+=power*irradiance/(axial+.11);

  float t=max(0.,dot(off.yz,r.yz)/max(.0001,dot(r.yz,r.yz)));
  off.x+=clamp(t*r.x-off.x,-halfSpan,halfSpan);
  float len2=dot(off,off)+.00001;
  vec3 ray=off*inversesqrt(len2);
  vec3 h=unit(ray+v);
  float nv=max(.026,dot(n,v)),nl=max(0.,dot(n,ray));
  float nh=clamp(dot(n,h),0.,1.);
  // GGX normal distribution with Smith joint masking. The emitting
  // width bounds the highlight when a chrome part is close to a bulb.
  float alpha=sq(material.rough);
  float a2=min(1.,sq(alpha)+sq(thickness)/len2);
  float D=a2/max(.000001,sq(1.+(a2-1.)*sq(nh)));
  float G=.5/max(.018,nl*sqrt(sq(nv)*(1.-a2)+a2)+nv*sqrt(sq(nl)*(1.-a2)+a2));
  float measure=mix(.31,1.,alpha);
  vec3 spec=schlick(material.f0,dot(v,h))*(D*G*nl*measure/(len2+.12));
  shine+=power*spec/(1.+.66*max(spec.r,max(spec.g,spec.b)));
}

// A rough reflection of the painted roof, the dark fender line, the
// lit apron through the window slots and the deck. Sharp highlights
// are evaluated against the tubes above, never painted into the colour.
vec3 room(vec3 r,float rough,float inside){
  float sky=smoothstep(-.34,.94,r.y);
  float horizon=smoothstep(-.47,.14,r.y);
  vec3 a=mix(vec3(.027,.032,.039),vec3(.18,.231,.307),sky);
  vec3 b=mix(vec3(.186,.163,.128),vec3(.012,.018,.023),horizon);
  b+=vec3(.024,.039,.057)*sky;
  vec3 q=p+r*(4.38-p.z)/max(.01,r.z);
  float blur=.12+rough*.98;
  float window=smoothstep(.1,.35,r.z)*smoothstep(4.25-blur,5.75+blur,abs(q.x))
    *(1.-smoothstep(18.5,20.5,abs(q.x)))*(1.-smoothstep(.73,.8+blur,abs(q.y-2.08)));
  b+=vec3(.133,.225,.325)*window;
  // The strip-lit benches on the far wall form a broad broken band in
  // the curved chrome. Intersect that wall, so the return has parallax.
  float depth=(4.23-sign(r.z)*p.z)/max(abs(r.z),.035);
  vec2 wall=p.xy+r.xy*depth;
  float aprons=1.-smoothstep(.2,.36+rough*.72,abs(wall.y-1.82));
  float bays=max(0.,1.-smoothstep(1.78,2.71,abs(mod(wall.x,5.)-2.5)));
  float centre=step(abs(wall.x),4.72);
  float facing=r.z>0.?centre:1.-centre;
  b+=vec3(.76,.547,.314)*bays*aprons*facing*(1.-smoothstep(13.9,15.,abs(wall.x)));
  b+=vec3(.045,.053,.059)*(1.-smoothstep(.039,.082+rough*.17,abs(r.y-.097)));
  return mix(a,b,inside);
}
`;
