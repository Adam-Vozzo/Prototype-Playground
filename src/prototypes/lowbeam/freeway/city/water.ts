import * as T from 'three'
import { coastalLight, tideClocks } from '../../sky.ts'
import { output } from '../../harbour/surfaces.ts'
import { nightDensity, nightGLSL, seaLevel } from '../view.ts'
import { anchorage } from './anchorage.ts'
import { tideCrossings } from '../cuts/survey.ts'

const additive={
  transparent:true,blending:T.AdditiveBlending,depthWrite:false,
}
const flashes=/* glsl */`
  uniform float clock;
  attribute vec4 lamp,source;
  float pulse() {
    float flash=smoothstep(-.33,.81,sin(clock*2.54+lamp.w));
    return lamp.w==0.?1.:.21+.79*flash;
  }
  float transmission(float d) {
    return exp(-${nightDensity}*${nightDensity}*d*d)*(1.-smoothstep(852.,992.,d));
  }
`
// Share the dry footprint with the reflected lights. There is no hole
// in the middle of the channel where the road passes below the seabed.
const crossing=tideCrossings()
const mask=crossing.map(([a,b])=>
  'if(coffer(p,vec2('+a.x.toFixed(3)+','+a.z.toFixed(3)+'),vec2('+
  (b.x-a.x).toFixed(3)+','+(b.z-a.z).toFixed(3)+')))return true;').join('\n')
const chop=/* glsl */`
  bool coffer(vec2 p,vec2 a,vec2 u){
    vec2 v=p-a;
    v-=u*clamp(dot(u,v)/dot(u,u),0.,1.);
    return dot(v,v)<13.62*13.62;
  }
  bool islandTube(vec2 p){
    if(any(greaterThan(abs(p-vec2(1550.,200.)),vec2(495.,355.))))return false;
    ${mask}
    return false;
  }
  uniform float clock, wet;
  uniform sampler2D grain;
  varying vec3 point;
  vec3 ripples(){
    vec2 p=point.xz;
    vec2 a=texture2D(grain,p*vec2(.0019,.015)+clock*vec2(.00072,.0032)).rg;
    float b=texture2D(grain,p.yx*vec2(.012,.0037)+clock*vec2(-.0041,.00035)).b;
    float c=texture2D(grain,p*vec2(.0006,.008)-clock*.0016).g;
    return (vec3(.51*(a.x+b)-.51,a.y-.5,c-.5))*(.76+.32*wet);
  }
`

export function waterfront(grain: T.Texture) {
  const viewport=new T.Vector4()
  const uniforms={clock:{value:0},height:{value:720},wet:{value:.7},grain:{value:grain}}
  const glow=new T.ShaderMaterial({
    ...additive,uniforms,
    vertexShader:/* glsl */`
      ${flashes}
      uniform float height;
      varying vec3 flux;
      varying vec2 radial;
      varying float sharp, fire;
      void main() {
        vec4 view=viewMatrix*vec4(source.xyz,1.);
        float d=length(view.xyz);
        vec4 clip=projectionMatrix*view;
        float size=abs(source.w)*height*projectionMatrix[1][1]/max(1.,-view.z);
        float px=clamp(size,6.5,196.);
        sharp=min(1.9,px*.118);
        clip.xy+=position.xy*px*clip.w/height*vec2(projectionMatrix[0][0]/projectionMatrix[1][1],1.);
        gl_Position=clip;
        radial=position.xy;
        fire=step(source.w,0.);
        flux=lamp.rgb*pulse()*transmission(d);
      }`,
    fragmentShader:/* glsl */`
      uniform float clock;
      varying vec3 flux;
      varying vec2 radial;
      varying float sharp, fire;
      void main(){
        float r=dot(radial,radial);
        float light=exp(-91.*sharp*sharp*r)+.045*exp(-6.1*r)+.16*exp(-46.*r);
        if(fire>.5){
          float h=radial.y+.29;
          float x=radial.x-h*(.25+.13*sin(h*20.-clock*6.));
          float flame=h*(.69+.06*sin(clock*8.)-h)-abs(x)*.86;
          light=.1*exp(-4.*r)+.28*exp(-19.*r)+1.42*smoothstep(0.,.043,flame);
        }
        gl_FragColor=vec4(flux*light,1.);
        ${output}
      }`,
  })

  // Each eye intersects the ray to a virtual lamp below the sea. Wider
  // grazing-angle highlights break up in the same waves as the sky return.
  const streak=new T.ShaderMaterial({
    ...additive,uniforms,side:T.DoubleSide,forceSinglePass:true,
    vertexShader:/* glsl */`
      ${flashes}
      varying vec3 point,flux;
      varying vec3 offsets;
      // The far tank lamps and sidelights cannot shine through the carrier.
      // Test the eye against the rail in ship space, fading at grazing angles.
      // Keep the two centreline masts and the rest of the port independent.
      float railVisibility(vec2 ray,float distanceToLamp){
        const vec2 centre=vec2(${anchorage.x},${anchorage.z});
        const vec2 bow=vec2(${Math.cos(anchorage.yaw)},${Math.sin(anchorage.yaw)});
        vec2 p=source.xz-centre;
        float station=dot(p,bow);
        vec2 across=vec2(-bow.y,bow.x);
        float side=dot(p,across);
        if(station<float(${anchorage.aft})||station>float(${anchorage.bow})||
           abs(side)<${anchorage.rail}-.1||abs(side)>float(${anchorage.halfBeam})) return 1.;
        return smoothstep(0.,.08,-sign(side)*dot(ray,across)/distanceToLamp);
      }
      void main(){
        float sea=${seaLevel}.;
        vec2 ray=source.xz-cameraPosition.xz;
        float d=max(1.,length(ray));
        float visible=railVisibility(ray,d);
        if(source.w<0.){
          vec2 outside=vec2(cos(lamp.w),sin(lamp.w));
          visible=smoothstep(.08,.38,-dot(outside,ray)/d);
        }
        if(visible==0.){gl_Position=vec4(2.,0.,0.,1.);return;}
        float h=max(1.,cameraPosition.y-sea);
        float mirror=h/(h+max(1.,source.y-sea));
        float t=mirror+position.y*(position.y<0.?.84*mirror:.92*(1.-mirror));
        vec2 normal=vec2(ray.y,-ray.x)/d;
        float width=min(10.,.46*abs(source.w)+.013*d);
        vec2 hit=cameraPosition.xz+t*ray+position.x*normal*width;
        point=vec3(hit.x,sea,hit.y);
        flux=lamp.rgb*(source.w<0.?.62:pulse())*transmission(d)*.168*visible;
        offsets=vec3(position.x,t-mirror,mirror);
        // Pull the depth towards the eye along the same ray. The visible
        // footprint stays on the surface even in a shallow cockpit view.
        vec3 front=mix(point,cameraPosition,min(.02,.29/h));
        gl_Position=projectionMatrix*viewMatrix*vec4(front,1.);
        gl_Position.z-=3.e-7*gl_Position.w;
      }`,
    fragmentShader:/* glsl */`
      ${chop}
      varying vec3 flux,offsets;
      void main(){
        if(islandTube(point.xz))discard;
        vec3 w=ripples();
        float u=offsets.x+.98*w.x+.67*w.y+.39*w.z;
        float v=offsets.y/max(.005,offsets.y<0.?.84*offsets.z:.92*(1.-offsets.z));
        float k=exp(-13.*u*u-2.9*v*v)*(1.-smoothstep(.72,1.,abs(offsets.x)));
        k*=max(0.,.19+3.6*w.x+1.12*w.y+.31*w.z);
        gl_FragColor=vec4(flux*k,1.);
        ${output}
      }`,
  })
  // Clipping a single bay-wide triangle at the near plane can put its
  // depth in front of the reflected lamps. Use smaller cells around
  // each eye, keeping the ripples anchored to world coordinates.
  const sheet=new T.PlaneGeometry(12000,12000,32,32).rotateX(-Math.PI*.5).translate(0,seaLevel,0)
  const water=new T.Mesh(sheet,new T.ShaderMaterial({
    uniforms,
    vertexShader:/* glsl */`
      ${coastalLight}
      uniform float clock;
      uniform sampler2D grain;
      varying vec3 point;
      varying float lunar;
      void main(){
        // One bearing for the whole glitter path, even in the rear glass.
        lunar=1.-.78*cloudBank(grain,cameraPosition,moon,clock).x;
        point=position;
        point.xz+=cameraPosition.xz;
        gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
      }`,
    fragmentShader:/* glsl */`
      ${chop}
      ${nightGLSL}
      ${coastalLight}
      varying float lunar;
      void main(){
        if(islandTube(point.xz))discard;
        vec3 w=ripples();
        // A longer, oblique swell under the same short waves that break
        // the lamp reflections. The broad green channel marks smoother water.
        vec2 p=mat2(.82,-.57,.57,.82)*point.xz;
        vec3 swell=texture2D(grain,p*vec2(.00052,.0029)+clock*vec2(.00045,-.0021)).rgb-.5;
        float rough=.93+.83*swell.g;
        vec3 view=cameraPosition-point;
        vec3 v=view/max(.001,length(view));
        vec3 n=normalize(vec3(.21*w.x+.13*w.y+.1*swell.b,1.,
                              .19*w.z+.22*w.x+.13*swell.r)*vec3(rough,1.,rough));
        vec3 ray=reflect(-v,n);
        float facing=1.-clamp(dot(n,v),0.,1.);
        float rim=facing*facing;
        float h=max(0.,ray.y);
        vec3 sky=vec3(.004,.008,.018)+vec3(.011,.018,.031)*exp(-4.*h);
        sky+=districtLight(cameraPosition,ray,h)*.48;
        vec3 deep=vec3(.0007,.0019,.0035)*(.93+.42*swell.g);
        float crest=1.+w.x*.63+w.z*.28+swell.b*.52;
        vec3 col=mix(deep,sky*crest,.052+.61*rim*rim);

        // A broad sky return and a broken, much narrower mirror of the
        // disc. Short facets lean into the light across the long swell.
        vec3 delta=ray-moon;
        float side=ray.x*moon.z-ray.z*moon.x;
        float halo=exp(-23.*dot(delta,delta));
        float path=exp(-470.*side*side-74.*delta.y*delta.y)*max(0.,dot(ray,moon));
        float flash=max(0.,.67+w.x*1.95+w.y*.86+swell.r*1.08);
        col+=moonlight*lunar*(.024*halo*crest+.21*path*flash*flash);
        gl_FragColor=vec4(freewayFog(col,point),1.);
        ${output}
      }`,
  }))
  water.name='Bay at low tide'
  water.frustumCulled=false
  water.renderOrder=96
  water.onBeforeRender=(_renderer,scene)=>{tideClocks.set(scene,uniforms.clock)}
  return {
    glow,streak,water,
    viewport(renderer: T.WebGLRenderer) { uniforms.height.value=Math.max(1,renderer.getCurrentViewport(viewport).w) },
    update(seconds: number,wet: number) { uniforms.clock.value=seconds; uniforms.wet.value=wet },
    dispose(){water.geometry.dispose();water.material.dispose();glow.dispose();streak.dispose()},
  }
}
