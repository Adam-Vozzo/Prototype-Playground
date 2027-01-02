import type { MeshPhysicalMaterial } from 'three'

// Stationary drops collect on horizontal panels. On upright panels a
// minority drain in longer tracks, down the metric V axis. Keep both
// samples attached to the leaf when the door swings or the bonnet opens.
const water=/* glsl */`
  vec4 finishTexel=texture2D(clearcoatNormalMap,vClearcoatNormalMapUv);
  vec3 drop=finishTexel.xyz*2.-1.;
  // Mips average unit vectors. Missing length is unresolved bead relief.
  // Broaden the highlight there instead of flashing on a single pixel.
  float variance=max(0.,1.-dot(drop,drop))*pow2(clearcoatNormalScale.x);
  float upright=1.-smoothstep(.39,.94,abs(dot(normal,viewMatrix[1].xyz)));
  float reach=1.-smoothstep(2.41,5.16,length(vViewPosition));
  vec2 drainUv=vClearcoatNormalMapUv*vec2(.72,.149)+vec2(.369,.231);
  vec4 drain=texture2D(clearcoatNormalMap,drainUv);
  vec2 track=(2.*drain.xy-1.)*vec2(.43,.087);
  drop.xy=(drop.xy*(1.-.32*upright)+track*upright*reach)*clearcoatNormalScale;
`

// Metallic flakes are smaller than a texel. Their average population is
// stored in the alpha of the water normal and converges to .5 in the mips.
export const basecoat=/* glsl */`
  ${water}
  float factory=(1.-max(abraded,vinyl))*(1.-grime);
  float grain=(finishTexel.a-.5)*factory;
  float peel=(drain.a-.5)*factory*reach;
  // The slight waviness of a sprayed finish only disturbs the top film.
  // A vinyl patch, bare steel or a repaired scuff has a different surface.
  drop.xy+=vec2(grain+.56*peel,peel-.41*grain)*(.014-.012*clearcoatNormalScale.x);
  roughnessFactor+=grain*.092+peel*.027;
  clearcoatNormal=normalize(tbn2*drop);
`

export const pearl=/* glsl */`
  // Darker face colour, paler grazing reflection. Sealant, exposed steel
  // and adhesive graphics keep their own reflectance.
  float oblique=1.-abs(dot(normal,normalize(vViewPosition)));
  float flop=factory*oblique*oblique;
  material.specularColorBlended*=1.+grain*.62+peel*.08;
  material.specularColorBlended+=vec3(.031,.038,.047)*flop;
  material.diffuseContribution*=1.-.287*flop;
  material.clearcoatRoughness+=min(.088,dot(drop.xy,drop.xy)*.41+variance*1.14);
`

// The spoiler casts a broad soft occlusion on the deck and a tighter
// one at each rubber mount. Measure it in the same panel coordinates as
// the livery. The uniform is zero on a flush lip or touring ducktail.
export const aeroContact=/* glsl */`
  if(pedestal.x>0. && panelMetres.z>pedestal.y-.38) {
    vec2 leg=abs(vec2(abs(panelMetres.x),panelMetres.z)-pedestal.xy);
    float dz=pedestal.w>.07?.145:.081;
    vec2 delta=max(vec2(0.),leg-vec2(pedestal.w,dz));
    float contact=1.-smoothstep(0.,.086,length(delta));
    float top=1.-smoothstep(.031,.104,abs(panelMetres.y-pedestal.z));
    float span=1.-smoothstep(.651,.871,abs(panelMetres.x));
    float shade=span*(1.-smoothstep(.065,.307,abs(panelMetres.z-pedestal.y-.066)));
    outgoingLight*=1.-top*(.504*contact+.278*shade);
  }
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
      .replace('#include <clearcoat_normal_fragment_maps>',`
        ${water}
        clearcoatNormal=normalize(tbn2*drop);
      `)
      .replace('#include <lights_physical_fragment>',`
        #include <lights_physical_fragment>
        // More cabin at normal incidence, long dark reflections toward the
        // pillars. Do not turn a pair of near-parallel panes into a mirror.
        float glancing=1.-abs(dot(normal,normalize(vViewPosition)));
        float tint=opacity-.192+.43*glancing*glancing+.11*upper;
        // Untinted headlamp covers share the same rain and reflected lamps.
        tint=mix(tint,.116+.45*glancing*glancing,cover);
        diffuseColor.a=mix(min(.84,tint),.991,enamel);
        material.roughness+=.072*enamel;
        material.clearcoatRoughness+=min(.061,variance*1.28);
      `)
  }
}
