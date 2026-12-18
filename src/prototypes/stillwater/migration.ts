import * as T from 'three';
import type { Game } from './game';

// A continuous fin surface from the shoulders to the swept tips. Coordinates
// are in half-spans, facing +X. The rest shape doubles as skin coordinates.
function mantle() {
  const vertices: number[] = [],
    indices: number[] = [];
  function patch(rows: number, cols: number, point: (u: number, v: number) => number[]) {
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const k = vertices.length / 3;
        vertices.push(...point(j / rows, i / cols));
        if (i && j) indices.push(k - cols - 2, k - 1, k, k - cols - 2, k, k - cols - 1);
      }
  }
  patch(64, 14, (s, v) => {
    const y = 2 * s - 1,
      w = Math.abs(y);
    const front = 0.36 - 0.62 * w ** 1.55 - 0.04 * Math.exp(-((w / 0.08) ** 2));
    const back = -0.26 - 0.19 * Math.exp(-((w / 0.22) ** 2)) + 0.105 * Math.sin(Math.PI * w);
    return [
      front + (back - front) * v,
      y,
      0.136 * Math.exp(-((w / 0.26) ** 2)) * Math.sin(Math.PI * v) + 0.026 * Math.sin(Math.PI * v),
    ];
  });
  for (const side of [-1, 1]) {
    // Rolled cephalic fins framing the mouth.
    patch(12, 4, (s, v) => [
      0.26 + 0.27 * s,
      side * (0.123 + 0.041 * Math.sin(s * Math.PI) + (v - 0.5) * (0.105 - 0.068 * s)),
      0.041 * s + 0.02 * Math.sin(v * Math.PI),
    ]);
  }
  patch(32, 1, (s, v) => [-0.38 - 1.05 * s, (v - 0.5) * (0.009 + 0.06 * Math.exp(-s * 15)), 0.012]);
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geo.setIndex(indices);
  return geo;
}

export function nightRays() {
  const geometry = mantle();
  const pods = [
    { angle: 0.46, size: 331, speed: 76, x: -530, y: -0.3 },
    { angle: -0.65, size: 236, speed: 60, x: 150, y: 0.88 },
    { angle: 2.67, size: 273, speed: 67, x: 620, y: -0.45 },
    { angle: 3.23, size: 254, speed: 64, x: -705, y: 0.45 },
  ];
  const phase = new T.InstancedBufferAttribute(new Float32Array(pods.length), 1);
  geometry.setAttribute('stroke', phase);
  const material = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { visibility: { value: 0 } },
    vertexShader: `
 attribute float stroke;
 varying vec3 skin;
 varying float beat,pattern;
 void main(){
 skin=position;
 pattern=float(gl_InstanceID)*3.72;
 vec3 p=position;
 float w=abs(p.y);
 beat=stroke-2.35*w+1.85*p.x;
 float lift=sin(beat);
 p.z+=.39*w*w*lift;
 p.y*=1.-.15*w*lift*lift;
 p.x+=.058*w*w*cos(beat);
 float tail=max(0.,-p.x-.43);
 p.y+=tail*tail*.145*sin(stroke*.67+4.8*p.x);
 gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(p,1.);
 }`,
    fragmentShader: `
 varying vec3 skin;
 varying float beat,pattern;
 uniform float visibility;
 vec2 hash(vec2 p){
 vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
 q+=dot(q,q.yzx+33.33);
 return fract((q.xx+q.yz)*q.zy);
 }
 float noiseAt(vec2 p){
 vec2 f=fract(p), k=floor(p);
 f=f*f*(3.-2.*f);
 return mix(mix(hash(k).x,hash(k+vec2(1.,0.)).x,f.x),
 mix(hash(k+vec2(0.,1.)).x,hash(k+1.).x,f.x),f.y);
 }
 void main(){
 float w=abs(skin.y);
 float shoulder=skin.x+.62*pow(w,1.55);
 float ridge=exp(-pow(abs(shoulder-.246)*14.,2.));
 float cape=smoothstep(.08,.18,w)*(1.-smoothstep(.17,.32,w))*
 smoothstep(.08,.23,shoulder+.055*cos(w*25.));
 vec3 body=vec3(.011,.036,.064)+vec3(.055,.095,.118)*(skin.z*4.+.38*ridge+.37*cape+.13*cos(beat));
 // Natural dorsal chevrons feather into the dark skin. Broken pale
 // margins follow the rolled fins and the leading edge of each wing.
 vec2 p=skin.xy+pattern;
 float fleck=noiseAt(p*113.);
 float patina=.53*noiseAt(p*14.)+.29*noiseAt(p*42.)+.18*fleck;
 float wear=patina-.5;
 float leading=.36-shoulder;
 float slash=shoulder-.235+.83*abs(w-.29)+.024*sin(w*29.)+.095*wear;
 float epaulet=(1.-smoothstep(.018,.106,abs(slash)))*smoothstep(.07,.19,w)*(1.-smoothstep(.32,.58,w));
 float rim=(1.-smoothstep(.008,.052,leading+.063*wear))*smoothstep(.16,.32,w);
 float curl=smoothstep(.32,.44,skin.x)*(.62+.38*sin(w*118.));
 float chalk=clamp(1.1*epaulet+.74*rim+1.3*curl,0.,1.)*smoothstep(.23,.63,patina);
 body+=vec3(.025,.055,.072)*smoothstep(.31,.81,patina);
 body=mix(body,vec3(.79,.86,.84),chalk);
 vec2 uv=vec2(shoulder,skin.y)*18.;
 vec2 id=floor(uv)+pattern;
 vec2 seed=hash(id);
 vec2 delta=fract(uv)-(.23+.54*seed);
 float r2=dot(delta,delta);
 float density=.009+.045*ridge+.026*exp(-abs(w-.24)*12.);
 float stars=step(1.-density,hash(id+7.).x)*smoothstep(-.34,-.14,skin.x)*smoothstep(.035,.13,w);
 float glow=stars*(.72+.28*cos(beat*.7+seed.x*6.))*(exp(-r2*67.)+ .10*exp(-r2*16.));
 vec3 color=body+vec3(.40,1.28,1.32)*glow;
 gl_FragColor=vec4(color,1.)*visibility;
 }`,
  });
  const mesh = new T.InstancedMesh(geometry, material, pods.length);
  mesh.frustumCulled = false;
  const matrix = new T.Matrix4(),
    scale = new T.Vector3();
  let originX = 0,
    originY = 0;
  function update(g: Game, age: number, opacity: number) {
    if (age === 0) {
      originX = g.bot.x;
      originY = g.bot.y;
    }
    material.uniforms.visibility.value = opacity;
    // Tile the migration path outside the camera. Swimming is world-relative,
    // so stopping or reversing the walker never drags a ray along with it.
    const width = 1780,
      height = g.h + 1220;
    pods.forEach(({ angle, size, speed, x: dx, y: dy }, i) => {
      const x = originX + dx + age * speed * Math.cos(angle);
      const y = originY + dy * g.h + age * speed * Math.sin(angle) + 36 * Math.sin(age * 0.45 + i);
      const a = angle + 0.13 * Math.sin(age * 0.39 + i);
      matrix.makeRotationZ(-a).scale(scale.setScalar(size));
      matrix.setPosition(
        x - width * Math.round((x - g.bot.x) / width),
        -y + height * Math.round((y - g.bot.y) / height),
        -109 - 19 * i,
      );
      mesh.setMatrixAt(i, matrix);
      phase.setX(i, age * (1.52 + i * 0.12) + i * 2.1);
    });
    mesh.instanceMatrix.needsUpdate = phase.needsUpdate = true;
  }
  return {
    mesh,
    update,
    dispose() {
      mesh.dispose();
      geometry.dispose();
      material.dispose();
    },
  };
}
