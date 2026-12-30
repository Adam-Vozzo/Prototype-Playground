import * as T from 'three';
import { radius } from './orbit';
import type { Flock } from './flock';
import type { Fold } from './fold';
import { bake, ball, enamel, group, ink, instances, mesh, random, rod, tau, v } from './shapes';

export function planet(scene: T.Scene, fold: Fold) {
  const rand = random(273),
    up = v(0, 1, 0);
  const globe = {
    t: { value: 0 },
    pole: { value: up.clone() },
    receiver: { value: up.clone() },
    echo: { value: up.clone() },
    reach: { value: 0 },
    age: { value: 10 },
    live: { value: false },
  };
  const sky = mesh(
    scene,
    new T.SphereGeometry(146, 42, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: globe,
      vertexShader: `
    varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `
    varying vec3 dir;uniform float t;
    void main(){
      vec3 n=normalize(dir);
      vec2 uv=vec2(atan(n.x,-n.z),asin(n.y));
      float dust=sin(9.*n.y+sin(n.x*5.+t*.3)*2.+n.z*3.);
      vec3 col=mix(vec3(.079,.038,.241),vec3(.325,.12,.59),.5+.5*dust);
      col+=vec3(.18,.03,.12)*pow(1.-abs(n.x+n.z*.33)*.7,5.);
      vec2 p=uv*29.,cell=floor(p),a=abs(fract(p)-.5);
      float rnd=fract(sin(dot(cell,vec2(261.61,871.4)))*782.71);
      float star=min(a.x*5.+a.y,a.y*5.+a.x);
      col+=smoothstep(.6,1.,rnd)*(1.-smoothstep(.025,.28+.14*cos(t*2.+rnd*52.),star));
      gl_FragColor=sRGBTransferEOTF(vec4(col,1.));
    }`,
    }),
  );
  sky.renderOrder = -5;
  mesh(
    scene,
    new T.SphereGeometry(radius, 128, 80),
    new T.ShaderMaterial({
      uniforms: globe,
      vertexShader: `varying vec3 surface;
    void main(){surface=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `
    varying vec3 surface;uniform vec3 pole,receiver,echo;uniform float reach,t,age;uniform bool live;
    float arc(vec3 n,vec3 b){return acos(clamp(dot(n,b),-1.,1.))*8.25;}
    void main(){
      vec3 n=normalize(surface),p=n*8.25;
      float stripe=abs(p.x+.69*sin(1.08*p.y+.74*p.z));
      float turf=sin(p.z*1.7+sin(p.y*1.1))+sin(p.x*1.74+p.y*1.5)+.41*cos(p.z*4.+t*.42);
      vec3 col=mix(vec3(.034,.56,.38),vec3(.766,.983,.211),floor((turf+2.5)*1.34)/6.);
      if(stripe<1.59)col=vec3(1.,.96,.585);
      if(stripe<1.4) col=mix(vec3(.99,.55,.326),vec3(1.,.751,.419),step(0.,sin(atan(p.z,p.y)*24.)));
      float sky=1.-clamp(dot(n,normalize(cameraPosition-surface)),0.,1.);
      col*=.94+.095*sin(p.y*2.);
      col+=vec3(.25,.37,.4)*pow(sky,3.);
      float r=arc(n,pole),d=arc(n,receiver);
      col*=.58+.42*smoothstep(1.8,3.2,d);
      if(live&&abs(d-3.1)<.103)col=vec3(.95,1.,.15);
      if(reach>.1 && abs(r-reach)<.09)col=vec3(1.,1.,.22);
      if(reach>.1 && abs(r-reach*fract(1.33*t))<.066)col=vec3(.58,1.,1.);
      if(age<.44&&abs(arc(n,echo)-age*8.)<.09)col=vec3(1.);
      gl_FragColor=sRGBTransferEOTF(vec4(col,1.));
    }`,
    }),
  );

  // A tiny orchard. Tree roots share the planet's centre of gravity.
  const tree = new T.Group();
  rod(tree, 0x873953, v(0, -0.04, 0), v(0.085, 1.32, 0), 0.132, 0.072);
  for (const s of [-1, 1]) {
    ball(tree, 0xff7850, s * 0.236, 1.42, 0, 0.49, 0.61, 0.61, 14).rotation.z = -s * 0.28;
    ball(tree, 0x50d566, s * 0.272, 2.067, 0, 0.397, 0.139, 0.185).rotation.z = s * 0.58;
  }
  const wood = bake(tree),
    mat = enamel();
  const trees: T.Mesh[] = [];
  const center = v(0, 0, 0);
  for (let i = 0; i < 28; i++) {
    const m = mesh(scene, wood, mat);
    const x = (i % 2 ? 1 : -1) * (0.5 + rand() * 0.43),
      a = i * 2.4;
    center.set(x, Math.sqrt(1 - x * x) * Math.cos(a), Math.sqrt(1 - x * x) * Math.sin(a));
    m.position.copy(center).multiplyScalar(radius);
    m.quaternion.setFromUnitVectors(up, center);
    trees.push(m);
  }
  const patch = new T.Group();
  for (let i = 0; i < 5; i++) {
    const a = (tau * i) / 5;
    ball(patch, 0xfff9ee, 0.098 * Math.cos(a), 0.067, 0.098 * Math.sin(a), 0.086, 0.052, 0.086, 6);
  }
  ball(patch, 0xff9a17, 0, 0.104, 0, 0.071, 0.056, 0.071, 7);
  const petals = instances(scene, bake(patch), mat, 395),
    d = new T.Object3D();
  for (let i = 0; i < petals.count; i++) {
    const x = (i % 2 ? 1 : -1) * (0.25 + 0.75 * rand()),
      a = rand() * tau;
    center.set(x, Math.sqrt(1 - x * x) * Math.cos(a), Math.sqrt(1 - x * x) * Math.sin(a));
    d.position.copy(center).multiplyScalar(radius);
    d.scale.setScalar(0.5 + 0.7 * rand());
    d.quaternion.setFromUnitVectors(up, center);
    d.updateMatrix();
    petals.setMatrixAt(i, d.matrix);
  }
  const moons = Array.from({ length: 12 }, (_, i) => {
    const m = group(scene);
    const color = [0xff7579, 0x59bdff, 0xffb52b][i % 3];
    ball(m, color, 0, 0, 0, 3, 3, 3, 24);
    for (const s of [-1, 1]) {
      ball(m, ink, s * 0.95, 0.15, 2.81, 0.23, 0.415, 0.164);
      ball(m, 0xfffaf1, s * 0.96, 0.297, 2.954, 0.073);
      ball(m, 0xf34673, s * 1.49, -0.41, 2.55, 0.32, 0.136, 0.091);
      ball(m, 0x6ff23a, s * 0.73, 3.21, 0, 1.12, 0.35, 0.51).rotation.z = s * 0.44;
    }
    for (let k = 0; k < 3; k++) {
      const band = mesh(m, new T.TorusGeometry(4.4 + 0.31 * k, 0.123, 6, 56), [0xffed87, 0xff69a1, 0x8cffee][k]);
      band.rotation.x = 1.26;
    }
    return m;
  });
  let echo: Flock['echo'] = null;
  return (game: Flock, camera: T.Camera, dt: number) => {
    sky.position.copy(camera.position);
    globe.pole.value.copy(up).applyQuaternion(game.orbit!.orientation);
    globe.receiver.value.setFromMatrixPosition(fold.frame(game.tv.x, game.tv.z)).normalize();
    globe.t.value = fold.t;
    globe.reach.value = game.radius;
    globe.live.value = game.inRange;
    if (echo !== game.echo && game.echo) {
      echo = game.echo;
      globe.echo.value.setFromMatrixPosition(fold.frame(echo.x, echo.z)).normalize();
      globe.age.value = 0;
    }
    globe.age.value += dt;
    trees.forEach((m, i) => {
      const clearance = m.position.dot(globe.pole.value) / radius;
      m.scale.setScalar(
        (0.57 + 0.55 * Math.abs(Math.sin(i))) * (1 - T.MathUtils.smoothstep(clearance, 0.91, 0.981)),
      );
    });
    moons.forEach((m, i) => {
      const a = (i * tau) / 12 + fold.t * 0.022;
      m.position.set(26 * Math.sin(a), 6 + 14 * Math.sin(i * 41 + fold.t * 0.16), -26 * Math.cos(a));
      m.lookAt(camera.position);
      m.rotateZ(0.38 * Math.sin(i + fold.t * 0.21));
      m.scale.setScalar(0.96 + 0.44 * Math.cos(i * 3.3));
    });
  };
}
