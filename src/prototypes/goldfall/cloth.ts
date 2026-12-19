import * as T from 'three';
import { part } from './stargazer';
const { cos, sin, PI } = Math;
const V = T.Vector3;

// Parametric cloth with an independent grain direction for the felt and fur.
export function cloth(
  parent: T.Group,
  surface: (a: number, t: number) => T.Vector3,
  colour: number,
  kind: 'fur' | 'felt',
  width = 160,
  height = 72,
) {
  const geo = new T.PlaneGeometry(1, 1, width, height);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const v = surface(geo.attributes.uv.getX(i) * 2 * PI, geo.attributes.uv.getY(i));
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  const material = new T.MeshLambertMaterial({ color: colour, side: T.DoubleSide });
  material.defines = { USE_UV: '', [kind.toUpperCase()]: 1 };
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace(
        'void main() {',
        `
      float seed(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      float grain(vec2 p){
        vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(seed(i),seed(i+vec2(1.,0.)),f.x),mix(seed(i+vec2(0.,1.)),seed(i+1.),f.x),f.y);
      }
      void main() {`,
      )
      .replace(
        '#include <opaque_fragment>',
        `
      float key=max(dot(normal,normalize(vec3(-.68,.58,.56))),0.);
      float rim=pow(1.-abs(normal.z),3.);
      vec2 st=vUv;
      vec3 lit=outgoingLight;
      #ifdef FUR
        st.x+=.008*sin(st.y*12.+st.x*24.)+.002*sin(st.y*27.+st.x*80.);
        float strands=grain(st*vec2(760.,11.))+.45*grain(st*vec2(260.,5.));
        float variation=.26+.98*strands;
        float ao=.4+.6*smoothstep(.0,.27,st.y);
      #else
        float variation=.49+.47*grain(st*vec2(450.,195.))+.33*grain(st*vec2(95.,43.))+.22*grain(st*vec2(24.,11.));
        float ao=.39+.84*smoothstep(.125,.23,st.y);

      #endif
      outgoingLight=(diffuseColor.rgb*(.28+.58*key)+.13*lit+vec3(.042,.069,.096)*rim)*variation*ao;
      #ifdef FELT
        outgoingLight+=vec3(.024,.137,.201)*smoothstep(.06,.17,st.y)*(1.-smoothstep(.17,.21,st.y))*max(0.,-normal.y);
      #endif
      #include <opaque_fragment>`,
      );
  };
  parent.add(new T.Mesh(geo, material));
}

export function witchHat(parent: T.Group) {
  const hat = part(parent);
  // Sweep fabric through a bent centreline; the last three sections curl back down.
  const profile = new T.CatmullRomCurve3(
    [
      [0, -0.09, 0.39],
      [0, -0.142, 0.78],
      [0, -0.19, 1.16],
      [0, -0.158, 1.248],
      [0, -0.112, 1.211],
      [0, -0.032, 1.036],
      [0, 0.066, 0.842],
      [0, 0.154, 0.633],
      [0, 0.192, 0.545],
      [-0.014, 0.286, 0.486],
      [-0.037, 0.434, 0.411],
      [-0.038, 0.604, 0.343],
      [-0.017, 0.753, 0.279],
      [0.048, 0.889, 0.221],
      [0.156, 0.974, 0.17],
      [0.263, 0.963, 0.139],
      [0.373, 0.846, 0.106],
      [0.45, 0.711, 0.066],
      [0.51, 0.511, 0.001],
    ].map((v) => new V(...v)),
    false,
    'catmullrom',
  );
  const surface = (a: number, t: number) => {
    const { x, y, z: r } = profile.getPoint(t);
    const bend = T.MathUtils.smoothstep(t, 0.626, 0.976) * 2.91;
    const wave = 0.022 * sin(7 * a + 29 * t) + 0.013 * cos(4 * a - 47 * t) + 0.012 * sin(3 * a + 69 * t);
    const folds = wave * T.MathUtils.smoothstep(t, 0.4, 0.56) * (1 - T.MathUtils.smoothstep(t, 0.77, 1));
    const radius = r * (1 + 0.017 * cos(5 * a) + 0.022 * sin(3 * a)) + folds;
    const up =
      (0.047 * cos(4 * a) -
        0.022 * sin(3 * a) +
        0.242 * cos(a) -
        0.459 * sin(a) ** 2 -
        0.136 * (1 - cos(a))) *
      r ** 1.5;
    const ripple = 0.008 * sin(a * 15 + t * 4) + 0.005 * sin(a * 29 - t * 7);
    return new V(
      x + radius * sin(a) * cos(bend),
      y * 0.885 + up - radius * sin(a) * sin(bend) + ripple * r + folds * 0.54,
      radius * cos(a) * (0.805 + 0.195 * t),
    );
  };
  cloth(hat.node, surface, 0x9ba9bd, 'felt', 192, 110);
  function trim(points: T.Vector3[], r: number, c: number) {
    hat.add(new T.TubeGeometry(new T.CatmullRomCurve3(points), points.length * 2, r, 6), c, 0, 0, 0);
  }
  for (const side of [-1, 1]) {
    trim(
      Array.from({ length: 433 }, (_, i) => {
        const a = (i * PI) / 216;
        return surface(a, 0.394 + 0.018 * side * sin(a * 18)).add(
          new V(0.009 * sin(a), 0.014, 0.009 * cos(a)),
        );
      }),
      0.009,
      side < 0 ? 0x425065 : 0xc3ced9,
    );
  }
  for (let i = 0; i < 18; i++) {
    const angle = (i * PI) / 9;
    trim(
      Array.from({ length: 42 }, (_, j) => {
        const f = j / 41,
          a = angle + 0.1 * sin(2 * PI * f);
        const v = surface(a, 0.402);
        return v.add(new V(0.012 * sin(a), 0.021 + 0.104 * sin(PI * f) ** 2, 0.012 * cos(a)));
      }),
      0.011,
      0x758ba3,
    );
  }
  trim(
    Array.from({ length: 321 }, (_, i) => surface((i * PI) / 160, 0.171)),
    0.012,
    0xb8c9d2,
  );
  hat.finish(true);
  return hat.node;
}
