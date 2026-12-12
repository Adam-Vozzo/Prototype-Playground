import * as THREE from 'three';
import type { Skin, SkinContext, SurfaceId } from './types';

const V = THREE.Vector3;
const segments = 40;
const paths = 16; // 4 leaders with 3 forks each
const sparks = 192;
const tau = 2 * Math.PI;

// CPU steers a set of connected paths through the room. The cross section
// carries either a hot conductive channel or an auroral emission spectrum.
export function storm(ctx: SkinContext, base: Skin, electric: boolean): Skin {
  const { half, scene } = ctx;
  const geometry = new THREE.BufferGeometry();
  const count = (segments + 1) * paths * 2;
  const positions = new THREE.BufferAttribute(new Float32Array(3*count),3).setUsage(THREE.DynamicDrawUsage);
  const uv = new THREE.BufferAttribute(new Float32Array(2*count),2);
  const indices: number[] = [];
  for (let i=0;i<count;i+=2) {
    const j=(i/2)%(segments+1);
    uv.setXY(i,j/segments,-1); uv.setXY(i+1,j/segments,1);
    if(j<segments) indices.push(i,i+1,i+2,i+2,i+1,i+3);
  }
  geometry.setIndex(indices);
  geometry.setAttribute('position',positions);
  geometry.setAttribute('uv',uv);
  const u={ age:{value:0}, opacity:{value:0}, snap:{value:0} };
  const material = new THREE.ShaderMaterial({
    uniforms:u, side:THREE.DoubleSide, transparent:true, depthWrite:false,
    vertexShader:`
      varying vec2 v;
      void main(){
        v=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 v;
      uniform float age,opacity,snap;
      void main(){
        float x=v.x, y=abs(v.y);
        ${electric ? `
          float core=1.-smoothstep(.05,.27,y);
          float fringe=exp(-y*3.4);
          float pulse=pow(max(0.,cos(11.*x-26.*age)),5.);
          vec3 col=mix(vec3(.27,.008,.83),vec3(.50,.22,1.),fringe+pulse*.23);
          // On separation the conductive bridge pinches off, then recoils
          // to both electrodes. A hot bead travels at each receding tip.
          float gap=abs(x-.48)-snap*.55;
          float charge=exp(-abs(gap)*52.)*smoothstep(.0,.2,snap);
          col=mix(col,vec3(.98,.99,1.),min(1.,core+charge));
          float a=(1.-smoothstep(.87,1.,y))*(fringe*1.65+.04+core+pulse*.16);
          a*=mix(1.,smoothstep(-.018,.016,gap),smoothstep(.0,.02,snap));
        ` : `
          float h=.5+.5*v.y;
          float fibres=.64+.21*sin(x*105.-age*3.)+.15*sin(x*197.+age*7.);
          float line=exp(-abs(h-.29)*25.);
          vec3 col=mix(vec3(.018,.46,.51),vec3(.04,1.,.63),smoothstep(0.,.26,h));
          col=mix(col,vec3(.32,.08,.93),smoothstep(.29,.71,h));
          col+=line*vec3(.52,.72,.61);
          float a=(line+1.1*fibres)*(1.-smoothstep(.42,1.,h))*smoothstep(.0,.28,h);
          a*=smoothstep(0.,.13,x)*(1.-smoothstep(.82,1.,x));
        `}
        gl_FragColor=vec4(col,opacity*min(1.,a));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  material.forceSinglePass=true;
  const arcs=new THREE.Mesh(geometry,material);
  arcs.frustumCulled=false;
  arcs.visible=false;
  const bits = Array.from({length:sparks},()=>({p:new V(),v:new V(),ttl:0,life:0,size:0}));
  const streaks = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1),
    new THREE.ShaderMaterial({
      vertexShader:`
        varying vec3 hue;
        varying float along;
        void main(){
          hue=instanceColor;
          along=position.y;
          gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        varying vec3 hue;
        varying float along;
        void main(){
          float hot=smoothstep(-.35,.58,along);
          gl_FragColor=vec4(mix(hue,vec3(1.,.94,1.),hot),smoothstep(-1.,-.2,along));
          #include <colorspace_fragment>
        }`,
      transparent:true,depthWrite:false,
    }),sparks);
  // Allocate the instanceColor attribute before the idle (zero-count) draw.
  streaks.setColorAt(0,new THREE.Color());
  streaks.frustumCulled=false;
  streaks.count=0;
  streaks.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const hues=(electric?[0x6726fb,0x9e49ff,0x424eff,0xffe6ff]:[0x03b797,0x51ffd7,0x3733cf,0xa64ce8]).map(c=>new THREE.Color(c));
  scene.add(arcs,streaks);
  const points=Array.from({length:segments+1},()=>new V());
  const forks=[new V(),new V(),new V()];
  const lo=new V(), hi=new V(), wall=new V(), origin=new V(), local=new V();
  const tip=new V(), tangent=new V(), across=new V(), view=new V(), dir=new V();
  const stamp=new THREE.Object3D(), up=new V(0,1,0);
  const ends=[new V(),new V(),new V(),new V()];
  let age=10, energy=0, next=0, path=0, phase=0;
  const life=electric ? 1.14 : 1.82;
  const hub=new V(), launchPoint=new V(), impactNormal=new V(), side=new V();
  let nextDischarge=0, separation=0;
  let electrode: SurfaceId='x+';
  const slide=new V();
  function clear(){
    age=10;
    nextDischarge=0;
    for(const b of bits) b.ttl=0;
    streaks.count=0;
    arcs.visible=false;
  }
  function launch(p:THREE.Vector3, normal:THREE.Vector3, speed:number){
    const b=bits[next++%sparks];
    b.p.copy(p);
    b.v.randomDirection();
    b.v.addScaledVector(normal,Math.abs(normal.dot(b.v))+.12);
    b.v.multiplyScalar(speed*(.35+.65*Math.random()));
    b.ttl=b.life=(.48+Math.random()*.69)*(electric?1:1.45);
    b.size=.006+.016*Math.random();
  }
  function strip(eye:THREE.Vector3,width:number) {
    for(let i=0;i<=segments;i++){
      const p=points[i], idx=2*(path*(segments+1)+i);
      tangent.subVectors(points[Math.min(segments,i+1)],points[Math.max(0,i-1)]);
      view.subVectors(eye,p);
      across.crossVectors(tangent,view).normalize();
      if(!electric) across.set(.32*Math.sin(i*.14+age*3.+path),1,.4*Math.cos(i*.2+age*3.));
      across.multiplyScalar(width*(.84+.16*Math.sin(i*.7+phase+age*9)));
      for(let s=0;s<2;s++){
        dir.copy(p).addScaledVector(across,s*2-1).clamp(lo,hi);
        positions.setXYZ(idx+s,dir.x,dir.y,dir.z);
      }
    }
    path++;
  }
  function lightning(a:THREE.Vector3,b:THREE.Vector3,seed:number,scale:number,eye:THREE.Vector3) {
    // Low frequencies bend the leader, higher harmonics travel down the channel.
    const size=Math.min(.27,a.distanceTo(b)*.24);
    for(let i=0;i<=segments;i++){
      const f=i/segments;
      const p=points[i].lerpVectors(a,b,f);
      const k=seed+i*.95+phase;
      const h=size*Math.sin(f*Math.PI);
      p.x+=h*(.72*Math.sin(k*.31+age*7)+.26*Math.sin(k*9+age*31));
      p.y+=h*(.63*Math.cos(k*.47-age*9)+.32*Math.sin(k*7-age*27));
      p.z+=h*Math.cos(k*.67+age*12);
      p.clamp(lo,hi);
    }
    strip(eye,scale);
  }
  return {
    ...base,
    update(frame){
      base.update(frame);
      const {dt,body,eye,quality,reducedMotion}=frame;
      if(reducedMotion){if(arcs.visible || streaks.count)clear(); return;}
      age+=dt;
      nextDischarge-=dt;
      hi.copy(half).addScalar(-.007); lo.copy(hi).negate();
      // Activate on a slow press too. One strongest event owns the leader
      // network, even when multiple substeps report a corner strike.
      let h: (typeof body.hits)[number] | (typeof body.contactList)[number] | undefined;
      for(const hit of body.hits) if(hit.speed>.42 && (!h || hit.speed>h.speed)) h=hit;
      if(!h && age>=life) h=body.contactList.find(c=>!c.front && c.began && c.touching);
      if(h && nextDischarge<=0){
        nextDischarge=.3;
        impactNormal.copy(h.normal);
        age=0;
        separation=0;
        electrode=h.surface;
        phase=Math.random()*tau;
        energy=Math.min(1,.38+.16*h.speed);
        wall.copy(h.point).clamp(lo,hi);
        local.copy(h.localPoint);
        ends[0].copy(wall);
        if(electric){
          // Reflect the striking velocity. The long return stroke crosses
          // the room in the normal direction, with glancing hits deflecting it.
          slide.copy('tangent' in h ? h.tangent : body.vel);
          slide.addScaledVector(impactNormal,-slide.dot(impactNormal)).clampLength(0,3);
          side.set(impactNormal.y,-impactNormal.x,0);
          if(impactNormal.z)side.set(1,0,0);
          ends[1].copy(wall).reflect(impactNormal).addScaledVector(slide,.25);
          if(impactNormal.z)ends[1].x=wall.x>0?-hi.x:hi.x;
          ends[1].z=hi.z*.47;
          ends[1].clamp(lo,hi);
          // Smaller streamers run along the actual struck plane.
          for(let j=2;j<4;j++){
            ends[j].copy(wall).addScaledVector(side,(j===2?1:-1)*(.52+.76*energy))
              .addScaledVector(slide,.12).clamp(lo,hi);
            if(!impactNormal.z)ends[j].z=hi.z*.52;
          }
        }
        for(let i=0;i<(quality?100:60)*energy;i++) launch(wall,h.normal,electric?5.6:2.4);
        if(h.speed>.42) ctx.shake(energy*(electric ? .48 : .24));
      }
      if(electric && age<life){
        const held=body.contacts[electrode];
        if(held.touching && separation===0){
          age=Math.min(age,.31);
          local.copy(held.localPoint);
          ends[0].copy(held.point).clamp(lo,hi);
        } else if(age>.22 && (held.gap>.09 || separation>0)){
          if(separation===0){
            body.localToWorld(local,origin).clamp(lo,hi);
            tip.lerpVectors(origin,ends[0],.48);
            for(let j=0;j<18;j++)launch(tip,impactNormal,3.5);
          }
          separation+=dt;
        }
        u.snap.value=THREE.MathUtils.smoothstep(separation,.08,.42);
      }
      path=0;
      arcs.visible=age<life && (!electric || separation<.42);
      if(arcs.visible){
        const fade=1-THREE.MathUtils.smoothstep(age/life,.48,1);
        body.localToWorld(local,origin).clamp(lo,hi);
        u.age.value=frame.time;
        u.opacity.value=fade*(.68+.32*energy);
        if(electric){
          // From behind the impact, discharge around the visible shoulder.
          // Secondary leaders leave the opposite edges of the body, so their
          // full length survives a sustained press into a side wall.
          hub.copy(body.pos);
          hub.z+=.46;
          hub.clamp(lo,hi);
          for(let i=0;i<(quality?4:3);i++){
            const end=ends[i];
            const delay=i===1 ? .048 : 0;
            const grow=i===0 ? 1 : THREE.MathUtils.smoothstep(age,delay,delay+(i===1 ? .174 : .132));
            if(grow<=0)continue;
            launchPoint.copy(origin);
            if(i===1)launchPoint.lerp(hub,THREE.MathUtils.smoothstep(age,.04,.16));
            if(i>=2)launchPoint.lerp(ends[0],.35);
            tip.lerpVectors(launchPoint,end,grow);
            if(tip.distanceToSquared(launchPoint)<.0005) continue;
            lightning(launchPoint,tip,i*91,(i===1 ? .068 : .047)*energy+.017,eye);
            for(let j=0;j<3;j++)forks[j].copy(points[11+j*9]);
            if(separation<.14 && grow>=1 && Math.random()<dt*16*fade){
              dir.subVectors(launchPoint,end).normalize();
              launch(end,dir,2.5);
            }
            if(separation<.14 && Math.random()<dt*21*fade) launch(points[Math.floor(Math.random()*segments)],up,2.4);
            for(let j=0;j<(quality?3:2);j++){
              if(grow<(j+1)*.23 || separation>.19+.04*j)continue;
              const k=i*45+j*7+phase;
              tip.set(Math.sin(k+age),Math.cos(k+age*2),Math.sin(k*4));
              tip.multiplyScalar((.20+.18*energy)*grow).add(forks[j]).clamp(lo,hi);
              lightning(forks[j],tip,k,.026*energy+.005,eye);
            }
          }
        }else{
          // First flow along the struck plane, then peel inward and encircle
          // the floating core. Keep the far edges from flattening on the wall.
          hub.copy(origin).lerp(body.pos,1-Math.exp(-age*6));
          hub.multiplyScalar(.5+.5*Math.exp(-age*5));
          side.set(impactNormal.y,-impactNormal.x,0);
          if(impactNormal.z)side.set(1,0,0);
          const reach=1-Math.exp(-age*7);
          for(let j=0;j<(quality?4:3);j++){
            for(let i=0;i<=segments;i++){
              const f=i/segments, k=phase+j*1.57+f*5.9-age*3.6;
              const r=(.28+f*.96)*(.22+.78*reach);
              const p=points[i].lerpVectors(origin,hub,Math.min(1,f*4));
              p.addScaledVector(side,(j%2?1:-1)*f*(1-reach)*.89);
              p.addScaledVector(impactNormal,(1-reach)*f*1.5);
              p.x+=r*Math.cos(k);
              p.z+=r*Math.sin(k);
              p.y+=f*(.51*Math.sin(k*1.3+age*3.2)+(j%2?1:-1)*(.69+age*.52));
              // Fold the wave off glass into the visible room.
              for(const axis of ['x','y','z'] as const){
                if(Math.abs(p[axis])>hi[axis]) p[axis]=Math.sign(p[axis])*2*hi[axis]-p[axis];
              }
              p.clamp(lo,hi);
            }
            strip(eye,(.27+.17*energy)*fade);
          }
        }
        geometry.setDrawRange(0,path*segments*6);
        positions.needsUpdate=true;
      }
      let n=0;
      for(const b of bits){
        if(b.ttl<=0 || (b.ttl-=dt)<=0) continue;
        b.v.multiplyScalar(Math.exp(-dt*(electric?1.35:1.75)));
        b.v.y+=dt*(electric?-2.8:.65);
        if(!electric)b.v.x+=dt*Math.sin(b.ttl*5)*1.5;
        b.p.addScaledVector(b.v,dt);
        for(const key of ['x','y','z'] as const){
          if(Math.abs(b.p[key])>hi[key])b.v[key]*=-.63;
        }
        b.p.clamp(lo,hi);
        const r=b.size*Math.min(1,b.ttl*3);
        stamp.position.copy(b.p);
        stamp.quaternion.setFromUnitVectors(up,dir.copy(b.v).normalize());
        stamp.scale.set(r,r*(1.3+b.v.length()*1.6),r);
        stamp.updateMatrix();
        streaks.setColorAt(n,hues[Math.floor(b.life*23)%4]);
        streaks.setMatrixAt(n++,stamp.matrix);
      }
      streaks.count=n;
      streaks.instanceMatrix.needsUpdate=true;
      if(streaks.instanceColor)streaks.instanceColor.needsUpdate=true;
    },
    resize(room){base.resize?.(room);clear();},
    dispose(){
      scene.remove(arcs,streaks);
      geometry.dispose();material.dispose();
      streaks.dispose();streaks.geometry.dispose();streaks.material.dispose();
      base.dispose();
    },
  };
}
