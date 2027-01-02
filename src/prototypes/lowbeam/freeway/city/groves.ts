import * as T from 'three'
import canopyUrl from '../../ridge/forest/canopy.webp?url'
import { output } from '../../harbour/surfaces.ts'
import { nightGLSL } from '../view.ts'

// Reuse the pass's cedar and broadleaf studies plus its ground cover.
// The bough row is only needed for the pass's close, articulated trees.
export async function canopy() {
  const image=new Image()
  image.src=canopyUrl
  await image.decode()
  const canvas=document.createElement('canvas')
  canvas.width=1024
  canvas.height=768
  const ctx=canvas.getContext('2d')!
  ctx.drawImage(image,0,0,2048,1024,0,0,1024,512)
  ctx.drawImage(image,0,1536,2048,512,0,512,1024,256)
  return canvas
}

export function groves(canvas:HTMLCanvasElement) {
  const atlas=new T.CanvasTexture(canvas)
  atlas.premultiplyAlpha=true
  const material=new T.ShaderMaterial({
    uniforms:{atlas:{value:atlas},clock:{value:0}},
    vertexShader:/* glsl */`
      attribute vec4 part,tree,canopy;
      uniform float clock;
      varying vec3 p,shade;
      varying vec2 tile,detail,bark;
      void main(){
        vec2 v=cameraPosition.xz-tree.xz;
        float distance=length(v);
        vec2 side=vec2(v.y,-v.x)/max(.1,distance);
        float height=tree.w,limb=canopy.z,id=canopy.y;
        float seed=fract(tree.x*.371+tree.z*.583);
        float tip=part.x;
        bool grass=id>=8.;
        bool rush=id>=10.;
        float gust=sin(clock*.88+tree.x*.029+tree.z*.037);
        float t=uv.y;
        p=tree.xyz;
        bark=vec2(position.x,t*limb+seed);
        if(grass){
          // The strip normally used for a trunk becomes a second fan.
          // Both roots stay fixed while the tips lean with the sea wind.
          if(tip<.5) side=mat2(.61,.79,-.79,.61)*side;
          p.xz+=side*position.x*canopy.x*(.81+.19*tip);
          p.y+=t*height*(.84+.16*tip);
          p.x-=t*height*(rush?.24+gust*.094:.061+gust*.034);
        }else{
          float trunk=height*(.019-.005*t)+.017*canopy.x*step(3.5,id);
          float width=tip>.5?canopy.x:trunk;
          p.xz+=side*position.x*width;
          float y=limb+position.y*(tip>.5?height-limb:limb);
          p.y+=y;
          p.x-=(.018+.046*seed)*y+tip*t*height*.015*gust;
        }
        p.y-=(height+1.)*smoothstep(862.+seed*56.,1095.,distance);
        vec2 st=vec2(seed<.5?uv.x:1.-uv.x,t);
        tile=(vec2(mod(id,4.),2.-floor(id*.25))+.012+st*.976)*vec2(.25,1./3.);
        float rim=.5-.5*position.x*dot(side,vec2(.4,.91));
        shade=mix(vec3(.011,.023,.022),vec3(.021,.029,.022),step(4.,id));
        if(grass){
          shade=rush?mix(vec3(.029,.037,.021),vec3(.05,.045,.025),seed):vec3(.018,.032,.022);
          shade*=.73+.27*tip;
        }else if(id>=4.){
          float warm=.5+.5*sin(tree.x*.019+tree.z*.046);
          shade*=mix(vec3(.81,.95,1.05),vec3(1.21,1.07,.83),warm);
        }
        shade*=canopy.w*(.35+.62*t+.31*rim);
        detail=vec2(grass?1.:tip,id);
        if(detail.x<.5){
          shade=vec3(.014,.011,.009)*(.39+.41*t+.44*rim);
        }
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:/* glsl */`
      uniform sampler2D atlas;
      varying vec3 p,shade;
      varying vec2 tile,detail,bark;
      ${nightGLSL}
      void main(){
        vec3 col=shade;
        if(detail.x>.5) {
          vec2 a=dFdx(tile),b=dFdy(tile);
          float scale=min(1.,.012*inversesqrt(max(1.e-9,max(dot(a,a),dot(b,b)))));
          vec4 mask=textureGrad(atlas,tile,a*scale,b*scale);
          bool grass=detail.y>=8.;
          if(mask.a<(grass?.17:.295)) discard;
          vec3 channels=mask.rgb/max(.13,mask.a);
          col=shade*(.29+1.31*channels.r);
          col*=mix(vec3(.76,.94,1.18),vec3(1.22,1.08,.83),channels.b);
          // Green isolates the branches on the trees and the pale
          // silk of the silver grass on the marsh.
          if(grass) col+=vec3(.033,.038,.036)*channels.g*step(10.5,detail.y);
          else col=mix(col,vec3(.009,.008,.007),.84*channels.g);
        }else{
          float furrow=sin(16.*bark.x+.9*sin(3.*bark.y));
          col*=1.17-.56*bark.x*bark.x+.13*furrow;
        }
        gl_FragColor=vec4(freewayFog(col*.27,p),1.);
        ${output}
      }`,
  })
  return {material,update(t:number){material.uniforms.clock.value=t},dispose(){material.dispose();atlas.dispose()}}
}
