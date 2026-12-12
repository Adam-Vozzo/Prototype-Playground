import * as THREE from 'three';
import { denseRoundedBox } from './soft';
import type { Feel, Skin, SkinContext } from './types';

interface LightField {
  tint: number;
  emission: [number, number, number];
  feel: Partial<Feel>;
  surface: string;
  field: string;
  echo: string;
  lifetime: number;
  sustain?: boolean;
}

const noise = /* glsl */ `
float hash21(vec2 q) {
  vec3 p=fract(q.xyx*vec3(.1031,.1030,.0973));
  p+=dot(p,p.yzx+33.33);
  return fract((p.x+p.y)*p.z);
}
float grain(vec2 q) {
  vec2 i=floor(q), f=fract(q); f=f*f*(3.-2.*f);
  return mix(mix(hash21(i),hash21(i+vec2(1,0)),f.x),
    mix(hash21(i+vec2(0,1)),hash21(i+vec2(1,1)),f.x),f.y);
}
mat2 turn(float a) {float c=cos(a), s=sin(a); return mat2(c,s,-s,c);}
float spot(float d, float k) {return 1./(1.+d*d*k);}
`;

// The object-space ray sees a different cross-section as the body tumbles.
// Echoes live on the struck plane while waves stay attached to the material.
export function radiance({scene, feel, size, radius, half, shake, quality}: SkinContext, cfg: LightField): Skin {
  Object.assign(feel, cfg.feel);
  const color = new THREE.Color(cfg.tint), glow = new THREE.Vector3();
  const base = new THREE.Vector3(...cfg.emission);
  const geometry = denseRoundedBox(size, radius, quality ? 32 : 22);
  const u = {
    t: {value: 0}, age: {value: 10}, power: {value: 0},
    side: {value: new THREE.Vector3(1,0,0)},
    localHit: {value: new THREE.Vector3()}, eyeLocal: {value: new THREE.Vector3()},
    extent: {value: half}, scaleUnit: {value: size * 0.5}, tier: {value: quality},
  };
  const common = /* glsl */ `
    uniform float t, age, power, scaleUnit;
    uniform vec3 localHit, extent;
    varying vec3 vPos, vWorld, vNormal;
  `;
  const material = new THREE.ShaderMaterial({
    uniforms: u,
    vertexShader: common + /* glsl */ `
      void main() {
        vNormal=normalize(transpose(mat3(viewMatrix))*normalMatrix*normal);
        vPos=position/scaleUnit;
        float d=length(vPos-localHit);
        float ripple=power*sin(11.*d-22.*age)*exp(-4.*abs(d-3.5*age));
        float displacement=0.;
        ${cfg.surface}
        vec3 p=position+normal*displacement;
        vWorld=clamp((modelMatrix*vec4(p,1.)).xyz, -extent+.002,extent-.002);
        gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);
      }
    `,
    fragmentShader: common + noise + /* glsl */ `
      uniform vec3 eyeLocal, side;
      uniform int tier;
      void main(){
        vec3 V=normalize(cameraPosition-vWorld);
        vec3 g=cross(dFdx(vWorld),dFdy(vWorld));
        vec3 N=normalize(vNormal);
        if(dot(g,g)>1.e-16) N=normalize(mix(N,normalize(g),.19));
        vec3 ray=normalize(vPos-eyeLocal);
        vec3 U=normalize(side-ray*dot(side,ray));
        vec3 W=cross(U,ray);
        vec3 p=vPos;
        float rim=pow(clamp(1.-dot(N,V),0.,1.),2.5);
        float dist=length(p-localHit);
        float wave=power*exp(-5.*abs(dist-3.5*age));
        vec3 col=vec3(0.);
        ${cfg.field}
        vec3 R=reflect(-V,N);
        float panel=smoothstep(.77,.97,R.y)*(1.-smoothstep(.27,.50,abs(R.z)));
        // Side faces look through more glass than the front, especially near the bevel.
        // Preserve the silhouette of the vessel when its bright field fills the view.
        float grazing=1.-clamp(dot(N,V),0.,1.);
        float edge=smoothstep(.59,.96,grazing);
        col*=1.-.49*smoothstep(.25,.79,grazing);
        col+=vec3(.35,.4,.55)*panel + vec3(.13,.17,.28)*rim + vec3(.18,.26,.38)*edge;
        col+=vec3(.04,.055,.085)*max(N.y,0.);
        gl_FragColor=vec4(max(col,vec3(0.)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const object = new THREE.Mesh(geometry, material);
  const plane = new THREE.PlaneGeometry(2,2);
  const z = new THREE.Vector3(0,0,1);
  const echoes = Array.from({length: 3}, () => {
    const uniforms={t:u.t, life:{value:1}, burst:{value:0}, hue:{value:color}};
    const mat = new THREE.ShaderMaterial({
      uniforms, transparent:true, depthWrite:false,
      vertexShader: 'varying vec2 p; void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: noise + /* glsl */ `
        varying vec2 p; uniform float life, t, burst; uniform vec3 hue;
        void main(){
          float d=length(p), a=atan(p.y,p.x+.00001), energy=0.;
          ${cfg.echo}
          float fade=(1.-smoothstep(.72,1.,d))*(1.-smoothstep(.22,1.,life));
          gl_FragColor=vec4(mix(hue,vec3(1.),.42*smoothstep(.5,1.,energy)),clamp(energy,0.,1.)*fade*burst);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    });
    const mesh = new THREE.Mesh(plane,mat);
    mesh.visible=false;
    scene.add(mesh);
    return {mesh,uniforms};
  });
  let slot=0;
  const inv = new THREE.Matrix4();
  // Transport a single continuous frame around the viewing sphere. Switching
  // the reference axis per fragment cuts the image in two near the poles.
  const gaze = new THREE.Vector3(0,0,1), nextGaze = new THREE.Vector3(), transport = new THREE.Quaternion();
  return {
    object, color, glow, shadow:0.64,
    update({body, dt, eye, reducedMotion, quality}) {
      u.t.value += dt*(reducedMotion ? 0.08 : 1);
      u.tier.value = quality;
      u.eyeLocal.value.copy(eye).applyMatrix4(inv.copy(body.matrix).invert()).divideScalar(size*0.5);
      nextGaze.copy(u.eyeLocal.value).normalize();
      u.side.value.applyQuaternion(transport.setFromUnitVectors(gaze,nextGaze)).normalize();
      gaze.copy(nextGaze);
      u.age.value+=dt;
      u.power.value*=Math.exp(-dt*2.9);
      for (const e of echoes) {
        e.uniforms.life.value+=dt/cfg.lifetime;
        if (e.uniforms.life.value>=1 || reducedMotion) e.mesh.visible=false;
      }
      for (const h of body.hits) {
        if (h.speed<0.65) continue;
        const strength=Math.min(1,h.speed/4);
        if (strength>u.power.value*0.65) {
          u.power.value=strength*(reducedMotion ? 0.25 : 1);
          u.age.value=0;
          u.localHit.value.copy(h.localPoint).divideScalar(size*0.5);
        }
        if (reducedMotion) continue;
        const {mesh,uniforms}=echoes[slot++ % echoes.length];
        mesh.visible=true;
        mesh.position.copy(h.point).addScaledVector(h.normal,.003);
        mesh.quaternion.setFromUnitVectors(z,h.normal);
        mesh.scale.setScalar(.4+.59*strength);
        uniforms.life.value=0;
        uniforms.burst.value=Math.sqrt(strength);
        shake(strength*.13);
      }
      if(cfg.sustain && !reducedMotion) {
        const held=body.contactList.find(c=>!c.front && c.touching && c.duration>.12);
        if(held){
          u.localHit.value.copy(held.localPoint).divideScalar(size*.5);
          u.power.value=Math.max(.42,u.power.value);
        }
      }
      glow.copy(base).multiplyScalar(1+u.power.value*1.65);
    },
    resize() {for (const e of echoes) e.mesh.visible=false;},
    dispose() {
      for (const e of echoes) {scene.remove(e.mesh); e.mesh.material.dispose();}
      plane.dispose(); geometry.dispose(); material.dispose();
    },
  };
}
