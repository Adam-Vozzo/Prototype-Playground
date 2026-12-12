import * as THREE from 'three';

// Material coordinates stay fixed as the crust retreats. Keeping erosion as a
// radial fraction preserves a closed surface even after many overlapping bites.
export function snowSurface(geometry: THREE.BufferGeometry) {
  const pos = geometry.getAttribute('position') as THREE.BufferAttribute;
  const rest = new Float32Array(pos.array);
  const wear = new THREE.BufferAttribute(new Float32Array(pos.count), 1);
  const fracture = new Float32Array(pos.count);
  geometry.setAttribute('wear', wear);
  pos.setUsage(THREE.DynamicDrawUsage);
  wear.setUsage(THREE.DynamicDrawUsage);
  const lost = new Float32Array(rest.length);
  let count = 0, remaining = 0;
  // Coarse irregular fracture cells under a loose granular top layer.
  const hash = (n: number) => Math.abs(Math.sin(n * 79.2437) * 4731.28) % 1;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const block = Math.floor(x*10 + .42*y) + 37*Math.floor(y*11 + .59*z) + 577*Math.floor(z*10 + .3*x);
    fracture[i] = .84 + .28*hash(block) + .07*hash(x*43+y*51+z*17);
  }

  function write(i: number, amount: number) {
    wear.setX(i, amount);
    const k = 1-amount;
    pos.setXYZ(i, rest[i*3]*k, rest[i*3+1]*k, rest[i*3+2]*k);
  }
  function upload() { pos.needsUpdate = wear.needsUpdate = true; }

  return {
    // The same eroded geometry determines the six room contacts.
    support(dir: THREE.Vector3, out: THREE.Vector3) {
      let best = -Infinity, at = 0;
      const a = pos.array;
      for(let i=0; i<a.length; i+=3){
        const d = a[i]*dir.x+a[i+1]*dir.y+a[i+2]*dir.z;
        if (d > best) { best=d; at=i; }
      }
      out.fromArray(a,at);
    },
    crush(center: THREE.Vector3, strength: number, pressing: boolean) {
      const radius = pressing ? .30 : .29 + .24*strength;
      count = 0;
      let loss = 0;
      for (let i=0; i<pos.count; i++) {
        const x=pos.getX(i), y=pos.getY(i), z=pos.getZ(i);
        const d2 = (x-center.x)**2+(y-center.y)**2+(z-center.z)**2;
        const cell = fracture[i];
        const weight = 1-d2/(radius*radius*cell);
        if (weight <= 0) continue;
        const before = wear.getX(i);
        const depth = Math.min(.59, before + weight*cell*strength*(pressing ? .08 : .54)*(1-before));
        if (depth-before < .002) continue;
        // Volume of a radial column varies with the cube of its length.
        loss += (1-before)**3-(1-depth)**3;
        lost[count++] = x; lost[count++] = y; lost[count++] = z;
        write(i,depth);
      }
      if (count) { remaining=1; upload(); }
      return Math.min(1,loss*12/pos.count);
    },
    // Chunks originate at sites which lost matter, including along the rim.
    sample(out: THREE.Vector3) {
      return out.fromArray(lost,3*Math.floor(Math.random()*(count/3)));
    },
    recover(dt: number) {
      if (!remaining) return;
      remaining = Math.max(0,remaining-dt);
      if (remaining>.35) return;
      let active=false;
      for (let i=0; i<pos.count; i++) {
        const prev=wear.getX(i);
        if(prev<=0) continue;
        const w=Math.max(0,prev-dt*(.084+.22*prev));
        write(i,w);
        active ||= w>0;
      }
      remaining=active ? .35 : 0;
      upload();
    },
  };
}

// A small, translucent wake moves with a subset of airborne fine grains.
// No wall projection: their centres share particle depth, drag and velocity.
export function powderWake(scene: THREE.Group) {
  const geo = new THREE.BufferGeometry();
  const pos = new THREE.BufferAttribute(new Float32Array(96*3),3).setUsage(THREE.DynamicDrawUsage);
  const info = new THREE.BufferAttribute(new Float32Array(96*2),2).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position',pos);
  geo.setAttribute('phase',info);
  const mat = new THREE.ShaderMaterial({
    transparent:true, depthWrite:false,
    uniforms:{pixels:{value:1}},
    vertexShader:`
      attribute vec2 phase;
      uniform float pixels;
      varying vec2 v;
      void main(){
        v=phase;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        gl_PointSize=min(120.,pixels*projectionMatrix[1][1]*(.067+.145*v.x)/max(.01,gl_Position.w));
      }`,
    fragmentShader:`
      varying vec2 v;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        float curl=.18*sin(p.x*6.+v.y+v.x*3.)*sin(5.*p.y-v.y+v.x);
        float cloud=max(0.,1.-dot(p,p)+curl);
        float alpha=.43*cloud*cloud*(1.-smoothstep(.08,1.,v.x));
        gl_FragColor=vec4(.74,.89,1.,alpha);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Points(geo,mat);
  mesh.frustumCulled=false;
  scene.add(mesh);
  let used=0;
  return {
    add(p: THREE.Vector3, age: number, spin: number) {
      if(used>=pos.count || age>=1) return;
      pos.setXYZ(used,p.x,p.y,p.z);
      info.setXY(used++,age,spin);
    },
    flush(pixels:number) {
      geo.setDrawRange(0,used);
      mesh.visible=used>0;
      if(used) pos.needsUpdate=info.needsUpdate=true;
      mat.uniforms.pixels.value=pixels;
      used=0;
    },
    dispose() {
      scene.remove(mesh);
      mat.dispose();
      geo.dispose();
    },
  };
}
