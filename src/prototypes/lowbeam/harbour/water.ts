import * as T from 'three'
import { output, random, SEA, type Environment, type RGB, type V } from './surfaces'

export const sodium: RGB = [1,.46,.13], arc: RGB = [.69,.88,1], red: RGB = [1,.032,.012]

// One point draw for all the port's optical glows. Each point has a real
// position so a tank or a building can occult a light behind it.
class Sources {
  private pos: number[] = []
  private tint: number[] = []
  private sizes: number[] = []
  put([x,y,z]: V, c: RGB, strength: number, radius: number, pulse = 0) {
    this.pos.push(x,y,z)
    this.tint.push(c[0]*strength, c[1]*strength, c[2]*strength)
    this.sizes.push(radius,pulse)
  }
  buffer() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.pos,3))
    g.setAttribute('tint', new T.Float32BufferAttribute(this.tint,3))
    g.setAttribute('size', new T.Float32BufferAttribute(this.sizes,2))
    return g
  }
}

export function lamps() {
  const air = new Sources(), water = new Sources()
  function lamp(p: V, c: RGB, strength: number, radius: number, reflected = false, phase = 0) {
    air.put(p,c,strength,radius,phase)
    if (reflected) water.put(p,c,strength,radius,phase)
  }
  function beacon(x: number, y: number, z: number, phase = 1) {
    lamp([x,y,z], red, 6.2, 4.9, false, phase)
  }
  function flare(at: V) {
    air.put(at, [1,.28,.035],9,-18)
    water.put(at,sodium,10,24)
  }
  return { lamp, beacon, flare, air, water }
}
export type Lamps = ReturnType<typeof lamps>

const additive = {
  blending: T.AdditiveBlending,
  transparent: true,
  depthTest: true,
  depthWrite: false,
}

export function glows(env: Environment, lights: Lamps) {
  const viewport = new T.Vector4()
  const height = { value: 900 }
  const material = new T.ShaderMaterial({
    ...additive,
    uniforms: { ...env, height },
    vertexShader: `
      uniform float clock, density, height;
      attribute vec3 tint;
      attribute vec2 size;
      varying vec3 flux;
      varying float spot, fire;
      void main(){
        vec4 v = viewMatrix * vec4(position,1.);
        gl_Position = projectionMatrix * v;
        float d = length(v.xyz);
        float through = exp(-density*density*d*d) * (1. - smoothstep(680.,820.,d));
        float flash = size.y == 0. ? 1. : mix(.075,1.,smoothstep(-.12,.85,sin(clock*3.2+size.y)));
        flux = tint * through * flash;
        fire = step(size.x,0.);
        float diameter = height * projectionMatrix[1][1]*abs(size.x) / max(1.,-v.z);
        gl_PointSize = clamp(diameter,7.,160.);
        spot = min(gl_PointSize*.108,2.1);
      }`,
    fragmentShader: `
      varying vec3 flux;
      uniform float clock;
      varying float spot, fire;
      void main(){
        vec2 p = 2.*gl_PointCoord-1.;
        float r = dot(p,p);
        float core = exp(-r*(92.*spot*spot));
        float halo = .052 * exp(-r*6.) + .16*exp(-r*52.);
        if(fire>.5){
          float h = .28-p.y;
          float sway = sin(12.*h-7.*clock)+.44*sin(22.*h-11.*clock);
          float dx = p.x-h*(.19+.11*sway);
          float flame = max(0.,h*(.65+.09*sin(8.*clock)-h));
          core = smoothstep(.0,.035,flame-.81*abs(dx)) * (1.2+.72*sin(h+clock*12.));
          halo = (.16*exp(-r*4.)+.28*exp(-r*20.))*(1.+.1*sin(7.*clock));
        }
        gl_FragColor = vec4(flux*(core+halo),1.);
        ${output}
      }`,
  })
  const points = new T.Points(lights.air.buffer(),material)
  points.name = 'Port lights'
  points.frustumCulled = false
  points.onBeforeRender = renderer => { height.value = renderer.getCurrentViewport(viewport).w }
  return points
}

// A mirror ray from each selected light intersects the sea in a different
// place for every eye position. Distort that footprint with the same moving
// wave field as the surface. There is no second camera or scene render.
export function waterline(env: Environment, lights: Lamps) {
  const rand = random(2345)
  const texels = new Uint8Array(256*256)
  for (let i = 0; i < texels.length; i++) texels[i] = rand()*255
  const texture = new T.DataTexture(texels,256,256,T.RedFormat)
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.magFilter = T.LinearFilter
  texture.minFilter = T.LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.needsUpdate = true
  const uniforms = { ...env, ripples: { value: texture } }
  const wave = `
    uniform sampler2D ripples;
    uniform float clock, density;
    uniform vec3 mist;
    varying vec3 world;
    vec2 chop(){
      vec2 p = world.xz;
      float a = texture2D(ripples,p*vec2(.006,.023)+clock*vec2(.0023,.006)).r;
      float b = texture2D(ripples,p.yx*vec2(.027,.009)+clock*vec2(.004,-.0039)).r;
      float c = texture2D(ripples,p*vec2(.0021,.0049)-clock*.0028).r;
      return vec2((a+b)*.5,c)-.5;
    }
  `
  const surface = new T.Mesh(
    new T.PlaneGeometry(4960,4600).rotateX(-Math.PI/2).translate(960,SEA,-200),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: `
        varying vec3 world;
        void main(){
          world = position;
          gl_Position = projectionMatrix * viewMatrix * vec4(world,1.);
        }`,
      fragmentShader: wave+`
        void main(){
          float d = length(cameraPosition-world);
          vec2 w = chop();
          float facing = clamp(1.-(cameraPosition.y-world.y)/d+dot(w,vec2(.19,.11)),0.,1.);
          vec3 col = mix(vec3(.0006,.0013,.0025),mist*.72,pow(facing,4.));
          col += .012*max(0.,w.x+.45*w.y);
          gl_FragColor = vec4(mix(mist,col,exp(-density*density*d*d)),1.);
          ${output}
        }`,
    }),
  )
  surface.name = 'Strait'
  const g = lights.water.buffer()
  const plane = new T.InstancedBufferGeometry()
  plane.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0, 1,-1,0, 1,1,0, -1,1,0],3))
  plane.setIndex([0,1,2,0,2,3])
  for (const key of ['position','tint','size']) {
    const attr = g.getAttribute(key)
    plane.setAttribute(key === 'position' ? 'source' : key,new T.InstancedBufferAttribute(attr.array,attr.itemSize))
  }
  plane.instanceCount = g.getAttribute('position').count
  g.dispose()
  const reflections = new T.Mesh(plane, new T.ShaderMaterial({
    ...additive, uniforms,
    side: T.DoubleSide, forceSinglePass: true,
    vertexShader: `
      attribute vec3 source, tint;
      attribute vec2 size;
      varying vec3 world, flux;
      varying vec3 offset;
      uniform float density;
      void main(){
        float sea = ${SEA}.0;
        vec2 ray = source.xz-cameraPosition.xz;
        float d = max(1.,length(ray));
        if (d>820.) { gl_Position=vec4(2.,2.,2.,1.); return; }
        float h = max(1.,cameraPosition.y-sea);
        float t = h/(h+max(1.,source.y-sea));
        vec2 axis = ray/d;
        float spread = min(6.5,size.x*.39+.012*d);
        float a = t + position.y * (position.y < 0. ? .78*t : .9*(1.-t));
        vec2 point = cameraPosition.xz + ray*a + vec2(axis.y,-axis.x)*spread*position.x;
        world = vec3(point.x,sea+.045,point.y);
        gl_Position = projectionMatrix * viewMatrix * vec4(world,1.);
        flux = tint * exp(-density*density*d*d) * .135;
        // A low work lamp reflects near the quay, a high one near the eye.
        // Carry the true hit along the ray even on an asymmetric footprint.
        offset = vec3(position.x,a-t,t);
      }`,
    fragmentShader: wave+`
      varying vec3 flux;
      varying vec3 offset;
      void main(){
        vec2 w = chop();
        float u = offset.x + w.x*1.42 + .76*w.y;
        float v = offset.y/max(.006,offset.y<0. ? .78*offset.z : .9*(1.-offset.z));
        float light = exp(-10.*u*u-3.*v*v);
        light *= (1.-smoothstep(.68,1.,abs(offset.x))) * max(0.,.3+w.x*4.+w.y);
        gl_FragColor = vec4(flux*light,1.);
        ${output}
      }`,
  }))
  reflections.name = 'Reflected harbour lights'
  reflections.frustumCulled = false
  return { surface, reflections, texture }
}
