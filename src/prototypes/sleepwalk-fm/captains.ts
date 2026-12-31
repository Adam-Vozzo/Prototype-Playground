import * as T from 'three';
import { bake, ball, box, group, ink, mesh, random, rod, shadow, tau, v } from './shapes.ts';
import { releaseTime, type Flock } from './flock.ts';

const smooth = T.MathUtils.smoothstep;
const sides = [-1, 1];
const cream = 0xffedcc;

type Detail =
  'coat' | 'cuff' | 'cap' | 'pocket' | 'fluff' | 'hood' | 'leather' | 'lining' | 'liningInside' | 'plain';
type Finish = 'felt' | 'glaze' | 'silk' | 'brass' | 'velvet';

// Keep the miniature's broad studio key and warm bounce even in the dark
// dreams. Grain is locked to the mesh and fades out below pixel size.
const lighting = `
  varying vec3 local, nView;
  float hash(vec3 p) {
    p=fract(p*vec3(.1031,.1030,.0973));
    p+=dot(p,p.yxz+33.33);
    return fract((p.x+p.y)*p.z);
  }
  // Filter fine marks in object space so they don't crawl in the wide shot.
  float mottling(vec3 p){
    vec3 cell=floor(p), f=fract(p);
    f=f*f*(3.-2.*f);
    vec3 i=vec3(1,0,0);
    return mix(mix(mix(hash(cell),hash(cell+i),f.x),mix(hash(cell+i.yxz),hash(cell+i+i.yxz),f.x),f.y),
               mix(mix(hash(cell+i.zyx),hash(cell+i+i.zyx),f.x),mix(hash(cell+i.yxz+i.zyx),hash(cell+1.),f.x),f.y),f.z)-.5;
  }
  vec3 shadeToy(vec3 pigment,float textureSize,float shine,float nap){
    vec3 n=normalize(nView);
    float key=dot(n,normalize(vec3(-.42,.82,.55)));
    float rim=pow(1.-clamp(n.z,0.,1.),3.);
    float footprint=length(fwidth(local))*textureSize;
    vec3 fibre=local*textureSize;
    float fleck=mottling(fibre*.22)*(1.-smoothstep(3.,9.,footprint));
    float grit=(hash(floor(fibre))-.5)*(1.-smoothstep(1.,3.,footprint));
    float wash=mottling(fibre*.058)*(1.-smoothstep(8.,24.,footprint));
    vec3 bounce=mix(vec3(.33,.19,.26),vec3(.52,.43,.54),n.y*.5+.5);
    float top=max(0.,n.y);
    vec3 c=pigment*(bounce+max(0.,key+.12)*vec3(.68,.63,.56)+top*.18);
    c*=1.+nap*(grit*.45+fleck*.46+wash*.18);
    float spec=max(0.,dot(n,normalize(vec3(-.35,.54,1.))));
    c+=vec3(1.,.91,.79)*(pow(spec,78.)+.23*pow(spec,8.))*shine;
    c+=vec3(1.,.84,.75)*rim*(.085+nap*.43)*(.75+.5*n.y);
    c+=vec3(1.,.81,.71)*smoothstep(.75,1.,dot(n,normalize(vec3(.62,.66,-.26))))*(.14+shine);
    return c;
  }`;

// Local contact shadows follow each moving part. Only compile the relevant
// brushwork into each finish. No extra scene pass or shadow-map allocation.
const detailPaint: Record<Detail, string> = {
  plain: '',
  liningInside: `float trim=smoothstep(.944,.976,st.y)*smoothstep(.121,.193,x)*(1.-smoothstep(.23,.297,x));
    col=mix(col,vec3(.99,.416,.167)*(.85+.15*normalize(nView).z),trim);
    if(!gl_FrontFacing) col=tint*.23;`,
  coat: `
    float front=step(0.,local.z);
    float strap=mix(abs(y-.437-.68*x),abs(y-.755-1.34*x),front);
    float belt=1.-smoothstep(.046,.122,strap);
    float seam=mix(abs(x),abs(x+.142),front);
    float buttons=length(vec2(x+.045,mod(y+.17,.325)-.1625));
    float pocket=length(vec2((x-.259)*.89,y-.154));
    float bag=length(vec2(x+.41,y-.09));
    float shade=belt*.64*(1.-smoothstep(.56,.72,y));
    shade=max(shade,front*.87*(1.-smoothstep(.055,.126,buttons)));
    shade=max(shade,front*.8*(1.-smoothstep(.127,.244,pocket)));
    shade=max(shade,front*.78*(1.-smoothstep(.114,.227,bag)));
    shade=max(shade,.68*smoothstep(.25,.43,abs(x))*smoothstep(.045,.39,y));
    shade=max(shade,.65*smoothstep(.56,.69,y));
    shade=max(shade,.42*(1.-smoothstep(.004,.021,seam)));
    col*=1.-shade;
    col+=vec3(.062,.054,.033)*smoothstep(.19,.48,mottling(local*56.))*smoothstep(.34,.48,length(local.xz));`,
  cuff: `
    float lip=1.-smoothstep(.0,.039,min(abs(y+.583),abs(y+.365)));
    float scuff=smoothstep(.095,.4,mottling(local*64.));
    col+=vec3(.34,.22,.12)*lip*(.19+scuff)*step(.12,tint.g);
    col*=.49+.51*smoothstep(-.363,-.297,y)+.51*(1.-smoothstep(-.374,-.361,y));`,
  cap: `col*=.76+.39*smoothstep(.54,1.2,y);`,
  pocket: `col*=.52+.62*smoothstep(-.13,.18,y);
    col+=vec3(.35,.23,.16)*smoothstep(.13,.201,y)*smoothstep(.12,.43,mottling(local*72.));`,
  fluff: `
    float az=atan(x,local.z);
    float comb=az*11.+3.14159;
    float h=(y-.767+.112*cos(az))*6.;
    float strands=mottling(vec3(az*83.+2.1*sin(comb)*h,h*3.,local.z*8.));
    col*=1.+strands*.37*(1.-smoothstep(.01,.026,length(fwidth(local))));
    col*=1.-.25*pow(.5-.5*cos(comb),4.);`,
  hood: `col*=.45+.55*smoothstep(-.179,.037,y);`,
  leather: `col+=vec3(.17,.098,.042)*smoothstep(.28,.49,mottling(local*91.));`,
  lining: `col*=.33+.76*smoothstep(.30,.414,length(local.xz));`,
};
// Both layers bend around the same seam. The leading edge stays near
// the clasp while the back opens up in the slipstream.
const bendCloth = `
  uniform float bend;
  vec3 drapeWing(vec3 p, inout vec3 n) {
    float arc=bend*smoothstep(.0,1.27,-position.y+.16)*(.84-.67*position.z);
    float c=cos(arc), s=sin(arc);
    mat2 curl=mat2(c,s,-s,c);
    p.yz=vec2(0.,position.z)+curl*(p.yz-vec2(0.,position.z));
    n.yz=curl*n.yz;
    return p;
  }
`;

function surface(finish: Finish, detail: Detail = 'plain', bend?: T.IUniform<number>) {
  const style = {
    felt: [182, 0.082, 0.79],
    glaze: [118, 0.39, 0.09],
    silk: [143, 0.187, 0.48],
    brass: [140, 0.59, 0.16],
    velvet: [188, 0.036, 0.74],
  }[finish];
  return new T.ShaderMaterial({
    vertexColors: true,
    fog: true,
    uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.fog), ...(bend && { bend }) },
    vertexShader: `
      #include <fog_pars_vertex>
      ${bend ? bendCloth : ''}
      varying vec3 local, nView, tint;
      varying vec2 st;
      void main(){
        local=position; tint=color;st=uv;
        vec3 n=normal;
        vec3 p=${bend ? 'drapeWing(position,n)' : 'position'};
        nView=normalMatrix*n;
        vec4 mvPosition=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      #include <fog_pars_fragment>
      varying vec3 tint;
      varying vec2 st;
      ${lighting}
      void main(){
        float x=local.x, y=local.y;
        vec3 col=shadeToy(tint,${style[0]}.0,${style[1]},${style[2]});
        ${detailPaint[detail]}
        gl_FragColor=vec4(col,1.);
        #include <fog_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

// Bake the parts that move together in their joint's own coordinates.
function piece(
  parent: T.Object3D,
  sculpt: (g: T.Group) => void,
  finish: Finish = 'felt',
  occlusion?: (x: number, y: number, z: number) => number,
  detail: Detail = 'plain',
) {
  const g = new T.Group();
  sculpt(g);
  const geo = bake(g);
  if (occlusion) {
    const pos = geo.attributes.position,
      tint = geo.attributes.color;
    for (let i = 0; i < pos.count; i++) {
      const k = occlusion(pos.getX(i), pos.getY(i), pos.getZ(i));
      tint.setXYZ(i, k * tint.getX(i), k * tint.getY(i), k * tint.getZ(i));
    }
  }
  return mesh(parent, geo, surface(finish, detail));
}

function cord(g: T.Group, tint: number, r: number, ...points: T.Vector3[]) {
  return mesh(g, new T.TubeGeometry(new T.CatmullRomCurve3(points), 16, r, 8), tint);
}

// A section is [height, radius, depth, forward offset]. Repeating the first
// and last section at the axis closes a solid; a return makes a turned hem.
type Section = [number, number, number?, number?];
function loft(
  g: T.Group,
  color: number,
  sections: Section[],
  bend?: (p: T.Vector3, a: number) => void,
  steps = 36,
) {
  const form = new T.LatheGeometry(
    sections.map(([y, r]) => new T.Vector2(r, y)),
    steps,
  );
  const points = form.attributes.position,
    p = new T.Vector3();
  for (let i = 0; i < points.count; i++) {
    const [y, r, d = r, z = 0] = sections[i % sections.length];
    const a = (Math.floor(i / sections.length) * tau) / steps;
    p.set(r * Math.sin(a), y, z + d * Math.cos(a));
    bend?.(p, a);
    points.setXYZ(i, p.x, p.y, p.z);
  }
  form.computeVertexNormals();
  // Smooth across the lathe's duplicated UV seam.
  const normals = form.attributes.normal;
  for (let i = 0; i < sections.length; i++) {
    const end = i + steps * sections.length;
    p.fromBufferAttribute(normals, i)
      .add(v(0, 0, 0).fromBufferAttribute(normals, end))
      .normalize();
    for (const j of [i, end]) normals.setXYZ(j, p.x, p.y, p.z);
  }
  return mesh(g, form, color);
}

function leg(root: T.Group, s: number, shade: boolean) {
  const hip = group(root),
    foot = group(hip, 0, -0.455, 0);
  foot.name = s < 0 ? 'Left boot' : 'Right boot';
  const red = shade ? 0xeb691d : 0xd41137;
  piece(
    hip,
    (g) => {
      if (shade) {
        loft(g, 0xbd4e19, [
          [-0.45, 0.1],
          [-0.31, 0.119],
          [-0.22, 0.11],
          [0.05, 0.107],
          [0.05, 0],
        ]);
        loft(g, red, [
          [-0.35, 0.11],
          [-0.337, 0.135],
          [-0.279, 0.134],
          [-0.269, 0.118],
        ]);
      } else {
        for (let i = 0; i < 7; i++) {
          const r = 0.082 + i * 0.003,
            y = -0.46 + i * 0.075;
          rod(g, i % 2 ? 0xee517b : 0xffe8ce, v(0, y, 0), v(0, y + 0.075, 0), r, r + 0.003, 24);
        }
      }
    },
    'felt',
    (_x, y) => 0.37 + 0.63 * T.MathUtils.smoothstep(-y, 0.14, 0.425),
  );
  piece(
    foot,
    (g) => {
      const sole = shade ? 0xa63a12 : 0x811437;
      const shoe = group(g);
      if (!shade) shoe.scale.set(0.81, 0.84, 0.85);
      loft(shoe, sole, [
        [-0.131, 0, 0.0, 0.049],
        [-0.131, 0.132, 0.193, 0.049],
        [-0.124, 0.147, 0.213, 0.047],
        [-0.094, 0.148, 0.216, 0.047],
        [-0.085, 0.14, 0.205, 0.047],
      ]);
      for (let i = -2; i <= 2; i++)
        box(shoe, sole, 0, -0.132, 0.05 + i * 0.059, 0.248 - 0.015 * i * i, 0.009, 0.032, 0.004);
      loft(shoe, red, [
        [-0.094, 0.142, 0.212, 0.047],
        [-0.078, 0.152, 0.216, 0.047],
        [-0.029, 0.155, 0.215, 0.046],
        [0.014, 0.143, 0.201, 0.043],
        [0.044, 0.132, 0.168, 0.019],
        [0.071, 0.117, 0.125, -0.002],
        [0.103, 0.123, 0.124, -0.005],
        [0.108, 0.109, 0.109, -0.005],
        [0.1, 0.08, 0.08, 0],
      ]);
      if (!shade) {
        ball(shoe, cream, 0, 0.062, 0.057, 0.113, 0.072, 0.103, 20);
        ball(shoe, red, 0, 0.068, 0.063, 0.136, 0.083, 0.046, 20).rotation.x = 0.27;
        ball(shoe, 0xffaa35, s * 0.13, 0.072, 0.061, 0.019, 0.027, 0.027);
      }
    },
    'glaze',
    (_x, y) => 0.62 + 0.38 * T.MathUtils.smoothstep(0.117 - y, 0, 0.12),
  );
  return { hip, foot };
}

function walker(scene: T.Object3D, shade: boolean) {
  const root = group(scene),
    body = group(root, 0, 0.55);
  root.name = shade ? 'Trio' : 'Velvet';
  const boots = sides.map((s) => leg(root, s, shade));
  const floor = group(scene);
  const shadeMesh = shadow(floor, 1);
  shadeMesh.setMatrixAt(0, new T.Matrix4().makeScale(0.54, 1, 0.45).setPosition(0, 0.024, 0));
  mesh(
    floor,
    new T.RingGeometry(0.691, 0.751, 48).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: shade ? 0xff48f2 : 0xfff7a5 }),
    0,
    0.032,
  );
  const gait = { phase: 0, weight: 0, speed: 0 };
  const footwork = sides.map(() => ({ kick: 0, tiptoe: 0 }));
  const inverseHip = new T.Quaternion();
  function step(p: Flock['player'] | NonNullable<Flock['rival']>, dt: number, calm: boolean) {
    root.position.set(p.x, 0, p.z);
    floor.position.copy(root.position);
    root.rotation.y = 'angle' in p ? p.angle : Math.atan2(p.vx, p.vz);
    const speed = Math.hypot(p.vx, p.vz);
    const motion = Math.min(1, speed / 3.2);
    const rate = shade
      ? Math.min(4.25, speed / 1.84)
      : Math.min(3.36, speed / (1.51 + 0.6 * motion + 0.68 * smooth(speed, 4.2, 8)));
    const phase = (gait.phase = (gait.phase + dt * tau * rate) % tau);
    gait.weight = motion;
    gait.speed = speed;
    const sway = Math.sin(phase) * motion;
    let clearance = Infinity;
    boots.forEach(({ hip, foot }, i) => {
      const s = sides[i];
      let lift, angle, roll, cross, lateral, toe;
      if (shade) {
        lift = Math.max(0, Math.cos(phase - 0.51) * s) * motion * 0.097;
        angle = -sway * s * 0.54;
        roll = angle * (angle < 0 ? 1.17 : 0.825) + lift * (0.072 / 0.097);
        cross = s * 0.034 * Math.max(0, sway * s);
        lateral = s * 0.248;
        toe = s * 0.08;
      } else {
        // A strut in two halves. Roll through the flat sole, peel the heel
        // off, then flick the boot past the other ankle and lead with the heel.
        const cycle = (phase / tau + i * 0.5) % 1;
        const stance = Math.min(1, 2 * cycle);
        const pass = Math.max(0, 2 * cycle - 1);
        const reach = Math.cos(tau * cycle);
        const swing = Math.sin(Math.PI * pass);
        const stride = motion * (0.62 + 0.11 * smooth(speed, 7, 11));
        angle = stride * (cycle < 0.5 ? 2 * stance - 1 : 1 - 2 * smooth(pass, 0.09, 0.91));
        roll =
          motion *
          (cycle < 0.5
            ? -0.48 * (1 - smooth(stance, 0, 0.36)) + 0.62 * smooth(stance, 0.59, 1)
            : 0.62 + swing * 0.29 - 1.1 * smooth(pass, 0.26, 0.89));
        lift = motion * swing * (0.186 - 0.052 * Math.cos(Math.PI * pass));
        cross = s * motion * (0.085 * swing - 0.18 * Math.max(0, reach));
        lateral = s * (0.144 - 0.053 * motion * reach * reach) + sway * 0.035;
        toe = s * (0.08 + motion * (0.19 * swing + 0.15 * reach));
      }
      if (!shade) {
        const { kick, tiptoe } = footwork[i];
        const rest = 1 - motion;
        angle += rest * (0.83 * kick + 0.074 * tiptoe);
        roll += rest * (0.94 * kick + 0.48 * tiptoe);
        lift += rest * 0.141 * kick;
        cross += rest * s * 0.19 * kick;
        toe += rest * s * (0.21 * kick + 0.11 * tiptoe);
        lateral += rest * s * 0.057 * kick;
      }
      // Furthest contact of the tread, rounded edge or flat outsole.
      const down = Math.cos(roll) * (shade ? 1 : 0.84);
      const reach = Math.abs(Math.sin(roll)) * (shade ? 1 : 0.85);
      const sole = Math.max(
        0.1365 * down + reach * (roll > 0 ? 0.184 : 0.084),
        0.124 * down + reach * (roll > 0 ? 0.26 : 0.166),
        0.131 * down + reach * (roll > 0 ? 0.242 : 0.144),
      );
      hip.rotation.set(angle, 0, cross, 'ZXY');
      hip.position.set(lateral, sole + 0.455 * Math.cos(angle) * Math.cos(cross) + lift, 0);
      clearance = Math.min(clearance, lift);
      foot.rotation.set(roll, toe, 0, 'YXZ');
      foot.quaternion.premultiply(inverseHip.copy(hip.quaternion).invert());
    });
    // A throw can blend into a stride on the opposite foot at any time.
    for (const { hip } of boots) hip.position.y -= clearance;
    if (shade) {
      body.position.y = 0.55 + Math.abs(Math.cos(phase)) * motion * (calm ? 0.018 : 0.052);
      body.rotation.z = (calm ? 0.019 : 0.051) * sway;
      body.rotation.x = motion * 0.015;
    }
    return sway;
  }
  return { body, step, gait, footwork };
}

// Pigment stays on the cloth as it lifts. The gold spots open into eyes on a call.
function wingMaterial() {
  return new T.ShaderMaterial({
    uniforms: {
      openEye: { value: 0 },
      lift: { value: 0 },
      hem: { value: 0 },
      trail: { value: 0 },
      bend: { value: 0 },
    },
    side: T.DoubleSide,
    vertexShader: `
      ${bendCloth}
      attribute float drape;
      uniform float lift, hem, trail;
      varying vec2 cloth;
      varying vec3 local,nView;varying float outside,fold;
      void main(){
        cloth = uv;
        fold = drape;
        outside = abs(normal.z);
        // Pin the neckline while the rest of the wing swings about the shoulder.
        float a=lift;
        mat2 pin=mat2(cos(a),-sin(a),sin(a),cos(a));
        local=position;
        vec2 pivot=vec2(.27,-.085);
        vec2 pinned=mix(pin*position.xy,position.xy-pivot+pin*pivot,smoothstep(.056,.332,-position.y));
        // Delay the velvet edge behind the shoulder. Keep the clasp fixed.
        float edge = smoothstep(.2,1.,-position.y);
        pinned.x += hem * edge * edge;
        pinned.y += hem * edge * (.46 + position.z);
        vec3 n=normal;
        vec3 p=drapeWing(vec3(pinned,position.z+trail*edge),n);
        nView=normalMatrix*n;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.);
      }`,
    fragmentShader: `
      uniform float openEye, bend;
      varying vec2 cloth;
      varying float outside,fold;
      ${lighting}
      float edge(float x, float limit) {
        float aa = max(.009, fwidth(x) * .75);
        return smoothstep(limit-aa,limit+aa,x);
      }
      void main(){
        vec2 d = cloth - vec2(.422,.495);
        vec2 eye = vec2(.729*d.x-.684*d.y,.684*d.x+.729*d.y);
        float paint=mottling(local*79.)*(1.-smoothstep(.008,.024,length(fwidth(local))));
        float r = length(eye * vec2(1.119,.813))+.007*paint;
        float angle=atan(eye.y,eye.x);float petal = r + .019*cos(9.*angle+.51)+.011*sin(3.*angle+.21);
        vec3 purple = vec3(.105,.025,.16);
        vec3 pink = vec3(1.,.081,.268);
        vec3 amber = vec3(1.,.626,.034);
        vec3 col = mix(purple, vec3(.393,.053,.22), edge(r,.2));
        col = mix(col,vec3(1.,.49,.256),edge(petal,.279+.019*sin(3.*angle)));
        col = mix(col,purple,edge(r,.382));
        col=mix(col,vec3(1.,.523,.269),smoothstep(.342,.38,r)*smoothstep(.48,.72,cloth.y));
        col=mix(col,purple,smoothstep(.327,.41,r)*smoothstep(.68,.86,cloth.x));
        col=mix(purple,col,smoothstep(.207,.385,cloth.y));
        col = mix(col,pink,1.-edge(r,.212));
        col = mix(col,amber,1.-edge(r,.151));
        col = mix(col,vec3(1.,.98,.62),openEye*(1.-edge(r,.13)));
        col = mix(col,vec3(.089,.023,.046),1.-edge(length(eye * vec2(1.226+.32*openEye,.79)),.076));
        col += openEye * (1.-edge(length(d-vec2(.017,-.034)),.026));
        // Swept leading edge casts a violet shadow over the eyespot.
        float u=cloth.x;

        float lip=smoothstep(.018,.17,u);
        col*=1.-.57*lip*exp(-abs(fold)*21.);
        col=mix(col,purple,lip*(1.-edge(fold,0.)));
        float stripe=fold+.061+.018*sin(15.*u+.75);
        float dart=clamp((u-.366)*8.,0.,1.)*(1.-smoothstep(.461,.477,u));
        col = mix(col, pink, (1.-smoothstep(.744,.879,u))*lip*(1.-edge(abs(stripe+.026*dart),.025+.013*sin(11.*u)+.028*dart)));
        col+=vec3(.19,.066,.085)*exp(-abs(fold+.014)*139.)*lip;
        col*=1.-.68*exp(-abs(fold)*120.)*lip;
        col += smoothstep(.29,.49,paint)*vec3(.093,.049,.027);
        // Darken the wing root beneath the ruff and pick out the folds in the pile.
        float vein=sin(36.*atan(cloth.y,cloth.x)+1.8*cloth.y);
        float grain=1.-smoothstep(.012,.037,length(fwidth(cloth)));
        col *= 1.+grain*(.103*vein+.077*sin(86.*angle))*smoothstep(.115,.29,r);
        col *= .90 + .13*sin(cloth.x*4.) + .057*cos(cloth.y*17.);
        col = mix(purple, col, smoothstep(.02,.315,outside));
        if(!gl_FrontFacing) col=purple*.23;
        col*=.34+.66*smoothstep(0.,.046,u);
        col*=1.-.52*smoothstep(.738,.851,u)*smoothstep(.82,.924,cloth.y);
        vec3 pile=shadeToy(col,200.,.042,.56)*(.23+.96*smoothstep(.09,.45,cloth.y));
        // Keep a warm rim on the thin, upturned edge in bright dreams.
        float rim=smoothstep(.19,.54,bend)*smoothstep(.57,.86,cloth.y)*(1.-smoothstep(.04,.37,abs(normalize(nView).z)));
        gl_FragColor=vec4(mix(pile,vec3(.42,.073,.107),.61*rim),1.);
        #include <colorspace_fragment>
      }`,
  });
}

// Each half of the mantle is cut in one sweep from clasp to spine. The
// shoulder and side share vertices with the eye panels, including in flight.
function wing(lining = false) {
  const xyz: number[] = [],
    uv: number[] = [],
    drape: number[] = [],
    indices: number[] = [];
  const cols = 96,
    rows = 32;
  for (let j = 0; j <= rows + 5; j++) {
    const t = Math.min(1, j / rows);
    const roll = (Math.max(0, j - rows) * Math.PI) / 5;
    for (let i = 0; i <= cols; i++) {
      const u = (i * Math.PI) / cols;
      const side = Math.sin(u),
        front = (1 + Math.cos(u)) * 0.5;
      const scallop = Math.sqrt(0.008 + Math.abs(Math.sin(u * (lining ? 5 : 4))));
      const hemScallop = T.MathUtils.lerp(scallop, 1, T.MathUtils.smoothstep(side, 0.873, 1));
      const bottom = lining
        ? -0.013 -
          0.142 * side -
          0.11 * scallop +
          0.1 * Math.exp(-((side - 0.207) ** 2) * 24) -
          0.047 * Math.exp(-((side - 0.41) ** 2) * 106) +
          0.04 * side ** 6
        : 0.09 - 0.208 * Math.pow(side, 0.69) - 0.087 * hemScallop + 0.043 * side - 0.008 * (1 - front);
      const shoulder = 0.797 - 0.085 * Math.cos(u);
      const y = T.MathUtils.lerp(shoulder, bottom, t) - 0.018 * Math.sin(roll);
      const down = 0.765 - 0.035 * Math.cos(u) - y;
      const drop = T.MathUtils.clamp((0.794 - y) / 1.09, 0, 1);
      const bell = 1 - (1 - drop) ** 2.44;
      const split = lining
        ? 0.033 * front ** 3 * t ** 3
        : (0.072 * front ** 4 - 0.02 * (1 - front) ** 4) * t * t +
          (0.166 * front ** 4 - 0.116 * (1 - front) ** 4) * t ** 6;
      const a = u + split;
      const flute =
        (0.009 + 0.006 * drop) * Math.cos(lining ? 10 * u : 8 * u) * drop +
        (0.032 + 0.049 * side ** 10) * t ** 6 +
        0.02 * (1 - Math.cos(roll));
      const r = lining ? -0.052 + 0.047 * side ** 9 * t ** 4 : 0;
      const x = (0.254 + 0.584 * bell + r - flute - 0.03 * t ** 7 * side ** 7) * Math.sin(a);
      const z = (0.301 + 0.196 * bell + 0.72 * r - 0.76 * flute) * Math.cos(a);
      // Unroll the paint around the outside instead of stretching the pupil.
      const width = x + 0.064 * side ** 5;
      const fold =
        down -
        (0.045 +
          0.202 * (1 - Math.exp(-5 * width)) +
          0.079 * width +
          0.37 * width ** 3 +
          3.14 * Math.max(0, width - 0.52) ** 2);
      const raised = lining ? 0 : 0.029 * Math.exp(-Math.abs(fold + 0.034) * 15);
      xyz.push(x + raised * Math.sin(a), y - 0.765, z + raised * Math.cos(a));
      uv.push(width, lining ? t : down);
      drape.push(fold);
      if (i && j) {
        const b = j * (cols + 1) + i,
          a = b - cols - 1;
        indices.push(a - 1, b - 1, a, a, b - 1, b);
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  if (lining) {
    const colors = new T.Float32BufferAttribute(new Float32Array(xyz.length), 3);
    const plum = new T.Color(0x71295e);
    for (let i = 0; i < colors.count; i++) {
      const k = 0.53 + 0.49 * T.MathUtils.smoothstep(-xyz[i * 3 + 1] - 0.765, 0.09, 0.31);
      colors.setXYZ(i, k * plum.r, k * plum.g, k * plum.b);
    }
    geo.setAttribute('color', colors);
  } else geo.setAttribute('drape', new T.Float32BufferAttribute(drape, 1));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function plume(g: T.Group) {
  const arc = new T.CubicBezierCurve3(
    v(0, 0, 0),
    v(0.068, 0.407, 0),
    v(0.74, 0.441, 0.04),
    v(0.562, 0.085, 0.09),
  );
  mesh(g, new T.TubeGeometry(arc, 24, 0.019, 8), 0xffc337).position.z = 0.027;
  ball(g, 0xffb929, 0.562, 0.085, 0.117, 0.019);
  for (let i = 1; i < 19; i++) {
    const u = i / 19,
      p = arc.getPoint(u),
      tangent = arc.getTangent(u);
    const size = 0.015 + (0.107 + 0.01 * Math.cos(2.86 * i)) * Math.sin(u * Math.PI);
    for (const s of sides) {
      const a = Math.atan2(tangent.y, tangent.x) + s * 1.23;
      const dx = Math.cos(a),
        dy = Math.sin(a);
      const barb = new T.SphereGeometry(1, 9, 10);
      const pos = barb.attributes.position;
      for (let j = 0; j < pos.count; j++) {
        const t = (pos.getY(j) + 1) * 0.5;
        const reach = size * (s < 0 ? 1.81 : 1.61) * Math.sin(1.43 * t),
          bow = s * size * 1.08 * t * t * (1.749 - 0.749 * t);
        const w = (1.15 - 0.15 * t) * 0.029;
        const across = pos.getX(j) * w - bow;
        pos.setXYZ(
          j,
          p.x + dx * reach - dy * across,
          p.y + dy * reach + dx * across,
          p.z - pos.getZ(j) * w * 0.81,
        );
      }
      barb.computeVertexNormals();
      mesh(g, barb, s > 0 ? 0xffdb62 : 0xffbc2d);
    }
  }
}

// Lay short curved tufts around a continuous, scalloped collar. The fibres
// grow out of the same surface so that a close side view has no open gaps.
function ruff(body: T.Group) {
  const geo = new T.BufferGeometry(),
    xyz: number[] = [],
    rgb: number[] = [],
    normals: number[] = [],
    indices: number[] = [];
  const tuft = random(731);
  const tone = new T.Color(0xffdbce),
    p = v(0, 0, 0),
    normal = v(0, 0, 0);
  function vertex(a: number, b: number, extra: number, k: number) {
    const lobe = Math.cos(a * 11 + Math.PI);
    const size = 0.119 + 0.015 * lobe - 0.059 * Math.pow(Math.max(0, Math.cos(a)), 54);
    const r = size + extra;
    normal.set(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b));
    p.set(
      0.36 * Math.sin(a),
      0.753 -
        0.055 * Math.cos(a) +
        0.128 * Math.pow(Math.max(0, -Math.cos(a)), 0.78) -
        0.025 * Math.pow(Math.max(0, Math.cos(a)), 10),
      0.372 * Math.cos(a) + 0.06,
    ).addScaledVector(normal, r);
    xyz.push(p.x, p.y, p.z);
    normals.push(normal.x, normal.y, normal.z);
    const light = k * (0.945 + 0.071 * lobe);
    rgb.push(tone.r * light, tone.g * light, tone.b * light);
  }
  const loops = 100,
    steps = 16;
  for (let i = 0; i < loops; i++)
    for (let j = 0; j < steps; j++) {
      vertex((i * tau) / loops, (j * tau) / steps, 0, 1);
      const a = i * steps + j,
        b = i * steps + ((j + 1) % steps),
        c = (a + steps) % (loops * steps),
        d = (b + steps) % (loops * steps);
      indices.push(a, c, b, b, c, d);
    }
  for (let i = 0; i < 2200; i++) {
    const a = tau * tuft(),
      b = 4.4 * tuft() - 2.2,
      start = xyz.length / 3;
    const k = 0.907 + 0.285 * tuft();
    vertex(a - 0.017, b, -0.003, k);
    vertex(a + 0.017, b, -0.003, k);
    vertex(a + 0.064 * Math.sin(a * 11), b - 0.35, 0.008 + tuft() * 0.015, k);
    indices.push(start, start + 1, start + 2);
  }
  for (const [key, array] of Object.entries({ position: xyz, normal: normals, color: rgb }))
    geo.setAttribute(key, new T.Float32BufferAttribute(array, 3));
  geo.setIndex(indices);
  const mat = surface('velvet', 'fluff');
  mat.side = T.DoubleSide;
  mesh(body, geo, mat);
}

// Closed-form damped spring. Keep the velocity through interruptions,
// even when a new step or a turn starts halfway through a rebound.
function spring(decay: number, frequency: number) {
  let value = 0,
    velocity = 0;
  return (target: number, dt: number) => {
    const delta = value - target;
    const fade = Math.exp(-decay * dt);
    const c = Math.cos(frequency * dt);
    const s = Math.sin(frequency * dt) / frequency;
    const b = velocity + decay * delta;
    value = target + fade * (delta * c + b * s);
    velocity = fade * (velocity * c - (decay * b + frequency * frequency * delta) * s);
    return value;
  };
}

export function velvet(scene: T.Object3D) {
  const { body, step, gait, footwork } = walker(scene, false);
  const head = group(body, 0, 0.91);
  piece(
    body,
    (g) => {
      loft(
        g,
        0x52205c,
        [
          [-0.06, 0],
          [-0.052, 0.335, 0.31],
          [-0.037, 0.44, 0.345],
          [0.032, 0.428, 0.378],
          [0.337, 0.424, 0.385],
          [0.595, 0.386, 0.349],
          [0.84, 0.284, 0.294],
          [0.84, 0],
        ],
        (p, a) => {
          p.y += 0.035 * Math.sin(7 * a);
          p.x *= 1 + 0.055 * Math.cos(7 * a);
        },
        56,
      );
    },
    'velvet',
  );
  ruff(body);
  piece(
    head,
    (g) => {
      ball(g, 0x744690, 0, 0, 0, 0.342, 0.283, 0.327, 36);
      ball(g, 0x301c37, 0, -0.019, 0.136, 0.291, 0.236, 0.222, 36);
    },
    'velvet',
    (_x, y) => T.MathUtils.smoothstep(y, -0.18, 0.17) * 0.5 + 0.55,
    'hood',
  );
  const lamp = group(body, 0, 0.525, 0.533);
  piece(
    lamp,
    (g) => {
      ball(g, 0xce802c, 0, 0.057, -0.021, 0.044, 0.048, 0.049);
      mesh(g, new T.TorusGeometry(0.06, 0.014, 8, 22), 0xc6781b);
      ball(g, 0xc57818, 0, -0.083, 0, 0.051, 0.046, 0.051);
      for (const s of sides) {
        rod(g, 0x723719, v(0, -0.21 + s * 0.1, 0), v(0, -0.21 + s * 0.151, 0), 0.133, 0.072, 16);
        rod(g, 0xe09136, v(0, -0.21 + s * 0.098, 0), v(0, -0.21 + s * 0.12, 0), 0.132, 0.132, 24);
        mesh(g, new T.TorusGeometry(0.124, 0.009, 8, 36), 0x612808, 0, -0.21 + s * 0.095, 0).rotation.x =
          Math.PI / 2;
        mesh(g, new T.TorusGeometry(0.128, 0.006, 8, 36), 0xffb941, 0, -0.21 + s * 0.109, 0).rotation.x =
          Math.PI / 2;
        cord(
          g,
          0x773714,
          0.012,
          v(s * 0.086, -0.1, 0.051),
          v(s * 0.104, -0.21, 0.078),
          v(s * 0.086, -0.32, 0.051),
        );
      }
    },
    'brass',
  );
  const light = new T.ShaderMaterial({
    uniforms: { glow: { value: 0 } },
    vertexShader: `
      varying vec3 direction;
      void main(){
        direction=normalMatrix*normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec3 direction;
      uniform float glow;
      void main(){
        float centre=pow(max(0.,normalize(direction).z),4.);
        vec3 c=mix(vec3(.96,.152,.012),vec3(1.,.86,.074),centre);
        gl_FragColor=vec4(mix(c,vec3(1.,1.,.87),glow*.8),1.);
        #include <colorspace_fragment>
      }`,
  });
  ball(lamp, light, 0, -0.21, 0, 0.121, 0.137, 0.121, 24);
  mesh(
    lamp,
    new T.OctahedronGeometry(0.036),
    new T.MeshBasicMaterial({ color: 0xffffde }),
    0,
    -0.211,
    0.124,
  ).scale.y = 1.47;

  const shape = wing();
  const lining = wing(true);
  const halves = sides.map((s) => {
    const side = group(body);
    side.scale.x = s;
    const headSide = group(head);
    headSide.scale.x = s;
    const antenna = group(headSide, 0.078, 0.174, 0.223);
    piece(antenna, plume, 'silk', () => 1.29);
    antenna.scale.x = 0.971;
    const eye = group(headSide, 0.121, -0.008, 0.344);
    eye.rotation.y = 0.335;
    const lid = new T.Shape();
    lid.moveTo(-0.073, 0.028);
    lid.bezierCurveTo(-0.035, 0.008, 0.022, 0.003, 0.053, 0.024);
    lid.bezierCurveTo(0.092, 0.043, 0.085, -0.03, 0.033, -0.05);
    lid.bezierCurveTo(-0.048, -0.08, -0.094, 0.023, -0.073, 0.028);
    mesh(eye, new T.ShapeGeometry(lid), new T.MeshBasicMaterial({ color: 0xffefce }));
    const wingRoot = group(side, 0, 0.765, 0);
    const pigment = wingMaterial();
    const mantle = mesh(wingRoot, shape, pigment);
    mantle.name = s === 1 ? 'Right wing' : 'Left wing';
    const under = { value: 0 };
    const liningPaint = surface('velvet', 'liningInside', under);
    liningPaint.side = T.DoubleSide;
    const skirt = mesh(side, lining, liningPaint, 0, 0.765, 0);
    skirt.scale.set(0.94, 1, 0.91);
    return { antenna, eye, wingRoot, pigment, skirt, under, billow: spring(10, 18) };
  });
  const lean = spring(12, 12);
  let open = 0,
    inhale = 0,
    exhale = 0,
    wasCalling = false;
  let previousYaw: number | undefined,
    bank = 0,
    momentum = 0,
    volley = 0;
  const strokes = sides.map(() => ({ scoop: 0, cast: 0, finish: 0, flick: 0 }));

  return (game: Flock, t: number, dt: number, call: boolean, calm: boolean, flow = 1) => {
    const p = game.player;
    const energy = calm ? 0.28 : 1;
    const breath = Math.sin(3 * t);
    // Quick intake, big downbeat, then conduct the two expanding rings.
    // The envelope reverses from its current pose even on a very short tap.
    if (call !== wasCalling) {
      if (call) inhale = 1 - open;
      else exhale = open;
      wasCalling = call;
    }
    inhale = Math.max(0, inhale - dt / 0.24);
    exhale = Math.max(0, exhale - dt / 0.36);
    open += (Number(call) - open) * (1 - Math.exp(-dt * 14));
    const tuck = smooth(inhale, 0.39, 0.8) * (1 - smooth(inhale, 0.8, 1));
    const bloom = Math.sin(Math.PI * smooth(inhale, 0, 0.53));
    const settle = Math.sin(Math.PI * smooth(exhale, 0, 0.84));
    const beat = t * tau * 1.3;
    const pulse = open * Math.sin(beat * 2);
    const flourish = open * Math.sin(beat);
    const spread = open * (1 - 0.86 * tuck);

    // Each throw has its own clock, shared with the passenger's flight.
    // The casting side draws back, whips forward, then trails the shoulder.
    let pull = 0,
      push = 0,
      follow = 0,
      twist = 0;
    strokes.forEach((stroke, i) => {
      const age = game.time - game.castAt[i];
      stroke.scoop = smooth(age, 0, 0.046) * (1 - smooth(age, 0.046, releaseTime));
      stroke.cast = smooth(age, 0.045, releaseTime) * (1 - smooth(age, 0.134, 0.283));
      stroke.finish = smooth(age, releaseTime, 0.182) * (1 - smooth(age, 0.182, 0.33));
      stroke.flick = smooth(age, 0.072, 0.154) * (1 - smooth(age, 0.154, 0.31));
      pull += stroke.scoop;
      push += stroke.cast;
      follow += stroke.finish;
      twist += sides[i] * (0.33 * stroke.scoop - 0.38 * stroke.cast - 0.14 * stroke.finish);
    });

    // Pop up on both toes to call. A throw balances on the opposing
    // foot and kicks the casting heel out behind the cloak.
    // At full auto the wings carry the fast beats. Keep the head and
    // center of mass steadier, with a short transfer between planted feet.
    const [left, right] = game.castAt;
    const rapid =
      game.thrown > 1 && Math.abs(right - left) < 0.22 && game.time - Math.max(left, right) < 0.23;
    volley += (Number(rapid) - volley) * (1 - Math.exp(-dt * 17));
    const poise = 1 - 0.48 * volley;
    twist *= poise;
    pull *= poise;
    push *= poise;
    follow *= poise;
    const toes = energy * (0.81 * spread + 0.16 * pulse + 0.19 * bloom);
    footwork.forEach((foot, i) => {
      const returning = game.castAt[i] < game.castAt[1 - i];
      const plant = returning ? smooth(game.time - game.castAt[i], 0.184, 0.235) : 0;
      foot.kick = energy * strokes[i].flick * (1 - plant);
      foot.tiptoe = Math.max(0, toes * (1 - foot.kick) + 0.57 * energy * strokes[1 - i].cast);
    });
    const sway = step(p, dt, calm);
    const { phase, weight, speed } = gait;
    const idle = 1 - weight;
    const turn = p.angle - (previousYaw ?? p.angle);
    previousYaw = p.angle;
    // Integrate angle deltas so a 60 Hz steering update gives the same
    // response when several frames render between simulation steps.
    const delta = Math.atan2(Math.sin(turn), Math.cos(turn));
    bank = T.MathUtils.clamp(bank * Math.exp(-dt * 12) + weight * delta * 0.86, -1, 1);
    momentum += (speed - momentum) * (1 - Math.exp(-dt * 8));
    const brake = T.MathUtils.clamp((momentum - speed) / 5, -1, 1);

    // The footfalls lead the pelvis. The hood, lamp and feather tips arrive
    // progressively later so the captain feels soft and a bit top-heavy.
    const bob = -Math.cos(phase * 2 - 0.84) * weight;
    const nod = Math.sin(phase * 2 - 1.17) * weight;
    const stride = Math.cos(phase) * weight;
    const run = Math.min(1.22, speed / 7.8);
    const surge = lean(0.123 * run + 0.115 * brake, dt) * flow;
    const load = 0.077 * pull + 0.056 * tuck + 0.047 * settle;
    const rise = 0.065 * push + 0.053 * spread + 0.03 * bloom;
    const stretch = energy * (0.025 * bob + 0.012 * idle * breath + 0.51 * (rise - load) + 0.012 * pulse);
    body.scale.set(1 - stretch * 0.45, 1 + stretch, 1 - stretch * 0.45);
    body.position.set(
      energy * (0.042 * sway - 0.055 * twist),
      0.55 +
        energy *
          (weight * 0.031 +
            (0.042 + 0.018 * run * flow) * bob +
            idle * 0.012 * breath +
            rise -
            load +
            0.022 * pulse -
            0.039 * follow),
      energy * (0.08 * push - 0.044 * pull + 0.078 * brake * flow),
    );
    body.rotation.set(
      energy *
        (speed * 0.012 +
          surge +
          0.026 * nod +
          0.13 * brake +
          0.135 * tuck -
          0.116 * spread -
          0.158 * pull +
          0.23 * push +
          0.093 * follow),
      energy * (0.126 * stride + twist + 0.079 * flourish),
      energy * (-0.064 * sway - 0.205 * bank - 0.45 * twist + 0.061 * flourish),
      'YXZ',
    );
    head.rotation.set(
      -0.063 +
        energy *
          (0.047 * breath * idle -
            0.079 * weight -
            0.68 * surge +
            0.049 * bob -
            0.142 * spread +
            0.138 * tuck -
            0.13 * push +
            0.117 * follow),
      energy * (0.145 * Math.sin(t * 1.62) * idle - 0.18 * stride + 0.22 * bank - 0.58 * twist),
      energy * (0.071 * Math.sin(t * 2.8) * idle + 0.069 * stride + 0.11 * bank - 0.11 * flourish),
    );
    lamp.rotation.set(
      energy *
        (-0.14 * weight - surge - 0.118 * nod - 0.33 * spread - 0.34 * follow - 0.31 * Math.max(brake, 0)),
      0,
      energy * (0.256 * sway + 0.085 * Math.sin(t * 3.5) - 0.56 * twist - 0.22 * bank + 0.16 * flourish),
    );
    light.uniforms.glow.value = Math.min(1, open * 0.83 + pulse * 0.17 + 0.96 * push);

    const blink = smooth(Math.abs(((t + 0.7) % 4) - 2), 0.023, 0.134);
    halves.forEach(({ antenna, eye, wingRoot, pigment, skirt, under, billow }, i) => {
      const s = sides[i];
      const { scoop, cast, finish, flick } = strokes[i];
      const opposite = strokes[1 - i];
      // A broad wave on each stride, with a smaller kick on each footfall.
      // Let the outside wing catch more air in a turn.
      const drift = billow(0.4 * run - 0.42 * brake - 0.16 * s * bank, dt);
      const wake = flow * (1 - 0.48 * spread) * (1 - 0.7 * cast);
      const wave = run * (0.141 * s * Math.sin(phase - 1.03) + 0.115 * Math.cos(phase * 2 - 1.92));
      const sail = T.MathUtils.clamp(wake * (drift + wave), -0.15, 0.73);
      const flutter = open * Math.sin(beat * 2 - 0.78 + s * 0.42);
      antenna.rotation.z =
        -0.055 +
        energy *
          (0.21 * spread +
            0.065 * breath +
            0.117 * flutter +
            0.21 * bloom -
            0.17 * tuck +
            s * (0.093 * sway - 0.21 * bank) +
            0.32 * flick);
      antenna.rotation.x =
        energy * (-0.34 * weight - 0.143 * nod - 0.31 * push + 0.53 * follow + 0.21 * brake - 0.157 * pulse);
      eye.scale.y = 0.06 + 0.94 * blink * (1 - 0.88 * tuck) * (1 - 0.6 * scoop) * (1 - 0.32 * spread);
      const sweep =
        (calm ? 0.38 : 0.69) * cast + energy * (0.15 * scoop + 0.112 * finish + 0.125 * opposite.scoop);
      wingRoot.rotation.z =
        spread * (0.54 - (calm ? 0.17 : 0.32) * cast) +
        sweep +
        energy *
          (0.013 * breath +
            weight * 0.056 +
            0.24 * sail +
            0.039 * s * sway +
            0.102 * flutter +
            0.062 * s * flourish +
            0.167 * bloom -
            0.038 * settle);
      wingRoot.rotation.x =
        0.012 +
        energy * (0.034 * weight + 0.07 * spread + 0.21 * scoop - 0.34 * flick + 0.153 * opposite.cast);
      skirt.rotation.x =
        energy *
        (0.088 * weight -
          0.026 * s * stride +
          0.047 * nod -
          0.086 * flick +
          0.18 * opposite.cast +
          0.16 * scoop);
      pigment.uniforms.bend.value = energy * sail;
      under.value = energy * (sail - 0.32 * Math.max(0, sail) - 0.055 * wake * run);
      pigment.uniforms.openEye.value = open;
      pigment.uniforms.lift.value = wingRoot.rotation.z;
      pigment.uniforms.hem.value =
        energy * (0.024 * nod + 0.21 * wake * wave + 0.051 * pulse + 0.113 * (flick - cast) + 0.052 * settle);
      pigment.uniforms.trail.value =
        energy * (-0.065 * weight + 0.036 * s * stride - 0.163 * cast + 0.126 * finish - 0.049 * flutter);
    });
  };
}

function passenger(parent: T.Group, tint: number, x: number, y: number, z: number, r: number) {
  const head = group(parent, x, y, z);
  const top = r > 0.24;
  head.scale.setScalar(r);
  piece(
    head,
    (g) => {
      ball(g, tint, 0, 0, 0, 1, 1.08, 1, 32);
      for (const s of sides) {
        ball(g, ink, s * 0.345, 0.068, 0.94, 0.174, top ? 0.238 : 0.312, 0.119);
        ball(g, cream, s * 0.345 - 0.038, 0.15, 1.025, 0.035);
      }
      rod(g, tint, v(0.32, 0.84, 0.22), v(top ? 0.34 : 0.931, top ? 1.617 : 1.41, 0.235), 0.064);
      ball(g, 0xffdc22, top ? 0.34 : 0.931, top ? 1.617 : 1.41, 0.235, top ? 0.172 : 0.277);
    },
    'silk',
    (_x, y) => 0.39 + 0.61 * T.MathUtils.smoothstep(y, -0.88, 0.41),
  );
  return head;
}

export function trio(scene: T.Object3D) {
  const { body, step } = walker(scene, true);
  const teal = 0x40b1bd,
    trim = 0x8ac4bf,
    orange = 0xf57426;
  const coat = group(body);
  piece(
    coat,
    (g) => {
      // Scallop the lower hem over the moving boots and both rear vents.
      const skirt: Section[] = [
        [0.055, 0],
        [0.03, 0.36, 0.29],
        [-0.189, 0.53, 0.427],
        [-0.213, 0.573, 0.456],
        [-0.2, 0.597, 0.47],
        [-0.172, 0.601, 0.473],
        [-0.09, 0.574, 0.45],
        [0.064, 0.524, 0.411],
        [0.24, 0.48, 0.378],
        [0.43, 0.433, 0.347],
        [0.63, 0.43, 0.349],
        [0.714, 0.414, 0.345],
        [0.77, 0.385, 0.335],
        [0.836, 0.341, 0.296],
        [0.87, 0.298, 0.25],
        [0.87, 0],
      ];
      const vent = (p: T.Vector3, a: number) => {
        const hem = T.MathUtils.smoothstep(0.26 - p.y, 0, 0.44);
        const side = Math.abs(p.x);
        if (p.z < 0) p.y += 0.385 * hem * Math.pow(Math.max(0, 1 - Math.abs(side - 0.203) / 0.152), 1.21);
        else
          p.y +=
            hem *
            (0.039 * Math.sin(a * 5 - 0.07) +
              0.026 * Math.cos(a * 8) +
              0.053 * Math.max(0, 1 - Math.abs(p.x + 0.133) / 0.09));
        p.z += 0.018 * hem * Math.cos(7 * a);
        if (p.z > 0) p.y += 0.044 * hem * Math.sin(a * 3 + 0.61);
        p.y += 0.051 * hem;
        p.x *= 1 + 0.042 * hem;
        if (p.z > 0) p.z -= 0.009 * hem;
      };
      loft(g, teal, skirt, vent, 96);
      loft(
        g,
        0x83b6b8,
        [
          [-0.213, 0.572, 0.457],
          [-0.201, 0.6, 0.472],
          [-0.183, 0.602, 0.474],
        ],
        vent,
        96,
      );
      cord(
        g,
        0x296f79,
        0.006,
        v(0, 0.777, -0.284),
        v(0, 0.563, -0.343),
        v(0, 0.426, -0.337),
        v(0, 0.205, -0.39),
        v(0, -0.113, -0.462),
      );
      cord(
        g,
        0x126775,
        0.015,
        v(-0.123, -0.139, 0.429),
        v(-0.121, 0.066, 0.409),
        v(-0.134, 0.433, 0.34),
        v(-0.134, 0.603, 0.326),
      );
      cord(
        g,
        trim,
        0.009,
        v(-0.107, -0.138, 0.436),
        v(-0.111, 0.066, 0.41),
        v(-0.125, 0.433, 0.347),
        v(-0.122, 0.603, 0.342),
      );
    },
    'felt',
    (x, y, z) =>
      0.59 +
      0.41 * T.MathUtils.smoothstep(0.76 - y, 0, 0.236) -
      0.28 * Math.exp(-80 * ((x - 0.276) ** 2 + (y - 0.198) ** 2 + (z - 0.34) ** 2)),
    'coat',
  );
  // The two sides fold across each other. A rolled rim and a dark inner
  // facing give the neck real thickness even when viewed from above.
  piece(
    coat,
    (g) => {
      // Relax the back of the collar against the nape and turn the front
      // edge down in a V. Keep the lining inside, especially at the point.
      const sections: Section[] = [
        [0.607, 0.362, 0.312],
        [0.674, 0.405, 0.353],
        [0.791, 0.418, 0.371],
        [1.033, 0.485, 0.425],
        [1.091, 0.499, 0.432],
        [1.116, 0.484, 0.426],
        [1.104, 0.46, 0.401],
        [1.076, 0.451, 0.393],
        [0.856, 0.372, 0.31],
        [0.655, 0.332, 0.27],
        [0.607, 0.362, 0.312],
      ];
      const foldCollar = (p: T.Vector3, a: number) => {
        const f = Math.max(0, Math.cos(a)),
          lower = Math.max(0, p.y - 0.607) / 0.509;
        const fold = Math.pow(f, 3.4) * lower;
        p.y -= 0.318 * fold - 0.027 * fold * Math.sin(4 * a);
        p.y += 0.063 * (1 - lower) * (1 - f) + 0.077 * (1 - f);
        p.z += 0.092 * Math.pow(f, 6.0) - 0.074 * fold * Math.max(0, Math.sin(3 * a));
        p.x -= 0.046 * fold;
        const tip = Math.max(0, Math.sin(2 * a)) * fold;
        p.z += 0.01 * tip;
        p.x += 0.179 * tip;
      };
      loft(g, teal, sections, foldCollar, 72);
      loft(
        g,
        trim,
        [
          [1.089, 0.501, 0.436],
          [1.119, 0.485, 0.428],
          [1.107, 0.46, 0.401],
        ],
        foldCollar,
        72,
      );
      // Turn one corner across the button line, following the neck in plan.
      loft(
        g,
        0x53b3b6,
        [
          [0, 0.002, 0.002],
          [0.084, 0.035, 0.016],
          [0.2, 0.089, 0.021],
          [0.35, 0.124, 0.024],
          [0.56, 0.188, 0.021],
          [0.73, 0.062, 0.014],
          [0.9, 0.037, 0.01],
          [1, 0.002, 0.002],
        ],
        (p) => {
          const t = p.y,
            w = p.x;
          const a = -0.291 + 1.64 * t + 1.21 * w;
          const radius = 0.444 + 0.175 * Math.sin(t * Math.PI) * (1 - t) + p.z;
          p.x = Math.sin(a) * radius;
          p.z = Math.cos(a) * radius;
          p.y = 0.659 + 0.495 * t + 0.017 * Math.sin(6.1 * t) - 0.59 * w;
        },
      );
    },
    'felt',
    (_x, y, z) =>
      0.6 + 0.39 * T.MathUtils.smoothstep(y, 0.684, 1.12) + 0.19 * T.MathUtils.smoothstep(z, 0.35, 0.46),
    'lining',
  );
  piece(
    coat,
    (g) => {
      for (let j = 0; j < 3; j++) {
        const button = group(g, -0.048, 0.013 + 0.325 * j, [0.482, 0.39, 0.484][j]);
        button.rotation.x = j === 0 ? 0.348 : 0.175;
        ball(button, 0xa23b15, 0, 0, -0.011, 0.088, 0.088, 0.024, 20);
        ball(button, orange, 0, 0, 0.003, 0.076, 0.076, 0.021, 20);
        mesh(button, new T.TorusGeometry(0.071, 0.012, 8, 28), 0xff8d3c, 0, 0, 0.014);
        for (const s of sides) ball(button, 0x612414, 0.019 * s, 0, 0.023, 0.011, 0.012, 0.006);
      }
    },
    'silk',
  );
  piece(
    coat,
    (g) => {
      // Broad flat leather strap from the satchel over the opposite shoulder.
      const path = new T.CatmullRomCurve3([
        v(-0.392, 0.18, 0.333),
        v(-0.319, 0.35, 0.333),
        v(-0.201, 0.538, 0.341),
        v(-0.068, 0.626, 0.38),
        v(0.221, 0.705, 0.257),
        v(0.366, 0.732, 0.165),
        v(0.425, 0.733, -0.034),
        v(0.379, 0.743, -0.194),
        v(0.297, 0.71, -0.272),
        v(0.212, 0.628, -0.322),
        v(0.042, 0.492, -0.335),
        v(-0.108, 0.385, -0.366),
        v(-0.284, 0.288, -0.325),
        v(-0.403, 0.207, -0.263),
        v(-0.492, 0.159, -0.157),
        v(-0.538, 0.164, 0.022),
        v(-0.476, 0.16, 0.331),
      ]);
      const strap = new T.TubeGeometry(path, 72, 1, 12);
      const pos = strap.attributes.position;
      for (let j = 0; j <= 72; j++) {
        const t = j / 72,
          center = path.getPointAt(t),
          along = path.getTangentAt(t);
        const broad = v(center.x, 0, center.z).cross(along).normalize(),
          out = along.clone().cross(broad);
        for (let i = 0; i <= 12; i++) {
          const a = (i * tau) / 12;
          const p = center
            .clone()
            .addScaledVector(broad, -0.045 * Math.cos(a))
            .addScaledVector(out, 0.011 * Math.sin(a));
          // Wrap both edges over the flared skirt, including the side return.
          const flare = Math.max(0, 0.573 - p.y);
          const width = 0.429 + 0.402 * flare * flare,
            depth = 0.349 + 0.235 * flare * flare;
          const scale = (1.036 + 0.024 * Math.sin(a)) / Math.hypot(p.x / width, p.z / depth);
          const contact = scale * (1 - 0.05 * T.MathUtils.smoothstep(p.y, 0.708, 0.806));
          pos.setXYZ(j * 13 + i, p.x * contact, p.y, p.z * contact);
        }
      }
      strap.computeVertexNormals();
      mesh(g, strap, orange);
      const bag = group(g, -0.452, 0.124, 0.307);
      bag.rotation.set(0.145, -0.702, -0.163);
      box(bag, 0xe95e14, 0, 0, 0, 0.288, 0.32, 0.12, 0.036);
      box(bag, orange, 0, 0.061, 0.069, 0.296, 0.154, 0.058, 0.027);
      ball(bag, 0xfcb957, 0, 0.005, 0.104, 0.017, 0.017, 0.008);
      box(bag, 0xff873d, 0, -0.079, 0.078, 0.258, 0.14, 0.021, 0.01);
    },
    'silk',
    undefined,
    'leather',
  );
  const pocket = group(coat, 0.265, 0.116, 0.36);
  pocket.rotation.y = 0.158;
  piece(
    pocket,
    (g) => {
      loft(g, teal, [
        [-0.113, 0, 0],
        [-0.105, 0.095, 0.085],
        [-0.079, 0.144, 0.128],
        [-0.02, 0.161, 0.146],
        [0.174, 0.197, 0.178],
        [0.194, 0.195, 0.18],
        [0.19, 0.173, 0.157],
        [0.04, 0.133, 0.109],
        [0.027, 0, 0],
      ]);
      loft(g, trim, [
        [0.164, 0.197, 0.181],
        [0.193, 0.202, 0.184],
        [0.201, 0.19, 0.173],
        [0.195, 0.174, 0.158],
      ]);
      cord(
        g,
        0x62b3b7,
        0.006,
        v(-0.111, 0.16, 0.145),
        v(-0.09, -0.047, 0.116),
        v(0, -0.079, 0.122),
        v(0.09, -0.047, 0.116),
        v(0.111, 0.16, 0.145),
      );
    },
    'felt',
    undefined,
    'pocket',
  );
  const pink = passenger(coat, 0xff719a, -0.015, 1.16, 0.049, 0.289);
  pink.name = 'Lookout';
  piece(
    pink,
    (g) => {
      const cap = group(g, -0.129, 0.79, 0);
      cap.rotation.z = 0.384;
      loft(
        cap,
        0xcd1536,
        [
          [-0.19, 0],
          [-0.167, 0.94],
          [-0.12, 1.073],
          [-0.026, 1.145],
          [0.134, 1.13],
          [0.24, 1.026],
          [0.325, 0.873],
          [0.394, 0.482],
          [0.41, 0.047],
          [0.41, 0],
        ],
        (p) => {
          p.x -= 0.31 * p.y;
        },
      );
      ball(cap, 0xc61c41, -0.207, 0.481, 0, 0.123);
    },
    'velvet',
    (_x, y) => 0.52 + 0.48 * T.MathUtils.smoothstep(y, 0.38, 1),
    'cap',
  );
  const green = passenger(coat, 0xbcea34, 0.013, 0.925, 0.298, 0.184);
  const yellow = passenger(coat, 0xffc21d, 0.256, 0.348, 0.377, 0.17);
  const sleeves = sides.map((s) => {
    const sleeve = group(coat, 0.355 * s, 0.664, s < 0 ? 0.11 : 0.044);
    piece(
      sleeve,
      (g) => {
        loft(g, teal, [
          [-0.448, 0],
          [-0.428, 0.093],
          [-0.389, 0.145],
          [-0.355, 0.154],
          [-0.26, 0.163],
          [-0.127, 0.164],
          [-0.056, 0.147],
          [0.005, 0.117],
          [0.067, 0.069],
          [0.085, 0],
        ]);
        const cuff = group(g, 0, -0.326, 0);
        cuff.rotation.x = s < 0 ? 0.57 : -0.129;
        const rim = group(cuff, 0, 0.326, 0);
        loft(rim, 0x49b3b9, [
          [-0.59, 0.183],
          [-0.583, 0.192],
          [-0.561, 0.196],
          [-0.354, 0.185],
          [-0.337, 0.179],
          [-0.332, 0.155],
          [-0.339, 0.109],
          [-0.348, 0],
        ]);
        loft(rim, 0x10303c, [
          [-0.519, 0],
          [-0.523, 0.162],
          [-0.531, 0.164],
          [-0.584, 0.171],
          [-0.595, 0.17],
        ]);
        loft(rim, trim, [
          [-0.354, 0.186],
          [-0.337, 0.184],
          [-0.33, 0.166],
          [-0.334, 0.145],
        ]);
        loft(rim, trim, [
          [-0.595, 0.165],
          [-0.592, 0.185],
          [-0.574, 0.193],
        ]);
      },
      'felt',
      (_x, y) =>
        0.42 + 0.58 * T.MathUtils.smoothstep(-y, 0, 0.26) + 0.24 * T.MathUtils.smoothstep(-y, 0.566, 0.59),
      'cuff',
    );
    const tail = group(coat, s * 0.208, 0.011, -0.369);
    piece(
      tail,
      (g) => {
        cord(g, 0xc2eb1d, 0.063, v(0, 0, 0), v(0.006 * s, -0.1, -0.11), v(s * 0.049, -0.169, -0.168));
        ball(g, 0xc2eb1d, s * 0.049, -0.169, -0.168, 0.071);
      },
      'glaze',
    );
    return { sleeve, tail };
  });
  let stolen = 0,
    pop = 0;
  return (game: Flock, t: number, dt: number, calm: boolean) => {
    if (!game.rival) return;
    const sway = step(game.rival, dt, calm);
    pop = game.stolen > stolen ? 1 : Math.max(0, pop - dt * 4);
    stolen = game.stolen;
    const lag = Math.sin(t * 4.7) * (calm ? 0.04 : 0.106);
    coat.rotation.z = lag;
    pink.rotation.set(-0.063, 0.154 * Math.sin(t * 2.4) + 0.035 * sway, 0.028 * sway - lag);
    pink.position.y = 1.197 + 0.018 * Math.cos(t * 5) + pop * 0.074;
    green.position.x = 0.024 * Math.sin(t * 3.1) - 0.005 * sway - 0.006;
    green.rotation.z = -0.069 + 0.08 * sway;
    yellow.position.y = 0.373 + 0.013 * Math.sin(t * 5 + 1.3) + pop * 0.071;
    yellow.rotation.y = -0.036 + Math.sin(t * 3.8) * 0.35;
    sleeves.forEach(({ sleeve, tail }, i) => {
      const s = sides[i];
      sleeve.rotation.set(
        (s < 0 ? -1.041 : -0.683) + (s < 0 ? 0.056 : 0.09) * s * sway - 0.074 * pop,
        0,
        s * (0.412 + 0.25 * pop + lag * 0.6 + (s < 0 ? 0.32 : 0)),
      );
      tail.rotation.x = 0.057 * s * sway;
      tail.rotation.z = 0.102 * Math.sin(t * 6 + i);
    });
  };
}
