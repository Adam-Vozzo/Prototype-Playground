import * as T from 'three'
import canopyUrl from '../../ridge/forest/canopy.webp?url'
import { output } from '../../harbour/surfaces.ts'
import { nightGLSL } from '../view.ts'

// Use the upper two rows of the pass's original tree study. At this range
// the crowns need a quarter as many texels and there are no near branches.
export async function canopy() {
  const image=new Image()
  image.src=canopyUrl
  await image.decode()
  const canvas=document.createElement('canvas')
  canvas.width=1024
  canvas.height=512
  const ctx=canvas.getContext('2d')!
  ctx.drawImage(image,0,0,2048,1024,0,0,1024,512)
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
      varying vec2 tile;
      varying float tip;
      void main(){
        vec2 v=cameraPosition.xz-tree.xz;
        float distance=length(v);
        vec2 side=vec2(v.y,-v.x)/max(.1,distance);
        float height=tree.w;
        float limb=canopy.z;
        tip=part.x;
        float width=tip>.5?canopy.x:height*(.019-.006*uv.y);
        float shift=position.x*width;
        p=tree.xyz;
        p.xz+=side*shift;
        p.y+=limb+position.y*(tip>.5?height-limb:limb);
        p.y-=(height+1.)*smoothstep(874.,1095.,distance);
        float gust=sin(clock*.88+tree.x*.029+tree.z*.037);
        p.x-=gust*uv.y*uv.y*tip*height*.011;
        float id=canopy.y;
        tile=(vec2(mod(id,4.),1.-floor(id*.25))+.012+uv*.976)*vec2(.25,.5);
        float edge=1.-smoothstep(.0,1.,uv.x);
        shade=mix(vec3(.008,.014,.016),vec3(.015,.019,.017),step(4.,id));
        shade*=canopy.w*(.42+.49*uv.y+.23*edge);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:/* glsl */`
      uniform sampler2D atlas;
      varying vec3 p,shade;
      varying vec2 tile;
      varying float tip;
      ${nightGLSL}
      void main(){
        vec3 col=vec3(.004,.005,.006);
        if(tip>.5) {
          vec2 a=dFdx(tile),b=dFdy(tile);
          float scale=min(1.,.013*inversesqrt(max(1.e-9,max(dot(a,a),dot(b,b)))));
          vec4 mask=textureGrad(atlas,tile,a*scale,b*scale);
          if(mask.a<.29) discard;
          float light=mask.r/max(.13,mask.a);
          col=shade*(.38+1.12*light);
        }
        gl_FragColor=vec4(freewayFog(col,p),1.);
        ${output}
      }`,
  })
  return {material,update(t:number){material.uniforms.clock.value=t},dispose(){material.dispose();atlas.dispose()}}
}
