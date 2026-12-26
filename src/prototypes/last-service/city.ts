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
  #ifdef PROMENADE
    varying vec2 cabin;
  #endif
  void main() {
    vec4 pos=instanceMatrix*vec4(position,1.);
    vec3 scale=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
    edgeDist=(.5-abs(position))*scale;
    #ifdef PROMENADE
      // Interpolate signed distance first. All vertices lie on the two caps.
      cabin=vec2(uv.x*floor((scale.x+scale.z)*.74),position.y*scale.y);
    #endif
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
    vec3 zenith=mix(vec3(.044,.037,.147),vec3(.16,.25,.42),dawn);
    vec3 vault=mix(zenith,vec3(.35,.41,.68),exp(-max(h,0.)*3.9)*(.47+.75*cloud));
    vec3 pearl=mix(vec3(.62,.72,.89),vec3(.99,.86,.69),gleam*.77+dawn*.21);
    vault=mix(vault,pearl,band*(.47+.53*bank));
    vault+=band*gleam*vec3(.42,.33,.26)*(.28+bank);
    vec3 sea=mix(vec3(.56,.64,.88),vec3(.92,.87,.86),dawn);
    sea=mix(sea,vec3(1.,.79,.68),smoothstep(.73,1.,dawn));
    return mix(vault,sea*(.92+.16*cloud),1.-smoothstep(-.43,.025,h));
  }
  vec3 fog(vec3 col,vec3 pos) {
    float d=length(pos-cameraPosition);
    vec3 ray=normalize(pos-cameraPosition);
    float ash=1.-exp(-pow(d*(.0034+dawn*.0013),1.7));
    float deep=smoothstep(27.,100.,-pos.y+texture2D(stone,pos.xz*.009).r*29.);
    vec3 mist=mix(vec3(.56,.64,.88),vec3(.92,.87,.86),min(1.,dawn*1.42));
    mist=mix(mist,vec3(.91,.73,.65),smoothstep(.72,.99,dawn));
    return mix(mix(col,mist,deep),sky(ray),ash);
  }
`;
const frag =
  haze +
  `
  varying vec3 p,n,c,edgeDist;
  #ifdef PROMENADE
    varying vec2 cabin;
  #endif
  uniform sampler2D offices;
  // Radius of the night relay's call. The streets stay dark on a silent return.
  uniform float callRadius;
  float answer(float delay) {
    return smoothstep(delay,delay+8.,callRadius-distance(p.xz,vec2(144.,-143.)));
  }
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
      col=vec3(.06,.09,.18)*dirt*(.6+.4*n.z)+c;
      if(!up)col+=vec3(.36,.34,.3)*slit*(.16+.6*a.r);
      else col*=1.6;
    #endif
    #ifdef REED
      float rib=sin(atan(n.z,n.x + .00001)*24.);
      float belt=smoothstep(.43,.475,abs(fract(p.y*.167)-.5));
      float glow=pow(max(0.,dot(normalize(n),normalize(vec3(-.25,.06,1.)))),12.);
      col=c*(.12+.13*dawn+.12*n.y+.094*n.z+.11*n.x+.08*rib+.26*glow)*(.85+.17*dirt);
      col*=dirt*(.43+.66*a.b)*(1.-.59*belt);
      col+=vec3(.35,.39,.49)*glow*.2;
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
      vec3 frame=vec3(.45,.53,.7)*dirt*wear*flute;
      vec3 inset=vec3(.033,.05,.13)*(.34+.71*dirt);
      float line=1.-smoothstep(.006,.018,abs(arch-.415));
      vec3 edge=vec3(.59,.52,.31)*line*(.14+.81*a.r)*(.29+.76*b.g);
      float window=texture2D(offices,uv/vec2(38.4,32.)).r;
      float row=hash(vec2(floor(uv.y*.25),floor(metre.x)));
      float intensity=.1+smoothstep(.41,.59,row)*.93;
      vec3 light=mix(c,vec3(1.,.68,.32),.62*smoothstep(.6,1.,dawn))*intensity*window;
      light+=vec3(.93,.64,.28)*answer(27.*row)*window*(1.26-row);
      col=up?frame:frame*rib+edge+(inset+light*(.83+.38*b.r))*(1.-smoothstep(.35,.39,arch));
    #endif
    #ifdef PROMENADE
      // Each observation deck has its own line of brass-rimmed portholes.
      float vertical=1.74-abs(cabin.y);
      float pitch=cabin.x;
      float rr=length(vec2((fract(pitch)-.5)*2.38,cabin.y));
      float rim=1.-smoothstep(.045,.09,abs(rr-.685));
      float sash=1.-smoothstep(.04,.09,abs(vertical-.24));
      float lit=smoothstep(.18,.57,hash(vec2(floor(pitch),floor((p.y-cabin.y)*.24))));
      float lambert=.54+.33*n.z-.17*n.x;
      col=vec3(.077,.12,.245)*dirt*lambert;
      float brassLight=clamp(.53+.36*cabin.y+.19*b.r,.25,.88);
      col+=vec3(.88,.71,.42)*(rim*brassLight+sash)*(.18+.61*dirt)*lambert;
      float blind=smoothstep(.12,.28,cabin.y+.12*lit);
      vec3 glass=mix(c*(.08+.57*lit),vec3(1.,.82,.48)*(.97-.22*lit),answer(17.*lit));
      col+=glass*(1.-smoothstep(.53,.59,rr))*(.69+.37*b.g)*(1.-.65*blind);
      if(up)col=vec3(.08,.083,.13)*dirt;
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
        col*=vec3(1.,.86,.75);
        col+=vec3(.18,.121,.053)*exp(-.45*length(p-vec3(-10.,3.,10.)))*dirt;
      }
      if(p.z< -241.&&abs(p.x)<11.&&p.z> -266.&&p.y<17.) {
        col*=vec3(.44,.54,.88);
        col+=vec3(.061,.1,.23)*exp(-.27*length(p-vec3(0.,14.,-252.)))*dirt;
      }
      if(p.z< -241.&&abs(p.x)<11.&&p.y<17.&&p.z> -266.) {
        float shaft=1.-smoothstep(1.56,2.08,abs(p.z+254.-p.x*.43));
        col+=vec3(.52,.65,.97)*dirt*shaft*.31;
        if(p.y<12.1 && abs(p.x)>4. && abs(p.x)<8.){
          col=mix(col,vec3(.53,.57,.71)*dirt,.23)*(.61+.39*smoothstep(.01,.55,p.y-10.));
          col*=.54+.46*smoothstep(.02,.095,abs(n.y));
        }
        col+=vec3(.66,.49,.18)*dirt*exp(-.66*abs(p.z+264.));
      }
      col+=vec3(.54,.46,.29)*exp(-.24*length(p.xy-vec2(-31.,4.)))*a.b;
      if(p.z< -241.&&abs(p.x)<11.&&p.y<17.)col+=vec3(.71,.52,.21)*exp(-.44*length(p-vec3(0.,13.,-265.)))*a.b;
    #endif
    #ifdef DECK
      vec2 tile=uv/vec2(2.38,2.47);
      bool office=p.x< -5.5&&p.z>=5.&&p.z<15.&&p.x> -14.5;
      bool lobby=p.z< -242.&&abs(p.x)<11.&&p.z> -266.;
      if(lobby||office) {
        // Overlapping shell fans inlaid in walnut and brass.
        vec2 q=uv*vec2(.75,1.25);
        vec2 fan=vec2(fract(q.x+.5*floor(q.y))-.5,fract(q.y));
        if(length(fan*vec2(1.,.56))>.56)fan=vec2(fract(fan.x)-.5,fan.y-1.);
        float angle=atan(fan.x,max(.0001,fan.y))*3.5;
        float ring=length(fan*vec2(1.,.56));
        float brass=1.-smoothstep(.006,.022,min(abs(ring-.505),abs(ring-.55)));
        float grain=texture2D(stone,vec2(angle*1.6,ring)).g;
        col=mix(vec3(.14,.099,.106),vec3(.46,.29,.15),grain+.18*sin(angle*6.28));
        col=mix(col,vec3(.86,.68,.38),brass*.86);
        tile=vec2(angle,ring);
      }
      float crack=joint(tile+.034*b.r+.014*b.g);
      float wear=hash(floor(tile));
      float drips=texture2D(stone,uv*vec2(.54,.12)).g;
      float wet=smoothstep(.34,.6,a.r+.22*b.g);
      float water=texture2D(stone,uv*.12+clock*.018).g;
      float ripple=water*.15+b.g*.46;
      vec2 jitter=vec2(ripple-.31,b.b*.21-.1);
      vec3 light=vec3(.041,.057,.137);
      if(p.z> -26.) {
        light+=lamp(vec3(-15.,10.,-27.),vec3(.83,.67,.41),56.,jitter);
        light+=lamp(vec3(6.,4.,-3.),vec3(.32,.47,.91),17.,jitter);
        light+=lamp(vec3(-10.,3.,9.),vec3(.98,.79,.43),19.,jitter);
        light+=lamp(vec3(-5.,4.,-1.),vec3(.55,.65,.9),14.,jitter);
      } else if(p.z< -204.) {
        light+=lamp(vec3(-6.,12.6,-233.),vec3(.97,.65,.26),16.,jitter);
        light+=lamp(vec3(0.,13.,-251.),vec3(.4,.53,.91),68.,jitter);
        light+=lamp(vec3(2.,17.,-241.),vec3(.85,.74,.49),49.,jitter);
        light+=lamp(vec3(sign(p.x)*14.,12.,-222.),vec3(.29,.42,.86),31.,jitter);
      } else if(p.x>90.) {
        light+=lamp(vec3(145.,33.,-150.),vec3(.89,.67,.29),171.,jitter);
        light+=lamp(vec3(128.,22.,-129.),vec3(.33,.47,.71),62.,jitter);
      } else {
        float j=floor((-p.z-35.)/20.);
        for(int i=0;i<2;i++){
          float k=j+float(i);
          vec3 post=vec3(32.*sin(3.14159*(k+.5)/9.)+4.*(mod(k,2.)*2.-1.),p.y+6.,-35.-20.*k);
          light+=lamp(post,vec3(.82,.73,.55),16.,jitter)*smoothstep(0.,15.,19.-abs(p.z-post.z));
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
        col+=puddle*mix(vec3(.12,.151,.29),mix(vec3(.22,.28,.46),vec3(.45,.29,.21),smoothstep(.72,1.,dawn)),dawn)*(.17+silhouette*2.5);
        col*=.63+.43*drips;
      }
      if(office||lobby)col*=vec3(1.,.95,1.1);
      // Worn boarding stripes converge from the landing pad to the waiting room.
      if(p.z< -205.&&p.z> -242.&&abs(p.x)<8.){
        float x=abs(p.x)-mix(2.1,5.9,smoothstep(-239.,-208.,p.z));
        float rim=1.-smoothstep(.09,.13,abs(x));
        float check=(1.-smoothstep(.17,.2,abs(x+.39)))*step(.74,fract(p.z*.65));
        float arrow=step(.87,fract((p.z-abs(p.x)*.77)/4.))*step(abs(p.x),.72);
        col=mix(col,vec3(.94,.74,.44)*dirt,max(max(rim,check),arrow)*smoothstep(.28,.63,b.g));
      }
      if(p.z< -25.&&p.z> -205.&&p.x<60.){
        float x=abs(p.x-32.*sin(3.14159*(-p.z-25.)/180.));
        float broken=step(.34,fract(p.z*.19));
        float paint=max((1.-smoothstep(.058,.088,x))*broken,1.-smoothstep(.08,.12,abs(x-5.88)));
        col=mix(col,vec3(.54,.464,.33)*dirt,paint*smoothstep(.22,.57,b.g));
        col*=vec3(.92,1.,1.12);
        col*=.78+.22*smoothstep(.15,.39,abs(x-1.05));
        // Cut into the outer edge, the ceramic tablets of a travelling signal.
        float scale=abs(fract((p.z+x*.68)*.62)-.5);
        float strip=(1.-smoothstep(.19,.24,scale))*smoothstep(4.91,5.,x)*(1.-smoothstep(5.55,5.62,x));
        float pulse=pow(.5+.5*cos((p.z+clock*14.)*.295),8.);
        vec3 marker=mix(vec3(.49,.38,.21),vec3(1.,.91,.67),pulse);
        col=mix(col,marker*(.46+.54*dirt),strip)+marker*.18*exp(-2.9*abs(x-5.27))*wet;
      }
      if(lobby && abs(p.x)<2.51 && abs(p.z+249.)<5.4) {
        // A frayed woven runner, with a striped border.
        vec2 rug=abs(p.xz-vec2(0.,-249.));
        float ink=1.-smoothstep(.04,.09,abs(fract(rug.y*1.18+rug.x*.56)-.5));
        float border=min(2.51-rug.x,5.4-rug.y);
        if(border<.36)ink=step(.5,fract(border*9.));
        vec3 thread=mix(vec3(.085,.122,.26),vec3(.31,.29,.23),ink);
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
           direct*vec3(.49,.71,1.)*dirt*(.26+b.g*.23);
        col+=vec3(.84,.59,.26)*(.1+a.r*.25)*exp(-.56*abs(p.x+b.g*1.4-.7))*smoothstep(-1.,8.,-p.z-252.);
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
    callRadius: { value: -1 },
    clock: { value: 0 },
    stone: { value: stone(rand) },
    offices: { value: glazing(rand) },
  };
  scene.fog = new T.FogExp2(0x313860, 0.0061);
  const hemi = new T.HemisphereLight(0xc1d1ff, 0x604e50, 1.45);
  const moon = new T.DirectionalLight(0xffedd5, 1.3);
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
  const tar = 0x171a2c,
    rust = 0x765341,
    steel = 0x4c597a,
    stoneGrey = 0x6a6b7b;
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
    // Screen-printed vitreous enamel with countersunk rivets and speed wings.
    const W = vertical ? 200 : Math.round((200 * w) / h),
      H = vertical ? Math.round((200 * h) / w) : 200;
    const g = art(W, H);
    const navy = '#162444',
      bone = '#ede1bf',
      gold = '#c7a16b';
    const shade = g.createLinearGradient(0, 0, 0, H);
    shade.addColorStop(0, vertical ? '#b9b7ad' : '#16223b');
    shade.addColorStop(0.21, vertical ? bone : '#314770');
    shade.addColorStop(0.94, vertical ? '#c2b394' : '#101934');
    shade.addColorStop(1, '#4b4140');
    g.fillStyle = shade;
    g.fillRect(0, 0, W, H);
    for (const d of [5, 14, 20]) {
      g.lineWidth = d === 5 ? 6 : 2;
      g.strokeStyle = d === 5 ? gold : vertical ? navy : bone;
      g.strokeRect(d, d, W - 2 * d, H - 2 * d);
    }
    g.fillStyle = vertical ? navy : bone;
    g.textBaseline = 'middle';
    g.textAlign = 'center';
    g.font = 'bold 132px serif';
    if (vertical) {
      const spacing = (H - 124) / label.length;
      for (let i = 0; i < label.length; i++) g.fillText(label[i], W / 2, 70 + spacing * (i + 0.5), 130);
    } else {
      g.fillText(label, W / 2, H * 0.55, W - 206);
    }
    for (const dx of [-1, 1])
      for (const dy of [-1, 1]) {
        g.save();
        g.translate(dx === 1 ? 0 : W, dy === 1 ? 0 : H);
        g.scale(dx, dy);
        g.fillStyle = gold;
        g.beginPath();
        g.arc(34, 34, 6, 0, 2 * pi);
        g.fill();
        if (vertical) g.rotate(-pi / 2);
        for (let i = 0; i < 3; i++)
          g.fillRect(vertical ? -100 : 35, vertical ? 35 + 11 * i : 96 - 11 * i, 59 - 10 * i, 6);
        g.restore();
      }
    // Keep plaque wear independent of the seed used to lay out the skyline.
    for (let i = 0; i < 4000; i++) {
      g.fillStyle = i % 3 ? '#1315292e' : '#fff5d21f';
      g.fillRect(
        W * (0.5 + 0.5 * Math.sin(i * 92.1)),
        H * (0.5 + 0.5 * Math.cos(i * 75.8)),
        1 + (i % 4),
        1 + (i % 7),
      );
    }
    const map = texture(g);
    map.colorSpace = T.SRGBColorSpace;
    const plaque = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map }));
    plaque.position.set(x, y, z);
    plaque.rotation.y = yaw;
    scene.add(plaque);
  }
  const copper = 0x566a9a,
    ivory = 0xf5e6c8,
    bronze = 0xd4ad6d;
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
          box(x, h + 12, z, 0.46, 0.54, 0.46, 0xffdf99, light);
        }
      }
    }
  }
  const warm = 0xffe3ad,
    jade = 0xc3c8ff,
    ice = 0x94baff;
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
        box(X, H + 13 + r, Z, 0.53, 0.63, 0.53, 0xffe2aa, light);
      }
    });
  }
  // Rounded hulls, cantilevered promenade decks and tiered wheelhouses.
  // The same profile is instanced across the district, including the cornices.
  const hulls: Batch = [],
    decks: Batch = [],
    mouldings: Batch = [];
  const profile = new T.Shape();
  profile.moveTo(-0.23, -0.5);
  profile.lineTo(0.23, -0.5);
  profile.quadraticCurveTo(0.5, -0.5, 0.5, -0.23);
  profile.lineTo(0.5, 0.23);
  profile.quadraticCurveTo(0.5, 0.5, 0.23, 0.5);
  profile.lineTo(-0.23, 0.5);
  profile.quadraticCurveTo(-0.5, 0.5, -0.5, 0.23);
  profile.lineTo(-0.5, -0.23);
  profile.quadraticCurveTo(-0.5, -0.5, -0.23, -0.5);
  const shell = new T.ExtrudeGeometry(profile, { bevelEnabled: false, depth: 1, curveSegments: 5 });
  shell.translate(0, 0, -0.5).rotateX(-pi / 2);
  // The extruder generates two triangles per side, each in perimeter order.
  // Derive continuous UVs from the profile so cabins stay round on the bows.
  const vertices = shell.attributes.position;
  const start = shell.groups[1].start;
  let perimeter = 0;
  for (let i = start; i < vertices.count; i += 6) {
    const dx = vertices.getX(i + 1) - vertices.getX(i),
      dz = vertices.getZ(i + 1) - vertices.getZ(i);
    const distance = Math.hypot(dx, dz);
    for (const j of [0, 2, 5]) shell.attributes.uv.setX(i + j, perimeter);
    perimeter += distance;
    for (const j of [1, 3, 4]) shell.attributes.uv.setX(i + j, perimeter);
  }
  for (let i = start; i < vertices.count; i++)
    shell.attributes.uv.setX(i, shell.attributes.uv.getX(i) / perimeter);
  function tower(x: number, z: number, w: number, d: number, h: number, c: number, detail = true) {
    wall(x, z, w, d, h);
    box(x, (h - 130) / 2, z, w, h + 130, d, c, hulls);
    function gallery(y: number, width: number, depth: number) {
      box(x, y, z, width, 3.48, depth, c, decks);
      for (const side of [-1, 1]) {
        box(x, y + side * 1.95, z, width + 0.98, 0.6, depth + 0.98, ivory, mouldings);
        box(x, y + side * 2.31, z, width + 0.6, 0.16, depth + 0.6, bronze, mouldings);
      }
    }
    const tiers = 1 + Math.floor(Math.abs(x) % 3);
    for (let j = 0; j < tiers; j++) {
      const f = 1 - j * 0.21;
      gallery(h + 1.6 + 4.6 * j, w * f + 1, d * f + 1);
    }
    const top = h + tiers * 4.6;
    register(x, z, w * 0.48, top - 1, top + 3, x < 0 ? [0, 2, 4, 1] : [4, 2, -1]);
    if (!detail) return;
    // Double bands of ocean-view cabins at the old flood levels.
    for (let y = h - 15; y > -45; y -= 28) {
      gallery(y, w + 2.5, d + 2.5);
      gallery(y - 4.6, w + 1, d + 1);
    }
    for (const side of [-1, 1]) {
      // A stepped central fin contains the lift shaft and rises past the parapet.
      for (let j = -2; j <= 2; j++) {
        const crown = h + 6 - Math.abs(j) * 3;
        const X = x + side * (w * 0.5 + 0.54 - 0.33 * Math.abs(j));
        const Z = z + j * 1.3;
        shaft(reeds, X, Z, 0.74, -80, crown, j === 0 ? bronze : ivory);
        shaft(reeds, X, Z, 0.85, crown - 1, crown, bronze);
      }
      const X = x + w * 0.19 * side;
      pipe(X, top, z, X, top + 17, z, 0.16, steel);
      box(X, top + 17, z, 0.5, 0.6, 0.5, warm, light);
      cable(X, top + 15, z, x, top, z + d * 0.32, 2, 0.068);
    }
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
  batch(hulls, 'FACADE', shell);
  batch(decks, 'PROMENADE', shell);
  batch(mouldings, 'SURFACE', shell);
  box(-29.64, 4, -13, 0.65, 6, 30, 0x242540);
  sign('NOCNA ZMIANA', -29.23, 4, -13, 29, 5, pi / 2);
  box(-30.78, 11, -32.5, 0.8, 47, 6, tar);
  sign('PRZYSTAŃ', -30.3, 11, -32.5, 5.8, 43, pi / 2, true);
  box(-35, 21, -38.86, 27, 6, 0.5, 0x22243e);
  sign('ARCHIWUM', -35, 21, -38.55, 26, 6);
  sign('PORT', 69, 21, -182.79, 17, 6);
  sign('ŻEGLUGA', 38, 7, 45.64, 37, 8, pi);
  sign('HOTEL', -36.14, 19, -220, 7, 32, pi / 2, true);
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
        box(X, y + 24, z, 0.93, 1.18, 0.93, 0xffe9b8, light);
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
        box(X, y - 0.13, Z, 0.65, 0.43, 0.48, j % 3 ? ivory : 0xffe8bf, j % 3 ? mass : light);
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
    box(x, h - 0.26, z, w, 0.52, d, 0x353957, deck);
    box(x, h - 1.3, z, w - 0.5, 1.7, d - 0.5, tar);
    box(x, (h - 144) / 2, z, w - 4, h + 136, d - 4, ice, panes);
    box(x, h - 3, z, w - 2, 2.8, d - 2, steel);
    for (const s of [-1, 1]) {
      for (let p = 1; p < d; p += 2) {
        box(x + s * (w * 0.5 - 0.12), h + 0.31, z - d * 0.5 + p, 0.08, 0.64, 0.08, steel);
        if (p % 12 === 1)
          box(x + s * (w * 0.5 - 0.12), h + 0.62, z - d * 0.5 + p, 0.16, 0.14, 0.16, 0xc3d8ff, light);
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
    deck.push([m, new T.Color(0.21, 0.23, 0.33)]);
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
      if (i % 3 === 0) box(x + s * 6.94, y + 0.17, z, 0.16, 0.24, 0.4, 0xffebb6, light);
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
  solid(-10, 0, 10.3, 4, 1.05, 1, 0x303756);
  box(-10, 1.06, 10.3, 4.3, 0.09, 1.17, tar);
  box(-10, 4.62, 10, 10.3, 0.34, 12, tar);
  box(-10, 3.98, 4.91, 9.5, 1.5, 0.48, tar);
  sign('BIURO', -10, 4, 4.62, 6, 1.52, pi);
  box(-8.74, 1.41, 10.3, 0.85, 0.61, 0.61, tar);
  box(-8.74, 1.41, 9.98, 0.64, 0.47, 0.02, 0xffd79f, light);
  for (let j = 0; j < 12; j++) box(-8.74, 1.2 + j * 0.036, 9.96, 0.62, 0.014, 0.02, tar);
  for (let i = 0; i < 19; i++)
    for (let j = 0; j < 8; j++) {
      const x = -14 + i * 0.45,
        y = 0.39 + j * 0.39;
      box(x, y, 14.39, 0.42, 0.36, 0.68, rand() > 0.6 ? steel : stoneGrey);
      box(x, y, 14.03, 0.22, 0.046, 0.05, tar);
    }
  practical(-10.8, 3, 10.52, 0xffe4af, 12, 8);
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
  box(0, 18.9, -241.7, 22, 3.8, 0.45, 0x232942);
  sign('PORT NOCNY', 0, 19.25, -240.93, 19, 3.34);
  solid(0, 10, -266, 22, 7, 0.8);
  for (const s of [-1, 1]) {
    solid(s * 11, 10, -254, 0.67, 7, 24);
    solid(s * 8, 10, -242, 6, 7, 0.73);
    box(s * 10.6, 11, -254, 0.24, 2.1, 24, 0x242641);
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
    box(s * 14, 11.9, -222.98, 7.4, 1.42, 0.19, 0xc5a570, light);
    for (let j = 0; j < 24; j++) box(s * 14 - 3.67 + j * 0.32, 11.9, -222.85, 0.13, 1.49, 0.12, tar);
    bloom(s * 14, 12, -222.53, 0xe5ac62, 6);
    sign(s === 1 ? 'BAGAŻ' : 'KIOSK', s * 14, 13.88, -223, 6.5, 2);
    for (let j = 0; j < 4; j++)
      pipe(s * (23 + j * 0.61), 14, -235, s * (23 + j * 0.61), 14, -247, 0.27, rust);
    for (let j = 0; j < 6; j++) cable(s * 9, 21, -242, s * 24, 14, -236 - j, 3.5, 0.046);
  }
  for (const s of [-1, 1]) {
    for (let j = 0; j < 2; j++) {
      const z = -249 - j * 9;
      pipe(s * 3, 16.9, z, s * 3, 15.93, z, 0.031);
      box(s * 3, 15.9, z, 2.75, 0.21, 0.42, tar);
      box(s * 3, 15.76, z, 2.43, 0.1, 0.34, 0xffe0aa, light);
      bloom(s * 3, 15.69, z, 0xffd59e, 4);
    }
  }
  const windowLight = new T.PointLight(0xa4c6ff, 23, 8);
  windowLight.position.set(-3, 13, -252.75);
  const windowBack = new T.PointLight(0xffc28f, 15, 7);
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
          pipe(...path(i), ...path(i + 1), m ? 0.069 : 0.177, m ? 0xd2b674 : steel);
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
    box(x, 19.79, -142.25, 1.42, 0.76, 0.07, 0x1f314a, light);
    for (let i = 0; i < 39; i++) {
      const h = 0.06 + Math.abs(Math.sin(i * 0.27)) * rand() * 0.5;
      box(x - 0.66 + i * 0.034, 19.7 + h * 0.28, -142.2, 0.021, h, 0.036, 0x89bcf6, light);
    }
    box(x + s * 0.42, 19.79, -142.17, 0.03, 0.77, 0.03, 0xffefa6, light);
    for (let i = 0; i < 6; i++)
      pipe(x - 0.7 + i * 0.26, 19.2, -142.31, x - 0.7 + i * 0.26, 19.2, -142.04, 0.1);
    pipe(x, 20.4, -143, x, 22.4, -143, 0.038);
    bloom(x, 19.8, -142.11, 0x89b0ff, 2);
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
  // Night Line lithographs. The same vessel appears on the station glass.
  // Twenty-three lit saloon windows on each deck foreshadow the passenger roll.
  function paperMoon(g: CanvasRenderingContext2D, x: number, y: number, r: number, ink: string) {
    g.fillStyle = ink;
    g.beginPath();
    g.arc(x, y, r, 0, 2 * pi);
    g.fill();
  }
  function nightFerry(g: CanvasRenderingContext2D, x: number, y: number, k: number) {
    g.save();
    g.translate(x, y);
    g.scale(k, k);
    const ink = '#071a32',
      buff = '#f8d99f';
    g.fillStyle = ink;
    // Fins, funnels and foremast.
    for (const v of [-128, -40, 48]) {
      g.save();
      g.translate(v, -86);
      g.transform(1, 0, 0.24, 1, 0, 0);
      g.fillRect(0, -60, 48, 65);
      g.fillStyle = '#9b4c41';
      g.fillRect(0, -48, 48, 31);
      g.fillStyle = buff;
      g.fillRect(0, -22, 48, 3);
      g.restore();
    }
    g.fillRect(145, -202, 4, 141);
    g.fillRect(130, -172, 29, 4);
    g.beginPath();
    g.moveTo(145, -202);
    g.lineTo(92, -190);
    g.lineTo(145, -183);
    g.fill();
    for (let j = 0; j < 3; j++) {
      g.fillStyle = ink;
      g.fillRect(-194 - j * 18, -96 + j * 23, 360 + j * 33, 26);
      g.fillStyle = buff;
      g.fillRect(-194 - j * 18, -96 + j * 23, 360 + j * 33, 5);
      if (j > 0) for (let i = 0; i < 23; i++) g.fillRect(-178 + 15 * i, -88 + j * 23, 10, 10);
    }
    g.fillStyle = ink;
    g.beginPath();
    g.moveTo(-277, -27);
    g.lineTo(166, -27);
    g.lineTo(278, -63);
    g.lineTo(220, 39);
    g.lineTo(-228, 39);
    g.closePath();
    g.fill();
    g.fillStyle = '#b46040';
    g.fillRect(-227, 17, 448, 16);
    g.fillStyle = buff;
    g.textAlign = 'center';
    g.font = 'bold 16px serif';
    g.fillText('N  O  C  N  Y', 164, 4);
    g.restore();
  }
  function patina(g: CanvasRenderingContext2D, n: number) {
    for (let k = 0; k < n; k++) {
      g.fillStyle = k % 4 === 0 ? '#ffe4a730' : '#0d142732';
      g.fillRect(rand() * g.canvas.width, rand() * g.canvas.height, rand() * 5, rand() * 9);
    }
  }
  const ads = ['G D Y N I A', 'B Y T O M', 'H E L'].map((title, i) => {
    const g = art(384, 640),
      cream = '#ffe4a2';
    const sky = g.createLinearGradient(0, 0, 0, 452);
    sky.addColorStop(0, ['#132044', '#221839', '#0c3039'][i]);
    sky.addColorStop(1, ['#4cacbb', '#f6a279', '#ebd48f'][i]);
    g.fillStyle = sky;
    g.fillRect(0, 0, 384, 640);
    for (let j = 0; j < 70; j++) paperMoon(g, rand() * 384, rand() * 293, rand() * 1.7, cream);
    paperMoon(g, 252 - i * 67, 241, 114, cream);
    // A funicular over the estuary, a packet liner, a lighthouse.
    if (i === 0) nightFerry(g, 194, 370, 0.69);
    if (i === 1) {
      g.fillStyle = '#181939';
      for (let j = 0; j < 5; j++) {
        g.fillRect(35 + 72 * j, 278, 12, 142);
        g.fillRect(30 + 72 * j, 294, 22, 24);
      }
      g.fillRect(0, 301, 384, 16);
      for (let j = 0; j < 3; j++) {
        const x = 30 + j * 94;
        g.fillRect(x, 262, 88, 39);
        g.fillStyle = cream;
        for (let w = 0; w < 6; w++) g.fillRect(x + 6 + w * 13, 269, 7, 13);
        g.fillStyle = '#181939';
      }
      g.fillRect(270, 194, 29, 77);
      g.fillRect(282, 157, 5, 49);
    }
    if (i === 2) {
      g.fillStyle = cream;
      g.beginPath();
      g.moveTo(243, 182);
      g.lineTo(0, 135);
      g.lineTo(0, 216);
      g.fill();
      g.fillStyle = '#112037';
      g.beginPath();
      g.moveTo(193, 398);
      g.lineTo(234, 168);
      g.lineTo(267, 168);
      g.lineTo(296, 398);
      g.fill();
      g.fillRect(214, 194, 66, 10);
      g.fillRect(222, 161, 54, 8);
      g.fillStyle = cream;
      g.fillRect(239, 172, 19, 17);
      g.fillRect(245, 233, 5, 19);
    }
    g.fillStyle = '#122038';
    g.fillRect(0, 389, 384, 251);
    for (let w = 0; w < 79; w++) {
      g.fillStyle = w % 4 ? '#458499' : cream;
      g.fillRect(rand() * 384, 392 + rand() * 82, rand() * 103, 1 + rand() * 3);
    }
    g.textAlign = 'center';
    g.fillStyle = cream;
    g.font = '900 67px serif';
    g.fillText(title, 192, 87, 312);
    g.font = 'bold 29px monospace';
    g.fillText(['POCZTOWIEC', 'LINIA NOCNA', 'LATARNIA'][i], 192, 556, 318);
    g.font = '20px serif';
    g.fillText('BILET  •  05.00  •  MIEJSCE 06', 192, 593);
    g.strokeStyle = cream;
    g.lineWidth = 11;
    g.strokeRect(7, 7, 370, 626);
    g.lineWidth = 2;
    g.strokeRect(20, 20, 344, 600);
    patina(g, 15700);
    const map = texture(g);
    map.colorSpace = T.SRGBColorSpace;
    return new T.MeshBasicMaterial({ map, color: 0xb3a990 });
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
      paste(-10 + s * 4.09, 2.21, 8 + j * 1.67, 1.26, 1.92, (-s * pi) / 2, j + (s > 0 ? 2 : 0));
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
      const starts =
        label === 'PRZYJAZDY'
          ? ['00:03', '00:42', '02:50', '04:37', '05:53', '06:20', '06:58']
          : ['00:27', '01:05', '03:14', '05:00', '06:15', '06:44', '07:20'];
      g.textAlign = 'left';
      g.font = 'bold 43px monospace';
      stops.forEach((stop, i) => {
        const Y = 100 + ((height - 134) * i) / 7;
        const H = (height - 134) / 7 - 5;
        g.fillStyle = i === 3 ? '#36517a' : '#080b17';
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
  const brass = 0xe9b76b,
    ox = 0xb49a65;
  plate(-10, 0.64, 9.784, 2.36, 0.48, pi, 'BIURO   •   06', '#eed39d', '#171d38');
  plate(-8.23, 2.25, 13.96, 2.06, 2.08, pi, 'PRZYJAZDY', '#e8d3a8', '#17253b', true);
  plate(-11.72, 2.25, 13.96, 2.06, 2.08, pi, 'ODJAZDY', '#e8d3a8', '#17253b', true);
  for (const s of [-1, 1]) {
    paste(-10 + s * 2.18, 2.22, 11.38, 1.38, 2.3, pi, s < 0 ? 2 : 0);
    box(-10 + s * 2.18, 2.21, 11.53, 1.54, 2.46, 0.18, brass);
  }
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
      box(-10 + s * (1.28 + j * 0.082), 0.53, 9.79, 0.045, 0.92, 0.052, 0xb38b52);
  }
  for (const y of [0.13, 0.22, 0.95, 1.08]) pipe(-12, y, 9.756, -8, y, 9.756, 0.031, brass);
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
    other.rotation.y = pi;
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
  bloom(cx, cy, cz + 5, 0xffdec4, 41);
  for (const y of [3.15, 3.24]) pipe(-12, y, 10.52, -8, y, 10.52, 0.036, brass);
  clock(-10, 2.94, 10.15, 0.39);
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
      box(a, 12.51, -222.43, 0.99, 0.11, 1.16, j % 2 ? 0x393455 : 0xc2a468);
      box(a, 12.37, -221.87, 0.984, 0.28, 0.063, j % 2 ? 0x393455 : 0xc2a468);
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
  // Left luggage. The cases share brass corner plates, two leather
  // straps, a paper check and a hand grip secured to riveted sockets.
  function caseAt(x: number, y: number, z: number, w: number, h: number, d: number, body: number) {
    box(x, y + h * 0.5, z, w, h, d, body);
    box(x, y + h * 0.73, z, w + 0.015, 0.029, d + 0.015, 0x291921);
    for (const side of [-1, 1]) {
      const a = x + side * w * 0.32;
      box(a, y + h * 0.5, z, w * 0.075, h + 0.025, d + 0.028, 0x35252b);
      box(a, y + h * 0.71, z + d * 0.5 + 0.02, 0.073, 0.056, 0.018, brass);
      const b = x + side * w * 0.483;
      for (const row of [0.07, 0.93]) {
        box(b, y + h * row, z, 0.052, h * 0.14, d + 0.03, brass);
      }
      pipe(x + 0.09 * side, y + h, z, x + 0.09 * side, y + h + 0.067, z, 0.019, brass);
    }
    box(x - 0.07, y + h * 0.44, z + d * 0.5 + 0.006, 0.096, 0.117, 0.018, 0xd5bd8b);
    pipe(x - 0.099, y + h + 0.067, z, x + 0.099, y + h + 0.067, z, 0.021, 0x331d19);
  }
  // Ribbed opal sconces, anchored in twin collars of marine brass.
  function sconce(x: number, y: number, z: number, h: number) {
    const r = h * 0.084;
    pipe(x, y - h * 0.55, z, x, y + h * 0.55, z, r, 0x80502e);
    for (const q of [-1, 1]) {
      for (let j = 0; j < 3; j++) {
        const y0 = y + q * h * (0.44 + j * 0.042);
        pipe(x, y0, z, x, y0 + h * 0.035, z, r * (1.48 - j * 0.18), brass);
      }
    }
    for (let j = 0; j < 8; j++) {
      const a = j * pi * 0.25;
      box(x + r * Math.cos(a), y, z + r * Math.sin(a), r * 0.46, h * 0.92, r * 0.46, 0xffdead, light);
    }
    bloom(x, y, z, 0xffcd9b, h * 1.98);
  }
  for (const s of [-1, 1]) {
    const x = -10 + s * 2.28;
    sconce(x, 2.12, 10.27, 0.98);
    box(x, 1.4, 10.57, 0.59, 2.8, 0.42, 0x25324a);
    for (let i = 0; i < 10; i++) {
      const edgeX = -10 + s * (0.45 + 0.165 * i);
      pipe(-10 + s * (0.33 + i * 0.025), 3.15, 10.52, edgeX, 4.47, 10.52, 0.026, brass);
    }
    pipe(x, 1.47, 10.22, x, 1.47, 10.64, 0.045, brass);
    pipe(x, 2.68, 10.22, x, 2.68, 10.64, 0.045, brass);
    const pillar = s * 4.38;
    for (let k = 0; k < 6; k++) {
      const a = pillar + s * 0.188 * k;
      box(a, 13, -265.19, 0.14, 6.6, 0.28, 0x25324a);
      pipe(a, 11.7, -264.49, a, 14.05 + k * 0.31, -264.49, 0.037, brass);
    }
    sconce(s * 5.62, 13.23, -264.34, 1.64);
    for (const z of [-248, -256, -264]) sconce(s * 9.54, 14.12, z + 0.2, 1.32);
    // The lost property office is shut. Coffee is still being served across the aisle.
    if (s === 1) {
      plate(6, 10.59, -232.96, 3.52, 0.59, 0, 'BAGAŻ  •  06', '#f9dba1', '#202644');
      for (const x of [4.27, 7.73]) {
        pipe(x, 11.13, -234.35, x, 12.6, -234.35, 0.056, brass);
        pipe(x, 11.13, -233.12, x, 12.6, -233.12, 0.056, brass);
      }
      box(6, 12.52, -233.7, 3.63, 0.09, 1.4, brass);
      caseAt(5.23, 12.58, -233.54, 1.41, 0.71, 0.59, 0x713131);
      caseAt(6.61, 12.58, -233.47, 1.09, 0.56, 0.66, 0x385a56);
      caseAt(6.52, 13.15, -233.42, 0.77, 0.38, 0.52, 0x91522d);
      for (let i = 0; i < 3; i++) {
        const X = 6 * s + (i - 1) * 1.15;
        caseAt(X, 11.13, -233.63, 0.97, 0.61, 0.48, [0x773942, 0x36405f, 0x8b623d][i]);
        if (i === 1) caseAt(X + 0.1, 11.74, -233.63, 0.62, 0.36, 0.4, 0x946039);
      }
    }
    caseAt(5.05 * s, 10, -264.06, 1.21, 0.72, 0.57, 0x804335);
    caseAt(4.85 * s, 10.73, -264.06, 0.7, 0.46, 0.43, 0x414951);
    caseAt(-10 + s * 3.35, 0, 10.55, 0.84, 0.48, 0.41, s < 0 ? 0x793338 : 0x2b4660);
    for (let j = 0; j < 4; j++) {
      const z = -245 - j * 5;
      // Lit portholes down the gallery.
      pipe(8.5 * s, 16.7, z, 8.5 * s, 14.86, z, 0.034, brass);
      pipe(8.5 * s, 14.88, z, 8.5 * s, 14.65, z, 0.26, brass);
      box(8.5 * s, 14.63, z, 0.36, 0.13, 0.36, 0xffedbb, light);
    }
  }
  // Buffet car counter, with a pair of banded urns and paper cups.
  for (const x of [-7.86, -4.14]) {
    pipe(x, 11.1, -234.4, x, 13.14, -234.4, 0.072, brass);
    pipe(x, 11.1, -233.28, x, 13.14, -233.28, 0.057, brass);
    pipe(x, 12.3, -233.28, x, 13.17, -234.4, 0.044, brass);
  }
  for (let j = 0; j < 11; j++) {
    const x = -7.8 + j * 0.36,
      c = j % 2 ? 0x92293b : 0xeed094;
    box(x, 13.18, -234, 0.36, 0.19, 2.28, c);
    box(x, 12.98, -232.9, 0.36, 0.32, 0.079, c);
  }
  plate(-6, 13.27, -232.8, 3.46, 0.68, 0, 'KAWA  •  HERBATA', '#fff2cb', '#632439');
  plate(-6, 10.56, -232.96, 3.45, 0.66, 0, 'BUFET NOCNY', '#fae0ac', '#632439');
  box(-6, 12.82, -233.4, 3.62, 0.092, 0.17, 0xffe498, light);
  bloom(-6, 12.76, -233.2, 0xffcc72, 3.6);
  for (const x of [-7.33, -6.65]) {
    pipe(x, 11.12, -233.72, x, 12.02, -233.72, 0.265, 0xb77542);
    for (const y of [11.18, 11.25, 11.88, 12.01]) pipe(x, y, -233.72, x, y + 0.06, -233.72, 0.28, brass);
    pipe(x, 12.07, -233.72, x, 12.18, -233.72, 0.064, tar);
    pipe(x, 11.39, -233.44, x, 11.39, -233.23, 0.047, brass);
    pipe(x, 11.34, -233.23, x, 11.5, -233.23, 0.043, tar);
  }
  for (let j = 0; j < 8; j++) {
    const x = -6.22 + j * 0.22,
      z = -233.39 - (j % 2) * 0.21,
      h = 11.3 + (j % 3) * 0.056;
    pipe(x, 11.12, z, x, h, z, 0.082, ivory);
    pipe(x, h - 0.08, z, x, h - 0.04, z, 0.085, 0x89374a);
    pipe(x, h, z, x, h + 0.008, z, 0.066, tar);
  }
  // Before the flood, the rail company sold through tickets to the coast.
  // A sea crossing on leaded glass over the last waiting room.
  const g = art(1024, 768);
  const sky = g.createLinearGradient(0, 0, 0, 768);
  sky.addColorStop(0, '#111b36');
  sky.addColorStop(0.56, '#3989ab');
  sky.addColorStop(0.79, '#ecbd76');
  sky.addColorStop(1, '#1d324d');
  g.fillStyle = sky;
  g.fillRect(0, 0, 1024, 768);
  const goldInk = '#efd39b',
    lead = '#071328';
  for (let j = 0; j < 145; j++) paperMoon(g, rand() * 1024, rand() * 481, rand() * 2.8, goldInk);
  // Radiating amber and silver panes around the moon.
  for (let i = 0; i < 44; i++) {
    const a = (i * pi) / 22;
    g.beginPath();
    g.moveTo(512, 365);
    g.arc(512, 365, 770, a, a + pi / 22);
    g.closePath();
    g.fillStyle = i % 2 ? '#ffed9d15' : '#00063732';
    g.fill();
    g.strokeStyle = '#07132891';
    g.lineWidth = 3.7;
    g.stroke();
  }
  for (let i = 0; i < 6; i++) {
    g.beginPath();
    g.arc(512, 365, 261 + i * 69, 0, pi * 2);
    g.stroke();
  }
  for (const [r, color] of [
    [239, lead],
    [234, goldInk],
    [226, lead],
    [218, '#42748b'],
    [201, lead],
    [195, '#ffe4a4'],
  ] as const)
    paperMoon(g, 512, 365, r, color);
  for (let i = 0; i < 60; i++)
    paperMoon(
      g,
      512 + 209 * Math.sin((i * pi) / 30),
      365 + 209 * Math.cos((i * pi) / 30),
      i % 5 ? 2.9 : 6,
      goldInk,
    );
  for (let i = 0; i < 7; i++) {
    g.fillStyle = '#d08c57';
    g.fillRect(370 - 7 * i, 365 + i * 15, 284 + 14 * i, i * 1.33);
  }
  nightFerry(g, 511, 515, 1.55);
  for (let j = 0; j < 6; j++)
    for (let i = -1; i < 10; i++) {
      g.beginPath();
      g.arc(i * 128 + (j % 2) * 64, 622 + j * 33, 95, pi, 2 * pi);
      g.fillStyle = ['#153451', '#225069', '#47798b'][j % 3];
      g.fill();
      g.strokeStyle = lead;
      g.lineWidth = 6;
      g.stroke();
      for (let k = 0; k < 3; k++) {
        g.beginPath();
        g.arc(i * 128 + (j % 2) * 64, 622 + j * 33, 85 - k * 13, pi, 2 * pi);
        g.strokeStyle = k === 0 ? goldInk : lead;
        g.lineWidth = 3;
        g.stroke();
      }
    }
  g.strokeStyle = lead;
  g.lineWidth = 27;
  g.strokeRect(8, 8, 1008, 752);
  g.strokeStyle = goldInk;
  g.lineWidth = 5;
  g.strokeRect(19, 19, 986, 730);
  for (const x of [88, 206, 818, 936]) {
    g.fillStyle = lead;
    g.fillRect(x - 5, 18, 10, 732);
    g.fillStyle = goldInk;
    g.fillRect(x - 1, 18, 2, 732);
  }
  patina(g, 50000);
  const glass = texture(g);
  glass.colorSpace = T.SRGBColorSpace;
  const windowPane = new T.Mesh(paperGeo, new T.MeshBasicMaterial({ map: glass, fog: false }));
  windowPane.scale.set(8.1, 6.075, 1);
  windowPane.position.set(0, 13.39, -265.43);
  scene.add(windowPane);
  bloom(0.42, 13.66, -265.12, 0x8db3ee, 5);
  for (const s of [-1, 1]) {
    box(s * 3.76, 13.7, -265.31, 0.1, 6.2, 0.18, brass);
    box(s * 4.04, 13.7, -265.28, 0.34, 6.4, 0.3, tar);
    for (let k = 0; k < 9; k++) {
      const z = -257 - k * 0.41;
      box(s * 10.45, 14.68, z, 0.14, 2.53, 0.34, s < 0 ? 0xddebff : 0x394877, light);
    }
  }
  bloom(-10, 14.21, -258.48, 0x98bcff, 8);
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
        gl_FragColor=vec4(.77,.84,.98,cone*(.11+.24*dust)*gaps*smoothstep(1.,3.,gl_FragCoord.z/gl_FragCoord.w));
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
      box(x, y - 0.47, z + 0.09, 0.74, 0.5, 0.08, 0x293858, light);
      for (let j = 0; j < 8; j++) {
        const X = x - 0.3 + j * 0.085;
        const h = 0.14 + Math.abs(Math.cos(X * 7)) * 0.19;
        box(X, y - 0.66 + h * 0.5, z + 0.144, 0.046, h, 0.014, j === 4 ? 0xffd78c : 0x91b3c9, light);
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
            i === 3 ? 0xffd394 : stoneGrey,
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
      fragmentShader: 'varying float fade;void main(){gl_FragColor=vec4(.65,.78,.96,fade*.18);}',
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
  let call: number | null = null;
  return {
    blocks,
    floor,
    broadcast(start: number | null) {
      call = start;
    },
    update(_dt: number, t: number, phase: number) {
      uni.callRadius.value = call === null ? -1 : still ? 1200 : (t - call) * 23;
      uni.clock.value = still ? 0 : t;
      uni.dawn.value = phase;
      hemi.intensity = 1.45 + phase * 0.66;
      moon.color.setRGB(
        0.91,
        0.88 - 0.13 * clamp((phase - 0.72) / 0.28, 0, 1),
        0.99 - 0.37 * clamp((phase - 0.72) / 0.28, 0, 1),
      );
    },
  };
}
