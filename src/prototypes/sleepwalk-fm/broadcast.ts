import * as T from 'three';
import { ball, box, group, ink, mesh, rod, shadow, v } from './shapes';
import type { Flock } from './flock';

export function television(scene: T.Object3D) {
  const root = group(scene),
    set = group(root, 0, 3.62, 0);
  const red = 0xff422d,
    rim = 0x592049,
    bone = 0xffe7b5;
  box(set, rim, 0, 0, -0.35, 6.86, 4.86, 2.74, 0.54);
  box(set, red, 0, 0, 0.01, 6.98, 4.98, 2.54, 0.56);
  box(set, 0xfe9460, 0, 0, 0.98, 6.56, 4.59, 0.69, 0.36);
  box(set, rim, -0.562, 0, 1.197, 5.25, 4.38, 0.53, 0.262);
  box(set, bone, -0.562, 0, 1.262, 5.06, 4.22, 0.52, 0.25);
  box(set, ink, -0.562, 0, 1.395, 4.87, 4.03, 0.44, 0.217);

  const uniforms = { t: { value: 0 }, channel: { value: 0 }, hit: { value: 0 }, live: { value: 0 } };
  const signal = new T.ShaderMaterial({
    uniforms,
    vertexShader: `
    varying vec2 st;
    void main(){
      st = uv;
      vec2 p = uv*2.-1.;
      vec3 pos = position;
      pos.xy *= 1.-.095*pow(abs(p.yx),vec2(4.));
      pos.z += .26*(1.-dot(p,p)*.5);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
    }`,
    fragmentShader: `
    varying vec2 st;
    uniform float t, channel, hit, live;
    void main(){
      vec2 p=(st*2.-1.)*vec2(1.24,1.);
      p.x+=sin(p.y*18.+2.*t)*.024;
      float a=atan(p.y,p.x);
      float r=length(p);
      float wave=sin(r*23.+a*3.-4.*t+sin(4.*a+t));
      vec3 col=mix(vec3(.12,.045,.25),vec3(.97,.14,.56),smoothstep(-.12,.12,wave));
      if(channel==1.) col=col.gbr;
      if(channel==2.) col=col.brg;
      float lid=.05+.95*smoothstep(.0,.1,abs(sin(t*.74+1.)));
      vec2 q=p*vec2(1.,1./lid);
      float outline=abs(q.y)+q.x*q.x*.78;
      if(outline<.57) col=vec3(.07,.02,.16);
      if(outline<.48){
        col=vec3(1.,.97,.74);
        vec2 e=q-vec2(sin(t*1.7)*.18,cos(t*.8)*.07);
        float d=length(e);
        if(d<.43) col=vec3(.09,.02,.2);
        if(d<.39) col=mix(vec3(.03,.84,.95),vec3(.93,1.,.04),live)*(.9+.1*sin(atan(e.y,e.x)*34.));
        if(d<.26+.08*hit) col=vec3(.08,.025,.18);
        if(length(e-vec2(-.115,.14))<.084 || length(e-vec2(.09,-.08))<.034) col=vec3(1.);
      }
      col+=.125*hit+.065*sin(st.y*390.)+.07*sin(st.y*8.-t*2.);
      gl_FragColor=sRGBTransferEOTF(vec4(col,1.));
    }`,
  });
  mesh(set, new T.PlaneGeometry(4.66, 3.825, 22, 20), signal, -0.562, 0, 1.629);
  for (const y of [1.27, 0.23]) {
    rod(set, ink, v(2.55, y, 1.31), v(2.55, y, 1.55), 0.464, 0.46, 22);
    rod(set, bone, v(2.55, y, 1.51), v(2.55, y, 1.66), 0.38, 0.367, 22);
    box(set, rim, 2.55, y, 1.69, 0.127, 0.577, 0.12, 0.044).rotation.z = y * 0.8;
  }
  for (let k = 0; k < 7; k++) box(set, ink, 2.555, -0.6 - k * 0.16, 1.349, 0.796, 0.083, 0.103, 0.035);
  ball(set, ink, 0, 2.45, 0, 0.62, 0.39, 0.58);
  const legs: T.Group[] = [];
  for (const s of [-1, 1]) {
    const tip = v(1.68 * s, 4.15 + s * 0.32, 0);
    rod(set, ink, v(0, 2.56, 0), tip, 0.074, 0.048);
    ball(set, bone, tip.x, tip.y, 0, 0.143);
    const leg = group(root, s * 1.98, 1.66, 0);
    rod(leg, ink, v(0, 0, 0), v(0, -1.22, 0), 0.156);
    ball(leg, 0xff392e, 0, -1.29, 0.282, 0.45, 0.339, 0.78);
    ball(leg, ink, 0, -1.52, 0.282, 0.46, 0.124, 0.807);
    legs.push(leg);
  }
  const shade = shadow(scene, 1);
  const halo = mesh(
    scene,
    new T.RingGeometry(3.12, 3.215, 96).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: 0xedff26 }),
  );
  let previous = 0,
    kick = 0;
  return (game: Flock, t: number, dt: number, yaw: number) => {
    const { x, z } = game.tv;
    root.position.set(x, 0, z);
    root.rotation.y = Math.atan2(game.player.x - x, game.player.z - z);
    // Fold the set flat underfoot when it would hide the player.
    const dx = x - game.player.x,
      dz = z - game.player.z;
    const depth = dx * Math.sin(yaw) + dz * Math.cos(yaw);
    const offset = Math.abs(dx * Math.cos(yaw) - dz * Math.sin(yaw));
    const fold = T.MathUtils.smoothstep(depth, 0, 2) * (1 - T.MathUtils.smoothstep(offset, 2.6, 5));
    const size = game.dream >= 3 ? 0.71 + 0.29 * T.MathUtils.smoothstep(Math.hypot(dx, dz), 3.5, 9) : 1;
    root.scale.set(size, size * (1 - 0.98 * fold), size);
    if (previous !== game.tuned) kick = 1;
    previous = game.tuned;
    kick *= Math.exp(-10 * dt);
    const walk = game.dream === 1 || game.changing || game.dream === 4 || game.dream === 5 ? Math.sin(t * 7) : 0;
    set.position.y = 3.62 + 0.12 * Math.sin(t * 2) + 0.22 * Math.abs(walk);
    set.rotation.z = 0.041 * Math.sin(t) + 0.09 * walk;
    set.scale.set(1 + 0.045 * kick, 1 - 0.08 * kick, 1);
    legs[0].rotation.x = walk * 0.74;
    legs[1].rotation.x = -walk * 0.74;
    uniforms.t.value = t;
    uniforms.hit.value = kick;
    uniforms.live.value = Number(game.inRange);
    uniforms.channel.value = game.dream;
    halo.position.set(x, 0.03, z);
    halo.visible = game.inRange && game.dream < 3;
    shade.visible = game.dream < 3;
    shade.setMatrixAt(0, new T.Matrix4().makeScale(3.73, 1, 1.99).setPosition(x, 0.019, z));
    shade.instanceMatrix.needsUpdate = true;
  };
}
