import { CanvasTexture, InstancedMesh, RepeatWrapping, SRGBColorSpace } from 'three'
import type { Group, MeshStandardMaterial } from 'three'
import { tau } from './loft'

// Integrate the tyre lettering only along the direction of travel. A pair of
// small angular averages preserves bead rings and coloured compound stripes
// that disappear under ordinary isotropic texture filtering.
function sidewallMotion(tyre:MeshStandardMaterial) {
  const original=tyre.map!
  const strip=document.createElement('canvas')
  strip.width=128
  strip.height=256
  const g=strip.getContext('2d',{willReadFrequently:true})!
  g.imageSmoothingQuality='high'
  const texture=new CanvasTexture(strip)
  texture.wrapS=RepeatWrapping
  texture.colorSpace=SRGBColorSpace
  const amount={value:0}
  let version=-1
  function rebuild() {
    g.drawImage(original.image as HTMLCanvasElement,0,0,128,128)
    const src=g.getImageData(0,0,128,128).data
    const out=g.createImageData(128,256),dst=out.data
    dst.fill(255)
    for(let row=0;row<256;row++){
      const k=row<128?4:23
      const base=(row&127)*512
      for(let c=0;c<3;c++){
        let sum=0
        for(let i=-k;i<=k;i++)sum+=src[base+4*(i&127)+c]**2
        for(let x=0;x<128;x++){
          dst[row*512+x*4+c]=Math.sqrt(sum/(2*k+1))
          sum+=src[base+((x+k+1)&127)*4+c]**2-src[base+((x-k)&127)*4+c]**2
        }
      }
    }
    g.putImageData(out,0,0)
    texture.needsUpdate=true
    version=original.version
  }
  tyre.customProgramCacheKey=()=> 'lowbeam-sidewall'
  tyre.onBeforeCompile=shader=>{
    shader.uniforms.rollingInk={value:texture}
    shader.uniforms.sweepAmount=amount
    shader.fragmentShader=`
      uniform sampler2D rollingInk;
      uniform float sweepAmount;
    `+shader.fragmentShader.replace('#include <map_fragment>',`
      float sweep=clamp(sweepAmount,0.,1.);
      if(sweepAmount>0.) {
        vec2 p=vec2(vMapUv.x,clamp(vMapUv.y,.006,.994)*.5);
        vec4 narrow=texture2D(rollingInk,p+vec2(0.,.5));
        if(sweepAmount<1.)diffuseColor*=mix(texture2D(map,vMapUv),narrow,sweep);
        else diffuseColor*=mix(narrow,texture2D(rollingInk,p),sweepAmount-1.);
      } else diffuseColor*=texture2D(map,vMapUv);
    `).replace('#include <normal_fragment_maps>',`
      if(sweep<1.) {
        vec3 smoothTyre=normal;
        #include <normal_fragment_maps>
        normal=normalize(mix(normal,smoothTyre,sweep));
      }
    `)
  }
  return {
    set(speed:number) {
      const t=Math.min(2,speed<9?speed/9:1+(speed-9)/33)
      amount.value=t
      if(t>0&&version!==original.version)rebuild()
    },
    dispose(){texture.dispose()},
  }
}

// The extra UVs on a spoke describe its angular sector and negative radius.
// With the shutter open those same triangles can cover one full pitch. The
// integral of the spoke outline over the exposure gives its opacity, leaving
// the stationary caliper and incandescent disc visible behind the alloy.
export function wheelShutter(root:Group,alloy:MeshStandardMaterial,tyre:MeshStandardMaterial,blades:5|6|14) {
  const ink=sidewallMotion(tyre)
  const mesh=root.children.find(o=>o instanceof InstancedMesh&&o.material===alloy) as InstancedMesh
  // The time-trial ghost borrows the original spoke geometry even if its
  // first visible frame samples the transparent long-exposure material.
  mesh.userData.ghostSolid=true
  const swept=alloy.clone(),span={value:0}
  swept.color=alloy.color
  swept.transparent=true
  swept.forceSinglePass=true
  swept.customProgramCacheKey=()=> 'lowbeam-swept-alloy-'+blades
  swept.onBeforeCompile=shader=>{
    shader.uniforms.spokeSpan=span
    shader.vertexShader=`
      varying vec2 vSweep;
    `+shader.vertexShader.replace('#include <beginnormal_vertex>',`
      #include <beginnormal_vertex>
      vSweep=vec2(0.);
      vec3 rolled=position;
      if(uv.y<0.) {
        float r=-uv.y;
        float a=uv.x*6.28318531;
        vec2 dir=vec2(cos(a),sin(a));
        ${blades===14?`
          float k=clamp((r-.097)/.076,0.,1.);
          float x=.097-.011*k*k;
          float slope=-.29*k;
        `:`
          float k=(r-.056)/.16;
          float x=.083+k*(.122-.105*k);
          float slope=.7625-1.3125*k;
        `}
        rolled=vec3(x,r*dir);
        objectNormal=vec3(-1.,slope*dir);
        vColor.rgb=vec3(.786);
        vSweep=vec2(uv.x*${blades}.,r);
      }
    `).replace('#include <begin_vertex>',`
      #include <begin_vertex>
      transformed=rolled;
    `)
    shader.fragmentShader=`
      varying vec2 vSweep;
      uniform float spokeSpan;
      float area(float x,float w) {
        return floor(x)*w+min(fract(x),w);
      }
      float fraction(float x,float w,float span) {
        float end=x+.5*(span+w);
        return (area(end,w)-area(end-span,w))/span;
      }
    `+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float edge=max(spokeSpan,min(1.,fwidth(vSweep.x)));
      if(vSweep.y>0.) {
        float r=vSweep.y;
        float scale=${blades}./(6.28318531*r);
        ${blades===14?`
          float k=clamp((r-.097)/.076,0.,1.);
          float cover=fraction(vSweep.x-.361*k,(.022+.007*k*k)*scale,edge);
        `:blades===6?`
          float outer=.021+.029*smoothstep(.101,.215,r);
          float inner=.027*smoothstep(.108,.218,r);
          float w=(outer-inner)*scale,c=.5*(outer+inner)*scale;
          float cover=fraction(vSweep.x-c,w,edge)+fraction(vSweep.x+c,w,edge);
        `:`
          float duty=(.038+.018*pow(abs((r-.137)/.091),1.8))*scale;
          float cover=fraction(vSweep.x,duty,edge);
        `}
        if(cover<.001)discard;
        float slant=abs(dot(normal,normalize(vViewPosition)));
        diffuseColor.a*=min(1.,cover*(1.63-.63*slant));
      }
      #include <opaque_fragment>
    `)
  }
  const periods=blades/(tau*(blades===14?.294:.325)*64)
  return {
    set(speed:number) {
      ink.set(speed)
      span.value=Math.min(1,speed*periods)
      swept.roughness=alloy.roughness+.062*span.value
      mesh.material=span.value<.119?alloy:swept
    },
    dispose(){swept.dispose();ink.dispose()},
  }
}
