import * as T from 'three'
import { BRUSHED, type Face, type V } from './model.ts'

// The baked floor samples are 29 mm apart. A hose or caster can sit
// between them. Project the low faces once, retaining the closest surface
// rather than adding darkness for every overlapping piece of a tool.
// The bottom strip holds the two steel counters and their pegboards.
const width=1536,height=2048,benchScale=160,slabScale=width/20
const topRow=1552,boardRow=1736

export function contactMap(faces:Face[]) {
  const pixels=new Uint8Array(width*height)
  // Traverse opposite edges of a quad together. This also catches the
  // bottom edge of a vertical sheet and the triangular caps of tubes.
  function stamp(a:V,b:V,c:V,d:V,reach:number,x0:number,y0:number,x1:number,y1:number) {
    if(Math.min(a[2],b[2],c[2],d[2])>reach || Math.max(a[2],b[2],c[2],d[2])<0)return
    const across=Math.max(1,Math.ceil(1.3*Math.max(Math.abs(a[0]-b[0]),Math.abs(a[1]-b[1]),
      Math.abs(d[0]-c[0]),Math.abs(d[1]-c[1]))))
    for(let i=0;i<=across;i++) {
      const u=i/across
      const x=a[0]+(b[0]-a[0])*u, y=a[1]+(b[1]-a[1])*u, h=a[2]+(b[2]-a[2])*u
      const dx=d[0]+(c[0]-d[0])*u-x, dy=d[1]+(c[1]-d[1])*u-y, dh=d[2]+(c[2]-d[2])*u-h
      const steps=Math.max(1,Math.ceil(1.3*Math.max(Math.abs(dx),Math.abs(dy))))
      for(let j=0;j<=steps;j++) {
        const t=j/steps, above=h+t*dh
        if(above>reach||above<-.003)continue
        const px=Math.floor(x+dx*t),py=Math.floor(y+dy*t)
        if(px<x0||px>=x1||py<y0||py>=y1)continue
        const k=py*width+px,weight=1-Math.max(0,above)/reach
        pixels[k]=Math.max(pixels[k],Math.round(255*weight*weight))
      }
    }
  }

  const slab=([x,y,z]:V):V=>[(10+x)*slabScale,(10+z)*slabScale,y]
  for(const {a,b,c,d,zone,finish} of faces){
    if(zone!=='shell'&&zone!=='detail'&&zone!=='crew')continue
    const bottom=Math.min(a[1],b[1],c[1],d[1])
    if(bottom<.18)stamp(slab(a),slab(b),slab(c),slab(d),.18,0,0,width,width)
    if(zone!=='detail'||bottom>2.34||Math.max(a[1],b[1],c[1],d[1])<.97)continue
    if(typeof finish!=='number'&&finish[1]>=BRUSHED)continue
    const west=a[0]<-8.8
    if(west?Math.abs(a[2]+2.93)>2.5:a[2]>-8.8||Math.abs(a[0]-1.37)>2.5)continue
    const base=west?width/2:0,level=west?.981:.978
    function project([x,y,z]:V,board=false):V {
      const u=base+width/4+(west?-z-2.93:x-1.37)*benchScale
      const depth=10+(west?x:z)
      if(!board)return [u,topRow+depth*benchScale,y-level]
      // The tools stand proud of the perforated sheet. Project down
      // from the actual under-shelf fitting, away from the hooks.
      const gap=depth-(west?.192:.2225)
      const drop=gap*Math.max(0,(west?2.263:2.011)-y)/(west?.332:.2715)
      return [u,boardRow+(y-.8-drop)*benchScale,gap]
    }
    if(bottom>=level-.003&&bottom<level+.144)
      stamp(project(a),project(b),project(c),project(d),.144,base,width,base+width/2,boardRow)
    if(typeof finish==='number'||finish[1]!==10)
      stamp(project(a,true),project(b,true),project(c,true),project(d,true),.174,base,boardRow,base+width/2,height)
  }
  const map=new T.DataTexture(pixels,width,height,T.RedFormat)
  map.name='Bay 06 · tool contact'
  map.generateMipmaps=true
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.needsUpdate=true
  return map
}

export const contactShader=/* glsl */`
uniform sampler2D occlusion;
float obscured(vec2 pixels){
  vec2 span=fwidth(pixels);
  float lod=clamp(.5*log2(max(1.,dot(span,span))),.0,4.);
  vec2 uv=pixels/vec2(textureSize(occlusion,0));
  float closeUp=textureLod(occlusion,uv,max(.54,lod)).r;
  float soft=textureLod(occlusion,uv,max(2.24,lod)).r;
  return .68*closeUp+.32*soft;
}
float benchShadow(vec3 p,bool board){
  bool west=p.x< -8.8;
  float u=west?${width*.75}.+(-p.z-2.93)*${benchScale}.:${width*.25}.+(p.x-1.37)*${benchScale}.;
  float v=board?${boardRow}.+(p.y-.8)*${benchScale}.:${topRow}.+(10.+(west?p.x:p.z))*${benchScale}.;
  return obscured(vec2(u,v));
}
float slabShadow(vec2 p){return obscured((p+10.)*${slabScale});}
`
