import * as T from 'three';
import { nightGLSL } from '../view.ts';
import { box, bevel, round, stride, type Bundle } from './stock.ts';

const vertexShader = /* glsl */`
uniform float viewport, clock;
attribute vec4 foot, head, coat;
attribute vec3 rightA, rightB, upA, upB;
varying vec4 tint;
varying vec3 point;
varying vec4 panel;

void main(){
  float t=position.z;
  vec4 axis=mix(foot,head,t);
  vec3 u=mix(rightA,rightB,t), v=mix(upA,upB,t);
  vec3 offset=position.x*u+position.y*v;
  float gain=axis.w;
  if(coat.w==2.){
    // Give the filaments enough samples to survive the non-MSAA film
    // target. Conserve their energy when the projected width gets small.
    float r=length(u);
    float pixel=distance(cameraPosition,axis.xyz)*2./(viewport*projectionMatrix[1][1]);
    float scale=clamp(.65*pixel/max(.001,r),1.,5.);
    offset*=scale;
    gain*=pow(scale,-.69);
  }
  if(coat.w>3.5){
    // The two warning lights on a head breathe together at the harbour
    // beacon rate. Socket lights and control rooms remain steady.
    float phase=dot(foot.xz,vec2(.003,.004));
    gain*=.42+.58*smoothstep(-.33,.81,sin(2.54*clock+phase));
  }
  panel=vec4(position.xy,t*length(head.xyz-foot.xyz),min(length(u),length(v)));
  point=axis.xyz+offset;
  tint=vec4(gain*coat.rgb,coat.w);
  gl_Position=projectionMatrix*(modelViewMatrix*vec4(point,1.));
}`;

const fragmentShader = nightGLSL + /* glsl */`
uniform sampler2D grain;
uniform float wet;
varying vec4 tint;
varying vec3 point;
varying vec4 panel;

void main(){
  vec3 view=cameraPosition-point;
  float d=length(view);
  view/=max(d,.001);
  vec3 n=normalize(cross(dFdx(point),dFdy(point)));
  float key=clamp(dot(n,vec3(-.36,.65,-.61)),0.,1.);
  float rim=1.-clamp(dot(n,view),0.,1.);
  vec3 light=tint.rgb;
  if(tint.w<1.5){
    vec2 uv=vec2(point.x+point.z*.71,point.y+point.z*.33);
    vec3 pores=texture2D(grain,uv*.085).rgb;
    float stain=texture2D(grain,vec2(uv.x*.46,point.y*.021)).g;
    float rough=.78+.21*pores.g+.13*pores.r+.09*pores.b;
    float edge=.32;
    if(tint.w>.5){
      float seam=abs(fract(point.y*.34)-.5);
      float aa=clamp(fwidth(point.y)*.19,.001,.23);
      float joint=(1.-smoothstep(.003,.008+aa,seam))*(1.-smoothstep(.008,.052,aa));
      float board=abs(fract(uv.x*.684+.5)-.5);
      float reveal=(1.-smoothstep(.002,.014,board))*(1.-smoothstep(.019,.21,fwidth(uv.x)));
      rough*=1.-.24*joint-.43*smoothstep(.48,.86,stain)-.13*reveal;
      rough*=.62+.38*smoothstep(-7.55,-4.8,point.y);
      edge=.09;
    }else{
      // Broad steel faces have a shallow pan and transverse plate
      // joints. Drop the relief once it would shimmer in the distance.
      float x=min(abs(panel.x),abs(panel.y));
      float face=smoothstep(.18,.48,panel.w)*(1.-smoothstep(.04,.24,fwidth(x)));
      float lip=smoothstep(.48,.57,x)-smoothstep(.65,.72,x);
      float y=abs(fract(panel.z*.174+.12)-.5);
      float aa=clamp(fwidth(panel.z)*.174,.001,.1);
      float joint=(1.-smoothstep(.003,.007+aa,y))*(1.-smoothstep(.008,.044,aa));
      // Rolled cheek plates break at each welded seam. Restrict the
      // dark keeper rims to the broad faces and retire them before
      // individual fasteners alias at the far end of a cable fan.
      float pitch=.274;
      float along=abs(fract(x*panel.w/pitch)-.5)*pitch;
      vec2 q=vec2(along,abs(y/.174-.116));
      float px=clamp(max(fwidth(panel.z),panel.w*fwidth(x)),.001,.186);
      float ring=(1.-smoothstep(.028,.047+px,length(q)))*(1.-smoothstep(.017,.076,px));
      float centre=1.-smoothstep(.012,.024+px,length(q));
      float wear=.16*(1.-x)+.24*lip+.37*joint+.15*smoothstep(.59,.83,stain);
      rough*=1.-face*(wear+ring*(.55-.84*centre));
      rough*=1.-.21*smoothstep(.58,.86,stain);
    }
    float shine=.28+.72*wet;
    float sky=max(.0,reflect(-view,n).y);
    light*=max(.135,rough)*(.54+.46*key+.18*n.y)+shine*edge*(.12+rim*rim)*(.54+sky);
  }else if(tint.w<2.5){
    light*=.69+.19*key+.27*rim;
  }
  light*=1.-smoothstep(994.,1248.,d);
  gl_FragColor=vec4(freewayFog(light,point),1.);
}`;

// All three profiles use the same two-section vertex format. Their end
// faces are real, including the narrow ends exposed in a reverse photo.
function profile(shape: number) {
  const g = new T.InstancedBufferGeometry();
  const ring = shape === box ? [[1, 1], [-1, 1], [-1, -1], [1, -1]] :
    shape === round ? [[1, 0], [.5, .87], [-.5, .87], [-1, 0], [-.5, -.87], [.5, -.87]] :
    [[1, .72], [.72, 1], [-.72, 1], [-1, .72],
     [-1, -.72], [-.72, -1], [.72, -1], [1, -.72]];
  const n = ring.length, p: number[] = [], faces: number[] = [];
  for (let i = 0; i < n; i++) {
    p.push(...ring[i], 0, ...ring[i], 1);
    const a = i * 2, b = (i + 1) % n * 2;
    faces.push(a, b, b + 1, a, b + 1, a + 1);
    if (i > 0 && i < n - 1) faces.push(0, b, a, 1, a + 1, b + 1);
  }
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setIndex(faces);
  g.instanceCount = 0;
  return g;
}

function batch(shape: number, material: T.ShaderMaterial) {
  const mesh = new T.Mesh(profile(shape), material);
  mesh.name = ['Girders and housings', 'Towers and piers', 'Cables and ferrules'][shape];
  mesh.frustumCulled = false;
  mesh.matrixAutoUpdate = false;

  function allocate(size: number) {
    const buffer = new T.InstancedInterleavedBuffer(new Float32Array(size), stride);
    buffer.setUsage(T.DynamicDrawUsage);
    const fields = ['foot', 'head', 'rightA', 'rightB', 'upA', 'upB', 'coat'];
    let offset = 0;
    for (const name of fields) {
      const n = name === 'foot' || name === 'head' || name === 'coat' ? 4 : 3;
      mesh.geometry.setAttribute(name, new T.InterleavedBufferAttribute(buffer, n, offset));
      offset += n;
    }
    return buffer;
  }

  let data = allocate(512 * stride);
  const records: Float32Array[] = [];
  let count = 0, size = 0, dirty = false;
  function add(run: Float32Array | undefined) {
    if (!run) return;
    if (records[count] !== run) dirty = true;
    records[count++] = run;
    size += run.length;
  }
  function include(runs: Bundle['runs'], detail: number) {
    // Beyond the last line of detail, render the bevels on the same
    // rectangular sections as the webs without copying the instance data.
    if (!detail && shape === bevel) return;
    if (!detail && shape === box) add(runs[bevel * 3]);
    for (let i = shape * 3; i <= shape * 3 + detail; i++) add(runs[i]);
  }
  function commit() {
    if (dirty || count !== records.length) {
      records.length = count;
      if (size > data.array.length) {
        mesh.geometry.dispose();
        mesh.geometry = profile(shape);
        data = allocate(Math.ceil(size / (stride * 512)) * stride * 512);
      }
      let cursor = 0;
      for (const run of records) {
        data.array.set(run, cursor);
        cursor += run.length;
      }
      data.clearUpdateRanges();
      if (size) data.addUpdateRange(0, size);
      data.needsUpdate = true;
      mesh.visible = size > 0;
      mesh.geometry.instanceCount = size / stride;
    }
    dirty = false;
    count = size = 0;
  }
  return { mesh, include, commit };
}

export function spans(scene: T.Scene, grain: T.Texture, bundles: Bundle[]) {
  const material = new T.ShaderMaterial({
    uniforms: { grain: { value: grain }, wet: { value: 0 }, clock: { value: 0 }, viewport: { value: 720 } },
    vertexShader, fragmentShader, toneMapped: false,
  });
  const root = new T.Group();
  root.name = 'Freeway / bridges';
  const batches = [box, bevel, round].map(shape => batch(shape, material));
  for (const b of batches) root.add(b.mesh);
  const size = new T.Vector4();
  batches[round].mesh.onBeforeRender = renderer => {
    material.uniforms.viewport.value = Math.max(1, renderer.getCurrentViewport(size).w);
    material.uniformsNeedUpdate = true;
  };
  scene.add(root);

  const last = new T.Vector3(Infinity, 0, 0), rotation = new T.Quaternion();
  const frustum = new T.Frustum(), clip = new T.Matrix4(), lens = new T.Matrix4();
  const sphere = new T.Sphere();
  let previous = -1;
  function select(camera: T.PerspectiveCamera, quality: number) {
    const eye = camera.position;
    const p = camera.projectionMatrix.elements, saved = lens.elements;
    if (last.distanceToSquared(eye) < 64 && Math.abs(rotation.dot(camera.quaternion)) > .9997 &&
        previous === quality && Math.abs(p[0] - saved[0]) < .026 * p[0] &&
        Math.abs(p[5] - saved[5]) < .026 * p[5] && Math.abs(p[8] - saved[8]) < .02 &&
        Math.abs(p[9] - saved[9]) < .02) return;
    last.copy(eye);
    rotation.copy(camera.quaternion);
    lens.copy(camera.projectionMatrix);
    previous = quality;
    frustum.setFromProjectionMatrix(clip.multiplyMatrices(lens, camera.matrixWorldInverse));
    for (const tile of bundles) {
      const d = tile.centre.distanceTo(eye), near = d - tile.radius;
      if (near > 1260) continue;
      // Mirrors borrow this selection. Never reject anything close by on
      // the basis of the main camera's direction, even on a different road.
      if (near > 372) {
        sphere.center.copy(tile.centre);
        sphere.radius = tile.radius + 19 + d * .096;
        if (!frustum.intersectsSphere(sphere)) continue;
      }
      const range = near * (quality === 0 ? 1.45 : 1);
      const detail = range < 161 ? 2 : range < 430 ? 1 : 0;
      for (const b of batches) b.include(tile.runs, detail);
    }
    for (const b of batches) b.commit();
  }
  return {
    select, wet: material.uniforms.wet, clock: material.uniforms.clock,
    dispose() {
      root.removeFromParent();
      for (const b of batches) b.mesh.geometry.dispose();
      material.dispose();
    },
  };
}
