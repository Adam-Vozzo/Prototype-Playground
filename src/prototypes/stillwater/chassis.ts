import * as T from 'three';
import type { Game } from './game';
import { slide, keepOnGlass } from './world';

// A circular charge front reads identically from either end of the phone.
const lensFragment = `
varying vec2 disc;
uniform float charge, pulse, flash, current;
void main(){
 float r=length(disc);
 float front=sqrt(charge);
 float power=1.-smoothstep(front-.045,front+.045,r);
 float rim=exp(-abs(r-front)*24.)*smoothstep(0.,.1,front);
 vec3 col=mix(vec3(.008,.055,.11),vec3(.0,.42,1.0),power);
 col+=vec3(.08,.57,.84)*rim;
 col+=vec3(.02,.22,.31)*pow(r,5.);
 col+=vec3(.4,.85,1.)*pow(max(0.,1.-length(disc-vec2(-.3,.37))),13.);
 col+=vec3(.0,.4,.8)*(1.-r)*power;
 col+=vec3(.24,.6,.74)*pulse*power+vec3(.86,1.,1.)*flash;
 gl_FragColor=vec4(mix(vec3(.004,.008,.009),col,current),1.);
 #include <colorspace_fragment>
}`;
export function chassis(scene: T.Scene, head: T.Group, ivory: T.Material) {
  const core = new T.ShaderMaterial({
    uniforms: { current: { value: 1 }, charge: { value: 0 }, pulse: { value: 0 }, flash: { value: 0 } },
    vertexShader: `varying vec2 disc;void main(){disc=position.xy/8.45;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: lensFragment,
  });
  const glass = new T.Mesh(
    new T.SphereGeometry(8.45, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2),
    core,
  );
  glass.scale.z = 0.48;
  glass.position.set(2, 0, 18.1);
  head.add(glass);
  const housing = new T.MeshStandardMaterial({ color: 0x24292a, metalness: 0.62, roughness: 0.46 });
  const inner = new T.Mesh(new T.CylinderGeometry(16.7, 18, 9.6, 48).rotateX(Math.PI / 2), housing);
  inner.position.z = 7.5;
  head.add(inner);
  const ribs = new T.BoxGeometry(5, 1.35, 2);
  const copper = new T.MeshStandardMaterial({ color: 0xc78e55, metalness: 0.62, roughness: 0.42 });
  const wires = new T.InstancedMesh(ribs, housing, 16),
    coils = new T.InstancedMesh(ribs, copper, 8);
  head.add(wires, coils);
  const frame = new T.Matrix4();
  let wire = 0,
    coil = 0;
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12;
    frame.makeRotationZ(a).setPosition(14 * Math.cos(a), 14 * Math.sin(a), 12.5);
    if (i % 3) wires.setMatrixAt(wire++, frame);
    else coils.setMatrixAt(coil++, frame);
  }
  // Manufacture one removable, curved shell segment around its own centre of mass.
  const section = [
    [10, 12],
    [17, 3],
    [19, 4],
    [20, 6],
    [20, 9],
    [18, 12],
    [16, 13.7],
    [11, 14.4],
    [10, 14],
    [10, 12],
  ];
  const arc = Math.PI / 4 - 0.022;
  const shape = new T.LatheGeometry(
    section.map(([x, y]) => new T.Vector2(x, y)),
    12,
    Math.PI / 2 - arc / 2,
    arc,
  );
  // Close both cut faces so tumbling plates still read as solid metal.
  const indices = Array.from(shape.index!.array);
  const faces = T.ShapeUtils.triangulateShape(
    section.map(([r, h]) => new T.Vector2(r, h)),
    [],
  );
  for (const [a, b, c] of faces) {
    const end = section.length * 12;
    indices.push(a, b, c, end + c, end + b, end + a);
  }
  shape.setIndex(indices);
  shape.rotateX(Math.PI / 2).translate(-15, 0, -9);
  const plates = [2, 6, 3, 5, 1, 7, 0, 4].map((slot, i) => {
    const angle = (slot * Math.PI) / 4;
    const mesh = new T.Mesh(shape, ivory);
    mesh.castShadow = true;
    scene.add(mesh);
    return {
      mesh,
      home: new T.Vector3(15 * Math.cos(angle), 15 * Math.sin(angle), 9),
      angle,
      state: 'mounted',
      since: 0,
      from: new T.Vector3(),
      rotation: new T.Quaternion(),
      velocity: new T.Vector3(),
      axis: new T.Vector3(0.35, 1, i % 2 ? 1 : -1).normalize(),
    };
  });
  // The fire is anchored inside the first broken socket, under the lens rim.
  const flame = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: { time: { value: 0 }, heat: { value: 0 } },
    vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `
    varying vec2 v;
    uniform float time,heat;
    float hash(vec2 p){
      vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
      q+=dot(q,q.yzx+33.33);
      return fract((q.x+q.y)*q.z);
    }
    float noise(vec2 p){
      vec2 i=floor(p),f=fract(p);
      f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                 mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
    }
    void main(){
      // Coordinates in chassis units, origin at the split in the casing.
      vec2 p=v*vec2(36.,46.)-vec2(18.,9.);
      float h=max(0.,p.y);
      vec2 flow=vec2(p.x*.19,p.y*.13-time*2.6);
      float drift=noise(flow*.47+time*.18)-.5;
      float eddy=noise(flow+drift*1.4)*.63+noise(flow*2.35)*.27+noise(flow*5.2)*.1;
      float x=p.x+drift*(3.+h*.48);
      float dist=length(vec2(x*.18,p.y*.13));
      float burn=smoothstep(.02,.72,1.-dist+(eddy-.5)*1.7)*heat;
      float glow=exp(-.026*dot(p,p))*heat;
      float smoke=smoothstep(1.,9.,h)*(1.-smoothstep(10.,35.,h))*
        exp(-x*x/(12.+h*2.))*smoothstep(.18,.8,eddy)*.54;
      float coal=burn*burn;
      vec3 light=vec3(1.,.27,.06)*glow*.68+vec3(1.,.31,.055)*burn+
                 vec3(1.,.74,.45)*coal;
      float spark=0.;
      for(int i=0;i<3;i++){
        float t=time*.82+float(i)*.36;
        float u=fract(t)*2.5;
        float dx=(hash(vec2(floor(t),float(i)))-.5)*20.;
        vec2 d=p-vec2(dx*u,3.+22.*u);
        d.y*=.56;
        spark+=exp(-dot(d,d)*1.65)*(1.-smoothstep(.32,1.,u));
      }
      float alpha=clamp(smoke+glow*.66+burn+spark,0.,1.);
      vec3 color=vec3(.09,.095,.1)*smoke+light+spark*vec3(1.,.76,.39);
      gl_FragColor=vec4(color/max(alpha,.001),alpha);
    }`,
  });
  const fire = new T.Mesh(new T.PlaneGeometry(36, 46), flame);
  head.add(fire);
  fire.position.set(0, 29, 14.6);
  const target = new T.Vector3(),
    orient = new T.Quaternion(),
    spin = new T.Quaternion(),
    up = new T.Vector3(0, 0, 1);
  let run: Game['experience'] | undefined,
    previous = 0;
  function update(g: Game) {
    const reset = g.experience !== run;
    run = g.experience;
    const dt = Math.min(0.05, Math.max(0, g.sceneTime - previous));
    previous = g.sceneTime;
    const current = 1 - T.MathUtils.smoothstep(g.collapse, 0.52, 1.16);
    core.uniforms.current.value = current;
    const desired = g.surgeTime ? 1 : Math.min(1, run.xp / run.cost);
    const fill = core.uniforms.charge;
    fill.value = reset || desired < fill.value ? desired : T.MathUtils.damp(fill.value, desired, 22, dt);
    if (g.surgeTime) fill.value = 1;
    core.uniforms.pulse.value = run.pulse / 0.22;
    core.uniforms.flash.value =
      Math.sin((Math.PI * g.surgeTime) / 0.32) + 0.58 * Math.exp(-(((g.collapse - 0.68) / 0.055) ** 2));
    fire.visible = g.hp <= 3 && current > 0;
    flame.uniforms.time.value = g.sceneTime;
    flame.uniforms.heat.value = (0.68 + 0.32 * g.limp) * current;
    copper.emissive
      .setRGB(1, 0.12, 0.005)
      .multiplyScalar(current * g.limp * (0.35 + 0.13 * Math.sin(g.sceneTime * 14)));
    head.updateWorldMatrix(true, false);
    plates.forEach((plate, i) => {
      const { mesh, home, rotation, velocity, from, axis, angle } = plate;
      const missing = i < 8 - g.hp;
      target.copy(home).applyMatrix4(head.matrixWorld);
      head.getWorldQuaternion(orient).multiply(spin.setFromAxisAngle(up, angle));
      if (reset) plate.state = 'mounted';
      if (missing && (plate.state === 'mounted' || plate.state === 'returning')) {
        if (plate.state === 'mounted') {
          mesh.position.copy(target);
          mesh.quaternion.copy(orient);
        }
        plate.state = 'flying';
        plate.since = g.sceneTime;
        const a = Math.atan2(target.y + g.bot.y, target.x - g.bot.x);
        velocity.set(
          145 * Math.cos(a) + g.impact.x * 2,
          145 * Math.sin(a) - g.impact.y * 2,
          88 + 8 * (i % 3),
        );
      }
      if (!missing && plate.state !== 'mounted' && plate.state !== 'returning') {
        plate.state = 'returning';
        plate.since = g.sceneTime;
        from.copy(mesh.position);
        rotation.copy(mesh.quaternion);
        // Recall from just outside the frame when the broken part was left far behind.
        from
          .sub(target)
          .clampLength(0, Math.max(340, g.h * 0.6))
          .add(target);
      }
      const age = g.sceneTime - plate.since;
      if (plate.state === 'flying') {
        velocity.z -= 540 * dt;
        mesh.position.addScaledVector(velocity, dt);
        mesh.rotateOnAxis(axis, dt * 10);
        const p = { x: mesh.position.x, y: -mesh.position.y };
        for (const w of g.walls) slide(p, w, 6);
        for (const s of g.sites) if (s.kind === 'relay') keepOnGlass(s, p, 6);
        if (p.x !== mesh.position.x) velocity.x *= -0.4;
        if (p.y !== -mesh.position.y) velocity.y *= -0.4;
        mesh.position.x = p.x;
        mesh.position.y = -p.y;
        // Rest on the lowest point of the rotated section, even on its edge.
        let floor = 0;
        if (mesh.position.z < 12) {
          const axisZ = up.clone().applyQuaternion(mesh.quaternion.clone().invert());
          const pos = shape.getAttribute('position');
          for (let j = 0; j < pos.count; j++)
            floor = Math.max(floor, -axisZ.dot(target.fromBufferAttribute(pos, j)));
        }
        if (mesh.position.z < floor) {
          mesh.position.z = floor;
          velocity.multiplyScalar(0.44);
          velocity.z *= -0.72;
          if (velocity.z < 26) plate.state = 'floor';
        }
      }
      if (plate.state === 'returning') {
        const u = T.MathUtils.smoothstep(age, 0.035 * i, 0.39 + 0.035 * i);
        mesh.position.lerpVectors(from, target, u);
        mesh.position.z += Math.sin(Math.PI * u) * 34;
        mesh.quaternion.slerpQuaternions(rotation, orient, u);
        if (u === 1) plate.state = 'mounted';
      }
      if (plate.state === 'mounted') {
        mesh.position.copy(target);
        mesh.quaternion.copy(orient);
      }
    });
  }
  return {
    update,
    dispose() {
      for (const asset of [
        wires,
        coils,
        flame,
        fire.geometry,
        shape,
        inner.geometry,
        housing,
        ribs,
        copper,
        glass.geometry,
        core,
      ])
        asset.dispose();
    },
  };
}
