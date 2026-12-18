import * as T from 'three';
import type { Game } from './game';

// The same distorted wave fronts run across thresholds. The glass concentrates
// light into narrow ridges while the wood grain scatters the same pattern.
export const reflectedLight = `
float reflectionField(vec2 p,float t,float scatter){
vec2 q=vec2(p.x*.032+p.y*.013,p.y*.042-p.x*.019);
q+=.49*sin(q.yx*1.28+t*.59)+.22*cos(q*.94-t*.62)+.12*sin(q.yx*2.21-t*.35);
float a=sin(q.x+t*.39)+.78*sin(q.y-t*.57)+.37*sin(q.x+q.y*1.78+t*.26);
float b=a+.58*cos(q.y*1.42+t*.35)+.17*sin(q.x*2.2+t*.47);
float width=mix(.056,.34,scatter);
float core=exp(-abs(a)/width)+.62*exp(-abs(b)/(width*1.2));
float halo=exp(-a*a*2.6)+.55*exp(-b*b*3.7);
float sunlight=.36+.64*smoothstep(-.9,.85,sin(p.y*.012-p.x*.008+.2*sin(t*.5)));
return sunlight*(mix(.57,.25,scatter)*core+mix(.095,.43,scatter)*halo);
}
`;

export const dispersion = `
uniform vec4 glints[6];
vec3 spectrum(float f){
return exp(-pow(abs(vec3(f)-vec3(.8,.49,.2))*4.6,vec3(2.)));
}
// A slim spectral trail cast onto the floor, oriented by the actual bolt.
vec3 boltLight(vec2 pos){
vec3 color=vec3(0.);
for(int i=0;i<6;i++){
vec4 bolt=glints[i];
vec2 d=pos-bolt.xy;
float behind=-dot(d,bolt.zw);
if(behind<=0.||behind>64.)continue;
float across=dot(d,vec2(-bolt.w,bolt.z));
float spread=12.+behind*.68;
float band=.5+across/spread;
float fade=smoothstep(0.,18.,behind)*(1.-smoothstep(24.,64.,behind));
color+=spectrum(band)*fade*.135;
}
return color;
}
`;
export function shotLights() {
  const glints = { value: Array.from({ length: 6 }, () => new T.Vector4()) };
  return {
    glints,
    update(game: Game) {
      let n = 0;
      for (let i = game.bolts.length - 1; i >= 0 && n < glints.value.length; i--) {
        const b = game.bolts[i];
        if (b.spread !== 0 || b.ignore || b.splitAt !== undefined) continue;
        glints.value[n++].set(b.x, b.y, b.dx, b.dy);
      }
      while (n < glints.value.length) glints.value[n++].set(0, 0, 0, 0);
    },
  };
}
