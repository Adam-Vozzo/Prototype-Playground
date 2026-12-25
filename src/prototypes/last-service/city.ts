import * as T from 'three';

/** All dimensions are in metres relative to the garage roof. Building tops are absolute. */
type Obstacle = { x: number; z: number; w: number; d: number; h: number };
type Batch = [T.Matrix4, T.Color][];
const pi = Math.PI;
const clamp = T.MathUtils.clamp;

function art(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c.getContext('2d', { willReadFrequently: true })!;
}
function texture(g: CanvasRenderingContext2D) {
  const t = new T.CanvasTexture(g.canvas);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

// Tileable low-frequency stain, concrete grain and vertical leaks in separate channels.
function stone(random: () => number) {
  const n = 512,
    size = n * n;
  const data = new Uint8Array(size * 4);
  const noise = new Float32Array(size);
  for (let layer = 0; layer < 3; layer++) {
    noise.fill(0);
    let total = 0;
    for (let oct = 2; oct <= 512; oct *= 2) {
      const scale = layer === 0 ? 1 / Math.pow(oct, 0.42) : layer === 1 ? oct ** 0.17 : 1;
      const w = oct,
        h = layer === 2 ? Math.max(1, oct / 32) : oct;
      const source = Float32Array.from({ length: w * h }, random);
      total += scale;
      for (let y = 0; y < n; y++) {
        const v = (y * h) / n,
          j = Math.floor(v),
          t = v - j;
        for (let x = 0; x < n; x++) {
          const u = (x * w) / n,
            i = Math.floor(u),
            s = u - i;
          const a = j * w,
            b = ((j + 1) % h) * w,
            k = (i + 1) % w;
          noise[y * n + x] +=
            scale *
            ((source[a + i] * (1 - s) + source[a + k] * s) * (1 - t) +
              (source[b + i] * (1 - s) + source[b + k] * s) * t);
        }
      }
    }
    for (let i = 0; i < size; i++)
      data[i * 4 + layer] = clamp((noise[i] / total - 0.5) * 2.2 + 0.5, 0, 1) * 255;
  }
  const t = new T.DataTexture(data, n, n);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.magFilter = T.LinearFilter;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

// Relief, blind slats, missing panes and light bled through the original steel window frames.
function glazing(random: () => number) {
  const g = art(1024, 1024);
  g.fillStyle = '#000';
  g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 64; i++) {
    const x = (i % 8) * 128,
      y = (i >> 3) * 128;
    const lit = random() > 0.23,
      high = random() > 0.49;
    const h = high ? 68 : 42,
      top = 96 - h;
    g.save();
    g.translate(x, y);
    g.fillStyle = lit ? '#666' : '#111';
    g.shadowColor = lit ? '#888' : '#070707';
    g.shadowBlur = 21;
    g.fillRect(10, top, 106, h);
    g.shadowBlur = 0;
    g.fillStyle = '#040404';
    g.fillRect(8, top - 2, 110, h + 5);
    const count = high ? 5 : 8;
    for (let j = 0; j < count; j++) {
      const w = 104 / count,
        start = 12 + w * j;
      const light = lit && random() > 0.1;
      const bright = light ? 0.35 + random() * 0.65 : 0.07;
      g.globalAlpha = bright;
      g.fillStyle = '#fff';
      g.fillRect(start, top, w - 2, h);
      g.globalAlpha = 1;
      if (high && random() > 0.25) {
        const rad = g.createLinearGradient(start, top, start + w, top + h);
        rad.addColorStop(0, '#00000022');
        rad.addColorStop(0.4, '#040404fa');
        rad.addColorStop(1, '#00000088');
        g.fillStyle = rad;
        g.fillRect(start + 2, top + 2, w - 6, h - 6);
      }
      g.fillStyle = '#111111be';
      g.fillRect(start, top, w - 2, random() * h * 0.3);
      for (let k = 0; k < 4; k++)
        g.fillRect(start + random() * w, top + h, random() * w * 0.6, -random() * h * 0.24);
      g.fillStyle = '#111';
      g.fillRect(start, top + h * 0.33, w, 2);
    }
    g.restore();
  }
  for (let i = 0; i < 90000; i++) {
    g.fillStyle = '#00000022';
    g.fillRect(random() * 1024, random() * 1024, random() * 2, random() * 10);
  }
  return texture(g);
}

const vert = `
  varying vec3 p,n,c,edgeDist;
  void main() {
    vec4 pos=instanceMatrix*vec4(position,1.);
    vec3 scale=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
    edgeDist=(.5-abs(position))*scale;
    n=normalize(mat3(instanceMatrix)*(normal/scale));p=pos.xyz;c=instanceColor;
    gl_Position=projectionMatrix*viewMatrix*pos;
  }`;
const haze = `
  uniform float dawn;
  uniform sampler2D stone;
  vec3 sky(vec3 dir) {
    // The river lights the low clouds from below. Long ribbons of airborne
    // silt split the nacreous band into dark and copper layers before dawn.
    float h=dir.y;
    vec2 uv=dir.xz/max(.06,abs(h)+.04)*.071;
    float cloud=texture2D(stone,uv).r;
    float bank=texture2D(stone,vec2(dir.x*.34+dir.z*.17,h*3.7)).r;
    float band=exp(-abs(h-.064-.031*bank)*7.);
    float gleam=pow(max(dot(dir,normalize(vec3(.21,.12,-1.))),0.),10.);
    vec3 zenith=mix(vec3(.025,.029,.116),vec3(.122,.242,.384),dawn);
    vec3 vault=mix(zenith,vec3(.234,.528,.62),exp(-max(h,0.)*3.9)*(.47+.75*cloud));
    vec3 pearl=mix(vec3(.35,.76,.77),vec3(1.,.78,.52),gleam*.77+dawn*.21);
    vault=mix(vault,pearl,band*(.47+.53*bank));
    vault+=band*gleam*vec3(.54,.24,.14)*(.28+bank);
    vec3 sea=mix(vec3(.26,.73,.72),vec3(.86,.94,.83),dawn);
    sea=mix(sea,vec3(.99,.64,.39),smoothstep(.73,1.,dawn));
    return mix(vault,sea*(.92+.16*cloud),1.-smoothstep(-.43,.025,h));
  }
  vec3 fog(vec3 col,vec3 pos) {
    float d=length(pos-cameraPosition);
    vec3 ray=normalize(pos-cameraPosition);
    float ash=1.-exp(-pow(d*(.0034+dawn*.0013),1.7));
    float deep=smoothstep(27.,100.,-pos.y+texture2D(stone,pos.xz*.009).r*29.);
    vec3 mist=mix(vec3(.26,.73,.72),vec3(.86,.94,.83),min(1.,dawn*1.42));
    mist=mix(mist,vec3(.91,.59,.29),smoothstep(.72,.99,dawn));
    return mix(mix(col,mist,deep),sky(ray),ash);
  }
`;
const frag =
  haze +
  `
  varying vec3 p,n,c,edgeDist;
  uniform sampler2D offices;
  uniform sampler2D darkness;
  uniform float clock;
  float hash(vec2 q) {return fract(sin(dot(q,vec2(15.73,61.13)))*591.25);}
  float joint(vec2 uv) {
    vec2 f=abs(fract(uv)-.5);
    return smoothstep(.466,.498,max(f.x,f.y));
  }
  vec3 lamp(vec3 light,vec3 col,float h,vec2 jitter) {
    vec3 toLamp=light-p;
    float spread=dot(toLamp,toLamp);
    vec3 r=reflect(normalize(p-cameraPosition),vec3(0.,1.,0.));
    vec3 delta=normalize(toLamp)-r;
    delta.xz+=jitter;
    float streak=dot(delta*vec3(1.,.24,1.),delta*vec3(1.,.24,1.));
    return col*(h/(h+spread)+.62/(1.+streak*90.)*h*8./(h*8.+spread));
  }
  void main(){
    vec3 col=c;
    vec3 norm=abs(n);
    bool up=norm.y>.75;
    vec2 uv=up?p.xz:vec2(norm.x>norm.z?p.z:p.x,p.y);
    vec3 a=texture2D(stone,uv*.126).rgb;
    vec3 b=texture2D(stone,uv*.49).rgb;
    float dirt=clamp(.07+.73*a.r+.56*b.g+.27*b.r+.29*a.b,.24,1.5);
    #ifdef DEPTH
      float slit=texture2D(offices,uv/vec2(23.,18.)).r;
      col=vec3(.05,.105,.088)*dirt*(.6+.4*n.z)+c;
      if(!up)col+=vec3(.25,.34,.23)*slit*(.16+.6*a.r);
      else col*=1.6;
    #endif
    #ifdef REED
      float rib=sin(atan(n.z,n.x + .00001)*24.);
      float belt=smoothstep(.43,.475,abs(fract(p.y*.167)-.5));
      float glow=pow(max(0.,dot(normalize(n),normalize(vec3(-.25,.06,1.)))),12.);
      col=c*(.12+.13*dawn+.12*n.y+.094*n.z+.11*n.x+.08*rib+.26*glow)*(.85+.17*dirt);
      col*=dirt*(.43+.66*a.b)*(1.-.59*belt);
      col+=vec3(.25,.38,.37)*glow*.2;
      float rivet=step(.41,abs(fract(atan(n.z,n.x + .00001)*3.82)-.5));
      col+=vec3(.39,.30,.18)*belt*rivet*a.r;
    #endif
    #ifdef FACADE
      // The organ lofts span three storeys. The arched gallery is recessed
      // inside a ribbed copper frame with a thin porcelain inner moulding.
      vec2 metre=uv/vec2(4.8,c.z>.9?16.:c.g>.86?12.:8.);
      vec2 cell=fract(metre);
      float dx=abs(cell.x-.5);
      float arch=max(length(vec2(dx,max(cell.y-.79,0.)*2.5)),(.22-cell.y)*2.);
      float rib=smoothstep(.44,.47,arch)+.42*smoothstep(.39,.403,arch);
      float wear=.17+.38*a.b+.12*dawn+.21*n.z;
      float flute=.78+.22*sin(cell.x*32.);
      vec3 frame=vec3(.37,.56,.51)*dirt*wear*flute;
      vec3 inset=vec3(.045,.096,.128)*(.34+.71*dirt);
      float line=1.-smoothstep(.006,.018,abs(arch-.415));
      vec3 edge=vec3(.59,.52,.31)*line*(.14+.81*a.r)*(.29+.76*b.g);
      float window=texture2D(offices,uv/vec2(38.4,32.)).r;
      float row=hash(vec2(floor(uv.y*.25),floor(metre.x)));
      float intensity=.1+smoothstep(.41,.59,row)*.93;
      vec3 light=mix(c,vec3(1.,.68,.32),.62*smoothstep(.6,1.,dawn))*intensity*window;
      col=up?frame:frame*rib+edge+(inset+light*(.83+.38*b.r))*(1.-smoothstep(.35,.39,arch));
    #endif
    #ifdef SURFACE
      vec2 tile=uv/vec2(2.45,1.65);
      float seam=joint(tile+.006*b.r);
      float edge=joint(tile+.016*b.g);
      float normalLight=.28+.28*n.y+.13*n.z-.1*n.x;
      if(p.z< -241.&&abs(p.x)<11.&&p.z> -266.&&p.y<17.) {
        normalLight*=.29+1.7*smoothstep(0.,9.,9.-length(p.xz-vec2(0.,-252.)));
      }
      if(p.z>4.&&p.z<15.&&abs(p.x+10.)<4.7&&p.y<4.5){
        normalLight*=.61+1.4*smoothstep(0.,6.,6.-length(p.xz-vec2(-11.,10.)));
      }
      col=c*dirt*max(.1,normalLight+dawn*.26)*(.53+a.b*.71)*(1.-seam*.77+edge*.14);
      vec3 rim=abs(edgeDist)+abs(n);
      float lip=min(rim.x,min(rim.y,rim.z));
      float chip=1.-smoothstep(.0,.032,lip);
      col+=vec3(.13,.106,.076)*chip*smoothstep(.27,.76,b.g);
      col+=vec3(.047,.036,.021)*smoothstep(.69,.77,texture2D(stone,uv*vec2(2.,.13)).r);
      float stain=1.-smoothstep(.1,.4,a.r+.12*b.g);
      col=mix(col,col*vec3(.55,.31,.18),stain*.75);
      col*=.66+.56*b.g;
      if(p.z>4.&&p.z<15.&&abs(p.x+10.)<4.7&&p.y<4.5) {
        col*=vec3(.34,.97,.74);
        col+=vec3(.009,.148,.045)*exp(-.45*length(p-vec3(-10.,3.,10.)))*dirt;
      }
      if(p.z< -241.&&abs(p.x)<11.&&p.z> -266.&&p.y<17.) {
        col*=vec3(.21,.56,.74);
        col+=vec3(.015,.18,.14)*exp(-.27*length(p-vec3(0.,14.,-252.)))*dirt;
      }
      if(p.z< -241.&&abs(p.x)<11.&&p.y<17.&&p.z> -266.) {
        float shaft=1.-smoothstep(1.56,2.08,abs(p.z+254.-p.x*.43));
        col+=vec3(.31,.78,.72)*dirt*shaft*.31;
        if(p.y<12.1 && abs(p.x)>4. && abs(p.x)<8.){
          col=mix(col,vec3(.41,.55,.52)*dirt,.23)*(.61+.39*smoothstep(.01,.55,p.y-10.));
          col*=.54+.46*smoothstep(.02,.095,abs(n.y));
        }
        col+=vec3(.58,.087,.028)*dirt*exp(-.66*abs(p.z+264.));
      }
      col+=vec3(.44,.104,.04)*exp(-.24*length(p.xy-vec2(-31.,4.)))*a.b;
      if(p.z< -241.&&abs(p.x)<11.&&p.y<17.)col+=vec3(.52,.092,.04)*exp(-.44*length(p-vec3(0.,13.,-265.)))*a.b;
    #endif
    #ifdef DECK
      vec2 tile=uv/vec2(2.38,2.47);
      bool office=p.x< -5.5&&p.z>=5.&&p.z<15.&&p.x> -14.5;
      bool lobby=p.z< -242.&&abs(p.x)<11.&&p.z> -266.;
      if(lobby||office) {
        tile=uv*2.;
        col=mix(vec3(.17,.09,.058),vec3(.58,.56,.44),mod(floor(tile.x)+floor(tile.y),2.));
      }
      float crack=joint(tile+.034*b.r+.014*b.g);
      float wear=hash(floor(tile));
      float drips=texture2D(stone,uv*vec2(.54,.12)).g;
      float wet=smoothstep(.34,.6,a.r+.22*b.g);
      float water=texture2D(stone,uv*.12+clock*.018).g;
      float ripple=water*.15+b.g*.46;
      vec2 jitter=vec2(ripple-.31,b.b*.21-.1);
      vec3 light=vec3(.03,.055,.045);
      if(p.z> -26.) {
        light+=lamp(vec3(-15.,10.,-27.),vec3(.95,.24,.093),56.,jitter);
        light+=lamp(vec3(6.,4.,-3.),vec3(.28,.67,.57),17.,jitter);
        light+=lamp(vec3(-10.,3.,9.),vec3(.16,.95,.45),19.,jitter);
        light+=lamp(vec3(-5.,4.,-1.),vec3(.51,.67,.33),14.,jitter);
      } else if(p.z< -204.) {
        light+=lamp(vec3(0.,13.,-251.),vec3(.12,.81,.72),68.,jitter);
        light+=lamp(vec3(2.,17.,-241.),vec3(.82,.24,.065),49.,jitter);
        light+=lamp(vec3(sign(p.x)*14.,12.,-222.),vec3(.22,.69,.56),31.,jitter);
      } else if(p.x>90.) {
        light+=lamp(vec3(145.,33.,-150.),vec3(.91,.18,.07),171.,jitter);
        light+=lamp(vec3(128.,22.,-129.),vec3(.34,.61,.5),62.,jitter);
      } else {
        float j=floor((-p.z-35.)/20.);
        for(int i=0;i<2;i++){
          float k=j+float(i);
          vec3 post=vec3(32.*sin(3.14159*(k+.5)/9.)+4.*(mod(k,2.)*2.-1.),p.y+6.,-35.-20.*k);
          light+=lamp(post,vec3(.66,.75,.37),16.,jitter)*smoothstep(0.,15.,19.-abs(p.z-post.z));
        }
      }
      float puddle=smoothstep(.51,.79,a.r*.68+drips*.17+b.r*.29);
      col=col*dirt*(.25+.15*dawn+.11*a.r)*(1.-.69*crack)*(.72+.36*wear);
      col+=light*(.11+.57*wet)*(.03+1.16*b.g)*(.18+.83*a.r);
      if(lobby||office){
        vec2 size=lobby?vec2(11.,12.):vec2(4.5,5.);
        vec2 diff=abs(p.xz-(lobby?vec2(0.,-254.):vec2(-10.,10.)))/size;
        float occ=1.-.91*smoothstep(.21,1.,max(diff.x,diff.y));
        col*=occ;
        if(office)col*=.11+.89*smoothstep(.32,1.16,length(max(abs(p.xz-vec2(-10.,10.3))-vec2(2.,.5),vec2(0.))));
      } else {
        vec3 ray=normalize(p-cameraPosition);
        vec2 reflected=p.xz+ray.xz*min(47.,7./max(.08,-ray.y))+jitter*4.;
        float silhouette=texture2D(offices,reflected/vec2(31.,23.)).r;
        col+=puddle*mix(vec3(.11,.151,.095),mix(vec3(.17,.32,.24),vec3(.38,.18,.061),smoothstep(.72,1.,dawn)),dawn)*(.17+silhouette*2.5);
        col*=.63+.43*drips;
      }
      if(office||lobby)col*=vec3(.59,1.,1.24);
      if(p.z< -25.&&p.z> -205.&&p.x<60.){
        float x=abs(p.x-32.*sin(3.14159*(-p.z-25.)/180.));
        float broken=step(.34,fract(p.z*.19));
        float paint=max((1.-smoothstep(.058,.088,x))*broken,1.-smoothstep(.08,.12,abs(x-5.88)));
        col=mix(col,vec3(.33,.268,.114)*dirt,paint*smoothstep(.22,.57,b.g));
        col*=vec3(.81,1.,1.22);
        col*=.78+.22*smoothstep(.15,.39,abs(x-1.05));
        // Cut into the outer edge, the ceramic tablets of a travelling signal.
        float scale=abs(fract((p.z+x*.68)*.62)-.5);
        float strip=(1.-smoothstep(.19,.24,scale))*smoothstep(4.91,5.,x)*(1.-smoothstep(5.55,5.62,x));
        float pulse=pow(.5+.5*cos((p.z+clock*14.)*.295),8.);
        vec3 marker=mix(vec3(.59,.124,.034),vec3(1.,.57,.25),pulse);
        col=mix(col,marker*(.46+.54*dirt),strip)+marker*.18*exp(-2.9*abs(x-5.27))*wet;
      }
      if(lobby && abs(p.x)<2.51 && abs(p.z+249.)<5.4) {
        // A frayed woven runner, with a broken diamond border.
        vec2 rug=abs(p.xz-vec2(0.,-249.));
        float ink=step(.61,abs(fract(rug.x*1.85)-.5)+abs(fract(rug.y*1.85)-.5));
        float border=min(2.51-rug.x,5.4-rug.y);
        if(border<.36)ink=step(.5,fract(border*9.));
        vec3 thread=mix(vec3(.31,.039,.026),vec3(.094,.046,.04),ink);
        col=mix(thread,col,smoothstep(.54,.88,b.g*.48+a.r*.42))*dirt*.83;
      }
      if(lobby) {
        // A louvred clerestory throws a diagonal wash across the aisle.
        float h=p.z+254.-p.x*.43;
        float projection=1.-smoothstep(1.7,2.09,abs(h));
        float bar=smoothstep(.048,.102,abs(fract(h*1.19)-.5));
        float grid=smoothstep(.02,.047,abs(fract(p.x*.37)-.5));
        float direct=projection*bar*grid*(1.-smoothstep(.4,10.,p.x));
        col=col*vec3(.71,.87,.95)*(.53+projection*.58)+
           direct*vec3(.28,.89,.78)*dirt*(.26+b.g*.23);
        col+=vec3(.7,.095,.044)*(.1+a.r*.25)*exp(-.56*abs(p.x+b.g*1.4-.7))*smoothstep(-1.,8.,-p.z-252.);
      }
      if(!lobby&&!office&&p.z> -206.&&p.x<80.){
        vec3 sunRay=normalize(cameraPosition-p);
        float spec=max(0.,dot(sunRay,normalize(vec3(-.187,.17,1.))));
        col+=vec3(.57,.87,1.)*pow(spec,50.)*puddle*(.12+wet*.25);
      }
      col*=.62+.58*texture2D(stone,uv*.94).g;
      col*=texture2D(darkness,vec2((p.x+65.)/256.,1.-(p.z+290.)*6./2048.)).r;
    #endif
    gl_FragColor=vec4(fog(col,p),1.);
  }`;

export function buildCity(scene: T.Scene) {
  let seed = 91291;
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const blocks: Obstacle[] = [];
  const wall = (x: number, z: number, w: number, d: number, h: number) => blocks.push({ x, z, w, d, h });
  const uni = {
    darkness: { value: new T.Texture() },
    dawn: { value: 0 },
    clock: { value: 0 },
    stone: { value: stone(rand) },
    offices: { value: glazing(rand) },
  };
  scene.fog = new T.FogExp2(0x112017, 0.0061);
  const hemi = new T.HemisphereLight(0xbdd9ca, 0x544e38, 1.45);
  const moon = new T.DirectionalLight(0xedffc0, 1.3);
  moon.position.set(-0.7, 0.9, 0.42);
  scene.add(hemi, moon);
  const dome = new T.Mesh(
    new T.SphereGeometry(1, 20, 12),
    new T.ShaderMaterial({
      uniforms: uni,
      side: T.BackSide,
      depthWrite: false,
      vertexShader:
        'varying vec3 ray;void main(){ray=position;gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;}',
      fragmentShader: haze + 'varying vec3 ray;void main(){gl_FragColor=vec4(sky(normalize(ray)),1.);}',
    }),
  );
  dome.frustumCulled = false;
  dome.renderOrder = -10;
  scene.add(dome);
  const mat = new T.Object3D();
  const mass: Batch = [],
    light: Batch = [],
    panes: Batch = [],
    pipes: Batch = [],
    deck: Batch = [],
    distant: Batch = [];
  const tar = 0x161b19,
    rust = 0x703423,
    steel = 0x485241,
    stoneGrey = 0x626045;
  function put(group: Batch, color: number) {
    mat.updateMatrix();
    group.push([mat.matrix.clone(), new T.Color(color).convertLinearToSRGB()]);
  }
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color = steel,
    group = mass,
    angle = 0,
  ) {
    mat.position.set(x, y, z);
    mat.rotation.set(0, angle, 0);
    mat.scale.set(w, h, d);
    put(group, color);
  }
  function pipe(
    x: number,
    y: number,
    z: number,
    X: number,
    Y: number,
    Z: number,
    r: number,
    color = steel,
  ) {
    const delta = new T.Vector3(X - x, Y - y, Z - z);
    mat.position.set((x + X) / 2, (y + Y) / 2, (z + Z) / 2);
    mat.scale.set(r, delta.length(), r);
    mat.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), delta.normalize());
    put(pipes, color);
  }
  function cable(
    x: number,
    y: number,
    z: number,
    X: number,
    Y: number,
    Z: number,
    sag: number,
    r = 0.05,
  ) {
    const pt = (n: number): [number, number, number] => [
      x + (X - x) * n,
      y + (Y - y) * n - sag * 4 * n * (1 - n),
      z + (Z - z) * n,
    ];
    for (let i = 0; i < 10; i++) pipe(...pt(i * 0.1), ...pt((i + 1) * 0.1), r, tar);
  }
  const halo = art(128, 128);
  const gradient = halo.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, '#fff');
  gradient.addColorStop(0.12, '#ffffff77');
  gradient.addColorStop(0.49, '#ffffff17');
  gradient.addColorStop(1, '#ffffff00');
  halo.fillStyle = gradient;
  halo.fillRect(0, 0, 128, 128);
  const glow = texture(halo);
  function bloom(x: number, y: number, z: number, c: number, size: number) {
    const sprite = new T.Sprite(
      new T.SpriteMaterial({
        map: glow,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        color: c,
      }),
    );
    sprite.position.set(x, y, z);
    sprite.scale.setScalar(size);
    scene.add(sprite);
  }
  function sign(
    label: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    yaw = 0,
    vertical = false,
  ) {
    const g = art(vertical ? 224 : label.length * 128, vertical ? label.length * 220 : 220);
    g.lineJoin = 'bevel';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '900 192px sans-serif';
    g.shadowColor = '#ff2505';
    for (let i = 0; i < label.length; i++) {
      const u = vertical ? 112 : 128 * i + 64,
        v = vertical ? 220 * i + 120 : 120;
      g.save();
      g.translate(u, v);
      g.scale(vertical ? 1.32 : 0.72, 1.18);
      for (const [line, blur, ink] of [
        [17, 48, '#f7301044'],
        [7, 20, '#ff3e1d'],
        [3, 7, '#ffd8a2'],
      ] as const) {
        g.shadowBlur = blur;
        g.lineWidth = line;
        g.strokeStyle = ink;
        g.strokeText(label[i], 0, 0, 142);
      }
      g.restore();
    }
    const neon = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({
        map: texture(g),
        blending: T.AdditiveBlending,
        transparent: true,
        depthWrite: false,
      }),
    );
    neon.position.set(x, y, z);
    neon.rotation.y = yaw;
    scene.add(neon);
  }
  const copper = 0x508983,
    ivory = 0xc6cca7,
    bronze = 0xb58a51;
  // Below the flood line only the intake pipes remain. Reuse the outer
  // shell, reducing the number of facets on the half-submerged outskirts.
  const reeds: Batch = [];
  function shaft(group: Batch, x: number, z: number, r: number, base: number, h: number, tone: number) {
    mat.position.set(x, (base + h) * 0.5, z);
    mat.rotation.set(0, 0, 0);
    mat.scale.set(r, h - base, r);
    put(group, tone);
  }
  for (let i = 0; i < 620; i++) {
    const x = rand() * 770 - 340,
      z = rand() * 750 - 490;
    const r = 2.5 + rand() * 3.12,
      top = -80 + rand() * 53;
    for (let j = -1; j <= 1; j++) {
      const h = top - Math.abs(j) * (2 + rand() * 10);
      shaft(distant, x + j * r * 2, z + j * r * 0.5, r, -155, h, j === 0 ? 0x142330 : 0x0a171e);
      if (h > -53) {
        shaft(reeds, x + j * r * 2, z + j * r * 0.5, r * 0.8, h, h + 3.1, tar);
        shaft(reeds, x + j * r * 2, z + j * r * 0.5, r * 0.76, h + 3.1, h + 3.63, j ? copper : ivory);
        if (!j) box(x, h - 13, z, r * 4.8, 4, r * 1.8, copper);
        shaft(reeds, x + j * r * 2, z + j * r * 0.5, r * 1.06, h - 1, h + 0.26, bronze);
        if (j === 0 && i % 4 === 0) {
          box(x, h + 6, z, 0.27, 12, 0.27, tar);
          box(x, h + 12, z, 0.46, 0.54, 0.46, 0xff8242, light);
        }
      }
    }
  }
  const warm = 0xffdd90,
    jade = 0x79e7d3,
    ice = 0x82c8ff;
  // Each register rises from one shared casing, in a different rhythm.
  // The brass lip encloses an open throat lined with black enamel.
  function register(
    x: number,
    z: number,
    w: number,
    base: number,
    h: number,
    steps: number[],
    side = false,
  ) {
    const r = (w / steps.length) * 0.47;
    steps.forEach((height, i) => {
      const d = ((i + 0.5) / steps.length - 0.5) * w;
      const X = x + (side ? 0 : d),
        Z = z + (side ? d : 0);
      const H = h + height * r;
      const enamel = i % 3 === 1 ? ivory : copper;
      shaft(reeds, X, Z, r, base, H, enamel);
      shaft(reeds, X, Z, r * 1.077, H - r * 0.54, H, bronze);
      shaft(reeds, X, Z, r * 0.86, H, H + 0.065, tar);
      shaft(reeds, X, Z, r * 1.13, H - r * 3.25, H - r * 3.1, bronze);
      if (height > 3) {
        pipe(X, H, Z, X, H + 13 + r, Z, 0.145, tar);
        box(X, H + 13 + r, Z, 0.53, 0.63, 0.53, 0xff7439, light);
      }
    });
  }
  function tower(x: number, z: number, w: number, d: number, h: number, c: number, detail = true) {
    wall(x, z, w, d, h);
    box(x, (h - 130) / 2, z, w, h + 130, d, c, panes);
    const offsets = x < 0 ? [0, 5, 11, 7, 3, 1, -2] : [-1, 1, 2, 4, 8];
    register(x, z, w, h - 4, h + 6, offsets);
    if (!detail) return;
    for (const s of [-1, 1]) {
      box(x, h - s * 1.4, z, w + 1.4, 0.9, d + 1.4, bronze);
      for (const t of [-1, 1]) {
        const X = x + s * (w * 0.5 - 0.99),
          Z = z + t * (d * 0.5 - 0.94);
        shaft(reeds, X, Z, 1.62, -88, h + 5, ivory);
        shaft(reeds, X, Z, 1.8, h + 3, h + 5, bronze);
      }
      for (let j = 1; j < d / 9; j++) {
        const Z = z - d / 2 + j * 9;
        shaft(reeds, x + s * w * 0.5, Z, 0.58, -86, h, copper);
      }
    }
    register(x - Math.sign(x) * w * 0.5, z, d * 0.75, -78, h * 0.56, [-2, 2, 5, 1, -3], true);
  }
  // Stagger the north and south stacks to frame the mist above the line.
  tower(-44, -16, 25, 34, 56, warm);
  tower(-33, -57, 28, 32, 105, jade);
  tower(-8, -70, 19, 30, 48, ice);
  tower(45, -23, 22, 32, 35, jade);
  tower(70, -68, 16, 32, 108, warm);
  tower(-11, -127, 40, 37, 36, warm);
  tower(-14, -172, 18, 21, 104, ice);
  tower(-49, -236, 22, 62, 87, ice);
  tower(95, -260, 33, 22, 69, jade);
  tower(-32, 47, 43, 27, 49, jade);
  tower(38, 63, 42, 31, 76, warm);
  tower(69, -196, 18, 24, 24, ice);
  tower(103, -209, 28, 18, 81, warm);
  tower(173, -118, 23, 27, 72, jade);
  for (let i = 0; i < 36; i++) {
    const a = (i * pi) / 18;
    tower(
      45 + 277 * Math.cos(a),
      -109 + 295 * Math.sin(a),
      12 + rand() * 38,
      21 + rand() * 27,
      (rand() * 137 - 21) * (Math.sin(a) < -0.8 ? 0.32 : 1),
      [warm, jade, ice][i % 3],
      false,
    );
  }
  box(-30.77, 4, -13, 0.65, 6, 30, 0x492418);
  sign('NOCNA ZMIANA', -30.36, 4, -13, 29, 5, pi / 2);
  box(-30.78, 11, -32.5, 0.8, 47, 6, tar);
  sign('CENTRALA', -30.3, 11, -32.5, 5.8, 43, pi / 2, true);
  box(-33, 21, -40.3, 27, 6, 0.5, 0x441d13);
  sign('ARCHIWUM', -33, 21, -39.87, 26, 6);
  sign('NADZÓR', 69, 21, -183.3, 17, 6);
  sign('TELEWIZJA', 38, 7, 46.8, 37, 8, pi);
  sign('HOTEL', -37.1, 19, -220, 7, 32, pi / 2, true);
  // Catenaries, suspended track beds and dropped ceramic insulators.
  for (const [L, R, y, z] of [
    [-32, 36, 31, -18],
    [-11, 68, 36, -66],
    [0, 81, -12, -122],
    [-40, 74, 51, -193],
  ]) {
    const mid = (L + R) * 0.5,
      span = R - L;
    if (z === -122 || z === -193) {
      for (const X of [L, R]) {
        shaft(reeds, X, z, 3.24, -115, y + 24, copper);
        shaft(reeds, X, z, 3.58, y + 21, y + 23, bronze);
        box(X, y + 24, z, 0.93, 1.18, 0.93, 0xff793c, light);
      }
    }
    box(mid, y, z, span, 2.2, 4.3, copper);
    for (const s of [-1, 1]) {
      const Z = z + s * 2.18;
      box(mid, y - 0.9, Z, span, 0.42, 0.68, tar);
      box(mid, y + 0.78, Z, span, 0.29, 0.48, bronze);
      cable(L, y + 21, Z, R, y + 21, Z, 18, 0.29);
      cable(L, y - 1, Z, R, y - 1, Z, 4, 0.096);
      for (let j = 1; j < 20; j++) {
        const t = j / 20,
          X = L + t * span;
        const len = 20 - 72 * t * (1 - t);
        box(X, y + len * 0.5 + 1, Z, 0.16, len, 0.16, steel);
        box(X, y - 0.13, Z, 0.65, 0.43, 0.48, j % 3 ? ivory : 0xffb451, j % 3 ? mass : light);
      }
    }
  }
  const roadX = (s: number) => 32 * Math.sin(s * pi);
  function floor(x: number, z: number) {
    if (Math.abs(x) <= 26 && Math.abs(z) <= 25) return 0;
    if (Math.abs(x) <= 36 && z >= -275 && z <= -205) return 10;
    if (x >= 105 && x <= 155 && z >= -160 && z <= -110) return 18;
    const s = (-z - 25) / 180;
    if (s > 0 && s < 1 && Math.abs(x - roadX(s)) <= 7) return s * 10;
    return -100;
  }
  function roof(x: number, h: number, z: number, w: number, d: number) {
    box(x, h - 0.26, z, w, 0.52, d, 0x374137, deck);
    box(x, h - 1.3, z, w - 0.5, 1.7, d - 0.5, tar);
    box(x, (h - 144) / 2, z, w - 4, h + 136, d - 4, ice, panes);
    box(x, h - 3, z, w - 2, 2.8, d - 2, steel);
    for (const s of [-1, 1]) {
      for (let p = 1; p < d; p += 2) {
        box(x + s * (w * 0.5 - 0.12), h + 0.31, z - d * 0.5 + p, 0.08, 0.64, 0.08, steel);
        if (p % 12 === 1)
          box(x + s * (w * 0.5 - 0.12), h + 0.62, z - d * 0.5 + p, 0.16, 0.14, 0.16, 0xf75c29, light);
      }
      for (const y of [0.12, 0.62]) box(x + s * (w * 0.5 - 0.12), h + y, z, 0.11, 0.077, d, steel);
      for (let p = 1; p < w; p += 2) {
        if (Math.abs(x - w * 0.5 + p) < 8) continue;
        box(x - w * 0.5 + p, h + 0.31, z + s * (d * 0.5 - 0.1), 0.085, 0.64, 0.085, steel);
        box(x - w * 0.5 + p, h + 0.62, z + s * (d * 0.5 - 0.1), 2, 0.08, 0.1, rust);
      }
    }
  }
  roof(0, 0, 0, 52, 50);
  roof(0, 10, -240, 72, 70);
  roof(130, 18, -135, 50, 50);

  // A continuously curved, bank-free precast viaduct. Skew the slabs to meet at each joint.
  for (let i = 0; i < 90; i++) {
    const x = roadX(i / 90),
      X = roadX((i + 1) / 90),
      z = -25 - i * 2,
      y = i / 9;
    const m = new T.Matrix4().set(
      14,
      0,
      x - X,
      (x + X) / 2,
      0,
      0.57,
      -1 / 9,
      y + 1 / 18 - 0.285,
      0,
      0,
      2,
      z - 1,
      0,
      0,
      0,
      1,
    );
    deck.push([m, new T.Color(0.23, 0.24, 0.19)]);
    for (const s of [-1, 1]) {
      for (const k of [0, 1]) {
        const off = s * (7.12 + k * 0.37);
        pipe(
          x + off,
          y + 0.34 - k * 0.92,
          z,
          X + off,
          y + 0.34 - k * 0.92,
          z - 2,
          k ? 0.42 : 0.11,
          k ? rust : steel,
        );
      }
      box(x + s * 7.11, y - 0.3, z, 0.16, 1.4, 0.18, tar);
      if (i % 3 === 0) box(x + s * 6.94, y + 0.17, z, 0.16, 0.24, 0.4, 0xffac49, light);
    }
    if (i % 10 === 5) {
      const side = i % 20 === 5 ? -1 : 1;
      pipe(x + side * 7.3, y, z, x + side * 7.3, y + 6, z, 0.13);
      pipe(x + side * 7.3, y + 6, z, x + side * 4, y + 6.2, z, 0.13);
      box(x + side * 4, y + 6, z, 2, 0.17, 0.48, warm, light);
      bloom(x + side * 4, y + 5.9, z, warm, 6);
    }
    if (i % 10 === 0) {
      box(x, y - 2, z, 17, 2.7, 3.5, steel);
      box(x, (y - 120) / 2, z, 5.7, 120 + y, 2.8, steel);
      for (const s of [-1, 1]) pipe(x, y - 11, z, x + s * 7, y - 1, z, 0.88);
    }
  }

  function solid(x: number, y: number, z: number, w: number, h: number, d: number, c = steel) {
    wall(x, z, w, d, y + h);
    box(x, y + h / 2, z, w, h, d, c);
  }
  function practical(x: number, y: number, z: number, c: number, power: number, r: number) {
    const l = new T.PointLight(c, power, r);
    l.position.set(x, y, z);
    scene.add(l);
    box(x, y + 0.3, z, 1.62, 0.12, 0.24, c, light);
    bloom(x, y + 0.12, z, c, 2.4);
  }
  // Night office. The broker keeps the intake grille up, the back wall is full of punched cards.
  for (const s of [-1, 1]) {
    solid(-10 + s * 4.5, 0, 10, 0.33, 4.6, 10);
    solid(-10 + s * 3.8, 0, 5, 1.4, 4.6, 0.33, rust);
    box(-10 + s * 4.3, 0.7, 10, 0.12, 1.4, 10, rust);
    for (let j = 0; j < 5; j++)
      pipe(-10 + s * 4.1, 3.5 + j * 0.17, 5, -10 + s * 4.1, 3.5 + j * 0.17, 15, 0.08);
  }
  solid(-10, 0, 15, 9, 4.6, 0.42);
  solid(-10, 0, 10.3, 4, 1.05, 1, 0x785332);
  box(-10, 1.06, 10.3, 4.3, 0.09, 1.17, tar);
  box(-10, 4.62, 10, 10.3, 0.34, 12, tar);
  box(-10, 3.98, 4.91, 9.5, 1.5, 0.48, tar);
  sign('BIURO', -10, 4, 4.62, 6, 1.52, pi);
  box(-8.74, 1.41, 10.3, 0.85, 0.61, 0.61, tar);
  box(-8.74, 1.41, 9.98, 0.64, 0.47, 0.02, 0x48bb6b, light);
  for (let j = 0; j < 12; j++) box(-8.74, 1.2 + j * 0.036, 9.96, 0.62, 0.014, 0.02, tar);
  for (let i = 0; i < 19; i++)
    for (let j = 0; j < 8; j++) {
      const x = -14 + i * 0.45,
        y = 0.39 + j * 0.39;
      box(x, y, 14.39, 0.42, 0.36, 0.68, rand() > 0.6 ? steel : stoneGrey);
      box(x, y, 14.03, 0.22, 0.046, 0.05, tar);
    }
  practical(-10.8, 3, 10.52, 0x64ffa4, 12, 8);
  for (const s of [-1, 1]) {
    const x = s * 5.9;
    pipe(x, 0, -3, x, 4.6, -3, 0.09);
    pipe(x, 4.6, -3, x - s * 1.9, 4.6, -3, 0.12);
    box(x - s * 1.3, 4.51, -3, 1.5, 0.14, 0.3, s === 1 ? jade : warm, light);
    bloom(x - s * 1.3, 4.41, -3, s === 1 ? jade : warm, 4.8);
    wall(x, -3, 0.2, 0.2, 4.6);
    cable(x, 4.6, -3, s * 34, 16, -16, 3.6);
    solid(s * 20, 0, 14, 5, 2.3, 12);
    for (let k = 0; k < 4; k++) {
      const z = 10 + k * 2.64;
      pipe(s * 20, 2.3, z, s * 20, 2.69, z, 1.2, tar);
      for (let l = -4; l <= 4; l++) box(s * 20, 2.7, z + l * 0.22, 1.75, 0.06, 0.07, steel);
    }
  }

  // Tenement. Alternating relief piers frame the glazed courtyards below the occupied floors.
  box(0, 36, -254, 22, 37, 24, warm, panes);
  register(0, -254, 24, 50, 58, [0, 7, 10, 14, 10, 7, 0]);
  for (const sign of [-1, 1]) register(sign * 7, -243, 7, 21, 42, [-1, 5, 0]);
  box(0, 17.36, -254, 24, 0.72, 26, tar);
  box(0, 18.9, -241.7, 22, 3.8, 0.45, 0x481b0d);
  sign('SPÓŁDZIELNIA', 0, 19.25, -240.93, 21, 3.57);
  solid(0, 10, -266, 22, 7, 0.8);
  for (const s of [-1, 1]) {
    solid(s * 11, 10, -254, 0.67, 7, 24);
    solid(s * 8, 10, -242, 6, 7, 0.73);
    box(s * 10.6, 11, -254, 0.24, 2.1, 24, 0x6a3020);
    for (let j = 0; j < 5; j++) {
      const z = -245 - j * 4.4;
      box(s * 10.4, 11.55, z, 0.26, 3.1, 2, tar);
      box(s * 10.2, 11.5, z, 0.12, 2.98, 1.7, 0x70543a);
      box(s * 10.16, 12.2, z, 0.14, 0.4, 1.12, warm, light);
      box(s * 10.16, 11.1, z + 0.62, 0.14, 0.09, 0.27, tar);
    }
    for (let j = 0; j < 3; j++) {
      box(s * (5.1 + j * 0.5), 13.5, -241.55, 0.29, 7, 0.57, stoneGrey);
      box(s * 10, 57, -250 + j * 3, 0.8, 82, 1.9, tar);
    }
    if (s === 1) for (let j = 0; j < 6; j++) box(0, 16.64, -244 - j * 4, 21.6, 0.62, 0.5, tar);
    solid(s * 6, 10, -234, 4, 1, 2, stoneGrey);
    solid(s * 24, 10, -241, 5, 4, 12);
    solid(s * 14, 10, -225, 8, 3, 4, tar);
    for (let j = 0; j < 17; j++)
      box(s * 14 - 3.78 + j * 0.47, 13, -225, 0.46, 0.35, 5.7, j % 2 ? rust : stoneGrey);
    box(s * 14, 11.9, -222.98, 7.4, 1.42, 0.19, ice, light);
    for (let j = 0; j < 24; j++) box(s * 14 - 3.67 + j * 0.32, 11.9, -222.85, 0.13, 1.49, 0.12, tar);
    bloom(s * 14, 12, -222.53, jade, 6);
    sign(s === 1 ? 'MIĘSO' : 'KIOSK', s * 14, 13.88, -223, 6.5, 2);
    for (let j = 0; j < 4; j++)
      pipe(s * (23 + j * 0.61), 14, -235, s * (23 + j * 0.61), 14, -247, 0.27, rust);
    for (let j = 0; j < 6; j++) cable(s * 9, 21, -242, s * 24, 14, -236 - j, 3.5, 0.046);
  }
  for (const s of [-1, 1]) {
    for (let j = 0; j < 2; j++) {
      const z = -249 - j * 9;
      pipe(s * 3, 16.9, z, s * 3, 15.93, z, 0.031);
      box(s * 3, 15.9, z, 2.75, 0.21, 0.42, tar);
      box(s * 3, 15.76, z, 2.43, 0.1, 0.34, 0x55ffab, light);
      bloom(s * 3, 15.69, z, 0x19f887, 4);
    }
  }
  const windowLight = new T.PointLight(0x8dffff, 23, 8);
  windowLight.position.set(-3, 13, -252.75);
  const windowBack = new T.PointLight(0xff3b19, 15, 7);
  windowBack.position.set(1.55, 12.46, -256);
  scene.add(windowLight, windowBack);
  sign('DOM', 0, 15.51, -241.44, 6.5, 2.31);
  // A succession of vaulted trusses. The outer ribs split toward the transverse beams.
  for (let j = 0; j < 6; j++) {
    const z = -244 - j * 4;
    for (const side of [-1, 1]) {
      for (let m = 0; m < 2; m++) {
        const radius = 9.73 - 0.35 * m;
        const path = (i: number): [number, number, number] => {
          const angle = (i * pi) / 22;
          return [side * radius * Math.cos(angle), 12.96 + (3.62 - 0.4 * m) * Math.sin(angle), z];
        };
        for (let i = 0; i < 11; i++) {
          pipe(...path(i), ...path(i + 1), m ? 0.069 : 0.177, m ? 0xdc9851 : steel);
          if (i % 2 === 0 && m === 0) pipe(...path(i), path(i)[0], 16.6, z, 0.079, tar);
        }
      }
      const x = side * 9.72;
      pipe(x, 12.75, z, x, 16.78, z, 0.224, steel);
      for (let i = 0; i < 4; i++)
        pipe(x, 12.74 + i * 0.12, z, x, 12.83 + i * 0.12, z, 0.33, i % 2 ? rust : steel);
      if (j !== 5) pipe(x, 13, z, x, 13, z - 4, 0.162, 0x908367);
    }
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      const x = s * (4.15 + i * 0.18);
      pipe(x, 10, -264.6, x, 14.8, -264.6, 0.075, steel);
      pipe(x, 14.8, -264.6, x, 16, -265.8, 0.075, rust);
    }
    box(s * 6, 11.06, -234, 3.77, 0.12, 1.76, tar);
    // Wire saplings among the ash and failed horticulture.
    for (let i = 0; i < 10; i++) {
      const x = s * 6 + Math.sin(i * 3.6) * 1.56,
        z = -234 + Math.cos(i * 1.8) * 0.68;
      const y = 11.3 + (i % 3) * 0.29;
      pipe(x, 11, z, x + 0.09, y, z, 0.022, tar);
      for (const k of [-1, 1])
        pipe(x + 0.05, y - 0.24, z, x + 0.21 * k, y + 0.19, z + 0.1 * k, 0.013, tar);
    }
  }
  // Parish broadcasting mast and ceramic insulators.
  solid(145, 18, -150, 12, 4, 12, tar);
  for (const s of [-1, 1])
    for (const f of [-1, 1]) {
      pipe(145 + s * 4.7, 22, -150 + f * 4.7, 145 + s * 0.73, 95, -150 + f * 0.73, 0.32, rust);
      for (let i = 0; i < 12; i++) {
        const y = 22 + i * 6,
          x = 4.7 - i * 0.33;
        pipe(145 + s * x, y, -150 + f * x, 145 - s * (x - 0.33), y + 6, -150 + f * (x - 0.33), 0.11);
        pipe(145 + s * x, y, -150 + f * x, 145 + s * (x - 0.33), y + 6, -150 - f * (x - 0.33), 0.11);
      }
    }
  wall(145, -150, 10, 10, 105);
  for (let i = 0; i < 6; i++) {
    const y = 26 + i * 12;
    pipe(145, y, -150, 145, y + 1, -150, 6 - i * 0.76, rust);
    box(145, y + 0.4, -144 - i * 0.76, 0.68, 0.72, 0.68, 0xff3815, light);
    bloom(145, y + 0.4, -143.6 - i * 0.76, 0xff3513, 12);
  }
  pipe(145, 88, -150, 145, 103, -150, 0.37);
  box(145, 103, -150, 1, 2, 1, 0xff9a62, light);
  bloom(145, 103, -150, 0xff4a17, 26);
  sign('RADIO', 145, 24, -143, 12, 5);
  for (const s of [-1, 1]) box(130 + s * 2, 18.03, -135, 0.66, 0.051, 6, 0xc2b88c);
  box(130, 18.032, -135, 4, 0.058, 0.75, 0xc2b88c);
  for (let i = 0; i < 48; i++) {
    const a = (pi * i) / 24;
    box(130 + 7 * Math.sin(a), 18.032, -135 + 7 * Math.cos(a), 0.88, 0.055, 0.44, 0xeac071, mass, a);
    if (i % 6 === 0)
      box(130 + 7.5 * Math.sin(a), 18.08, -135 + 7.5 * Math.cos(a), 0.2, 0.18, 0.2, jade, light);
  }

  // Relay desk. Its two analog receivers have separate tuning cursors.
  solid(144, 18, -143, 4, 2.58, 1.3, steel);
  for (const s of [-1, 1]) {
    const x = 144 + s * 0.94;
    box(x, 19.68, -142.33, 1.68, 1.29, 0.12, tar);
    box(x, 19.79, -142.25, 1.42, 0.76, 0.07, 0x23522b, light);
    for (let i = 0; i < 39; i++) {
      const h = 0.06 + Math.abs(Math.sin(i * 0.27)) * rand() * 0.5;
      box(x - 0.66 + i * 0.034, 19.7 + h * 0.28, -142.2, 0.021, h, 0.036, jade, light);
    }
    box(x + s * 0.42, 19.79, -142.17, 0.03, 0.77, 0.03, 0xff4912, light);
    for (let i = 0; i < 6; i++)
      pipe(x - 0.7 + i * 0.26, 19.2, -142.31, x - 0.7 + i * 0.26, 19.2, -142.04, 0.1);
    pipe(x, 20.4, -143, x, 22.4, -143, 0.038);
    bloom(x, 19.8, -142.11, jade, 2);
  }
  // Punched ventilation housings with copper feeders, ducts and warning strobes.
  function machine(x: number, y: number, z: number, w: number, h: number, d: number) {
    solid(x, y, z, w, h, d, steel);
    box(x, y + h * 0.15, z, w + 0.06, h * 0.28, d + 0.06, tar);
    box(x, y + h, z, w + 0.1, 0.1, d + 0.12, stoneGrey);
    for (const s of [-1, 1]) {
      box(x, y + h * 0.65, z + s * (d * 0.5 + 0.02), w * 0.84, h * 0.45, 0.09, tar);
      if (z < -241) {
        const front = z + s * (d * 0.5 + 0.08);
        for (const edge of [-1, 1]) {
          pipe(x + edge * w * 0.47, y, front, x + edge * w * 0.47, y + h, front, 0.044, 0xc78947);
        }
        box(x, y + h * 0.89, front, w * 0.86, 0.049, 0.08, 0xbf5a26);
        for (let k = 0; k < 6; k++) {
          const X = x - w * 0.37 + k * w * 0.124;
          box(X, y + h * 0.26, front, 0.245, 0.17, 0.056, tar);
          box(
            X,
            y + h * 0.29,
            front + s * 0.046,
            0.061,
            0.03,
            0.035,
            k === 1 ? 0xff5623 : 0x496f63,
            light,
          );
        }
      }
      for (let j = 0; j < 10; j++)
        box(x, y + h * (0.44 + j * 0.044), z + s * (d * 0.5 + 0.07), w * 0.79, 0.034, 0.09, steel);
      box(x + w * 0.38, y + h - 0.14, z + s * (d * 0.5 + 0.06), 0.24, 0.075, 0.06, 0xec5f23, light);
      for (let j = 0; j < 3; j++) {
        const u = x + s * (w * 0.5 + 0.09),
          v = z + d * (0.31 - j * 0.21);
        pipe(u, y + 0.1, v, u, y + h * 0.91, v, 0.093, rust);
        pipe(u, y + h * 0.91, v, x, y + h * 0.91, v, 0.093, rust);
      }
      const u = x + s * w * 0.23;
      const r = Math.min(w * 0.21, d * 0.4);
      pipe(u, y + h, z, u, y + h + 0.15, z, r, tar);
      for (let j = 0; j < 5; j++)
        box(u, y + h + 0.16, z, r * 1.88, 0.07, 0.055, steel, mass, (j * pi) / 5);
    }
  }
  for (const s of [-1, 1]) {
    machine(s * 17, 0, -6, 5, 2.3, 3);
    machine(s * 21, 0, -7, 2.5, 3.5, 4.2);
    machine(s * 11, 0, -19, 4, 1.3, 2);
    machine(s * 5.2, 10, -247, 2.1, 1.48, 1.67);
    machine(s * 5.9, 10, -258, 3.6, 1.9, 2.1);
    machine(s * 19, 10, -216, 4.8, 2.3, 2.9);
    machine(130 + s * 17, 18, -119, 6, 3.4, 5.4);
    machine(130 + s * 18, 18, -126, 3.8, 2.3, 4.9);
    for (let j = 0; j < 4; j++) {
      const z = -7 + j * 0.31;
      pipe(s * 19, 0.47, z, s * 25, 0.47, z, 0.13, rust);
      pipe(s * 25, 0.47, z, s * 25, 4 + j * 0.42, z, 0.13, rust);
      pipe(s * 25, 4 + j * 0.42, z, s * 36, 4 + j * 0.42, z, 0.13, rust);
      const x = s * (20 + j * 0.48);
      pipe(x, 10.24, -235, x, 10.24, -247, 0.21);
    }
    for (let j = 0; j < 5; j++) {
      const x = s * (8.6 + j * 0.28);
      pipe(x, 10, -263, x, 15.75, -263, 0.12, rust);
      pipe(x, 15.75, -263, x, 15.75, -242, 0.12, steel);
    }
    for (let i = 0; i < 7; i++) {
      const x = s * (11 + i * 1.04);
      pipe(x, 13, -225, x, 16, -225, 0.04);
      cable(x, 15, -225, s * 9, 22, -242, 2.3 + rand(), 0.023);
    }
  }
  // Small-scale clutter collects in windrows at the edge of every passage.
  for (const [x, y, z, w, d] of [
    [0, 0, -9, 34, 18],
    [-10, 0, 9, 8, 7],
    [0, 10, -236, 44, 29],
    [0, 10, -254, 20, 22],
    [130, 18, -135, 38, 30],
  ]) {
    for (let i = 0; i < (w === 8 ? 9 : 32); i++) {
      const X = x + (rand() - 0.5) * w,
        Z = z + (rand() - 0.5) * d;
      for (let j = 0; j < 9; j++) {
        const paper = j < 2;
        box(
          X + rand() * 1.65,
          y + 0.014 + rand() * 0.037,
          Z + rand(),
          paper ? 0.22 : 0.04 + rand() * 0.22,
          paper ? 0.01 : rand() * 0.094,
          paper ? 0.29 : 0.08 + rand() * 0.13,
          paper ? 0x88876a : [tar, steel, 0x3e392f, rust][j % 4],
          mass,
          rand() * pi,
        );
      }
    }
  }
  for (let i = 0; i < 13; i++) {
    box(
      -11.21 + rand() * 0.28,
      1.12 + i * 0.012,
      10.2 + rand() * 0.12,
      0.52,
      0.016,
      0.32,
      0xa59773,
      mass,
      rand() * 0.47,
    );
    if (i === 0) box(-11.65, 1.13, 10.21, 0.125, 0.26, 0.125, rust);
  }
  // Screen-printed civic posters, torn and repeatedly pasted on top of each other.
  const ads = ['SŁUŻBA', 'GŁOS', 'PRACA'].map((title, i) => {
    const g = art(384, 640);
    g.fillStyle = ['#762513', '#254839', '#755726'][i];
    g.fillRect(0, 0, 384, 640);
    g.fillStyle = '#161815';
    for (let j = 0; j < 14; j++) {
      g.beginPath();
      g.moveTo(192, 231);
      g.lineTo(j * 51 - 140, 640);
      g.lineTo(j * 51 - 111, 640);
      g.fill();
    }
    g.fillStyle = '#b3ab7f';
    g.beginPath();
    g.moveTo(0, 210);
    g.quadraticCurveTo(192, 59, 384, 210);
    g.quadraticCurveTo(192, 361, 0, 210);
    g.fill();
    for (const [r, ink] of [
      [79, '#101519'],
      [54, '#823315'],
      [32, '#111613'],
    ] as const) {
      g.fillStyle = ink;
      g.beginPath();
      g.arc(192, 210, r, 0, 2 * pi);
      g.fill();
    }
    g.fillStyle = '#d4b983';
    g.textAlign = 'center';
    g.font = '900 81px sans-serif';
    g.fillText(title, 192, 81, 352);
    g.font = '900 42px monospace';
    g.fillText(['DLA MIASTA', 'JEST JEDEN', 'TO WOLNOŚĆ'][i], 192, 572, 328);
    g.font = '17px monospace';
    g.fillText('URZĄD EWIDENCJI   /   19' + (81 + i), 192, 610, 340);
    for (let k = 0; k < 12000; k++) {
      g.fillStyle = rand() < 0.3 ? '#dbd3ab39' : '#10110f40';
      g.fillRect(rand() * 384, rand() * 640, rand() * 5, rand() * 11);
    }
    return new T.MeshBasicMaterial({ map: texture(g), color: 0x807767 });
  });
  const paperGeo = new T.PlaneGeometry(1, 1);
  function paste(x: number, y: number, z: number, w: number, h: number, a: number, i: number) {
    const ad = new T.Mesh(paperGeo, ads[i % 3]);
    ad.position.set(x, y, z);
    ad.rotation.set(0, a, (rand() - 0.5) * 0.09, 'YXZ');
    ad.scale.set(w, h, 1);
    scene.add(ad);
  }
  for (const s of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      paste(s * (6.82 + j * 1.43), 12.1, -241.57, 1.36, 2.29, 0, j + (s === 1 ? 1 : 0));
      if (j === 2) paste(s * 8.84, 12.4, -265.48, 1.89, 3.2, 0, j + 1);
      paste(-10 + s * 4.09, 2.21, 8 + j * 1.67, 1.26, 1.92, (-s * pi) / 2, j + 2);
    }
    paste(s * 17, 3.86, -5.93, 2.23, 3.52, 0, s + 1);
    pipe(s * 17, 2, -6, s * 17, 5.7, -6, 0.09, tar);
    if (s === -1) paste(s * 36.7, 13, -226, 9, 15, (-s * pi) / 2, 0);
  }
  // Service enamel and split-flap route boards. Four corner screws, rust,
  // chipped paint and lift-off along the rim are baked into each printed plate.
  function plate(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    a: number,
    label: string,
    accent = '#dbc596',
    base = '#1b2523',
    schedule = false,
  ) {
    const width = 768,
      height = Math.max(112, Math.round((width * h) / w)),
      g = art(width, height);
    g.fillStyle = base;
    g.fillRect(0, 0, width, height);
    g.strokeStyle = accent;
    g.lineWidth = 6;
    g.strokeRect(9, 9, width - 18, height - 18);
    g.lineWidth = 1;
    g.strokeRect(18, 18, width - 36, height - 36);
    g.fillStyle = accent;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '900 ' + Math.floor(schedule ? 54 : height * 0.61) + 'px Arial';
    g.fillText(label, width / 2, schedule ? 61 : height * 0.515, width - 105);
    if (schedule) {
      const stops = ['CHORZÓW', 'GLIWICE', 'ZABRZE', 'KATOWICE', 'KRAKÓW', 'LUBLIN', 'WARSZAWA'];
      const starts = ['00:27', '01:05', '03:14', '05:00', '06:15', '06:44', '07:20'];
      g.textAlign = 'left';
      g.font = 'bold 43px monospace';
      stops.forEach((stop, i) => {
        const Y = 100 + ((height - 134) * i) / 7;
        const H = (height - 134) / 7 - 5;
        g.fillStyle = i === 3 ? '#80371c' : '#080b0a';
        g.fillRect(30, Y, 708, H);
        g.fillStyle = i === 3 ? '#fffebc' : '#afa786';
        g.fillText(starts[i] + '  ' + stop, 48, Y + H / 2);
        g.fillText(i === 3 ? 'TOR 6' : '  —  ', 576, Y + H / 2);
        g.fillStyle = '#030501a0';
        g.fillRect(33, Y + H / 2, 700, 3);
      });
    }
    for (let j = 0; j < width * height * 0.041; j++) {
      const u = rand() * width,
        v = rand() * height;
      g.fillStyle = rand() < 0.5 ? '#c0b5843a' : '#0b090756';
      g.fillRect(u, v, rand() * 4, rand() * 4);
      if (j % 48 === 0) {
        g.fillStyle = '#06040038';
        g.fillRect(u, v, 1, rand() * height * 0.5);
      }
    }
    for (const i of [24, width - 24])
      for (const j of [24, height - 24]) {
        g.fillStyle = '#100d08';
        g.beginPath();
        g.arc(i, j, 9, 0, pi * 2);
        g.fill();
        g.fillStyle = '#9f9771';
        g.fillRect(i - 5, j - 5, 10, 6);
        g.fillStyle = '#6b280b71';
        g.fillRect(i - 4, j + 7, 8, rand() * 60);
      }
    const paper = new T.Mesh(
      paperGeo,
      new T.MeshBasicMaterial({ map: texture(g), color: schedule ? 0xffeec5 : 0xbca886 }),
    );
    paper.position.set(x, y, z);
    paper.scale.set(w, h, 1);
    paper.rotation.y = a;
    scene.add(paper);
  }
  const brass = 0xaf8048,
    ox = 0x577365;
  plate(-10, 0.64, 9.784, 2.36, 0.48, pi, 'BIURO   •   06', '#e7c88a', '#382113');
  plate(-13, 2.25, 13.96, 2.06, 2.08, pi, 'ODJAZDY', '#deb86e', '#21251d', true);
  // Fluted ticket window with a brass grille and rolled trim. Leave the
  // centre of the frame clear so the clerk's gesture reads from the entrance.
  for (const s of [-1, 1]) {
    const x = -10 + s * 2;
    pipe(x, 0, 10.22, x, 3.75, 10.22, 0.084, brass);
    for (let j = 0; j < 7; j++) {
      const u = x - s * j * 0.122;
      pipe(u, 1.14, 10.6, u, 3.28, 10.6, 0.019, ox);
      for (const y of [1.21, 2.95]) pipe(u, y, 10.6, u, y + 0.086, 10.6, 0.037, brass);
    }
    for (let j = 0; j < 4; j++) box(x, 0.31 + j * 0.19, 10.3, 0.08, 0.026, 1.12, brass);
    for (let j = 0; j < 9; j++)
      box(-10 + s * (1.28 + j * 0.082), 0.53, 9.79, 0.045, 0.92, 0.052, 0x765330);
  }
  for (const y of [0.13, 0.22, 0.95, 1.08, 3.16, 3.24]) pipe(-12, y, 9.756, -8, y, 9.756, 0.031, brass);
  for (let i = 0; i < 24; i++) {
    const point = (j: number): [number, number, number] => [
      -10 + 1.25 * Math.cos((j * pi) / 24),
      2.03 + 1.12 * Math.sin((j * pi) / 24),
      10.58,
    ];
    pipe(...point(i), ...point(i + 1), 0.043, brass);
  }
  // A tarnished station clock, permanently stopped at the departure time.
  function clock(x: number, y: number, z: number, r: number) {
    pipe(x, y, z + 0.12, x, y, z - 0.09, r, brass);
    const g = art(384, 384);
    g.translate(192, 192);
    g.fillStyle = r > 8 ? '#ffdb89' : '#ccc08f';
    g.beginPath();
    g.arc(0, 0, 189, 0, 2 * pi);
    g.fill();
    for (let i = 0; i < 5500; i++) {
      g.fillStyle = '#3c1e0e29';
      g.fillRect(rand() * 384 - 192, rand() * 384 - 192, rand() * 4, rand() * 4);
    }
    g.fillStyle = '#201409';
    for (let i = 0; i < 60; i++) {
      g.fillRect(-3, -172, 6, i % 5 ? 10 : 29);
      g.rotate(pi / 30);
    }
    const weight = r > 8 ? 12 : 4;
    g.fillRect(-weight, -138, weight * 2, 142);
    g.rotate((5 * pi) / 6);
    g.fillRect(-weight - 3, -100, weight * 2 + 6, 110);
    const dial = new T.Mesh(
      new T.CircleGeometry(r * 0.93, 48),
      new T.MeshBasicMaterial({ map: texture(g), side: T.DoubleSide }),
    );
    dial.position.set(x, y, z);
    scene.add(dial);
    const other = dial.clone();
    other.position.z = z - 0.1;
    scene.add(other);
    // A one-centimetre gap loses depth precision across the 250 m concourse.
    dial.position.z = z + (r > 8 ? 0.56 : 0.13);
  }
  // The flying clock. The minute hand is stopped at the same time as the
  // two concourse clocks. The wing spars double as aerials for the line.
  const cx = 39,
    cy = 44,
    cz = -250;
  register(cx, cz, 15, -85, 34, [-4, 1, 4, 1, -4]);
  shaft(reeds, cx, cz, 2.42, 22, 63, ivory);
  pipe(cx, 58, cz, cx, 77, cz, 0.4, bronze);
  box(cx, 77, cz, 0.94, 1.2, 0.94, 0xff7f3a, light);
  for (const side of [-1, 1]) {
    cable(cx, 34, cz, cx + side * 40, 32, cz, 13, 0.26);
    for (let k = 0; k < 4; k++) {
      const tip = 33 - k * 4.7;
      const y = cy + 9 - k * 3.08;
      const end = cx + side * 16;
      pipe(cx, y - 9.4, cz, end, y, cz, 1.32, bronze);
      pipe(end - side * 0.5, y, cz, cx + side * tip, y, cz, 1.32, bronze);
      pipe(cx, y - 9.4, cz + 1.15, end, y, cz + 1.15, 0.31, ivory);
      box(
        end + (side * (tip - 16)) / 2,
        y + 0.33,
        cz + 1.22,
        Math.abs(tip - 16),
        0.49,
        0.19,
        0xffb65a,
        light,
      );
      box(end, y - 1, cz, 1.1, 3.7, 1.1, tar);
    }
    for (let j = 0; j < 3; j++) {
      const X = cx + side * (2.1 + j * 1.5);
      pipe(X, cy - 17 + j * 2, cz + 2.1, X, cy + 16 - j * 2, cz + 2.1, 0.64, bronze);
    }
  }
  pipe(cx, cy, cz - 4, cx, cy, cz + 3.56, 10, tar);
  clock(cx, cy, cz + 4, 8.8);
  bloom(cx, cy, cz + 5, 0xff9535, 41);
  clock(-10, 3.17, 10.15, 0.39);
  // Aluminium roll shutters, peeling painted stall signs and service counters.
  for (const s of [-1, 1]) {
    const base = s * 14;
    for (let j = 0; j < 28; j++)
      pipe(base - 3.7 + j * 0.27, 10.05, -222.89, base - 3.7 + j * 0.27, 12.73, -222.89, 0.026, steel);
    for (let j = 0; j < 12; j++)
      box(base, 10.08 + j * 0.083, -222.93, 7.72, 0.052, 0.115, j % 3 ? steel : ox);
    box(base, 11.19, -222.68, 7.95, 0.1, 0.69, 0x69603d);
    for (let j = 0; j < 7; j++) {
      const a = base - 3.3 + j * 1.08;
      pipe(a, 12.85, -222.81, a, 12.41, -221.8, 0.023, brass);
      box(a, 12.51, -222.43, 0.99, 0.11, 1.16, j % 2 ? 0x992d25 : 0xc2a468);
      box(a, 12.37, -221.87, 0.984, 0.28, 0.063, j % 2 ? 0x992d25 : 0xc2a468);
    }
    plate(base, 10.58, -222.78, 3.9, 0.58, 0, s > 0 ? 'KARTKI  •  1986' : 'GAZETY  •  BILETY');
    plate(base, 11.93, -222.82, 2.62, 0.57, 0, 'ZAMKNIĘTE', '#f4dab2', '#781b13');
    for (let j = 0; j < 5; j++) {
      const z = -245 - j * 4.4;
      plate(s * 10.125, 12.19, z, 0.61, 0.23, (-s * pi) / 2, 'M ' + (j + 1 + (s > 0 ? 10 : 20)));
      for (const k of [-1, 1])
        pipe(s * 10.02, 10, z + k * 0.97, s * 10.02, 13.18, z + k * 0.97, 0.042, brass);
      for (let k = 0; k < 11; k++) box(s * 10.04, 10.33 + k * 0.036, z, 0.07, 0.024, 0.84, tar);
      pipe(s * 10, 10.92, z + 0.58, s * 10, 11.29, z + 0.58, 0.041, brass);
    }
    // Acoustic panels and porcelain switches on the radio rack.
    const x = 144 + s * 0.94;
    plate(x, 18.77, -142.31, 1.43, 0.26, 0, s > 0 ? 'NADAWANIE' : '719 kHz');
    for (let k = 0; k < 11; k++) box(x, 18.09 + k * 0.04, -142.33, 1.65, 0.019, 0.055, tar);
    for (let k = 0; k < 6; k++) {
      const u = x - 0.7 + k * 0.26;
      pipe(u, 19.2, -142.04, u, 19.2, -142.02, 0.088, k === 3 ? brass : tar);
      box(u, 19.24, -142.003, 0.01, 0.064, 0.014, 0xc9b697, light);
    }
    cable(x, 20.41, -143, 144 + s * 2.5, 24, -145, 2, 0.042);
  }
  plate(144, 20.42, -142.32, 2.51, 0.22, 0, 'POLSKIE RADIO   /   06');
  plate(-6.21, 12.34, -265.22, 2.15, 2.94, 0, 'ODJAZDY', '#a89c76', '#201e15', true);
  clock(6.21, 12.58, -265.18, 1.15);
  // The line marks are cut into a leaded window, lit by the red sun beyond the flats.
  const g = art(1024, 768);
  g.fillStyle = '#120c0b';
  g.fillRect(0, 0, 1024, 768);
  g.translate(512, 352);
  const lead = '#130f0e';
  g.strokeStyle = lead;
  for (let i = 0; i < 64; i++) {
    const a = (i * pi) / 32;
    for (let j = 0; j < 7; j++) {
      const r = 211 + j * 71,
        l = r + 71;
      g.fillStyle = ['#451311', '#6a2b1b', '#a74721', '#613420', '#421d14', '#704326'][
        (17 * i + j * 7) % 6
      ];
      g.beginPath();
      g.moveTo(r * Math.sin(a), r * Math.cos(a));
      g.arc(0, 0, l, pi / 2 - a, pi / 2 - a - pi / 32, true);
      g.arc(0, 0, r, pi / 2 - a - pi / 32, pi / 2 - a);
      g.closePath();
      g.fill();
      g.lineWidth = j === 0 ? 4 : 5;
      g.stroke();
    }
  }
  function ring(radius: number, col: string) {
    g.fillStyle = col;
    g.beginPath();
    g.arc(0, 0, radius, 0, pi * 2);
    g.fill();
  }
  ring(256, lead);
  ring(249, '#ffc278');
  ring(244, lead);
  for (let i = 0; i < 60; i++) {
    g.fillStyle = i % 5 ? '#c9824a' : '#f6edbc';
    g.fillRect(-2, -239, 4, i % 5 ? 11 : 24);
    g.rotate(pi / 30);
  }
  ring(211, '#eff3ae');
  ring(206, '#ff3606');
  g.save();
  g.translate(-14, -17);
  ring(164, '#1a090a');
  ring(147, '#3e0c0c');
  ring(143, '#120f0e');
  g.restore();
  for (let i = 0; i <= 8; i++) g.fillRect(-512 + i * 128 - 3, -352, 6, 768);
  for (let i = 0; i < 8; i++) g.fillRect(-512, -300 + 100 * i, 1024, 4);
  for (const s of [-1, 1]) {
    const rail = s * 48;
    g.fillStyle = lead;
    g.fillRect(rail - 12, -352, 24, 768);
    g.fillStyle = '#e8bf85';
    g.fillRect(rail - 2, -352, 4, 768);
    for (let k = 0; k < 4; k++) {
      g.beginPath();
      g.moveTo(rail, 60 - k * 29);
      g.lineTo(rail + s * 64, -7 - k * 29);
      g.lineTo(rail + s * 127, -7 - k * 29);
      g.lineTo(rail + s * 127, 6 - k * 29);
      g.lineTo(rail + s * 70, 6 - k * 29);
      g.lineTo(rail, 81 - k * 29);
      g.fill();
    }
  }
  for (let i = 0; i < 46000; i++) {
    g.fillStyle = i % 3 ? '#100b0c32' : '#ffdb942b';
    g.fillRect(rand() * 1024 - 512, rand() * 768 - 352, rand() * 6, rand() * 13);
  }
  const glass = texture(g);
  glass.colorSpace = T.SRGBColorSpace;
  const windowPane = new T.Mesh(paperGeo, new T.MeshBasicMaterial({ map: glass, fog: false }));
  windowPane.scale.set(8.1, 6.075, 1);
  windowPane.position.set(0, 13.39, -265.43);
  scene.add(windowPane);
  bloom(0.42, 13.66, -265.12, 0xcf290b, 7);
  for (const s of [-1, 1]) {
    box(s * 3.76, 13.7, -265.31, 0.1, 6.2, 0.18, brass);
    box(s * 4.04, 13.7, -265.28, 0.34, 6.4, 0.3, tar);
    for (let k = 0; k < 9; k++) {
      const z = -257 - k * 0.41;
      box(s * 10.45, 14.68, z, 0.14, 2.53, 0.34, s < 0 ? 0x8bfce8 : 0x143632, light);
    }
  }
  bloom(-10, 14.21, -258.48, 0x6affdb, 8);
  // Dust caught by the clerestory. Project the same gaps as the light on the tiles.
  const beam = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      uniforms: uni,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      vertexShader: `
      varying vec2 sampleUV;
      void main(){
        sampleUV=uv;
        float x=mix(-10.28,2.21,uv.x);
        float y=mix(14.67,9.18,uv.x)+(uv.y-.5)*mix(2.22,3.4,uv.x);
        gl_Position=projectionMatrix*viewMatrix*vec4(x,y,-254.+x*.43,1.);
      }
    `,
      fragmentShader: `
      varying vec2 sampleUV;
      uniform sampler2D stone;
      uniform float clock;
      void main(){
        vec2 q=sampleUV;
        float cone=pow(1.-q.x,1.51)*smoothstep(.0,.21,min(q.y,1.-q.y));
        float gaps=smoothstep(.013,.23,abs(fract(q.y*4.)-.5));
        float dust=texture2D(stone,q*vec2(.072,.63)+clock*.008).r;
        gl_FragColor=vec4(.42,.97,.86,cone*(.11+.24*dust)*gaps*smoothstep(1.,3.,gl_FragCoord.z/gl_FragCoord.w));
      }
    `,
    }),
  );
  beam.geometry.boundingSphere = new T.Sphere(new T.Vector3(-4, 12, -256), 9);
  scene.add(beam);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const z = -256.77 - i * 0.53;
      pipe(side * 10.36, 13.44, z, side * 10.36, 15.94, z, 0.063, tar);
    }
    for (let j = 0; j < 3; j++) {
      box(side * 10.36, 13.49 + j * 1.19, -258.47, 0.11, 0.13, 3.44, tar);
    }
    // Suspended keys and handsets on each exchange vestibule.
    for (const id of [0, 1]) {
      const x = side * (id ? 5.9 : 5.2);
      const z = id ? -256.81 : -246.04,
        y = id ? 11.9 : 11.48;
      box(x, y - 0.48, z, 0.95, 0.77, 0.12, tar);
      box(x, y - 0.47, z + 0.09, 0.74, 0.5, 0.08, 0x186363, light);
      for (let j = 0; j < 8; j++) {
        const X = x - 0.3 + j * 0.085;
        const h = 0.14 + Math.abs(Math.cos(X * 7)) * 0.19;
        box(X, y - 0.66 + h * 0.5, z + 0.144, 0.046, h, 0.014, j === 4 ? 0xff5229 : 0x95e5ae, light);
      }
      for (const k of [-1, 1]) {
        pipe(x + k * 0.56, y - 0.18, z, x + k * 0.56, y - 0.8, z, 0.043, brass);
        for (let i = 0; i < 5; i++)
          box(
            x + k * 0.76,
            y - 0.2 - i * 0.138,
            z,
            0.19,
            0.056,
            0.085,
            i === 3 ? 0xde4e27 : stoneGrey,
            i === 3 ? light : mass,
          );
      }
      cable(x - 0.59, y - 0.78, z, x + 0.59, y - 0.78, z, 0.46, 0.02);
    }
  }

  // Water-level gauges on the approach double as landing beacons. Their
  // crossed fins echo the stepped silhouette on the opposite bank.
  for (let i = 0; i < 6; i++) {
    const t = (i + 0.5) / 6,
      side = i % 2 ? -1 : 1;
    const x = roadX(t) + side * 7.82,
      z = -25 - 180 * t,
      y = 10 * t;
    pipe(x, y - 0.75, z, x, y + 9, z, 0.119, copper);
    for (let k = 0; k < 3; k++) {
      const X = x + side * k * 0.375,
        h = y + 9 - k * 1.06;
      pipe(X, y + 4.23, z, X, h, z, 0.164, ivory);
      box(X, h, z, 0.32, 0.9, 0.32, k === 0 ? 0xffae52 : jade, light);
    }
    for (let j = 0; j < 7; j++)
      box(x + side * 0.28, y + 1 + j * 0.48, z, j % 2 ? 0.42 : 0.76, 0.105, 0.16, j % 2 ? bronze : ivory);
    if (i < 4) cable(x, y + 8.44, z, roadX(t + 1 / 3) + side * 7.82, y + 11.77, z - 60, 2.1, 0.041);
  }
  // Bake soft contact shadows from the actual footprints, including fixtures added above.
  const shadows = art(1536, 2048);
  shadows.fillStyle = '#fff';
  shadows.fillRect(0, 0, 1536, 2048);
  shadows.scale(6, 6);
  shadows.translate(65, 290);
  for (const { x, z, w, d } of blocks) {
    if (w > 8 && d > 12) continue;
    for (let i = 7; i >= 0; i--) {
      const b = i * 0.16;
      shadows.fillStyle = '#00000047';
      shadows.fillRect(x - w / 2 - b, z - d / 2 - b, w + b * 2, d + b * 2);
    }
  }
  uni.darkness.value = texture(shadows);
  const cube = new T.BoxGeometry();
  function batch(list: Batch, kind: string, geo: T.BufferGeometry = cube) {
    const shader = new T.ShaderMaterial({
      uniforms: uni,
      defines: { [kind]: 1 },
      vertexShader: vert,
      fragmentShader: frag,
    });
    const mesh = new T.InstancedMesh(geo, shader, list.length);
    list.forEach(([m, c], i) => {
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, c);
    });
    scene.add(mesh);
  }
  batch(mass, 'SURFACE');
  batch(deck, 'DECK');
  batch(panes, 'FACADE');
  batch(pipes, 'SURFACE', new T.CylinderGeometry(1, 1, 1, 7));
  batch(light, 'LIT');
  batch(distant, 'DEPTH', new T.CylinderGeometry(1, 1, 1, 6));
  batch(reeds, 'REED', new T.CylinderGeometry(1, 1, 1, 12));
  const streak = new Float32Array(6500 * 6);
  for (let i = 0; i < streak.length; i += 6) {
    streak[i] = streak[i + 3] = rand() * 38;
    streak[i + 1] = streak[i + 4] = rand() * 23;
    streak[i + 2] = streak[i + 5] = rand() * 38;
  }
  const rainGeo = new T.BufferGeometry();
  rainGeo.setAttribute('position', new T.BufferAttribute(streak, 3));
  const rain = new T.LineSegments(
    rainGeo,
    new T.ShaderMaterial({
      uniforms: uni,
      transparent: true,
      depthWrite: false,
      vertexShader: `uniform float clock;varying float fade;
      void main(){
        vec3 span=vec3(38.,23.,38.);
        vec3 p=mod(position-cameraPosition+clock*vec3(-2.,-18.,1.6),span)-span*.5;
        fade=smoothstep(0.,3.,length(p))*(1.-smoothstep(8.,19.,length(p)));
        p+=float(gl_VertexID%2)*vec3(.088,.75,-.065);
        vec3 world=p+cameraPosition;
        if((world.z< -242.&&world.z> -266.&&abs(world.x)<11.&&world.y<17.)||
           (world.x< -5.5&&world.x> -14.5&&world.z>5.&&world.z<15.&&world.y<4.6))fade=0.;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
      fragmentShader: 'varying float fade;void main(){gl_FragColor=vec4(.77,.89,.69,fade*.18);}',
    }),
  );
  rain.frustumCulled = false;
  scene.add(rain);
  // The scene owner disposes materials on navigation; release the shared shader maps once.
  dome.material.addEventListener('dispose', () => {
    uni.darkness.value.dispose();
    uni.stone.value.dispose();
    uni.offices.value.dispose();
  });
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  rain.visible = !still;
  return {
    blocks,
    floor,
    update(_dt: number, t: number, phase: number) {
      uni.clock.value = still ? 0 : t;
      uni.dawn.value = phase;
      hemi.intensity = 1.45 + phase * 0.66;
      moon.color.setRGB(
        0.85,
        0.99 - 0.44 * clamp((phase - 0.72) / 0.28, 0, 1),
        0.59 - 0.36 * clamp((phase - 0.72) / 0.28, 0, 1),
      );
    },
  };
}
