// Waterlogged wood. The outer growth splits lengthways into pairs of fibres.
// Each pair shares a serrated fracture surface and a continuous set of growth
// rings. Pull a fibre loose and its actual triangles land on the floor.
import * as THREE from 'three';
import type { SoftBody } from '../physics';
import type { SkinDef } from './types';

const wood = /* glsl */ `
  varying vec3 vGrain;
  varying vec3 vWorld;
  float hash(vec2 p){
    vec3 a = fract(p.xyx * vec3(.1031,.103,.0973));
    a += dot(a,a.yzx+33.33);
    return fract((a.x+a.y)*a.z);
  }
  float noise(vec2 p){
    vec2 i=floor(p), f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
               mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
  }
  void main(){
    vec3 p=vGrain;
    vec3 N=normalize(cross(dFdx(vWorld),dFdy(vWorld)));
    vec3 V=normalize(cameraPosition-vWorld);
    // The bent heart is offset from the centre of the cut. On the end
    // grain these become arcs; on the long cuts they run around the knots.
    vec2 q=p.yz-vec2(-.088,.09);
    q+=.019*sin(6.*p.x+q.yx*3.);
    vec2 knot=(p.xy-vec2(-.148,.104))*vec2(6.,13.);
    vec2 pin=(p.xy-vec2(.278,-.245))*vec2(11.,21.);
    float r=min(length(knot),length(pin));
    float bulge=exp(-r*r*.67)*smoothstep(.07,.34,p.z);
    q.y-=bulge*.093;
    float radius=length(q);
    float rings=radius*27.+.58*noise(11.*q+p.x*.9)+.11*noise(42.*q);
    float fibres=dot(q,vec2(.93,.86));
    float streak=noise(vec2(p.x*9.,fibres*167.));
    float pore=noise(vec2(p.x*34.,fibres*410.));
    float latewood=smoothstep(.35,.98,sin(6.283*rings+streak*.93));
    float heart=noise(vec2(4.*p.x,22.*radius));
    float value=.14+.37*streak+.24*pore+.4*heart-.24*latewood-.4*bulge;
    vec3 base=mix(vec3(.035,.011,.006),vec3(.53,.245,.086),clamp(value,0.,1.));
    // Bleached torn fibres and the darker tannin-soaked, glossy exterior.
    float girth=length(p.yz);
    float turn=atan(p.z,p.y);
    float barkMask=smoothstep(.338,.352,girth);
    float endMask=smoothstep(.478,.497,abs(p.x))*(1.-barkMask);
    float fresh=(1.-barkMask)*(1.-endMask);
    base=mix(base,base*1.42+vec3(.22,.14,.067),fresh*.74);
    // Sawn ends: weathered grey-brown, with the rings standing out and
    // drying checks running from the heart.
    float check=smoothstep(.93,.985,noise(vec2(atan(q.y,q.x)*7.,radius*3.)))*smoothstep(.03,.2,radius);
    vec3 sawn=mix(vec3(.45,.33,.2),vec3(.16,.09,.045),latewood*.8)*(.72+.4*heart);
    sawn=mix(sawn,vec3(.045,.025,.015),check);
    base=mix(base,sawn,endMask);
    // Bark: dark furrows between corky plates, a green film where it stays wet.
    float plate=.5+.5*sin(turn*17.+2.3*sin(p.x/1.12*8.+turn*3.)+1.4*sin(p.x/1.12*23.));
    float cork=noise(vec2(p.x*60.,turn*40.))*.6+noise(vec2(p.x*14.,turn*9.))*.4;
    vec3 barkCol=mix(vec3(.028,.018,.012),vec3(.2,.135,.085),plate*plate*(.45+.55*cork));
    barkCol=mix(barkCol,vec3(.1,.13,.045),smoothstep(.55,.85,noise(vec2(p.x*5.,turn*3.)))*.55);
    base=mix(base,barkCol,barkMask);
    base*=.75+.25*smoothstep(.0,.11,streak);
    vec3 L=normalize(vec3(-.45,1.,.44));
    float diffuse=.39+.25*N.y+.5*max(dot(L,N),0.);
    vec3 R=reflect(-V,N);
    float shine=smoothstep(.57,.99,R.y+.15*(streak-.5));
    float wet=(1.-fresh)*(.36+.64*heart)*(1.-.55*barkMask);
    float edge=pow(1.-clamp(dot(V,N),0.,1.),4.);
    vec3 c=base*diffuse+wet*(.17*shine+.25*edge+.36*pow(max(dot(N,normalize(L+V)),0.),45.));
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const V = THREE.Vector3;
const axes = ['x','y','z'] as const;
const count = 10;
const ROUND = .8, LONG = 1.12; // log radius and length, as fractions of the cube
const clamp = THREE.MathUtils.clamp;

function makeBlock(size: number) {
  const positions: number[] = [], indices: number[] = [];
  const cell = size / count;
  const h = size / 2;
  const strips = [];
  // Deterministic, so the facing halves of each rip interlock exactly.
  const grain = (y: number, z: number) => Math.sin(y*73.2 + z*127.4) * Math.cos(z*53.7-y*14.3);
  const add = (j: number, k: number, side: number) => {
    const start = positions.length/3;
    const geo = side ? new THREE.BoxGeometry(1,1,1,6,4,4) : new THREE.BoxGeometry(1,1,1,9,9,9);
    const pos = geo.attributes.position;
    const bounds = new THREE.Box3();
    const point = new V();
    const corners: number[] = [];
    for (let i=0; i<pos.count; i++) {
      const u = pos.getX(i)+.5, v = pos.getY(i)+.5, w = pos.getZ(i)+.5;
      if (u*(1-u)+v*(1-v)+w*(1-w)===0 && corners.length<8) corners.push(start+i);
      let y = side ? (j+v)*cell-h : (v-.5)*(size-2*cell);
      let z = side ? (k+w)*cell-h : (w-.5)*(size-2*cell);
      const split = .12*Math.sin(j*37+k*6)+.116*grain(y*3,z*3)+.061*(v-w);
      const end = h-.008+(side ? .021 : .006)*grain(y*2,z*2);
      const x = side ? THREE.MathUtils.lerp(split,side*end,side>0 ? u : 1-u) : (u-.5)*2*end;
      if (side) {
        // Ragged end checks open wider toward the tips of the fibres.
        const fray = .0007+.006*(x/h)**6;
        y-=(v-.5)*fray;
        z-=(w-.5)*fray;
      }
      y+=.009*Math.sin(7*x+5*z)+.006*grain(x,y);
      z+=.009*Math.cos(6*x+4*y)+.005*grain(z,y);
      // Round the squared block into a log: the outer cells become wedges of
      // sapwood under bark, and the two ends stay flat to show the rings.
      const ny = clamp(y/h,-1,1), nz = clamp(z/h,-1,1);
      y *= ROUND*Math.sqrt(1-nz*nz/2);
      z *= ROUND*Math.sqrt(1-ny*ny/2);
      const r = Math.hypot(y,z), turn = Math.atan2(z,y);
      // Furrowed bark plates. A function of angle and length only, so
      // neighbouring fibres still meet along every rip.
      const plate = .5+.5*Math.sin(turn*17+2.3*Math.sin(x*8+turn*3)+1.4*Math.sin(x*23));
      const bark = THREE.MathUtils.smoothstep(r/(h*ROUND),.87,.98)*(plate*plate-.35)*.026;
      if (r>1e-5) { y*=1+bark/r; z*=1+bark/r; }
      const lx = x*LONG;
      positions.push(lx,y,z);
      bounds.expandByPoint(point.set(lx,y,z));
    }
    for (const i of geo.index!.array) indices.push(start+i);
    geo.dispose();
    return { start, corners, end: positions.length/3, center: bounds.getCenter(new V()),
      extent: bounds.getSize(new V()).multiplyScalar(.5), side,
      age: -1, angle: 0, anchor: new V(), vel: new V(), spin: new V(), rot: new THREE.Quaternion(),
      pos: new V(), distance: 0, resting: false };
  };
  const core = add(0,0,0);
  for (let j=0;j<count;j++) for (let k=0;k<count;k++) {
    if (j && k && j<count-1 && k<count-1) continue;
    for (const s of [-1,1]) strips.push(add(j,k,s));
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setIndex(indices);
  const rest = new THREE.Float32BufferAttribute(positions,3);
  const moving = rest.clone().setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('grain',rest);
  geometry.setAttribute('position',moving);
  geometry.computeBoundingSphere();
  return { geometry, strips, rest, moving, core };
}

export default {
  id:'timber', label:'Timber', order:5,
  create({size, feel, half, scene, shake, cue}) {
    Object.assign(feel,{mass:1.54, posFreq:1.96, posDamp:.52, rotFreq:1.65, rotDamp:.6,
      restitution:.16, wallFriction:1.18, jellyFreq:27, jellyDamp:.78, stretch:.003,
      squash:.22, maxStrain:.049, adhesion:.37, adhesionStretch:.21, adhesionDwell:.24});
    const { geometry, strips, rest, moving, core } = makeBlock(size);
    type Strip = typeof strips[number];
    // Test just the eight corners per strip in the 120 Hz collision loop.
    // Released fibres stop contributing to the hull immediately.
    const blocks = [core,...strips];
    function support(direction: THREE.Vector3, local: THREE.Vector3){
      let best = -Infinity;
      for(const s of blocks){
        if(s.age>=0 && !s.angle) continue;
        for(const i of s.corners){
          const value=point.fromBufferAttribute(moving,i).dot(direction);
          if(value>best){ best=value; local.copy(point); }
        }
      }
    }
    const material = new THREE.ShaderMaterial({
      vertexShader: /* glsl */ `
        attribute vec3 grain;
        varying vec3 vGrain;
        varying vec3 vWorld;
        void main(){
          vGrain=grain;
          vWorld=(modelMatrix*vec4(position,1.)).xyz;
          gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);
        }
      `, fragmentShader:wood
    });
    const object = new THREE.Mesh(geometry,material);
    object.frustumCulled=false;
    const point = new V(), dir = new V(), axis = new V(), scale = new V();
    const inverse = new THREE.Matrix4(), transform = new THREE.Matrix4(), delta = new THREE.Quaternion();
    const rand = Math.random;
    let cooldown=0, lastPull=0, idle=0;
    const pool = Array.from({length:72},()=>({
      pos:new V(), vel:new V(), angle:new THREE.Euler(), wet:false, age:10, length:0
    }));
    let cursor=0;
    const splinters = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1),
      new THREE.MeshStandardMaterial({roughness:.35}),pool.length);
    splinters.frustumCulled=false;
    // Each fallen sliver lies in a tannin-darkened contact shadow.
    const stains = new THREE.InstancedMesh(new THREE.PlaneGeometry(2,2),
      new THREE.ShaderMaterial({
        transparent:true, depthWrite:false,
        vertexShader: /* glsl */ `
          varying vec2 vStain;
          void main(){
            vStain=position.xy;
            gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
          }
        `,
        fragmentShader: /* glsl */ `
          varying vec2 vStain;
          void main(){
            vec2 q=vStain*vStain;
            gl_FragColor=vec4(.093,.033,.013,.36*(1.-smoothstep(.02,1.,dot(q,q))));
            #include <colorspace_fragment>
          }
        `
      }),strips.length);
    stains.frustumCulled=false;
    scene.add(splinters,stains);
    const dummy = new THREE.Object3D(), color = new THREE.Color();

    // Remove contiguous neighbours on the struck edge. Sideways tension
    // peels a longer section off the trunk than an end-on compression.
    function tear(local: THREE.Vector3, normal: THREE.Vector3, energy: number, n: number, body: SoftBody) {
      for(const s of strips) {
        point.copy(s.center).sub(local);
        point.x*=.49;
        s.distance=s.age<0 ? point.length() : Infinity;
      }
      strips.sort((a,b)=>a.distance-b.distance);
      for(let i=0;i<n;i++){
        const s=strips[i];
        if(s.distance>.49) break;
        s.age=0;
        s.pos.copy(s.center).applyMatrix4(body.matrix);
        if (i===0) cue?.('tear',s.pos.x,Math.min(1,.25+energy*.21));
        s.rot.copy(body.quat);
        s.resting=false;
        s.vel.copy(s.center).sub(local).applyQuaternion(body.quat).multiplyScalar(2.8)
          .addScaledVector(normal,.42*energy).addScaledVector(body.vel,.26);
        s.vel.y+=.24+rand()*.66;
        s.spin.set(rand()-.5,rand()-.5,rand()-.5).multiplyScalar(7+energy*2);
        s.angle=0;
        idle=0;
        for(let f=0;f<5;f++){
          const bit=pool[cursor++%pool.length];
          bit.wet=f<2;
          bit.age=0;
          bit.length=bit.wet ? .012+rand()*.018 : .035+rand()*.073;
          bit.pos.copy(local).applyMatrix4(body.matrix).addScaledVector(normal,.034);
          bit.vel.copy(s.vel).addScaledVector(dir.randomDirection(),.7+rand()*1.65);
          bit.angle.set(0,rand()*6,rand()*6);
        }
      }
    }
    function pose(s: Strip, matrix: THREE.Matrix4 | null){
      for(let i=s.start; i<s.end;i++){
        point.fromBufferAttribute(rest,i);
        if(matrix) point.sub(s.center).applyMatrix4(matrix);
        moving.setXYZ(i,point.x,point.y,point.z);
      }
      moving.needsUpdate=true;
    }
    function reset(){
      for(const s of strips) {
        if(s.age>=0 || s.angle) pose(s,null);
        s.age=-1; s.angle=0;
      }
      for(const bit of pool) bit.age=10;
      stains.count=splinters.count=0;
    }
    return {
      object, color:new THREE.Color(0x885532), shadow:.97,
      update({body,dt,reducedMotion,quality}){
        cooldown-=dt;
        lastPull-=dt;
        idle+=dt;
        inverse.copy(body.matrix).invert();
        for(const hit of body.hits){
          if(cooldown>0 || hit.speed<.79) continue;
          const cross=1-Math.abs(axis.set(1,0,0).applyQuaternion(body.quat).dot(hit.normal));
          const energy=Math.min(5,hit.speed);
          tear(hit.localPoint,hit.normal,energy,reducedMotion?1:Math.ceil(energy*(.73+cross*.76)),body);
          shake(.16*energy);
          cooldown=.13;
        }
        for(const c of body.contactList){
          if(!c.released || c.front || c.stretch<.05 || cooldown>0) continue;
          tear(c.attachLocal,c.normal,1.25,2,body);
          cooldown=.13;
        }
        const grip=body.grabLocal;
        const speed=body.vel.length();
        if(grip && speed>1.54 && lastPull<=0 && cooldown<=0){
          tear(grip,dir.copy(body.vel).normalize().clone(),Math.min(4,speed),2,body);
          lastPull=.34;
        }
        stains.count=0;
        for(const s of strips){
          if(s.age<0){
            // Under a finger the outer layer lifts, hinged along its root.
            if(grip) point.subVectors(s.center,grip).multiply(scale.set(.42,1,1));
            const tension=grip ? Math.max(0,1-point.length()*3.65) : 0;
            const target=tension*Math.min(.41,.085+.28*speed);
            if(!target && !s.angle) continue;
            s.angle+=(target-s.angle)*(1-Math.exp(-dt*19));
            if(s.angle<.001) s.angle=0;
            axis.copy(s.center).setX(0).normalize();
            axis.set(0,-axis.z*s.side,axis.y*s.side);
            delta.setFromAxisAngle(axis,s.angle);
            point.set(s.side*s.extent.x,0,0);
            s.anchor.copy(s.center).sub(point).add(point.applyQuaternion(delta));
            pose(s,transform.compose(s.anchor,delta,scale.setScalar(1)));
            continue;
          }
          s.age+=dt;
          if(!s.resting){
            s.vel.y-=dt*9.4;
            s.pos.addScaledVector(s.vel,dt);
            s.rot.premultiply(delta.setFromAxisAngle(axis.copy(s.spin).normalize(),s.spin.length()*dt));
            transform.makeRotationFromQuaternion(s.rot);
            const m=transform.elements, h=s.extent;
            for(let i=0;i<3;i++){
              const a=axes[i];
              const extent=Math.abs(m[i])*h.x+Math.abs(m[i+4])*h.y+Math.abs(m[i+8])*h.z;
              const limit=half[a]-extent;
              if(Math.abs(s.pos[a])<limit) continue;
              const sign=Math.sign(s.pos[a]);
              s.pos[a]=sign*limit;
              if(a==='y' && sign<0 && s.vel.y < -1.2) cue?.('woodFall',s.pos.x,Math.min(.8,-s.vel.y*.15));
              if(sign*s.vel[a]>0) s.vel[a]*=-.22;
              s.spin.multiplyScalar(.66);
              if(a==='y' && sign<0){
                s.vel.x*=.63; s.vel.z*=.63;
                if(s.vel.y<.33) s.resting=true;
              }
            }
          }
          const fade=1-THREE.MathUtils.smoothstep(s.age,3.3,4.25);
          if(s.resting && fade){
            // Settle flat on the long side, preserving the landing heading.
            dir.set(1,0,0).applyQuaternion(s.rot);
            s.rot.slerp(delta.setFromAxisAngle(axis.set(0,1,0),Math.atan2(-dir.z,dir.x)),1-Math.exp(-dt*19));
            const xRoom=half.x-fade*(Math.abs(dir.x)*s.extent.x+Math.abs(dir.z)*s.extent.z);
            const zRoom=half.z-fade*(Math.abs(dir.z)*s.extent.x+Math.abs(dir.x)*s.extent.z);
            s.pos.x=clamp(s.pos.x,-xRoom,xRoom);
            s.pos.z=clamp(s.pos.z,-zRoom,zRoom);
            s.pos.y+=(-half.y+s.extent.y*fade-s.pos.y)*(1-Math.exp(-dt*19));
            dummy.position.set(s.pos.x,.002-half.y,s.pos.z);
            dummy.rotation.set(-Math.PI/2,Math.atan2(-dir.z,dir.x),0,'YXZ');
            dummy.scale.set(s.extent.x*1.18,s.extent.z*2,1).multiplyScalar(fade);
            dummy.updateMatrix();
            stains.setMatrixAt(stains.count++,dummy.matrix);
          }
          // Collapse to zero once. Leave the invisible strip alone until it regrows.
          if(!fade && !s.angle && idle<=4.5 && s.age<=10 && s.age-dt>=4.25) continue;
          if(!fade && (s.angle || idle>4.5 || s.age>10)){
            s.angle=Math.min(1,s.angle+dt*2.1);
            transform.makeScale(1,s.angle,s.angle).setPosition(s.center);
            if(s.angle===1){ s.age=-1; s.angle=0; }
          } else {
            transform.compose(s.pos,s.rot,scale.setScalar(fade)).premultiply(inverse);
          }
          pose(s,transform);
        }

        if(stains.count) stains.instanceMatrix.needsUpdate=true;
        let n=0;
        for(const b of pool){
          if(b.age>=3.6) continue;
          b.age+=dt;
          b.vel.y-=9.4*dt;
          b.pos.addScaledVector(b.vel,dt);
          const landed=b.pos.y<=-half.y+.004;
          if(landed){
            b.pos.y=-half.y+.004;
            b.vel.set(0,0,0);
            b.angle.z=0;
          } else b.angle.z+=dt*7;
          b.pos.x=clamp(b.pos.x,-half.x+.005,half.x-.005);
          b.pos.z=clamp(b.pos.z,-half.z+.005,half.z-.005);
          if(n>=(reducedMotion?8:quality?72:36)) continue;
          dummy.position.copy(b.pos);
          dummy.rotation.copy(b.angle);
          if(b.wet) dummy.scale.set(landed?3:.8,landed ? .09 : 1.4,landed?2:.8);
          else dummy.scale.set(1,.074,.117);
          dummy.scale.multiplyScalar(b.length*(1-THREE.MathUtils.smoothstep(b.age,2.4,3.6)));
          dummy.updateMatrix();
          splinters.setMatrixAt(n,dummy.matrix);
          splinters.setColorAt(n++,color.setHex(b.wet?0x634027:0xbd854b));
        }
        splinters.count=n;
        splinters.instanceMatrix.needsUpdate=true;
        if(splinters.instanceColor) splinters.instanceColor.needsUpdate=true;
      },
      fixedUpdate({body}) { body.shapeSupport=support; },
      resize:reset,
      dispose(){
        geometry.dispose();
        material.dispose();
        stains.removeFromParent();
        stains.geometry.dispose();
        stains.material.dispose();
        stains.dispose();
        splinters.removeFromParent();
        splinters.geometry.dispose();
        splinters.material.dispose();
        splinters.dispose();
      },
    };
  }
} satisfies SkinDef;
