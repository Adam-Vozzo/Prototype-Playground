import { Matrix3 } from 'three'
import { ridge, spanIn, spanOut } from '../ridge/route'

// Midspan lies on the same long tangent as both portals. Its frame includes
// the deck slope. It never moves, even when the player heads downhill.
export function bridgeFrame(){
  const {p,r,u,f}=ridge.frame((spanIn+spanOut)/2)
  return {
    kiteCentre:{value:p},
    toKite:{value:new Matrix3().set(r.x,r.y,r.z,u.x,u.y,u.z,f.x,f.y,f.z)}
  }
}

// A local reflection proxy for ridge/kite.ts. The two 104 m spans each have
// eight 13 m bays. The crown is a shallow arch, the webs are vertical and
// the six warm lamp bars sit lower than the crossbeams. Intersect those
// surfaces in the car shader so the shapes move in a still camera too.
export const kiteReflectionGLSL=/* glsl */`
uniform mat3 toKite;
uniform vec3 kiteCentre;

float flange(float distanceToEdge, float width, float blur) {
  return 1.-smoothstep(width,width+blur,abs(distanceToEdge));
}

vec3 kiteReflection(vec3 incoming, vec3 eye, vec3 ray) {
  vec3 p=toKite*(eye-kiteCentre);
  p.z-=p.z<0.?-104.:104.;
  if(abs(p.z)>81.||abs(p.x)>6.||abs(p.y)>4.)return incoming;
  vec3 d=toKite*ray;
  vec3 oxide=vec3(.184,.026,.022);
  vec3 lip=vec3(.428,.087,.043);
  vec3 result=incoming;

  // Web, diagonal tie and top chord projected onto the two outer planes.
  float sideDist=(5.63-sign(d.x)*p.x)/max(.04,abs(d.x));
  if(sideDist<40.) {
    vec2 hit=p.yz+d.yz*sideDist;
    float y=hit.x,z=abs(hit.y),bay=z/13.;
    float top=13.83-dot(clamp(bay-vec4(0.,1.,2.,3.),0.,1.),vec4(.55,1.4,2.64,9.39));
    float blur=.079+.0175*sideDist;
    float tie=fract(bay)*(mix(13.28,mix(11.88,9.24,step(2.,bay)),step(1.,bay))+.16)-.16;
    float post=flange(mod(z+6.5,13.)-6.5,.145,blur);
    float web=max(post,flange(tie-y,.183,1.32*blur))*step(bay,3.);
    float chord=flange(top-y,.271,blur);
    float mask=max(web*step(y,top),chord)*smoothstep(-.05,.5,y);
    float reach=1.-smoothstep(26.,40.,sideDist);
    result=mix(result,mix(oxide,lip,.54*chord),mask*reach);
  }

  if(d.y>.116) {
    // Intersect y = 13.68 - .00289*z². The upward exit picks the
    // underside even when the eye is just outside the portal.
    float a=.00289*d.z*d.z,b=d.y+.00578*d.z*p.z;
    float c=p.y+.00289*p.z*p.z-13.68,disc=b*b-4.*a*c;
    float root=sqrt(max(0.,disc));
    float t=b>0.?-2.*c/max(.0001,b+root):(root-b)/max(.00001,2.*a);
    vec2 q=abs(p.xz+t*d.xz);
    float blur=.106+.014*max(t,0.);
    if(t>0.&&t<44.&&disc>0.&&q.x<5.79&&q.y<40.2){
      float dz=abs(mod(q.y+6.5,13.)-6.5);
      float crossbar=flange(dz,q.y>35.?.39:.213,blur);
      float diagonal=flange(abs(mod(q.y,13.)-6.5)-q.x*1.155,.074,blur)*step(q.y,39.);
      float reach=1.-smoothstep(32.,44.,t);
      float skin=max(crossbar,.57*diagonal)*reach;
      result=mix(result,mix(oxide,lip,.32*diagonal),skin);
    }
    // At the three lit stations per span, use the exact lamp plane and
    // offsets. Keep the warm streak below the sun's clearcoat highlight.
    vec3 leg=d/d.y;
    vec2 end=abs(p.xz+(8.606-p.y)*leg.xz);
    vec2 mid=abs(p.xz+(13.326-p.y)*leg.xz);
    vec2 delta=abs(end.y-39.)<mid.y ? vec2(abs(end.x-2.13),abs(end.y-39.)*d.y)
                                    : vec2(abs(mid.x-2.13),mid.y*d.y);
    float bulb=min(flange(delta.x,.439,.185),flange(delta.y,.155,.162));
    float halo=1.-smoothstep(.01,.62,dot(delta*vec2(.59,1.),delta*vec2(.59,1.)));
    result+=vec3(.707,.481,.209)*(.83*bulb+.17*halo)*smoothstep(.15,.28,d.y);
  }
  return result;
}
`
