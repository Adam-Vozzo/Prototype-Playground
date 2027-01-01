import type { MeshStandardMaterial } from 'three'

// A moulded face sits over a separate reflector. Project the view through
// a short depth of acrylic in metres, not UV units. That gives the right
// shift on an oval, upright lens or wraparound marker without more meshes.
const reflection=/* glsl */`
  vec3 view=normalize(vViewPosition);
  vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
  vec3 a=cross(dy,normal),b=cross(normal,dx);
  float area=dot(a,dx);
  vec2 slope=(dFdx(vMapUv)*dot(view,a)+dFdy(vMapUv)*dot(view,b))
             *sign(area)/max(abs(area),1.e-9);
  float nv=abs(dot(view,normal));
  // Refract into the lens. The outer few millimetres are the gasket,
  // where the inner texture should not crawl around the shell.
  vec2 lip=min(vMapUv,1.-vMapUv);
  float centre=smoothstep(.017,.107,min(lip.x,lip.y));
  vec2 shift=clamp(slope*optic.x,vec2(-.071),vec2(.071));
  vec3 inside=texture2D(map,vMapUv-shift*centre).rgb;
  vec3 lens=sampledDiffuseColor.rgb;
  vec3 bulb=mix(lens,inside,.57)*(.53+.51*nv);
  float red=step(optic.y,vMapUv.y)*step(vMapUv.y,optic.z);
  // Unpowered amber and reversing inserts still reflect the surroundings.
  // They should not switch on when the upper red chambers are braking.
  float tail=optic.w;
  float colour=mix(1.,red,tail);
  float relief=.76+.44*lens.r;
  bulb*=mix(.81+.28*lens.g,relief,tail);
  totalEmissiveRadiance=bulb*mix(vec3(.371,.362,.347),totalEmissiveRadiance,colour);
  diffuseColor.rgb*=mix(1.36,.55,colour);
  roughnessFactor+=.049*(1.-centre);
`

// Reuse the same shader on all lamp types. The two lookups replace the old
// diffuse and emissive reads of the same atlas at the same coordinate.
export function lampGlass(material:MeshStandardMaterial,depth:number,band?:[number,number]) {
  const optic=[depth,band?.[0]??0,band?.[1]??1,band?1:0]
  material.customProgramCacheKey=()=>'Moulded acrylic'
  material.onBeforeCompile=shader=>{
    shader.uniforms.optic={value:optic}
    shader.fragmentShader='uniform vec4 optic;\n'+shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',reflection)
  }
}
