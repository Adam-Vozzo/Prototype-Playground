import { CanvasTexture, InstancedMesh, RepeatWrapping, SRGBColorSpace, Vector2, Vector3 } from 'three'
import type { Group, Material, MeshStandardMaterial } from 'three'
import { bevelTint } from './brakes'
import { tau } from './loft'

// Keep the studs, drill holes and valve stems on a locked rear wheel.
// These triangles form the tail of the same two index buffers. At normal
// speed drawRange removes them from both axles before vertex shading.
export function detailLimit(finish:Material) {
  const compile=finish.onBeforeCompile,key=finish.customProgramCacheKey()
  const limit={value:0}
  finish.customProgramCacheKey=()=>key+' / rolling hardware'
  finish.onBeforeCompile=(shader,renderer)=>{
    compile.call(finish,shader,renderer)
    shader.uniforms.frontDetailLimit=limit
    shader.vertexShader='uniform int frontDetailLimit;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',`
      #include <begin_vertex>
      #ifdef USE_INSTANCING
        if(gl_InstanceID>=2 && gl_VertexID>=frontDetailLimit)transformed=vec3(0.);
      #endif
    `)
  }
  return limit
}

function inkSweep(speed:number) {
  return Math.min(2,speed<9?speed/9:1+(speed-9)/33)
}

// Integrate the tyre lettering only along the direction of travel. A pair of
// small angular averages preserves bead rings and coloured compound stripes
// that disappear under ordinary isotropic texture filtering.
function sidewallMotion(tyre:MeshStandardMaterial,compact:boolean) {
  const original=tyre.map!
  const strip=document.createElement('canvas')
  strip.width=128
  strip.height=256
  const g=strip.getContext('2d',{willReadFrequently:true})!
  g.imageSmoothingQuality='high'
  const texture=new CanvasTexture(strip)
  texture.wrapS=RepeatWrapping
  texture.colorSpace=SRGBColorSpace
  const amount={value:new Vector2()}
  const up={value:new Vector3(0,1,0)}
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
    shader.uniforms.treadPitch={value:compact?29.13:24.39}
    shader.uniforms.axleInk=amount
    shader.uniforms.roadUp=up
    shader.uniforms.wheelRadius={value:compact?.294:.325}
    shader.vertexShader=`
      uniform vec2 axleInk;
      uniform vec3 roadUp;
      uniform float wheelRadius;
      varying float sweepAmount;
      varying vec2 casing;
    `+shader.vertexShader.replace('#include <uv_vertex>',`
      #include <uv_vertex>
      sweepAmount=gl_InstanceID<2?axleInk.y:axleInk.x;
      // The spindle points outboard even at full lock. Select the matching
      // half of both the mould and the pigment without mirroring the words.
      float stampOffset=.5*step(0.,instanceMatrix[0].x);
      vMapUv.x+=stampOffset;
      #ifdef USE_BUMPMAP
        vBumpMapUv.x+=stampOffset;
      #endif
    `).replace('#include <beginnormal_vertex>',`
      #include <beginnormal_vertex>
      // Resolve the ground in the rotating tyre frame. Compression comes
      // from the actual hub travel, so a loaded wheel has a longer patch.
      vec3 upLocal=roadUp*mat3(instanceMatrix);
      vec3 hub=instanceMatrix[3].xyz;
      // The axle rises relative to the body under compression.
      float load=clamp(.33+10.7*(hub.y-wheelRadius),0.,1.);
      float height=dot(roadUp,hub)+dot(upLocal,position);
      float tread=smoothstep(.76,.986,uv.y);
      float side=smoothstep(.24,.67,uv.y)*(1.-tread);
      float spread=(.0026+.0042*load)*side*(1.-smoothstep(.018,.134,height));
      // A hard clamp makes a polygon corner snap into contact each time
      // the wheel turns. Ease the heel into the shoulder with zero slope
      // at the edge of the flat, fully loaded part of the tread.
      float h=max(0.,height);
      float heel=max(0.,h-(.0025+.0018*load));
      float rise=heel*heel/(heel+.0023+.0026*load);
      float squash=(h-rise)*tread*(1.-smoothstep(.007,.119,h));
      // Offset the sidewall laterally, then cancel that offset's small
      // vertical component at negative camber. The patch remains at y=0.
      float dx=sign(position.x)*spread;
      vec3 settle=vec3(dx,-upLocal.yz*(squash+upLocal.x*dx)/dot(upLocal.yz,upLocal.yz));
      float onPatch=tread*(1.-smoothstep(0.,.006,rise));
      objectNormal=normalize(mix(objectNormal,sign(dot(objectNormal,upLocal))*upLocal,.96*onPatch));
      casing=vec2(position.x,height-wheelRadius);
    `).replace('#include <begin_vertex>',`
      #include <begin_vertex>
      transformed+=settle;
    `)
    shader.fragmentShader=`
      uniform sampler2D rollingInk;
      uniform float treadPitch;
      varying float sweepAmount;
      varying vec2 casing;
    `+shader.fragmentShader.replace('#include <map_fragment>',`
      float sweep=clamp(sweepAmount,0.,1.);
      if(sweepAmount>0.) {
        vec2 p=vec2(vMapUv.x,clamp(vMapUv.y,.006,.994)*.5);
        vec4 narrow=texture2D(rollingInk,p+vec2(0.,.5));
        if(sweepAmount<1.)diffuseColor*=mix(texture2D(map,vMapUv),narrow,sweep);
        else diffuseColor*=mix(narrow,texture2D(rollingInk,p),sweepAmount-1.);
      } else diffuseColor*=texture2D(map,vMapUv);
      // Read the height of the embossed type before the vertex colour
      // darkens the rubber. The coloured race compounds have their own ink.
      float raised=(1.-step(1.1,diffuse.r))*smoothstep(.244,.538,diffuseColor.r)*(1.-sweep);
    `).replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      // The raised shoulder wraps over the last lettered band. The long
      // water channels keep their shape at speed, the crosscuts blur with
      // each axle. Both fade when their footprint gets too small.
      float x=abs(casing.x)*treadPitch;
      float crown=smoothstep(.726,.958,vMapUv.y);
      float rubberWidth=clamp(fwidth(x),.014,1.);
      float seam=abs(fract(x)-.5);
      float groove=1.-smoothstep(.076-rubberWidth,.076+rubberWidth,seam);
      groove*=1.-smoothstep(.23,.71,rubberWidth);
      // Distance from the shared seam increases toward the nose at the
      // crown on both sides. The centre of each V leads its shoulders.
      float angle=abs(vMapUv.x-.5)*64.+x*(.47+.105*x);
      float arc=clamp(fwidth(angle),.02,1.);
      float sipe=1.-smoothstep(.046-arc,.046+arc,abs(fract(angle)-.5));
      sipe*=(1.-sweep)*(1.-smoothstep(.23,.61,arc))*smoothstep(.32,1.49,x);
      float block=max(groove,sipe)*crown;
      float below=1.-smoothstep(-.317,-.207,casing.y);
      float arch=smoothstep(.159,.306,casing.y);
      float wetBand=smoothstep(.577,.743,vMapUv.y)*(1.-smoothstep(.778,.937,vMapUv.y));
      float damp=max(0.,.718-roughness);
      diffuseColor.rgb*=(1.+.34*crown-1.127*block)*(1.-.43*below-.32*arch);
      diffuseColor.rgb*=(1.+.62*raised)*(1.-damp*(.47+.41*wetBand));
      roughnessFactor+=.285*block+.061*below+.062*arch-.048*crown-.081*raised;
      roughnessFactor-=damp*(.97*wetBand+.29*crown);
    `).replace('#include <normal_fragment_maps>',`
      if(sweep<1.) {
        vec3 smoothTyre=normal;
        #include <normal_fragment_maps>
        normal=normalize(mix(normal,smoothTyre,sweep));
      }
    `)
  }
  return {
    set(speed:number,rearSpeed:number,pitch:number,roll:number) {
      const cp=Math.cos(pitch)
      up.value.set(cp*Math.sin(roll),cp*Math.cos(roll),-Math.sin(pitch))
      amount.value.set(inkSweep(speed),inkSweep(rearSpeed))
      if(speed>0&&version!==original.version)rebuild()
    },
    dispose(){texture.dispose()},
  }
}

// The extra UVs on a spoke describe its angular sector and negative radius.
// With the shutter open those same triangles can cover one full pitch. The
// integral of the spoke outline over the exposure gives its opacity, leaving
// the stationary caliper and incandescent disc visible behind the alloy.
export function wheelShutter(root:Group,alloy:MeshStandardMaterial,tyre:MeshStandardMaterial,blades:5|6|14) {
  const ink=sidewallMotion(tyre,blades===14)
  const mesh=root.children.find(o=>o instanceof InstancedMesh&&o.material===alloy) as InstancedMesh
  // The time-trial ghost borrows the original spoke geometry even if its
  // first visible frame samples the transparent long-exposure material.
  mesh.userData.ghostSolid=true
  const swept=alloy.clone(),span={value:new Vector2()}
  alloy.customProgramCacheKey=()=> 'lowbeam-turned-alloy'
  alloy.onBeforeCompile=bevelTint
  swept.color=alloy.color
  swept.transparent=true
  swept.forceSinglePass=true
  swept.customProgramCacheKey=()=> 'lowbeam-swept-alloy-v2-'+blades
  swept.onBeforeCompile=shader=>{
    bevelTint(shader)
    shader.uniforms.axleSpan=span
    shader.vertexShader=`
      uniform vec2 axleSpan;
      varying vec3 vSweep;
    `+shader.vertexShader.replace('#include <beginnormal_vertex>',`
      #include <beginnormal_vertex>
      float span=gl_InstanceID<2?axleSpan.y:axleSpan.x;
      vSweep=vec3(0.,0.,span);
      vec3 rolled=position;
      if(uv.y<0. && span>=.119) {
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
        vSweep.xy=vec2(uv.x*${blades}.,r);
      }
    `).replace('#include <begin_vertex>',`
      #include <begin_vertex>
      transformed=rolled;
    `)
    shader.fragmentShader=`
      varying vec3 vSweep;
      float area(float x,float w) {
        return floor(x)*w+min(fract(x),w);
      }
      float fraction(float x,float w,float span) {
        float end=x+.5*(span+w);
        return (area(end,w)-area(end-span,w))/span;
      }
    `+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      if(vSweep.z>=.119)roughnessFactor+=.062*vSweep.z;
    `).replace('#include <opaque_fragment>',`
      float edge=max(vSweep.z,min(1.,fwidth(vSweep.x)));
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
    set(speed:number,rearRolling=1,pitch=0,roll=0) {
      const rearSpeed=speed*rearRolling
      ink.set(speed,rearSpeed,pitch,roll)
      span.value.set(Math.min(1,speed*periods),Math.min(1,rearSpeed*periods))
      mesh.material=span.value.x<.119?alloy:swept
    },
    dispose(){swept.dispose();ink.dispose()},
  }
}
