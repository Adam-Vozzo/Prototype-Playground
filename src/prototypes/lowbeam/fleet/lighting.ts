import * as THREE from 'three';
import { surface } from './mesh';

// The fleet shares one material. Positions and eye rays stay in car space, so
// reflections turn with the road and a banked truck keeps the same light rig.
export function nightMaterial(atlas: THREE.Texture) {
  const viewport=new THREE.Vector4();
  const material=new THREE.ShaderMaterial({
    name:'Lowbeam • night traffic',
    uniforms:{ ...THREE.UniformsUtils.merge([THREE.UniformsLib.fog,THREE.UniformsLib.lights]), stamps:{ value:atlas }, viewport:{ value:viewport } },
    fog:true, lights:true,
    vertexShader: /* glsl */ `
      uniform vec4 viewport;
      attribute vec4 finish;
      attribute float sheen;
      attribute vec4 traffic;
      attribute vec2 coverage;
      varying vec4 vFinish;
      varying vec4 vState;
      varying vec3 vBody;
      varying vec3 vEye;
      varying vec3 vNormal;
      varying vec3 vDetail;
      varying vec3 vFixture;
      varying vec3 vBounce;
      varying vec4 vSourceA;
      varying vec4 vSourceB;
      #include <common>
      #include <lights_pars_begin>
      #include <fog_pars_vertex>
      void main(){
        mat4 frame = modelMatrix * instanceMatrix;
        vec4 world = frame * vec4(position,1.);
        vec4 mvPosition = viewMatrix * world;
        gl_Position = projectionMatrix * mvPosition;
        vEye = (cameraPosition - world.xyz) * mat3(frame);
        vNormal = normal;
        vBody = position;
        vFinish = finish;
        vState = vec4(traffic.xyz,coverage.x);
        // Speed is only needed on the wheels. Reuse that channel for the
        // matching lens, keeping roof markers and amber fog lamps steady.
        if(finish.w == ${surface.turn}. || finish.w == ${surface.cluster}.)
          vState.z=max(0.,sign(position.x)*coverage.y);
        vDetail = vec3(uv,sheen);
        if(finish.w == ${surface.cluster}.) {
          // Only widen unresolved rear lenses. Limit the footprint on tiny
          // mirrors and keep the two sides separate through the fog.
          float pixel=2.*gl_Position.w/(max(420.,viewport.w)*projectionMatrix[1][1]);
          float blend=smoothstep(.065,.14,pixel)*smoothstep(.51,.91,normalize(vEye).z);
          vec2 radius=min(pixel*vec2(1.42,1.30),vec2(.51,.46));
          vec2 grow=sign(uv)*max(radius-abs(uv),vec2(0.));
          // Bring the backing just through the individual lenses at range.
          vec3 offset=vec3(grow,.02+.25*pixel)*blend;
          gl_Position+=projectionMatrix*viewMatrix*frame*vec4(offset,0.);
          vDetail=vec3(sign(uv),blend);
        }
        // Only the lamps around the player are actual scene lights. Keep their
        // hue and direction on close passes, fading to the road sample at range.
        vFixture=vec3(0.);
        vBounce=vec3(0.);
        vSourceA=vec4(0.);
        vSourceB=vec4(0.);
        #if NUM_POINT_LIGHTS > 0
          mat3 toView=mat3(viewMatrix*frame);
          for(int i=0; i<NUM_POINT_LIGHTS; i++){
            vec3 delta=(pointLights[i].position-mvPosition.xyz)*toView;
            float d2=max(dot(delta,delta),1.);
            vec3 energy=pointLights[i].color/d2;
            vec3 l=delta*inversesqrt(d2);
            float overhead=smoothstep(1.6,3.2,delta.y);
            vFixture+=energy*overhead;
            vBounce+=energy*max(0.,dot(l,normal))*mix(.23,.058,overhead);
            float peak=overhead*min(max(max(energy.r,energy.g),energy.b),1.8);
            if(i==0) vSourceA=vec4(l,peak);
            if(i==1) vSourceB=vec4(l,peak);
          }
        #endif
        if(finish.w == ${surface.enamel}. || finish.w == ${surface.checker}.) vFinish.rgb *= instanceColor;
        if(finish.w == ${surface.plate}.) {
          // Two registrations per kind. Stable under sorting.
          float id = step(.5,fract(dot(instanceColor,vec3(7.17,19.53,5.93))));
          vec2 grid = uv * vec2(4.,8.);
          float n = floor(grid.x)+4.*floor(grid.y)+6.*id;
          vDetail.xy = (vec2(mod(n,4.),floor(n*.25))+fract(grid))/vec2(4.,8.);
        }
        if(finish.w == ${surface.wheel}.) {
          float a = traffic.w;
          float ca = cos(a), sa = sin(a);
          // Inverse texture rotation. The top of the tyre travels toward -Z.
          vec2 st = mat2(ca,sa,-sa,ca)*(fract(uv)-.5);
          vDetail.xy = (vec2(floor(uv.x)+.5,2.)+st)*.25;
        }
        #include <fog_vertex>
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D stamps;
      varying vec4 vFinish;
      varying vec4 vState;
      varying vec3 vBody;
      varying vec3 vEye;
      varying vec3 vNormal;
      varying vec3 vDetail;
      varying vec3 vFixture;
      varying vec3 vBounce;
      varying vec4 vSourceA;
      varying vec4 vSourceB;
      #include <fog_pars_fragment>

      float sat(float a){return clamp(a,0.,1.);}
      float sq(float a){return a*a;}
      float ridge(float x,float width){
        return 1.0-smoothstep(width*.25,width,abs(x));
      }
      float ribs(float v){
        float aa=fwidth(v);
        return (fract(v)-.5)*(1.-smoothstep(.15,.88,aa));
      }
      // Closest approach of the inward glass ray to a shape in the car.
      // Both seats stay in place through pane edges and UV seams.
      vec3 closest(vec3 p, vec3 eye, vec3 radii){
        vec3 q=p/radii, d=eye/radii;
        return q-d*max(0.,dot(q,d)/dot(d,d));
      }
      float silhouette(vec3 p, vec3 eye, vec3 radii, float aa){
        vec3 d=closest(p,eye,radii);
        return 1.-smoothstep(.82-aa,1.12+aa,dot(d,d));
      }
      float seatBack(vec3 p, vec3 eye, float aa){
        // The cushions have flatter faces and softer corners than the head.
        vec3 rest=closest(p,eye,vec3(.124,.064,.049));
        p.z-=p.y*.18;
        eye.z-=eye.y*.18;
        vec3 pad=closest(p+vec3(0.,.35,0.),eye,vec3(.218,.306,.079));
        rest*=rest;
        pad*=pad;
        float edge=min(dot(rest,rest),dot(pad,pad));
        float shade=1.-smoothstep(.64-aa,1.47+aa,edge);
        return shade*(1.-.48*smoothstep(.72,1.89,dot(p,eye)));
      }
      float cabin(vec3 p, vec3 eye, vec3 rest, float range){
        if(rest.x<.01 || range>48.) return 0.;
        float aa=.08+.016*range;
        vec3 front=p-rest;
        float seats=max(seatBack(front,eye,aa),seatBack(p-rest*vec3(-1.,1.,1.),eye,aa));
        vec3 driver=front+vec3(.017,-.059,.182);
        driver.z+=driver.y*.18;
        eye.z+=eye.y*.18;
        float head=silhouette(driver,eye,vec3(.093,.118,.109),aa);
        float neck=silhouette(driver+vec3(0.,.118,-.016),eye,vec3(.061,.093,.072),aa);
        float shoulders=silhouette(driver+vec3(.003,.297,-.009),eye,vec3(.219,.162,.121),aa);
        float occupant=max(head,max(neck,shoulders))*(1.-.48*smoothstep(.72,1.89,dot(driver,eye)));
        return max(seats*.56,occupant*.89)*(1.-smoothstep(24.,48.,range));
      }
      float highlight(vec4 fixture, vec3 r) {
        vec3 dir=fixture.xyz*inversesqrt(max(dot(fixture.xyz,fixture.xyz),.001));
        float alignment=sat(dot(dir,r));
        return fixture.w*(.19*pow(alignment,51.)+1.7*pow(alignment,318.));
      }
      void main(){
        if(vState.w<.999){
          float mask=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
          if(mask>=vState.w) discard;
        }
        vec3 n=normalize(vNormal);
        vec3 eye=normalize(vEye);
        vec3 p=vBody;
        int part=int(vFinish.w+.5);
        float lamp=vState.x, brake=max(0.,vState.y);
        bool parked=vState.y<0.;
        float sheen=part==${surface.cluster}?.42:vDetail.z;
        vec2 st=vDetail.xy;
        vec3 base=vFinish.rgb;
        float range=length(vEye);
        float rib=0.;
        if(part==${surface.corrugated}){
          rib=ribs(p.y*17.);
          n=normalize(n+vec3(0.,.13*rib,0.));
        }
        vec3 r=reflect(-eye,n);
        float edge=1.-sat(dot(n,eye));
        float fresnel=sq(sq(edge));
        float flux=max(max(vFixture.r,vFixture.g),vFixture.b);
        vec3 warm=mix(vec3(1.,.69,.414),vFixture/max(flux,.0001),.86*smoothstep(.008,.23,flux));
        vec3 cold=vec3(.54,.78,1.);
        float upper=sat(.49+.51*n.y);
        float ground=smoothstep(.01,.71,p.y);
        float ao=mix(.17,1.,ground)*(.68+.32*upper);
        float chase=smoothstep(.29,.93,eye.z)*(1.-smoothstep(7.,39.,range));
        float headlight=chase*sat(.11+.89*n.z)*(.20+.80*ridge(p.y-.61,1.55));
        // A pair of soft overhead fixtures and a cooler horizon. Peaks follow
        // the view ray. The caller's sampled road light controls their energy.
        vec3 fixture=normalize(vec3(3.8,6.35,-5.3+7.1*lamp)-p);
        vec3 other=normalize(vec3(-4.35,6.35,7.6-9.7*lamp)-p);
        float hot=sat(max(dot(r,fixture),dot(r,other)));
        float overhead=sat(.28+.72*max(dot(n,fixture),dot(n,other)));
        vec3 ambient=vec3(.013,.021,.037)+vec3(.047,.067,.105)*upper;
        vec3 lit=ambient+warm*(.41*lamp*overhead)+vec3(.74,.80,.83)*headlight*.36+min(vBounce,vec3(.40));
        float horizon=ridge(r.y-.055,.137);
        float rail=ridge(r.y+.095,.028);
        float sky=smoothstep(-.04,.52,r.y);
        float strip=ridge(r.y-.32-.17*abs(r.z),.073)*abs(r.x);
        vec3 env=cold*(.007+.033*sky+.024*horizon+.036*strip+.029*rail);
        float proxy=1.-smoothstep(.04,.35,flux);
        float glint=highlight(vSourceA,r)+highlight(vSourceB,r);
        env+=warm*(glint+lamp*(.068*strip+.087*horizon+proxy*(.21*pow(hot,52.)+1.71*pow(hot,390.))));
        env+=cold*(.045+.104*lamp)*pow(sat(dot(r,normalize(vec3(-.68,.42,-.48)))),35.);
        vec3 gloss=env*sheen*(.48+2.25*fresnel);
        if(part==${surface.metal}) gloss*=1.33;

        if(part==${surface.print}||part==${surface.plate}||part==${surface.wheel}||part==${surface.lampPrint}) {
          base=texture2D(stamps,st).rgb;
          if(part==${surface.wheel}) {
            // The wheel row straddles the middle of the atlas at y = 512.
            vec2 q=vec2(fract(st.x*4.)-.5,st.y*4.-2.);
            float radius=length(q);
            float blur=smoothstep(2.4,15.,abs(vState.z));
            float spun=.211+.24*ridge(radius-.441,.046)+.14*ridge(radius-.158,.05)
              +.17*ridge(radius,.095)-.072*ridge(radius-.371,.072);
            base=mix(base,vec3(spun),blur*.87);
            lit+=cold*.26;
          }
          if(part==${surface.plate}) lit+=vec3(.36,.39,.33)+headlight*.4;
        }
        if(part==${surface.checker}) {
          vec2 grid=vec2(p.z*16.8,(p.y-.737)*22.);
          float cover=(1.-smoothstep(.039,.047,abs(p.y-.782)))*(1.-smoothstep(1.905,1.92,abs(p.z)));
          float check=mod(floor(grid.x)+floor(grid.y),2.);
          check=mix(check,.5,smoothstep(.39,1.01,length(fwidth(grid))));
          base=mix(base,mix(vec3(.009,.023,.042),vec3(.89,.83,.63),check),cover);
        }
        if(part==${surface.corrugated}) {
          base*=.89+rib*.24;
          gloss+=cold*max(rib,0.)*(.033+.08*lamp);
        }
        vec3 col=(base*lit+gloss)*ao;
        if(part==${surface.glass}) {
          float inside=parked?0.:cabin(p,eye,vFinish.rgb,range);
          float shade=(1.-.78*inside)*(.30+.70*ridge(st.y-.48,.61));
          float defrost=ribs(st.y*13.)*.0045*smoothstep(.48,.83,n.z);
          col=vec3(.012,.02,.031)*shade+defrost+gloss*(.41+.84*edge);
          col+=warm*lamp*ridge(r.y-.16,.09)*.041;
        }
        if(!parked&&part==${surface.cluster}) {
          float core=exp2(-3.3*dot(st,st));
          vec3 red=vec3(2.75,.016,.005)+brake*vec3(5.34,.14,.036);
          vec3 amber=vec3(5.6,.88,.034);
          col+=mix(red,amber,vState.z)*(core*vDetail.z);
        }
        if(part==${surface.lantern}||part==${surface.lampPrint}) col=base*vec3(1.06,1.04,.91);
        if((part>=${surface.tail}&&part<=${surface.marker})||part==${surface.turn}) {
          // Moulded optical ribs, a darker border and a bright filament.
          vec2 q=abs(st*2.-1.);
          float bevel=1.-smoothstep(.72,1.,max(q.x,q.y));
          float filament=ridge(q.y,.58)*ridge(q.x,1.09);
          float prism=ribs(st.x*13.)*.23+ribs(st.y*6.)*.23;
          float reflectance=(.58+.36*bevel+filament*.72+prism)*(.51+.49*sat(dot(eye,n)));
          if(part==${surface.beam}) col=base*(1.34+1.98*bevel+6.91*filament)*reflectance;
          if(part==${surface.amber}||part==${surface.turn}) {
            col=base*(.18+.14*filament)*reflectance;
            if(part==${surface.turn}) {
              vec3 amber=vec3(3.46,.432,.008)+vec3(3.2,.65,.04)*filament;
              col+=amber*(vState.z*reflectance);
            }
          }
          if(part==${surface.marker}) col=base*(.42+brake*.48)*reflectance;
          if(part==${surface.tail}||part==${surface.stop}){
            float a=part==${surface.tail}?2.31:.057;
            col=(base*(a+brake*5.34)+vec3(.04,.075,.022)*(filament*min(a,1.)+brake*1.31))*reflectance;
          }
          if(parked)col=base*(.114+.21*lamp+.12*bevel)*reflectance;
          col+=gloss*.62;
        }
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }
    `,
  });
  material.onBeforeRender=renderer=>{ renderer.getCurrentViewport(viewport); };
  return material;
}

// A soft rounded footprint plus four denser lobes directly below the tyre patches.
// The geometry is shallow and follows the supplied road frame, including banking.
export function contactMaterial() {
  return new THREE.ShaderMaterial({
    name:'Lowbeam • tyre contact',
    transparent:true, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-1, polygonOffsetUnits:-1,
    vertexShader: /* glsl */ `
      attribute vec4 footprint;
      varying vec2 local;
      varying vec4 shape;
      varying float fade;
      void main() {
        shape=footprint;
        local=position.xz*(footprint.xy+.48)*2.;
        vec4 p=modelViewMatrix*instanceMatrix*vec4(local.x,.018,local.y,1.);
        fade=1.-smoothstep(43.,105.,-p.z);
        gl_Position=projectionMatrix*p;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 local;
      varying vec4 shape;
      varying float fade;
      void main(){
        vec2 d=abs(local)-shape.xy+vec2(.255,.38);
        float dist=length(max(d,0.))+min(max(d.x,d.y),0.)-.22;
        float floorShade=1.-smoothstep(-.24,.41,dist);
        vec2 wheel=vec2(abs(local.x)-shape.x+.10,min(abs(local.y-shape.z),abs(local.y-shape.w)));
        float tyre=1.-smoothstep(.095,.32,length(wheel*vec2(1.25,.88)));
        gl_FragColor=vec4(.001,.0016,.0024,(.74*floorShade+.23*tyre)*fade);
        #include <colorspace_fragment>
      }
    `,
  });
}
