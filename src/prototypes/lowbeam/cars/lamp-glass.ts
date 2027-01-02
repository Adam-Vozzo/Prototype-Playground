import type { MeshStandardMaterial } from 'three'
import type { Batch, P } from './loft'

// The unpowered reflectors are a pressed rim and a row of ruby facets.
// Keep them in the trim batch so they only catch light from the scene.
export function reflector(trim:Batch,at:(u:number,v:number,d:number)=>P) {
  const rim=(u:number,v:number,d:number)=>at(.5+(u-.5)*(1-.042*(2*v-1)**4),v,d)
  trim.skin(8,2,(u,v)=>rim(u,v,v===.5?.0048:.002),(_,v)=>v===1?0x582329:0x201319)
  trim.skin(18,3,(u,v)=>{
    const prism=.0012*(Math.round(u*18)%2)
    return rim(.022+.956*u,.118+.764*v,.0057+prism+.0016*Math.sin(Math.PI*v))
  },(u,v)=>v===1?0x60121c:v===0?0x370d1a:Math.round(u*18)%2?0xac2324:0x780e18)
}

// Silvered fan facets behind ruby glass. The two short crescents are
// images of the filament, broken by the joints between the pressed facets.
// The caller clips this to the shape of the individual lamp chamber.
export function rubyBowl(g:CanvasRenderingContext2D,x:number,y:number,w:number,h:number) {
  g.save()
  g.translate(x,y)
  g.scale(w,h)
  const glow=g.createRadialGradient(0,0,.03,0,0,1.135)
  for(const [k,c] of [[0,'#ffc185'],[.052,'#ff642d'],[.118,'#ff2515'],[.245,'#ec1412'],
    [.47,'#ae0713'],[.764,'#600512'],[1,'#260712']] as const)glow.addColorStop(k,c)
  g.fillStyle=glow
  g.fillRect(-1.5,-1.5,3,3)
  for(let i=0;i<32;i++) {
    const a=Math.PI*i/16
    const r=.62+.12*Math.cos(2*a)
    g.beginPath()
    g.arc(0,0,r,a,a+.179)
    g.arc(0,0,r-.292,a+.151,a+.057,true)
    g.closePath()
    g.fillStyle=i%4===0?'#4f021468':i%2?'#ff281f54':'#e713171f'
    g.fill()
    g.beginPath()
    g.arc(0,0,r+.08,a,a+.185)
    g.strokeStyle=i%3?'#fe372077':'#4e031684'
    g.lineWidth=.035
    g.stroke()
  }
  for(const s of [-1,1]) {
    g.fillStyle='#ff6f3187'
    g.fillRect(s*.212-.022,-.172,.038,.319)
    g.fillStyle='#6b00124f'
    g.fillRect(-.35,s*.165,.7,.047)
  }
  g.restore()
}

// The rear lenses are opaque. Store transmission from the white filament in
// spare alpha so filtering preserves even a very narrow strip in chase view.
// RGB is the silvered, vertically fluted reflector with the bulb switched off.
export function clearInsert(g:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,pitch:number) {
  g.save()
  g.translate(x,y)
  const bowl=g.createLinearGradient(0,0,0,h)
  for(const [k,tint] of [[0,'#21232e'],[.14,'#6c737b'],[.35,'#aaabb0'],[.51,'#555556'],
    [.73,'#919493'],[.88,'#c2beb4'],[1,'#33343b']] as const)bowl.addColorStop(k,tint)
  g.beginPath()
  g.roundRect(0,0,w,h,Math.min(h*.23,11))
  g.clip()
  g.fillStyle=bowl
  g.fillRect(0,0,w,h)
  for(let i=w/2-Math.ceil(w/(2*pitch))*pitch;i<w;i+=pitch){
    g.fillStyle='#1b23377d'
    g.fillRect(i,0,pitch*.3,h)
    g.fillStyle='#fffae999'
    g.fillRect(i+pitch*.37,0,pitch*.22,h)
  }
  g.translate(w*.5,h*.5)
  g.scale(w*.5,h*.5)
  const spread=g.createRadialGradient(0,0,.035,0,0,1.12)
  spread.addColorStop(0,'rgba(0,0,0,.87)')
  spread.addColorStop(.26,'rgba(0,0,0,.54)')
  spread.addColorStop(.67,'rgba(0,0,0,.18)')
  spread.addColorStop(1,'rgba(0,0,0,.045)')
  g.globalCompositeOperation='destination-out'
  g.fillStyle=spread
  g.fillRect(-1,-1,2,2)
  g.restore()
}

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
  vec2 backUV=vMapUv-shift*centre;
  // The moulded flutes split the image of the filament as the viewing
  // angle changes. Filter each axis separately on a receding corner.
  // The round projector has a polished face, with pitch set to zero.
  vec2 grid=vMapUv*prisms;
  vec2 cell=fract(grid)-.5;
  vec2 resolved=(1.-smoothstep(.19,.63,fwidth(grid)))*step(vec2(1.),prisms);
  vec2 focus=cell-clamp(shift*vec2(4.8,3.1),vec2(-.36),vec2(.36));
  vec2 flare=1.-smoothstep(vec2(.03),vec2(.23),abs(focus));
  vec2 feet=smoothstep(vec2(.31),vec2(.496),abs(cell));
  backUV+=vec2(.0027,.0041)*cell*resolved*centre;
  // Stop at the internal baffle, including at oblique angles around the wing.
  vec2 bounds=vMapUv.y<optic.y?vec2(0.,optic.y):vMapUv.y>optic.z?vec2(optic.z,1.):optic.yz;
  backUV.y=clamp(backUV.y,bounds.x,bounds.y);
  vec4 inside=texture2D(map,backUV);
  vec3 lens=sampledDiffuseColor.rgb;
  vec3 bulb=mix(lens,inside.rgb,.64)*(.423+.624*nv);
  float red=step(optic.y,vMapUv.y)*step(vMapUv.y,optic.z);
  // Unpowered amber and reversing inserts still reflect the surroundings.
  // They should not switch on when the upper red chambers are braking.
  float tail=optic.w;
  float transmission=1.-sampledDiffuseColor.a;
  float colour=mix(1.,red,tail);
  float relief=.792+.412*lens.r;
  float facets=dot(resolved,vec2(.76,.39)*(flare-.64*feet-.13));
  bulb*=mix(.814+.276*lens.g,relief,tail)*(1.+centre*facets);
  bulb*=mix(1.,vColor.r,tail);
  totalEmissiveRadiance=bulb*mix(vec3(.371,.362,.347),totalEmissiveRadiance,colour);
  // The lens edge and flutes stay put as the bulb moves behind the cover.
  float white=transmission*(1.-red)*vColor.b*(.26+.74*nv*nv)*(.17+1.4*lens.g+.91*(1.-inside.a));
  totalEmissiveRadiance+=vec3(1.,.941,.817)*white*reverseFlux*(1.+.63*facets);
  diffuseColor.a=opacity;
  diffuseColor.rgb*=mix(1.36,.55,colour);
  roughnessFactor+=.049*(1.-centre)+.027*dot(feet,resolved);
`

// Reuse the same shader on all lamp types. The two lookups replace the old
// diffuse and emissive reads of the same atlas at the same coordinate.
export function lampGlass(material:MeshStandardMaterial,depth:number,band?:[number,number]) {
  const optic=[depth,band?.[0]??0,band?.[1]??1,band?1:0]
  const {width,height}=material.map!.image as HTMLCanvasElement
  const pitch=width===768?10:12
  const prisms=width===height?[0,0]:[width/pitch,height/(band?pitch:18)]
  const reverseFlux={value:0}
  material.customProgramCacheKey=()=>'Moulded acrylic'
  material.onBeforeCompile=shader=>{
    shader.uniforms.optic={value:optic}
    shader.uniforms.prisms={value:prisms}
    shader.uniforms.reverseFlux=reverseFlux
    shader.fragmentShader='uniform vec4 optic;\nuniform vec2 prisms;\nuniform float reverseFlux;\n'+shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',reflection)
  }
  return (active:boolean)=>{reverseFlux.value=active?8:0}
}
