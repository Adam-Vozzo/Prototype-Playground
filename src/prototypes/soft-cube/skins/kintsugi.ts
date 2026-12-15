import { ejecta } from './ejecta';
import { sculpt } from './sculpt';
import * as THREE from 'three';
import { denseRoundedBox } from './soft';
import type { SkinDef } from './types';

// Fired cobalt glaze. Each contact sends a fracture across the porcelain.
// The dark split fills with a moving bead of gold, then cools to a polished seam.
const vert = /* glsl */ `
varying vec3 vP, vN, vW;
uniform vec4 seams[5];
uniform vec3 axes[5];
uniform float strength[5];
void main(){
  vP = position;
  vec3 p=position;
  // Each broken side slips along its fracture, then settles as gold arrives.
  for(int i=0;i<5;i++){
    float age=seams[i].w;
    if(age<0. || age>1.2) continue;
    vec3 delta=position-seams[i].xyz;
    float r=length(delta);
    float split=dot(delta,axes[i]);
    float openK=strength[i]*smoothstep(0.,.09,age*4.-r)*(1.-smoothstep(.0,.25,age-.09-r/1.4));
    p+=normal*clamp(split*32.,-1.,1.)*.048*openK*exp(-r*r*4.);
  }
  vW = (modelMatrix * vec4(p, 1.)).xyz;
  vN = normalize(transpose(inverse(mat3(modelMatrix))) * normal);
  gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.);
}`;

const frag = /* glsl */ `
varying vec3 vP, vN, vW;
uniform vec4 seams[5]; // local origin and age
uniform vec3 axes[5];
uniform float strength[5];
float hash(vec3 p){
  p = fract(p * vec3(.1031,.1030,.0973));
  p += dot(p,p.yxz+33.33);
  return fract((p.x+p.y)*p.z);
}
float noise3(vec3 p){
  vec3 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
    mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+1.),f.x),f.y),f.z);
}
void main(){
  vec3 n=normalize(vN), v=normalize(cameraPosition-vW);
  vec3 r=reflect(-v,n);
  float wash=noise3(vP*4.2);
  float grit=noise3(vP*48.);
  float stripe=vP.y+.11*sin(6.*vP.x+2.*vP.z)+.09*wash+.004*grit;
  float ink=smoothstep(-.22,.24,stripe);
  vec3 glaze=mix(vec3(.008,.019,.067),vec3(.022,.14,.36),ink*(.4+wash));
  float porcelain=smoothstep(.19,.23,stripe+.085*noise3(vP*12.));
  glaze=mix(glaze,vec3(.84,.85,.81),porcelain);
  glaze*=.965+.065*grit;
  float jitter=.085*(wash-.5)+.028*(noise3(vP*15.)-.5)+.006*(grit-.5);
  float split=0., repair=0., hot=0., glint=0.;
  for(int i=0;i<5;i++){
    float t=seams[i].w;
    if(t<0.) continue;
    vec3 d=vP-seams[i].xyz;
    float radius=length(d);
    float line=dot(d,axes[i])+jitter;
    float side=dot(d,axes[i].yzx);
    float branch=abs(line+.71*side+.07);
    if(i>0) branch=min(branch,abs(line-.84*side-.11));
    float dist=min(abs(line), branch*1.6);
    float width=(.004+.006*strength[i])*(1.-.32*radius);
    float aa=max(.0015,fwidth(line)*.6);
    float path=1.-smoothstep(width-aa,width+aa,dist);
    float extent=1.-smoothstep(.67,1.24,radius/strength[i]);
    path*=extent;
    float front=(t-.09)*1.4-radius;
    float trench=1.-smoothstep(width+.004-aa,width+.004+aa,dist);
    split=max(split,trench*extent*smoothstep(0.,.05,t*4.-radius));
    glint=max(glint,path*smoothstep(-.03,.05,front)*(1.-smoothstep(0.,aa+.002,abs(line-width*.48))));
    repair=max(repair,path*smoothstep(-.03,.05,front));
    hot=max(hot,exp(-abs(front)*13.-dist*60.)*extent*strength[i]);
  }
  float diffuse=.42+.62*max(0.,dot(n,normalize(vec3(-.5,1.,.45))));
  float rim=pow(1.-clamp(dot(v,n),0.,1.),4.);
  float panel=smoothstep(.76,.81,r.y)*(1.-smoothstep(.39,.48,abs(r.x)));
  float sheen=pow(max(0.,r.y),9.)+.55*pow(max(0.,-r.x),18.);
  vec3 color=glaze*diffuse+(.04+.28*rim)*vec3(.74,.87,1.)+.13*sheen+.42*panel;
  vec3 gold=vec3(1.,.53,.09)*(.53+1.4*sheen+1.2*abs(r.z)+grit*.23);
  color=mix(color,vec3(.017,.009,.003),split);
  color=mix(color,gold+vec3(1.8,1.6,1.1)*glint,repair)+vec3(2.,.64,.075)*hot;
  gl_FragColor=vec4(color,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export default {
  id: 'kintsugi', label: 'Kintsugi', order: 150,
  create(ctx) {
    const { size, radius, feel, shake } = ctx;
    const debris = ejecta(ctx, "GOLD");
    Object.assign(feel, { mass: 1.35, restitution: .36, maxStrain: .013, wallFriction: .31, posDamp: .47 });
    const geometry = denseRoundedBox(size, radius, 40);
    // Hand-thrown lip, slightly off centre, one old flake missing.
    sculpt(geometry, p => {
      const lip = Math.exp(-450*(p.y-.34)**2);
      const flake = Math.max(0,1-8*Math.abs(p.x-.24)-7*(.45-p.y)-5*(.45-p.z));
      const width = .98+.042*lip+.019*Math.sin(11*p.y+3*p.z);
      p.x = p.x*width+.025*p.y;
      p.z = p.z*width-.055*flake;
      p.y += .012*Math.sin(8*p.x+4*p.z)-.068*flake;
    });
    const seams = Array.from({length: 5}, () => new THREE.Vector4(0,0,0,-1));
    const axes = seams.map(() => new THREE.Vector3());
    const strength = new Float32Array(5);
    seams[0].set(0, .02, size/2, 2);
    axes[0].set(.76,-.58,.28).normalize();
    strength[0] = 1.1;
    let slot = 1, cooldown = 0;
    const material = new THREE.ShaderMaterial({
      vertexShader: vert, fragmentShader: frag,
      uniforms: { seams: { value: seams }, axes: { value: axes }, strength: { value: strength } },
    });
    const glow = new THREE.Vector3();
    const radial = new THREE.Vector3();
    return {
      object: new THREE.Mesh(geometry,material), color: new THREE.Color(0x284979), glow,
      resize: debris.reset,
      update(frame) {
        debris.update(frame);
        const {body,dt,reducedMotion} = frame;
        cooldown -= dt;
        for (const seam of seams) if (seam.w >= 0) seam.w = Math.min(2,seam.w+dt);
        glow.multiplyScalar(Math.exp(-5*dt));
        for (const hit of body.hits) {
          if (cooldown > 0 || hit.speed < .85) continue;
          cooldown = .13;
          const p = hit.localPoint;
          seams[slot].set(p.x,p.y,p.z,reducedMotion ? 2 : 0);
          radial.copy(p).normalize();
          const axis = axes[slot].set(Math.cos(slot*2),1,Math.sin(slot*2));
          axis.addScaledVector(radial,-axis.dot(radial));
          if (axis.lengthSq() < .001) axis.set(1,0,0);
          axis.normalize();
          strength[slot] = Math.min(1.3,.67+.16*hit.speed);
          if (!reducedMotion) glow.set(.23,.085,.01).multiplyScalar(strength[slot]);
          shake(.16*strength[slot]);
          slot = (slot+1)%seams.length;
        }
      },
      dispose() { debris.dispose(); geometry.dispose(); material.dispose(); },
    };
  },
} satisfies SkinDef;
