import * as T from 'three'

// The harbour, the motorway and its reflected sky share a bearing, cloud
// field and pools of light. All positions are in metres, with north at -Z.
export const coastalLight = /* glsl */`
  const vec3 moon=normalize(vec3(-.43,.27,-1.));
  const vec3 moonlight=vec3(.62,.78,1.);
  const vec3 seaMist=vec3(.008568,.014444,.024158);

  float pool(vec2 p) {
    float k=1./(1.+dot(p,p));
    return k*k;
  }
  vec3 districtLight(vec3 eye,vec3 d,float h) {
    // A shallow inversion catches light over the wharves. The source
    // moves around the car as we pass, leaving gaps over the open strait.
    vec2 p=eye.xz*.001+d.xz*(.46/(h+.105));
    float works=pool((p-vec2(-1.69,-1.24))*vec2(.49,.85))
               +pool((p-vec2(4.48,-1.81))*vec2(.47,.81))
               +pool((p-vec2(3.86,2.12))*vec2(.73,.94));
    float city=pool((p-vec2(1.05,-1.06))*vec2(.64,.73))
              +pool((p-vec2(1.67,1.85))*vec2(.79,.84));
    float east=max(0.,dot(d.xz,vec2(.68,-.733)));
    return (vec3(.046,.016,.004)*works+vec3(.016,.021,.028)*city+
            vec3(.023,.007,.001)*east*east*east*east)*exp(-4.8*h);
  }

  // The pavement map's green channel holds broad, continuous forms.
  // Filter out the aggregate, shear the rims and sample the upper
  // surface into the light. The wind follows the furnace plumes.
  vec2 cloudBank(sampler2D grain,vec3 eye,vec3 d,float time) {
    float h=max(0.,d.y);
    // The projected footprints grow quickly towards the horizon.
    float distant=1.-smoothstep(.03,.18,h);
    vec2 wind=vec2(-4.7,1.35)*time;
    vec2 p=(eye.xz-wind+d.xz*((1570.-eye.y)/(h+.096)))*.000078;
    float front=textureLod(grain,p*.68+vec2(.31,.14),2.7).g;
    p+=vec2(.127,-.082)*(front-.5);
    vec2 curls=mat2(2.27,1.52,-1.52,2.27)*p;
    float edge=textureLod(grain,curls+vec2(.04,.38),1.55+1.3*distant).g;
    p+=vec2(-.037,.04)*(edge-.5);
    float body=textureLod(grain,p,1.7+.78*distant).g;
    float cap=textureLod(grain,p+d.xz*(.015/(h+.12)),2.3+.6*distant).g;
    float shade=textureLod(grain,p+moon.xz*.039,2.5).g;
    float mass=.38*body+.30*front+.14*edge+.18*cap;
    float depth=smoothstep(.415,.592,mass-.092*h);
    return vec2(depth,clamp(.39+1.64*(body-shade)+.86*(cap-body),0.,1.));
  }
`

// A single far-depth triangle follows the active eye, including the
// shifted menu lens, road reflection, contact sheet and cockpit mirror.
const vertexShader=/* glsl */`
  varying vec3 ray;
  void main(){
    vec2 scale=vec2(projectionMatrix[0][0],projectionMatrix[1][1]);
    ray=vec3((position.xy+projectionMatrix[2].xy)/scale,-1.)*mat3(viewMatrix);
    gl_Position=vec4(position.xy,1.,1.);
  }
`

const fragmentShader=coastalLight+/* glsl */`
  varying vec3 ray;
  uniform float clock;
  uniform sampler2D grain;
  void main(){
    vec3 d=normalize(ray);
    float h=d.y;
    vec3 delta=d-moon;
    float r2=dot(delta,delta);
    float r=sqrt(r2);
    float aa=max(.000075,.5*fwidth(r));
    if(h<=0.) {gl_FragColor=vec4(seaMist,1.);return;}

    float halo=.00062/(r2+.0038);
    float forward=1./(1.+r2*14.);
    vec3 city=districtLight(cameraPosition,d,h);
    float low=exp(-4.45*h);
    vec3 clear=vec3(.0017,.0033,.0105)+low*vec3(.016,.027,.046);

    // A thin, higher veil moves separately from the low coastal cloud.
    vec2 high=(cameraPosition.xz-clock*vec2(-13.,5.6)+
               d.xz*((4620.-cameraPosition.y)/(h+.14)))*vec2(.000025,.000061);
    float haze=1.-smoothstep(.03,.18,h);
    float curl=textureLod(grain,high*1.93,1.8+1.3*haze).g;
    float veil=smoothstep(.38,.78,textureLod(grain,high+curl*vec2(.14,.046),2.+haze).g);
    clear+=moonlight*((.003+.017*forward)*veil+halo*(.9+.4*veil));

    vec2 bank=cloudBank(grain,cameraPosition,d,clock);
    float cover=bank.x;
    vec3 base=vec3(.0018,.0031,.0082)+low*vec3(.006,.011,.019);
    float silver=(1.-.72*cover)*(.23+1.6*bank.y);
    base+=moonlight*((.009+.053*forward+halo*.78)*silver+halo*.058);
    vec3 c=mix(clear,base,cover);
    c+=city*(.68+cover*(.27+.86*bank.y));

    // Both layers can eclipse the moon. At telephoto lengths a grazing
    // light picks out the curved limb and a few cooler patches of maria.
    if(r<.011+aa){
      float disc=1.-smoothstep(.011-aa,.011+aa,r);
      vec3 side=normalize(vec3(-moon.z,0.,moon.x));
      vec2 uv=vec2(dot(delta,side),dot(delta,cross(side,moon)))/.011;
      float limb=sqrt(max(0.,1.-dot(uv,uv)));
      float light=.5*uv.x+.19*uv.y+.845*limb;
      float relief=textureLod(grain,uv*.152+vec2(.34,.65),1.9).g;
      float maria=.67+.33*smoothstep(.29,.67,relief);
      float radiance=.07+smoothstep(-.09,.21,light)*(.98+.9*light)*maria;
      c+=vec3(1.,1.06,1.14)*disc*radiance*(1.-.31*veil)*(1.-.984*cover);
    }
    gl_FragColor=vec4(mix(seaMist,c,smoothstep(0.,.085,h)),1.);
  }
`

// Freeway water draws first and already has the motion-scaled clock.
export const tideClocks=new WeakMap<T.Scene,{value:number}>()

export function layerStar(scene:T.Scene,grain:T.Texture) {
  const clock={value:0}
  const shader=new T.ShaderMaterial({
    vertexShader,fragmentShader,depthWrite:false,toneMapped:false,
    uniforms:{clock,grain:{value:grain}},
  })
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
  const mesh=new T.Mesh(geo,shader)
  mesh.name='Lowbeam · offshore cloud'
  mesh.frustumCulled=false
  mesh.renderOrder=950 // Use the opaque scene depth before the transparent lights.
  const reduced=typeof matchMedia==='function' && matchMedia('(prefers-reduced-motion: reduce)')
  let panel: Element|null|undefined
  let seconds=0
  mesh.onBeforeRender=renderer=>{
    const tide=tideClocks.get(scene)
    if(tide){clock.value=tide.value;return}
    // The original harbour passes the unscaled drive time.
    if(panel===undefined)panel=renderer.domElement.parentElement?.querySelector('.lb-ui')??null
    const still=panel?panel.hasAttribute('data-quiet'):reduced&&reduced.matches
    clock.value=still?0:seconds
  }
  scene.add(mesh)
  return {
    update(_cam:T.Camera,time:number){seconds=time},
    dispose(){tideClocks.delete(scene);mesh.removeFromParent();shader.dispose();geo.dispose()},
  }
}
