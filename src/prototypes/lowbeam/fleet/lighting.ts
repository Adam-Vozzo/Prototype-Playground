import * as THREE from 'three';
import { surface } from './mesh';
import { lacquer } from './lacquer';
import { glazing } from './glazing';
import { optics } from './optics';

const varyings=/* glsl */ `
  varying vec4 vFinish;
  varying vec4 vState;
  varying vec3 vBody;
  varying vec3 vEye;
  varying vec3 vNormal;
  varying vec3 vDetail;
  flat varying vec2 vModel;
  #ifdef CLOSE_TRAFFIC
    flat varying mat3 vToView;
    flat varying vec4 vKey;
    flat varying vec4 vFill;
    flat varying vec4 vBay;
    flat varying vec4 vFascia;
  #endif
`;

const vertexShader=varyings+/* glsl */ `
  uniform vec4 viewport;
  attribute vec4 finish;
  attribute float sheen;
  attribute vec4 traffic;
  attribute vec4 coverage;
  #ifdef CLOSE_TRAFFIC
    attribute vec4 parkKey;
    attribute vec4 parkFill;
    attribute vec4 parkBay;
  #endif
  #include <fog_pars_vertex>

  void main(){
    mat4 frame=modelMatrix*instanceMatrix;
    vec3 p=position,n=normal;
    vDetail=vec3(uv,sheen);
    vModel=coverage.zw;
    #ifdef CLOSE_TRAFFIC
      vToView=mat3(viewMatrix*frame);
      vKey=parkKey;
      vFill=parkFill;
      vBay=vec4(parkBay.xy,sin(parkBay.z),cos(parkBay.z));
      vec3 srgb=mod(floor(abs(parkBay.w)/vec3(65536.,256.,1.)),256.)/255.;
      vFascia=vec4(srgb*srgb,step(parkBay.w,-1.));
      // Unmapped rubber uses the same phase as the cast spokes.
      if(finish.w==${surface.plain}.&&sheen<.066)
        vDetail.xy=vec2(cos(traffic.w),sin(traffic.w));
      if(finish.w==${surface.alloy}.) {
        // Inverse of the texture rotation below. A point at the top of
        // the rim moves toward local -Z on either side of the car.
        float c=cos(traffic.w),s=sin(traffic.w);
        mat2 turn=mat2(c,-s,s,c);
        p.yz=uv+turn*(p.yz-uv);
        n.yz=turn*n.yz;
      }
    #endif
    // Subtract the car origin before adding millimetre-scale details.
    // Distant links can be several kilometres from the world origin.
    vec3 origin=frame[3].xyz-cameraPosition;
    vec4 mvPosition=vec4(mat3(viewMatrix)*(mat3(frame)*p+origin),1.);
    gl_Position=projectionMatrix*mvPosition;
    vEye=-origin*mat3(frame)-p;
    vNormal=n;
    vBody=p;
    vFinish=finish;
    vState=vec4(traffic.xyz,coverage.x);
    if(finish.w==${surface.turn}.||finish.w==${surface.cluster}.)
      vState.z=max(0.,sign(p.x)*coverage.y);
    // A backing becomes one soft distant light only after its individual
    // chambers fall below pixel size. Never enlarge a parked lens.
    if(finish.w==${surface.cluster}.){
      float pixel=2.*gl_Position.w/(max(420.,viewport.w)*projectionMatrix[1][1]);
      float blend=step(0.,traffic.y)*smoothstep(.052,.104,pixel)*smoothstep(.51,.91,normalize(vEye).z);
      vec2 radius=min(pixel*vec2(1.42,1.30),vec2(.51,.46));
      vec2 grow=sign(uv)*max(radius-abs(uv),vec2(0.));
      // The backing sits only 3 mm behind the red cells. With a walking
      // camera's 3 cm near plane, that is less than one depth step at 47 m.
      // Hold it inside the boot until it can take over at full brightness.
      float depth=mix(-.022,.029+.25*pixel,smoothstep(.48,.81,blend));
      vec3 offset=vec3(grow*blend,depth);
      gl_Position+=projectionMatrix*viewMatrix*frame*vec4(offset,0.);
      if(blend<=0.)gl_Position.z=2.*gl_Position.w;
      vDetail=vec3(sign(uv),blend);
    }
    #ifndef CLOSE_TRAFFIC
      if(traffic.y>=0.&&n.z>.85&&(finish.w==${surface.tail}.||finish.w==${surface.stop}.||
          finish.w==${surface.marker}.||finish.w==${surface.turn}.)) {
        // Keep the thin live cells a depth step clear of the bezel.
        float pixel=2.*gl_Position.w/(max(420.,viewport.w)*projectionMatrix[1][1]);
        gl_Position.z-=1.2e-7*gl_Position.w*(1.-smoothstep(.086,.112,pixel));
      }
      if(finish.w==${surface.beam}.&&traffic.y>=0.) {
        float pixel=2.*gl_Position.w/(max(420.,viewport.w)*projectionMatrix[1][1]);
        float gain=smoothstep(.074,.19,pixel)*smoothstep(.59,.92,-normalize(vEye).z);
        vec2 grow=(.5-uv)*min(vec2(.49,.42),pixel*vec2(1.84,1.69));
        gl_Position+=projectionMatrix*viewMatrix*frame*vec4(grow*gain,-.014*gain,0.);
      }
    #endif
    if(finish.w==${surface.enamel}.||finish.w==${surface.checker}.) vFinish.rgb*=instanceColor;
    if(finish.w==${surface.plate}.) {
      float id=step(.5,fract(dot(instanceColor,vec3(7.17,19.53,5.93))));
      vec2 grid=uv*vec2(4.,8.);
      float tile=floor(grid.x)+4.*floor(grid.y)+6.*id;
      vDetail.xy=(vec2(mod(tile,4.),floor(tile*.25))+fract(grid))/vec2(4.,8.);
    }
    if(finish.w==${surface.wheel}.) {
      float c=cos(traffic.w),s=sin(traffic.w);
      vec2 st=mat2(c,s,-s,c)*(fract(uv)-.5);
      vDetail.xy=(vec2(floor(uv.x)+.5,2.)+st)*.25;
    }
    #include <fog_vertex>
  }
`;

const fragmentShader=varyings+/* glsl */ `
  uniform sampler2D stamps;
  #include <fog_pars_fragment>
  float sat(float a){return clamp(a,0.,1.);}
  float sq(float a){return a*a;}
  float ridge(float x,float width){return 1.-smoothstep(width*.25,width,abs(x));}
  float ribs(float v){return (fract(v)-.5)*(1.-smoothstep(.15,.88,fwidth(v)));}

  #ifdef CLOSE_TRAFFIC
    #include <common>
    #include <lights_pars_begin>
    ${lacquer}
    ${glazing}
  #endif
  // At road distances use one sampled illumination value. The far
  // program has no light loops, transmission rays, bead map or cubemap.
  void distantLight(int part,vec3 p,vec3 n,vec3 eye,float sheen,out vec3 diffuse,out vec3 shine){
    float level=vState.x;
    vec3 r=reflect(-eye,n);
    float up=sat(.49+.51*n.y);
    vec3 key=normalize(vec3(3.8,6.35,-5.3+7.1*level)-p);
    float pool=sat(.34+.66*dot(n,key));
    vec3 cold=vec3(.58,.77,1.),warm=vec3(1.,.74,.49);
    diffuse=vec3(.023,.033,.056)+cold*(.13*up)+warm*(.31*level*pool);
    float strip=ridge(r.y-.32-.17*abs(r.z),.091)*abs(r.x);
    float horizon=ridge(r.y-.041,.165);
    float edge=sq(sq(1.-sat(dot(n,eye))));
    vec3 field=cold*(.008+.019*sat(r.y)+.031*horizon+.044*strip);
    field+=warm*level*(.055*strip+.034*horizon+.65*pow(sat(dot(r,key)),84.));
    shine=field*sheen*(.33+1.64*edge);
    if(part==${surface.metal}||part==${surface.alloy})shine*=1.37;
  }
  ${optics}

  void main(){
    // Stable complementary masks use the same pixel in both draws. The
    // chase occlusion mask is independent and applies to both levels.
    vec2 pixel=floor(gl_FragCoord.xy);
    if(vState.w<.999&&fract(52.982*fract(dot(pixel,vec2(.06711056,.00583715))))>=vState.w)discard;
    if(vModel.x>0.&&vModel.x<1.){
      float mask=fract(52.982*fract(dot(pixel,vec2(.00583715,-.06711056))));
      #ifdef CLOSE_TRAFFIC
        if(mask>=vModel.x)discard;
      #else
        if(mask<vModel.x)discard;
      #endif
    }
    int part=int(vFinish.w+.5);
    vec3 eye=normalize(vEye),n=normalize(vNormal),p=vBody;
    vec3 base=vFinish.rgb;
    vec2 st=vDetail.xy;
    float sheen=part==${surface.cluster}?.42:vDetail.z;
    float range=length(vEye);
    bool parked=vState.y<0.;
    float brake=max(0.,vState.y);
    if(part==${surface.print}||part==${surface.plate}||part==${surface.wheel}||part==${surface.lampPrint}) {
      base=texture2D(stamps,st).rgb;
      if(part==${surface.wheel}){
        vec2 q=vec2(fract(st.x*4.)-.5,st.y*4.-2.);
        float radius=length(q);
        float blur=smoothstep(2.4,15.,abs(vState.z));
        float spun=.211+.24*ridge(radius-.441,.046)+.14*ridge(radius-.158,.05)
          +.17*ridge(radius,.095)-.072*ridge(radius-.371,.072);
        base=mix(base,vec3(spun),blur*.87);
      }
    }
    if(part==${surface.checker}){
      vec2 grid=vec2(p.z*16.8,(p.y-.737)*22.);
      float cover=(1.-smoothstep(.039,.047,abs(p.y-.782)))*(1.-smoothstep(1.905,1.92,abs(p.z)));
      float check=mod(floor(grid.x)+floor(grid.y),2.);
      check=mix(check,.5,smoothstep(.39,1.01,length(fwidth(grid))));
      base=mix(base,mix(vec3(.009,.023,.042),vec3(.89,.83,.63),check),cover);
    }
    if(part==${surface.corrugated}){
      float rib=ribs(p.y*17.);
      n=normalize(n+vec3(0.,.13*rib,0.));
      base*=.89+rib*.24;
    }
    vec3 diffuse=vec3(0.),shine=vec3(0.);
    #ifdef CLOSE_TRAFFIC
      // Make the light agree before the shells trade coverage. A bright
      // glint on only one mesh otherwise turns into a sparkling checker.
      float detail=1.-smoothstep(17.,29.,range);
      if(detail>0.)coachwork(part,p,n,eye,sheen,base,diffuse,shine);
      if(detail<1.) {
        vec3 farDiffuse,farShine;
        distantLight(part,p,n,eye,sheen,farDiffuse,farShine);
        diffuse=mix(farDiffuse,diffuse,detail);
        shine=mix(farShine,shine,detail);
      }
    #else
      distantLight(part,p,n,eye,sheen,diffuse,shine);
    #endif
    // Only live traffic receives the long-range chase beam approximation.
    // Walking around the layover must never light a plate with the camera.
    float chase=parked?0.:smoothstep(.42,.95,eye.z)*(1.-smoothstep(8.,39.,range));
    float beam=chase*sat(.11+.89*n.z)*(.20+.80*ridge(p.y-.61,1.55));
    diffuse+=vec3(.74,.80,.83)*beam*.31;
    if(part==${surface.plate}&&!parked)diffuse+=vec3(.31,.33,.27)*sat(n.z)+beam*.41;
    if(part==${surface.wheel})diffuse+=vec3(.063,.084,.10);
    float ground=smoothstep(.009,.586,p.y);
    float ao=mix(.17,1.,ground)*(.81+.19*sat(.51+.49*n.y));
    vec3 col=(base*diffuse+shine)*ao;
    if(part==${surface.glass}){
      col=vec3(.007,.012,.019)+shine*.61;
      #ifdef CLOSE_TRAFFIC
        if(detail>0.)col=mix(col,windowGlass(p,n,eye,vFinish.rgb,st,sheen,diffuse,shine),detail);
      #endif
    }
    if(part==${surface.cluster}&&!parked){
      float core=exp2(-3.3*dot(st,st));
      vec3 red=vec3(2.75,.016,.005)+brake*vec3(5.34,.14,.036);
      vec3 amber=vec3(5.6,.88,.034);
      col+=mix(red,amber,vState.z)*(core*vDetail.z);
    }
    if((part==${surface.lantern}||part==${surface.lampPrint})&&!parked)
      col=base*vec3(1.06,1.04,.91);
    if((part>=${surface.tail}&&part<=${surface.marker})||part==${surface.turn})
      col=lensColour(part,base,st,n,eye,diffuse,shine);
    gl_FragColor=vec4(col,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`;

export function nightMaterial(atlas:THREE.Texture,beads?:THREE.Texture) {
  const viewport=new THREE.Vector4(),probeFromView=new THREE.Matrix3();
  const view=new THREE.Matrix3(),rotation=new THREE.Matrix4();
  const flipX=new THREE.Matrix3().set(-1,0,0,0,1,0,0,0,1);
  const material=new THREE.ShaderMaterial({
    name:beads?'Lowbeam • close traffic':'Lowbeam • night traffic',
    defines:beads?{CLOSE_TRAFFIC:1}:{},
    uniforms:{
      ...THREE.UniformsUtils.merge(beads?[THREE.UniformsLib.fog,THREE.UniformsLib.lights]:[THREE.UniformsLib.fog]),
      stamps:{value:atlas},viewport:{value:viewport},wet:{value:0},beads:{value:beads??null},
      radiance:{value:null},probeFromView:{value:probeFromView},probeGain:{value:0},
    },
    fog:true,lights:!!beads,vertexShader,fragmentShader,
  });
  material.onBeforeRender=(renderer,scene,camera)=>{
    renderer.getCurrentViewport(viewport);
    if(!beads)return;
    // Borrow the same prefiltered cubemap and orientation as the player's
    // physical materials, including mirror views and the tunnel transition.
    const map=scene.environment as THREE.CubeTexture|null;
    material.uniforms.radiance.value=map?.isCubeTexture?map:null;
    material.uniforms.probeGain.value=map?.isCubeTexture?scene.environmentIntensity:0;
    if(!map?.isCubeTexture)return;
    probeFromView.setFromMatrix4(rotation.makeRotationFromEuler(scene.environmentRotation)).transpose();
    if(!map.isRenderTargetTexture)probeFromView.premultiply(flipX);
    probeFromView.multiply(view.setFromMatrix4(camera.matrixWorld));
  };
  return material;
}

// The contact is carried by the road frame, including banked turns. A wide
// penumbra surrounds the chassis, with a harder core at the tread contact.
export function contactMaterial() {
  return new THREE.ShaderMaterial({
    name:'Lowbeam • tyre contact',
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
    vertexShader: /* glsl */ `
      attribute vec4 footprint;
      attribute vec3 shadow;
      varying vec2 local;
      varying vec4 shape;
      varying vec3 vShadow;
      void main() {
        shape=footprint;
        local=position.xz*(footprint.xy+.61)*2.;
        vec4 p=modelViewMatrix*instanceMatrix*vec4(local.x,.016,local.y,1.);
        vShadow=vec3(shadow.xy,shadow.z*(1.-smoothstep(43.,105.,-p.z)));
        gl_Position=projectionMatrix*p;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 local;
      varying vec4 shape;
      varying vec3 vShadow;
      void main(){
        vec2 d=abs(local)-shape.xy+vec2(.255,.38);
        float dist=length(max(d,0.))+min(max(d.x,d.y),0.)-.22;
        float under=1.-smoothstep(-.26,.27,dist);
        vec2 offset=abs(local-vShadow.xy)-shape.xy+vec2(.21,.28);
        float penumbra=1.-smoothstep(-.11,.51,length(max(offset,0.)));
        vec2 wheel=vec2(abs(local.x)-shape.x+.108,min(abs(local.y-shape.z),abs(local.y-shape.w)));
        float radius=length(wheel*vec2(1.18,.94));
        float tyre=.51*exp2(-41.*radius*radius)+.36*(1.-smoothstep(.081,.172,radius));
        float density=min(.971,.55*under+.29*penumbra+tyre);
        gl_FragColor=vec4(.001,.0016,.0024,density*vShadow.z);
        #include <colorspace_fragment>
      }
    `,
  });
}
