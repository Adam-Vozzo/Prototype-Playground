import * as T from 'three';
import { visions } from './visions';
import { bake, ball, box, enamel, group, ink, instances, mesh, random, rod, tau, v } from './shapes';

const noise = `
float hash(vec2 p){
  vec3 q=fract(vec3(p.xyx)*.1031);
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
  vec2 f=fract(p); p=floor(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(p),hash(p+vec2(1,0)),f.x),mix(hash(p+vec2(0,1)),hash(p+1.),f.x),f.y);
}`;

function landscape(scene: T.Scene, dream: number) {
  const uniforms = { t: { value: 0 }, channel: { value: dream }, wobble: { value: 0 } };
  const sky = mesh(
    scene,
    new T.SphereGeometry(132, 40, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms,
      vertexShader: `
      varying vec3 dir;
      void main(){ dir=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }
    `,
      fragmentShader:
        noise +
        `
    varying vec3 dir;
    uniform float t,channel;
    void main(){
      vec3 n=normalize(dir);
      float h=max(n.y,0.);
      vec2 p=vec2(atan(n.x,-n.z),asin(n.y));
      vec3 a=vec3(1.,.759,.53),b=vec3(1.,.37,.66),c=vec3(.232,.091,.717);
      if(channel==1.) {a=vec3(.58,1.,.82);b=vec3(.02,.58,.93);c=vec3(.05,.015,.26);}
      if(channel==2.) {a=vec3(1.,.45,.17);b=vec3(.86,.11,.23);c=vec3(.12,.025,.245);}
      vec3 color=mix(mix(a,b,smoothstep(-.07,.19,h)),c,smoothstep(.04,.34,h));
      vec2 u=p*vec2(4.,14.);
      u.x+=.027*t;
      float clouds=noise(u)*.63+noise(u*2.8)*.26+noise(u*6.)*.11;
      color=mix(color,mix(b,vec3(1.,.86,.72),.74),smoothstep(.56,.726,clouds)*.77);
      vec2 cell=p*21.;
      float seed=hash(floor(cell));
      vec2 q=abs(fract(cell)-.5);
      if(seed>.749){
        float size=(1.+sin(t*2.+seed*970.)*.35);
        float sparkle=min(q.x*5.+q.y,q.y*5.+q.x);
        color+=.77*(1.-smoothstep(.035,.215*size,sparkle));
      }
      float band=length((p-vec2(.098,-.237))*vec2(.59,1.));
      if(channel==0.&&band>.409&&band<.492){
        vec3 rainbow=.59+.41*cos(vec3(0.,2.094,4.189)-floor((band-.409)*74.)*.93);
        color=mix(color,rainbow,.75);
      }
      gl_FragColor=sRGBTransferEOTF(vec4(color,1.));
    }`,
    }),
  );
  sky.renderOrder = -5;
  mesh(
    scene,
    new T.PlaneGeometry(190, 190).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: `varying vec3 world;
      void main(){world=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:
        noise +
        `
    varying vec3 world;
    uniform float t,channel,wobble;
    void main(){
      vec2 p=world.xz;
      float r=length(p);
      float d=length(cameraPosition-world);
      vec2 q=p+vec2(sin(p.y*.28+t*.43),cos(p.x*.39-t*.36))*(.3+wobble*.8);
      float grass=noise(q*.44)*.65+noise(q*.12)*.35;
      vec3 dark=vec3(.015,.49,.39), light=vec3(.78,.98,.17);
      if(channel==1.){dark=vec3(.21,.064,.52); light=vec3(.92,.36,.89);}
      if(channel==2.){dark=vec3(.08,.13,.43);light=vec3(.07,.84,.91);}
      vec3 col=mix(dark,light,floor(grass*8.)/7.);
      float check=mod(floor(q.x*.48)+floor(q.y*.48),2.);
      col+=.055*check;
      float path=abs(p.x+2.8*sin((p.y-10.)*.305))+.23*sin(q.y*1.7);
      if(channel==1.) path=abs(r-10.);
      if(channel==2.) path=abs(mod(p.x+3.,10.)-5.)*1.22;
      if(path<2.06){
        col=vec3(1.,.934,.596);
        vec2 tile=vec2(p.x+2.8*sin((p.y-10.)*.305),q.y);
        if(path<1.86) col=mix(vec3(.995,.39,.54),vec3(1.,.705,.66),mod(floor(tile.x*1.11)+floor(tile.y*1.11),2.));
      }
      if(channel==1. && path<1.86) col=col.brg;
      if(channel==2. && path<1.86) col=mix(vec3(.118,.084,.208),vec3(.90,.89,.77),check);
      if(r>26.8) col=mix(vec3(.255,.105,.384),vec3(1.,.83,.56),check);
      if(abs(r-26.83)<.118) col=vec3(1.,.9,.287);
      col+=(hash(floor(p*24.))-.5)*.108;
      col=mix(col,vec3(1.,.63,.74),smoothstep(22.,56.,d));
      gl_FragColor=sRGBTransferEOTF(vec4(col,1.));
    }`,
    }),
  );
  return (t: number, camera: T.Camera, wobble: number) => {
    sky.position.copy(camera.position);
    uniforms.t.value = t;
    uniforms.wobble.value = wobble;
  };
}

function flower(petals: number) {
  const g = new T.Group();
  rod(g, 0x125d44, v(0, 0, 0), v(0.39, 2.85, 0), 0.12, 0.086);
  for (const s of [-1, 1]) {
    ball(g, 0x56d427, s * 0.41 + 0.16, 1.18 + 0.32 * s, 0, 0.68, 0.24, 0.13).rotation.z = s * 0.57;
  }
  const face = group(g, 0.39, 2.91, 0.08);
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * tau;
    ball(face, petals, 0.785 * Math.sin(a), 0.785 * Math.cos(a), 0, 0.249, 0.525, 0.155).rotation.z = -a;
  }
  ball(face, 0xff9906, 0, 0, 0.053, 0.641, 0.641, 0.3);
  ball(face, 0xfffadb, 0, 0, 0.21, 0.495, 0.476, 0.29);
  ball(face, 0x35d3ec, 0, 0.026, 0.451, 0.283, 0.29, 0.1);
  ball(face, ink, 0, 0.026, 0.507, 0.187, 0.2, 0.076);
  ball(face, 0xffffff, -0.087, 0.115, 0.58, 0.058);
  return bake(g);
}

export function scenery(scene: T.Scene, dream: number) {
  const drawSky = landscape(scene, dream),
    rand = random(432 + dream * 423),
    mat = enamel();
  const dummy = new T.Object3D();
  // A field of little daisies, pinprick blossoms and grass just outside the path.
  const g = new T.Group();
  for (let j = 0; j < 3; j++) {
    const a = j * 2.1;
    rod(g, 0x398731, v(0, 0, 0), v(0.117 * Math.cos(a), 0.147 + 0.05 * j, 0.117 * Math.sin(a)), 0.037, 0.002, 3);
  }
  const sprigs = instances(scene, bake(g), mat, 2400);
  const blossom = new T.Group();
  for (let i = 0; i < 5; i++) {
    const a = (i * tau) / 5;
    ball(blossom, 0xfff9e4, 0.067 * Math.cos(a), 0.167 + 0.063 * Math.sin(a), 0, 0.056, 0.056, 0.032, 6);
  }
  ball(blossom, 0xffb900, 0, 0.17, 0.032, 0.055, 0.054, 0.041, 6);
  const flowers = instances(scene, bake(blossom), mat, 540);
  for (const batch of [sprigs, flowers]) {
    for (let i = 0; i < batch.count; i++) {
      let x, z;
      do {
        x = rand() * 54 - 27;
        z = rand() * 54 - 27;
      } while (Math.abs(x + 2.8 * Math.sin((z - 10) * 0.305)) < 2.03 || Math.hypot(x, z) > 27);
      dummy.position.set(x, 0, z);
      dummy.rotation.y = rand() * 3 - 1.5;
      dummy.scale.setScalar(0.52 + rand() * 1.12);
      dummy.updateMatrix();
      batch.setMatrixAt(i, dummy.matrix);
    }
  }

  const decor = new T.Group();
  for (let i = 0; i < 39; i++) {
    const a = (i * tau) / 39,
      r = 36 + rand() * 20;
    const w = rand() * 7 + 4;
    const h = rand() * 6 + 2;
    const x = r * Math.sin(a),
      z = r * Math.cos(a);
    ball(decor, [0xff67bf, 0x833aea, 0x6221c4, 0xff9852][i % 4], x, -1, z, w, h, w, 14);
    if (!dream && i % 3 === 0) {
      const tower = group(decor, x, h - 2, z);
      tower.rotation.z = 0.31 * rand() - 0.15;
      for (let j = 0; j < 6; j++) box(tower, j % 2 ? ink : 0xffe3bd, 0, j * 1.39, 0, 2, 1.4, 2);
      ball(tower, 0xff232d, 0, 8.7, 0, 1.54);
    }
  }
  // Stairs that end at a front door hung in empty space.
  if (!dream)
    for (const side of [-1, 1]) {
      const stairs = group(decor, side * 10, 1, -23 + dream * 4);
      stairs.rotation.y = -side * 0.18;
      for (let j = 0; j < 16; j++) {
        box(stairs, j % 2 === 0 ? ink : 0xffecd9, side * j * 0.83, j * 0.43, 0, 0.87, 0.42, 2.54);
      }
      const door = group(stairs, side * 13, 7.04, 0);
      box(door, ink, 0, 2.47, 0, 3.11, 5.45, 0.43);
      box(door, 0xf3244d, 0, 2.46, 0.249, 2.67, 5.12, 0.23);
      box(door, 0x940d39, 0, 3.48, 0.386, 2.19, 2.27, 0.08);
      box(door, 0xff1d43, 0, 3.42, 0.432, 2.01, 2.07, 0.09);
      ball(door, 0xffbb16, 0.91, 2.24, 0.56, 0.198);
    }
  mesh(scene, bake(decor), mat);

  const eyes =
    dream === 0
      ? [flower(0xfff3c9), flower(0xff5caa), flower(0xffdb1d)]
      : dream === 1
        ? [flower(0x40f8db), flower(0x7190ff), flower(0xf5ebff)]
        : [flower(ink), flower(0xff4163), flower(0xc02b88)];
  const stalks: T.Mesh[] = [];
  for (let i = 0; i < (dream ? 11 : 20); i++) {
    const a = i * 2.4,
      r = 17 + rand() * 13;
    const [x, z, s] = [
      [-8, 3, 1.58],
      [9, 1, 1.92],
      [-15, -8, 1.33],
      [8, -14, 1.02],
      [-5.7, 10, 0.84],
      [6.3, 9, 0.95],
    ][i] ?? [r * Math.cos(a), r * Math.sin(a), 0.76 + rand() * 1.38];
    const obj = mesh(scene, eyes[i % 3], mat, x, 0, z);
    obj.scale.setScalar(s);
    stalks.push(obj);
  }
  // Orbiting, ringed eyeball.
  const moon = group(scene, -14, 11, -28);
  moon.scale.setScalar(0.76);
  moon.visible = !dream;
  const vision = visions(scene, dream);
  ball(moon, 0xfff4c5, 0, 0, 0, 4.8, 4.8, 4.8, 36);
  ball(moon, ink, 0, 0, 4, 2.64, 2.64, 1.1, 32);
  ball(moon, 0x499eff, 0, 0, 4.2, 2.47, 2.47, 1.14, 32);
  ball(moon, ink, 0, 0, 4.86, 1.59, 1.59, 0.799, 30);
  ball(moon, 0xffffff, -0.67, 0.84, 5.52, 0.418);
  for (let i = 0; i < 3; i++) {
    const ring = mesh(moon, new T.TorusGeometry(6 + i * 0.53, 0.179, 8, 96), [0xff1b7b, 0xffad00, 0xfffbd4][i]);
    ring.rotation.set(1.2, -0.39, 0.18);
  }
  return (t: number, camera: T.Camera, wobble: number) => {
    drawSky(t, camera, wobble);
    vision(t, camera);
    moon.position.y = 11.1 + Math.sin(t * 0.65) * 0.8;
    moon.lookAt(camera.position);
    stalks.forEach((p, i) => {
      const dx = camera.position.x - p.position.x,
        dz = camera.position.z - p.position.z;
      const depth = dx * Math.sin(camera.rotation.y) + dz * Math.cos(camera.rotation.y);
      const side = dx * Math.cos(camera.rotation.y) - dz * Math.sin(camera.rotation.y);
      const sink =
        (1 - T.MathUtils.smoothstep(depth, 8, 12)) *
        (1 - T.MathUtils.smoothstep(Math.abs(side) / p.scale.x, 0.36, 1.36));
      p.position.y = -4.5 * p.scale.x * sink;
      p.visible = dx * dx + dz * dz > p.scale.x * p.scale.x * 8;
      p.rotation.y = Math.atan2(dx, dz);
      p.rotation.z = 0.16 * Math.sin(t * 0.97 + i) + 0.19 * Math.sin(i * 17);
    });
  };
}
