import * as T from 'three'
import type { Skin } from '../../harbour/geometry.ts'
import { output, SEA } from '../../harbour/surfaces.ts'
import { nightGLSL } from '../view.ts'
import { anchorage } from './anchorage.ts'

export const deckY=SEA+11.5, equator=deckY+6.5, lampY=deckY+10.03
export const panelCount=22

// Keep the harbour's interleaved layout. On this hull the spare bay
// coordinates measure dome courses, panes and the door lamp on each deck.
export const plating:Skin={style:-3,cols:0,rows:0,u:0,v:0,gain:0}
export const pane:Skin={style:-4,cols:1,rows:1,u:0,v:0,gain:0}
export const apron:Skin={...plating,style:-5}
export const cabin=(door:number):Skin=>({...pane,style:-6,gain:door})
export const cover=(x:number,i:number):Skin=>({style:-2,cols:.5,rows:0,u:i*.5,v:0,gain:x})

// One opaque batch, borrowing the same pavement grain as the rest of
// the harbour. Lighting is evaluated in ship space, with +X forward.
export function carrierPaint(steel:T.ShaderMaterial) {
  return new T.ShaderMaterial({
    uniforms:{grain:steel.uniforms.grain},
    vertexShader:/* glsl */`
      attribute vec3 tint;
      attribute vec4 surface;
      varying vec3 p,viewRay,paint,world;
      varying vec4 panel;
      void main(){
        p=position;
        paint=tint;
        panel=surface;
        world=(modelMatrix*vec4(p,1.)).xyz;
        viewRay=(cameraPosition-world)*mat3(modelMatrix);
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:/* glsl */`
      uniform sampler2D grain;
      varying vec3 p,viewRay,paint,world;
      varying vec4 panel;
      ${nightGLSL}
      const vec3 moon=vec3(-.521,.241,-.819);
      const vec3 sky=vec3(.057,.089,.13);
      void main(){
        float d=length(viewRay);
        if(d>925.){
          float screen=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
          if(smoothstep(925.,1150.,d)>screen)discard;
        }
        vec3 v=normalize(viewRay), col=paint;
        if(abs(panel.z+2.)<.5){
          // The skirt is tangent at the equator. A common analytic normal
          // keeps the moon return continuous across every course and join.
          vec3 q=p-vec3(panel.w,${equator.toFixed(3)},0.);
          vec3 n=normalize(vec3(q.x,max(0.,q.y),q.z));
          vec3 ray=reflect(-v,n);
          float key=max(0.,dot(n,vec3(-.49,.78,-.39)));
          float grazing=pow(1.-clamp(dot(n,v),0.,1.),3.);
          float seam=abs(fract(panel.x+.5)-.5);
          float pixel=max(.001,fwidth(panel.x));
          float joint=1.-smoothstep(.002,.008+pixel,seam);
          vec2 uv=vec2(panel.x*(3./${panelCount}.),q.y*.012)+panel.w*vec2(.0179,.0331);
          vec2 plate=texture2D(grain,uv).rg;
          float skirt=smoothstep(-6.5,1.,q.y);
          float stain=(plate.x-.5)*(.26-.17*skirt)+.1*(plate.y-.5);
          float cladding=1.+stain-joint*.18*(1.-smoothstep(.02,.19,pixel));
          float shadow=1.-.29*exp(-q.z*q.z*.16)*smoothstep(7.,15.,q.y);
          col=paint*cladding*shadow*(.17+.47*n.y+.54*key)*(.5+.5*skirt);
          col+=sky*(.34*grazing+1.23*pow(max(0.,dot(ray,moon)),26.));
          vec3 lamp=vec3(q.x,p.y-${lampY.toFixed(3)},abs(p.z)-${anchorage.rail});
          col+=vec3(.34,.139,.034)*exp(-dot(lamp,lamp)*.076);
        }else if(abs(panel.z+3.)<.5){
          // Rain pulls oxide down from the rail. The salt line and the
          // wet belt follow the water, even where the bow flares out.
          float h=p.y-(${SEA.toFixed(1)});
          vec2 uv=vec2(panel.x,h);
          vec2 wear=texture2D(grain,uv*vec2(.042,.005)).rg;
          float runs=texture2D(grain,uv*vec2(.131,.006)).g;
          float splash=1.-smoothstep(.18,2.45,h);
          float oxide=smoothstep(.6,.93,runs+.16*wear.g)*smoothstep(1.,12.,h);
          float drain=panel.x+65.-12.*clamp(floor((panel.x+71.)/12.),0.,10.);
          float trail=1.-smoothstep(.16,1.1,abs(drain+wear.y-.5));
          trail*=(1.-panel.w)*smoothstep(4.,10.6,h)*(1.-smoothstep(10.8,11.3,h));
          vec3 n=normalize(cross(dFdx(p),dFdy(p)));
          float rim=pow(1.-clamp(dot(v,n),0.,1.),3.);
          col*=.58+.52*wear.x+.29*wear.y-.28*splash;
          col=mix(col,vec3(.077,.032,.017),.42*oxide+.52*trail*runs);
          col+=vec3(.014,.021,.024)*splash*runs+sky*rim*.13;
        }else if(abs(panel.z+4.)<.5){
          vec3 n=normalize(cross(dFdx(p),dFdy(p)));
          vec3 ray=reflect(-v,n);
          float rim=pow(1.-clamp(dot(v,n),0.,1.),3.);
          float glint=pow(max(0.,dot(ray,moon)),55.);
          col+=sky*(.09+smoothstep(-.24,.28,ray.y)*.26+rim*.69+glint);
          col+=panel.w*vec3(.92,.59,.28)*(.42+.58*panel.y);
        }else if(abs(panel.z+5.)<.5){
          // The cover skirts, deck mains and accommodation block screen
          // the apron from the sky. Keep the paint continuous up the bow.
          float dx=p.x-float(${anchorage.tanks[0]});
          const float pitch=float(${anchorage.tanks[1]-anchorage.tanks[0]});
          dx-=pitch*clamp(floor(dx/pitch+.5),0.,3.);
          float gap=length(vec2(dx,p.z))-15.;
          float house=max(abs(p.z)-11.72,max(p.x+69.,-94.-p.x));
          float passage=abs(abs(p.z)-15.56);
          float mains=1.-smoothstep(68.,74.,abs(p.x-3.));
          float stack=length(vec2((p.x+97.59)*1.39,p.z))-5.27;
          float occlusion=.28+.72*smoothstep(0.,3.1,min(gap,min(house,stack)));
          occlusion*=1.-.47*mains*exp(-passage*passage*1.84);
          float wash=texture2D(grain,p.xz*vec2(.045,.073)).g;
          col*=occlusion*(.46+.47*wash);
          vec2 pool=vec2(dx,abs(p.z)-16.);
          col+=vec3(.062,.027,.006)*exp(-dot(pool,pool)*.029)*occlusion;
        }else if(abs(panel.z+6.)<.5){
          // The next gallery shades each upper wall. A recessed door lamp
          // throws a short warm light onto the bulkhead below the lintel.
          float shade=smoothstep(.49,1.,panel.y);
          vec2 sheet=vec2(p.x+p.z,p.y);
          col*=.79+.19*texture2D(grain,sheet*vec2(.12,.011)).g-.51*shade;
          vec2 delta=vec2((p.x-panel.w)*.79,(panel.y-.76)*2.78);
          col+=vec3(.153,.081,.024)*exp(-dot(delta,delta));
        }else if(max(max(col.x,col.y),col.z)<.67){
          vec3 n=normalize(cross(dFdx(p),dFdy(p)));
          col*=.72+.29*n.y;
          if(d<260.){
            vec2 sheet=vec2(p.x+p.z,p.y);
            float grime=texture2D(grain,sheet*vec2(.067,.012)).g;
            col*=1.+(grime-.5)*.31*(1.-smoothstep(167.,260.,d));
          }
        }
        gl_FragColor=vec4(freewayFog(col,world),1.);
        ${output}
      }`,
  })
}
