import * as T from 'three';
import portrait from './portrait.png?url';

// The portrait's eye line is rolled by 12.4 degrees. Measure both sides of
// the jaw in that frame so the surface and the UVs use the same boundary.
// [pixels below eyes, left extent, right extent, front depth, back depth]
const outline = [
  [287, 0, 0, 0.194, 0.194],
  [282, 18, 20, 0.201, 0.17],
  [271, 37, 40, 0.209, 0.124],
  [253, 57, 74, 0.215, 0.057],
  [218, 98, 118, 0.224, -0.045],
  [179, 134, 154, 0.232, -0.128],
  [132, 161, 181, 0.239, -0.177],
  [90, 180, 194, 0.248, -0.214],
  [35, 192, 208, 0.254, -0.242],
  [0, 193, 214, 0.256, -0.254],
  [-72, 202, 216, 0.247, -0.26],
  [-155, 195, 205, 0.207, -0.249],
  [-232, 140, 148, 0.144, -0.176],
  [-278, 0, 0, -0.02, -0.02],
];

function sculptHead(ghost: boolean) {
  const sides = 144,
    rows = 130;
  const geometry = new T.LatheGeometry(
    Array.from({ length: rows + 1 }, (_, j) => new T.Vector2(1, j)),
    sides,
  );
  const { position, uv } = geometry.attributes;
  const profile = (column: number) =>
    new T.CatmullRomCurve3(
      outline.map((row) => new T.Vector3(row[0], row[column], 0)),
      false,
      'catmullrom',
    );
  const profiles = [1, 2, 3, 4].map(profile);
  for (let j = 0; j <= rows; j++) {
    const [left, right, front, back] = profiles.map((curve) => curve.getPoint(j / rows));
    const v = left.x,
      y = -v / 980;
    const width = (left.y + right.y) / 2000;
    for (let k = 0; k <= sides; k++) {
      const a = (2 * Math.PI * k) / sides,
        lateral = Math.sin(a),
        forward = Math.cos(a);
      const x = lateral * width;
      const bump = (cx: number, cy: number, w: number, h: number) =>
        Math.exp(-(((Math.abs(x) - cx) / w) ** 2 + ((y - cy) / h) ** 2));
      // Round the cheeks into the temples and model the nose, lips, brow and eye sockets.
      let z = (front.y + back.y) / 2 + ((front.y - back.y) / 2) * forward;
      if (forward > 0)
        z +=
          forward *
          (0.039 * bump(0, -0.069, 0.027, 0.102) +
            0.046 * bump(0, -0.122, 0.034, 0.027) +
            0.016 * bump(0.028, -0.132, 0.02, 0.015) -
            0.019 * bump(0.107, 0.001, 0.06, 0.032) +
            0.017 * bump(0.11, 0.045, 0.071, 0.035) +
            0.018 * bump(0.124, -0.078, 0.067, 0.046) +
            0.014 * bump(0, -0.187, 0.068, 0.022) +
            0.009 * bump(0, -0.245, 0.05, 0.029));
      const i = k * (rows + 1) + j;
      position.setXYZ(i, x, y, z);
      // Keep the centreline fixed across the lips and compensate for the
      // three-quarter view only towards the cheeks.
      const u = lateral * (lateral < 0 ? left.y : right.y);
      const px = ghost ? 202 + 1005 * x : 439 + 0.976 * u + 0.215 * v;
      const py = ghost ? 357 - 967 * y - 205 * x : 298 + 0.976 * v - 0.215 * u;
      uv.setXY(i, px / 692, 1 - py / 692);
    }
  }
  geometry.computeVertexNormals();
  return geometry;
}

export function visage(head: T.Group, refresh: () => void) {
  const atlas = new T.TextureLoader().load(portrait, refresh);
  atlas.colorSpace = T.SRGBColorSpace;
  const blink = { value: 0 };
  for (const ghost of [false, true]) {
    const g = sculptHead(ghost);
    const material = new T.ShaderMaterial({
      uniforms: { atlas: { value: atlas }, blink },
      defines: ghost ? { SPIRIT: 1 } : {},
      transparent: ghost,
      depthWrite: !ghost,
      vertexShader: `varying vec3 n,local;varying vec2 coord;
      void main(){local=position;n=normalMatrix*normal;coord=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform sampler2D atlas;
        uniform float blink;varying vec3 n,local;varying vec2 coord;
        void main(){
          vec3 normal=normalize(n);
          float facing=max(0.,dot(normal,normalize(vec3(-.64,.28,.78))));
          vec3 paint=texture2D(atlas,coord).rgb;
          float front=smoothstep(-.02,.135,local.z);
          float rim=pow(1.-max(0.,normal.z),2.);
          #ifdef SPIRIT
            float fade=front*(1.-smoothstep(.005,.124,local.x))*(1.-smoothstep(.045,.118,local.y));
            vec3 aura=paint*vec3(.64,.88,1.09)+vec3(.14,.32,.49)*rim;
            gl_FragColor=vec4(aura,fade*(.44+min(.54,paint.b)));
          #else
            float mask=front*(1.-smoothstep(.026,.062,local.y));
            vec3 base=vec3(.036,.064,.105)*(.21+.81*facing);
            vec3 skin=mix(base,paint*(.71+.48*facing),mask);
            vec2 eye=(local.xy-vec2(.114,.005))/vec2(.058,.029);
            float lid=(1.-smoothstep(.72,1.2,length(eye)))*front;
            skin=mix(skin,base*(.6+.29*abs(eye.y)),lid*blink);
            skin+=vec3(.01,.18,.36)*exp(-dot(eye,eye)*7.)*front*(1.-blink);
            skin+=vec3(.014,.033,.058)*rim;
            gl_FragColor=vec4(skin,1.);
          #endif
        }`,
    });
    const mesh = new T.Mesh(g, material);
    if (ghost) {
      mesh.scale.setScalar(0.96);
      mesh.position.set(-0.215, -0.019, 0.009);
      mesh.rotation.y = -0.11;
    }
    head.add(mesh);
  }
  return { blink, atlas };
}
