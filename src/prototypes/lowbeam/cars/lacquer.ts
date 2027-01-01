import type { MeshPhysicalMaterial } from 'three'

// A microflake is far smaller than one texel. Its local population varies in
// the alpha channel of the bead normal, returning to .5 through the mip chain.
// Take this sample once. The clear resin sees water, the pigment underneath
// changes the breadth and strength of the softer, coloured reflection.
export const basecoat=/* glsl */`
  vec4 finishTexel=texture2D(clearcoatNormalMap,vClearcoatNormalMapUv);
  float factory=(1.-max(abraded,vinyl))*(1.-grime);
  float grain=(finishTexel.a-.5)*factory;
  roughnessFactor+=grain*.073;
  vec3 drop=finishTexel.xyz*2.-1.;
  // Mips average unit vectors. Missing length is unresolved bead relief.
  // Broaden the highlight there instead of flashing on a single pixel.
  float variance=max(0.,1.-dot(drop,drop))*pow2(clearcoatNormalScale.x);
  drop.xy*=clearcoatNormalScale;
  clearcoatNormal=normalize(tbn2*drop);
`

export const pearl=/* glsl */`
  // Darker face colour, paler grazing reflection. Sealant, exposed steel
  // and adhesive graphics keep their own reflectance.
  float oblique=1.-abs(dot(normal,normalize(vViewPosition)));
  float flop=factory*oblique*oblique;
  material.specularColorBlended*=1.+grain*.41;
  material.specularColorBlended+=vec3(.026,.033,.038)*flop;
  material.clearcoatRoughness+=min(.092,dot(drop.xy,drop.xy)*.47+variance*1.35);
`

// A dotted ceramic border covers the bonded edge of laminated windscreens.
// The first two channels hold normalized coordinates for the complete pane,
// independently of the metric rain UVs. This survives a split swinging door.
const laminate=/* glsl */`
  float fixedPane=step(.5,vColor.b);
  float cover=step(2.5,vColor.b);
  float screen=step(1.5,vColor.b)-cover;
  vec2 paper=vColor.rg*mix(vec2(.987,.362),vec2(1.244,.744),fixedPane);
  vec2 rim=min(vColor.rg,1.-vColor.rg)*mix(vec2(.987,.362),vec2(1.244,.744),fixedPane);
  rim.y-=fixedPane*.024;
  float roundover=mix(.016,.046,fixedPane);
  vec2 corner=max(vec2(roundover)-rim,vec2(0.));
  float edge=min(min(rim.x,rim.y),roundover-length(corner));
  float footprint=max(.0005,fwidth(edge));
  float bond=mix(.009,.022,fixedPane);
  float enamel=1.-smoothstep(bond-footprint,bond+footprint,edge);
  float mask=1.-smoothstep(bond,bond+.024,edge);
  vec2 dots=paper*222.;
  float radius=.412*mask;
  float ink=1.-smoothstep(max(0.,radius-.09),radius+.09,length(fract(dots)-.5));
  float fade=smoothstep(.0013,.0045,footprint);
  enamel=max(enamel,fixedPane*mix(ink*mask,mask*.39,fade))*(1.-cover);
  float upper=screen*smoothstep(.754,.966,vColor.y);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.004,.006,.009),enamel);
  diffuseColor.rgb*=1.-upper*vec3(.52,.27,.19);
`

export function laminated(glass:MeshPhysicalMaterial) {
  const previous=glass.onBeforeCompile
  const key=glass.customProgramCacheKey()+' / laminated'
  glass.customProgramCacheKey=()=>key
  glass.onBeforeCompile=(shader,renderer)=>{
    previous.call(glass,shader,renderer)
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',laminate)
      .replace('#include <lights_physical_fragment>',`
        #include <lights_physical_fragment>
        // More cabin at normal incidence, long dark reflections toward the
        // pillars. Do not turn a pair of near-parallel panes into a mirror.
        float glancing=1.-abs(dot(normal,normalize(vViewPosition)));
        float tint=opacity-.15+.32*glancing*glancing+.087*upper;
        // Untinted headlamp covers share the same rain and reflected lamps.
        tint=mix(tint,.152+.39*glancing*glancing,cover);
        diffuseColor.a=mix(min(.84,tint),.991,enamel);
        material.roughness+=.072*enamel;
      `)
  }
}
