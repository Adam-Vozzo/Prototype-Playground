import * as T from 'three'
import { output } from '../../harbour/surfaces.ts'
import { nightDensity, nightGLSL, seaLevel } from '../view.ts'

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
const chop=/* glsl */`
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
      void main(){
        float sea=${seaLevel}.;
        vec2 ray=source.xz-cameraPosition.xz;
        float d=max(1.,length(ray));
        float h=max(1.,cameraPosition.y-sea);
        float mirror=h/(h+max(1.,source.y-sea));
        float t=mirror+position.y*(position.y<0.?.84*mirror:.92*(1.-mirror));
        vec2 normal=vec2(ray.y,-ray.x)/d;
        float width=min(10.,.46*source.w+.013*d);
        vec2 hit=cameraPosition.xz+t*ray+position.x*normal*width;
        point=vec3(hit.x,sea,hit.y);
        flux=lamp.rgb*pulse()*transmission(d)*.168;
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
      varying vec3 point;
      void main(){
        point=position;
        point.xz+=cameraPosition.xz;
        gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
      }`,
    fragmentShader:/* glsl */`
      ${chop}
      ${nightGLSL}
      void main(){
        vec3 w=ripples();
        vec3 v=normalize(cameraPosition-point);
        vec3 n=normalize(vec3(.24*w.x+.18*w.y,1.,.27*w.z+.22*w.x));
        vec3 ray=reflect(-v,n);
        float facing=1.-clamp(dot(n,v),0.,1.);
        vec3 sky=vec3(.012,.021,.036)+vec3(.017,.009,.003)*max(0.,ray.x-.1);
        vec3 col=mix(vec3(.0008,.0021,.0038),sky*.7,pow(facing,4.));
        float moon=pow(max(0.,dot(ray,normalize(vec3(-.43,.27,-1.)))),166.);
        col+=vec3(.11,.145,.19)*moon*(.59+w.x);
        gl_FragColor=vec4(freewayFog(col,point),1.);
        ${output}
      }`,
  }))
  water.name='Bay at low tide'
  water.frustumCulled=false
  water.renderOrder=96
  return {
    glow,streak,water,
    viewport(renderer: T.WebGLRenderer) { uniforms.height.value=renderer.getCurrentViewport(viewport).w },
    update(seconds: number,wet: number) { uniforms.clock.value=seconds; uniforms.wet.value=wet },
    dispose(){water.geometry.dispose();water.material.dispose();glow.dispose();streak.dispose()},
  }
}
