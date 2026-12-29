import * as T from 'three';
import { randomSource } from './casting';
import { finish, height, track } from './course';

const seaY = -129;

// A waterline atlas keeps sea-level obstructions independent of the runner's
// moving shadow camera. R = contact, G = sunlight blocked, B = top, A = churn.
// The 33 cm texels cover the entire dam. All four channels use world X and Z.
function shoreline() {
  const scale = 3,
    w = 1024,
    h = Math.max(2048, 128 * Math.ceil(((finish + 120) * scale) / 128));
  const offset = 256 + (h - 2048) / (2 * scale);
  const transform = new T.Vector3(scale / w, scale / h, offset);
  const pixels = new Uint8Array(w * h * 4);
  const map = new T.DataTexture(pixels, w, h);
  map.minFilter = map.magFilter = T.LinearFilter;
  map.needsUpdate = true;

  function obstruction(
    x: number,
    z: number,
    width: number,
    depth: number,
    top = seaY + 12,
    dx = 0,
    dy = 0,
    bottom = seaY - 205,
  ) {
    // Work a row at a time in the slab's unsheared coordinates. A slant
    // changes both the actual waterline and the direction of a light ray
    // through that coordinate system. Only concrete below the tide counts.
    const height = top - seaY;
    if (depth <= 0 || height + Math.max(0, dy) <= 0) return;
    const back = z - depth / 2,
      front = z + depth / 2;
    const sx = 62 / 68,
      sz = 36 / 68;
    const shear = dx / depth,
      grade = dy / depth;
    const across = sx + shear * sz,
      vertical = 1 + sz * grade;
    const footprint = 4 * Math.sqrt(1 + shear * shear);
    const farthest = Math.max(height, height + dy);
    const submerged = bottom + Math.min(dy, 0) <= seaY;
    const first = Math.max(0, Math.floor((back - sz * farthest - 4 + offset) * scale + h / 2));
    const last = Math.min(h, Math.ceil((front + 4 + offset) * scale + h / 2));
    for (let j = first; j < last; j++) {
      const pz = (j + 0.5 - h / 2) / scale - offset;
      const mid = x + shear * (z - pz),
        rowTop = height + (front - pz) * grade;
      // Intersect the sunlight ray with the slab ends and sloping top.
      let near = Math.max(0, (back - pz) / sz),
        far = (front - pz) / sz;
      const rowBase = rowTop - (top - bottom);
      if (vertical > 0) {
        near = Math.max(near, rowBase / vertical);
        far = Math.min(far, rowTop / vertical);
      } else if (vertical < 0) {
        near = Math.max(near, rowTop / vertical);
        far = Math.min(far, rowBase / vertical);
      } else if (rowTop < 0 || rowBase > 0) continue;
      if (far >= near) {
        const left = mid - width / 2 - Math.max(near * across, far * across);
        const right = mid + width / 2 - Math.min(near * across, far * across);
        const lo = Math.max(0, Math.ceil(left * scale + w / 2 - 0.5));
        const hi = Math.min(w, Math.floor(right * scale + w / 2 - 0.5) + 1);
        for (let i = lo; i < hi; i++) pixels[(j * w + i) * 4 + 1] = 255;
      }
      // Towers above the promenade break up the reflected skyline
      // and cast shade. Only submerged footings carry a ring of wash.
      if (!submerged) {
        if (pz < back || pz > front) continue;
        const lo = Math.max(0, Math.ceil((mid - width / 2) * scale + w / 2 - 0.5));
        const hi = Math.min(w, Math.floor((mid + width / 2) * scale + w / 2 - 0.5) + 1);
        for (let i = lo; i < hi; i++) {
          const k = 4 * (j * w + i) + 2;
          pixels[k] = Math.min(255, Math.max(pixels[k], rowTop * 1.24));
        }
        continue;
      }
      if (pz < back - 4 || pz > front + 4) continue;
      const lo = Math.max(0, Math.floor((mid - width / 2 - footprint) * scale + w / 2));
      const hi = Math.min(w, Math.ceil((mid + width / 2 + footprint) * scale + w / 2));
      const lower = back - pz,
        upper = front - pz;
      const project = -shear / (1 + shear * shear);
      for (let i = lo; i < hi; i++) {
        const k = (j * w + i) * 4,
          u = (i + 0.5 - w / 2) / scale - mid;
        const edge = u - Math.max(-width / 2, Math.min(width / 2, u));
        const dz = Math.max(lower, Math.min(upper, edge * project));
        const horizontal = Math.max(0, Math.abs(u + shear * dz) - width / 2);
        const distance = Math.sqrt(horizontal * horizontal + dz * dz);
        if (rowBase - grade * dz <= 0) pixels[k] = Math.max(pixels[k], 255 * (1 - distance / 4));
        if (!distance) pixels[k + 2] = Math.min(255, Math.max(pixels[k + 2], rowTop * 1.24));
      }
    }
    map.needsUpdate = true;
  }

  function splash(x: number, z: number, width: number) {
    const spread = width * 0.5 + 4;
    for (let i = Math.floor((x - spread) * scale + w / 2); i <= (x + spread) * scale + w / 2; i++)
      for (let j = Math.floor((z + offset - 7) * scale + h / 2); j <= (z + offset + 7) * scale + h / 2; j++) {
        if (i < 0 || j < 0 || i >= w || j >= h) continue;
        const u = Math.max(0, Math.abs((i + 0.5 - w / 2) / scale - x) - width * 0.39);
        const v = (j + 0.5 - h / 2) / scale - offset - z;
        const k = (j * w + i) * 4 + 3;
        pixels[k] = Math.max(pixels[k], 255 * Math.exp(-0.194 * u * u - 0.106 * v * v));
      }
    map.needsUpdate = true;
  }
  return { map, transform, obstruction, splash };
}

const common = /* glsl */ `
  uniform sampler2D field;
  uniform sampler2D coastMap;
  uniform vec3 shoreTransform;
  uniform float time;
  varying vec3 point;
  const vec3 sun = normalize(vec3(62.,68.,36.));
  const vec3 haze = vec3(.765,.875,.93);
  vec4 bank(vec2 xz) {
    vec2 uv = vec2(.5)+(xz+vec2(0.,shoreTransform.z))*shoreTransform.xy;
    // Avoid repeating the last row of shadow out to sea on long layouts.
    vec2 edge = min(uv,1.-uv);
    return texture2D(coastMap,uv)*smoothstep(0.,.013,min(edge.x,edge.y));
  }
  vec3 sprayLight(vec3 p) {
    // The upper flow sees daylight even when the basin lies in shadow.
    float blocked = 0.;
    for(int i = 1; i <= 6; i++) {
      float dy = float(i*i)*1.26;
      float above = bank(p.xz+sun.xz*(dy/sun.y)).b*205.-(p.y+129.+dy);
      blocked = max(blocked,smoothstep(-.4,3.6,above));
    }
    blocked = mix(bank(p.xz).g,blocked,smoothstep(.2,8.,p.y+129.));
    return vec3(1.)-vec3(.265,.184,.115)*blocked;
  }
  vec3 skyTint(vec3 r) {
    vec3 c = mix(vec3(.91,.955,.978),vec3(.265,.692,.922),smoothstep(-.012,.245,r.y));
    c = mix(c,vec3(.062,.323,.669), smoothstep(.115,.75,r.y));
    float s = max(0.,dot(r,sun));
    return c + vec3(1.,.824,.605)*(.193*pow(s,6.)+.66*pow(s,150.)+smoothstep(.9995,.99986,s));
  }
  vec3 tex(vec2 p) { return texture2D(field, (p+.5)/256.).rgb; }
  float n(vec2 p) {
    vec2 f = fract(p);
    return tex(floor(p)+f*f*(3.-2.*f)).r;
  }
  float fbm(vec2 p) {
    mat2 rot = mat2(1.68,1.26,-1.26,1.68);
    float f = .535*n(p);
    p = rot*p; f += .262*n(p);
    p = rot*p; f += .135*n(p);
    return f+.068*n(rot*p);
  }
  vec3 distanceFog(vec3 c) {
    float d = length(point-cameraPosition)*.00545;
    return mix(c,haze,1.-exp(-d*d));
  }
  vec4 outputColor(vec3 rgb, float opacity) {
    return sRGBTransferEOTF(vec4(clamp(rgb,0.,1.5),opacity));
  }
`;

const sky = /* glsl */ `
  float cumulus(vec3 r) {
    // Blend two upright projections. The underside of a cloud is compressed
    // against the horizon, while the top stays rounded at grazing angles.
    vec2 p = vec2(r.x, r.y)*vec2(6.,8.6)+vec2(19.,7.) + vec2(.009*time,0.);
    vec2 q = vec2(r.z, r.y)*vec2(6.,8.6)+vec2(10.,6.) + vec2(.008*time,0.);
    float billow = mix(fbm(p),fbm(q), smoothstep(.42,.79,abs(r.x)));
    return billow + .065*smoothstep(.045,.115,r.y) - .11*smoothstep(.15,.55,r.y);
  }
  void main(){
    vec3 r = normalize(point);
    vec3 col = skyTint(r);
    vec2 drift = vec2(time*.043,0.);
    float wisps = mix(fbm(r.xy*32.+drift),fbm(r.zy*32.+drift),smoothstep(.42,.79,abs(r.x)))-.5;
    float density = cumulus(r)+.185*wisps;
    float cloud = smoothstep(.581,.663,density)*smoothstep(.023,.09,r.y);
    float light = cumulus(r+sun*.067);
    vec3 shade = mix(vec3(.681,.792,.905),vec3(1.,1.,.985),
      smoothstep(.054,.36,density-.82*light+.093*wisps+.22*r.y));
    cloud *= 1.-smoothstep(.58,.82,r.y);
    // Low banks of sea cloud recede towards the horizon. Project them
    // onto a thin horizontal layer so their bases agree in every direction.
    if(r.y>0. && r.y<.24){
      vec2 p=r.xz/(.034+r.y)*1.7+drift*.16;
      float layer=fbm(p+.65*wisps);
      float edge=layer-.5-.26*smoothstep(.04,.21,r.y);
      float key=layer-fbm(p+vec2(.17,.1));
      vec3 tint=mix(vec3(.795,.865,.926),vec3(1.18,1.13,1.05),smoothstep(-.17,.19,key));
      col=mix(col,tint,.84*smoothstep(-.035,.042,edge)*smoothstep(0.,.043,r.y)*(1.-smoothstep(.12,.22,r.y)));
    }
    col = mix(col,shade,cloud);
    gl_FragColor = outputColor(col,1.);
    #include <colorspace_fragment>
  }
`;

// Shoreward swell and crossing seas. Compute the displacement and its
// differential together so the same convergent water that steepens the
// surface catches the light and generates foam. Deep-water dispersion
// gives long waves a faster phase velocity than the short breakers.
const swell = /* glsl */ `
  uniform float time, outlet;
  varying vec3 point;
  varying vec4 surface;
  varying vec2 wash;
  vec2 gradient = vec2(0.);
  vec3 squeeze = vec3(0.);
  float oldPeak = 0.;
  void wave(vec2 k, float amp, float phase) {
    float frequency = sqrt(9.81*length(k));
    float a = dot(k,position.xz) + phase - time*frequency;
    vec2 dir = normalize(k);
    float rise = amp*sin(a), roll = amp*cos(a);
    point.y += rise;
    point.xz += dir*roll;
    gradient += k*roll;
    squeeze += rise*vec3(dir.x*k.x,dir.y*k.y,dir.x*k.y);
    // Where these same waves converged just before the present frame.
    oldPeak += amp*length(k)*sin(a+.79*frequency);
  }
  void main() {
    point = position;
    float fetch = smoothstep(-43.,79.,-position.z-outlet+.34*abs(position.x));
    float sea = mix(.29,1.,fetch);
    float range = length(position-cameraPosition);
    float chop = sea*(1.-smoothstep(46.,166.,range));
    wave(vec2(-.052,.114), .92*sea, 1.75);
    wave(vec2(.048,.189), .62*sea, 3.86);
    wave(vec2(-.202,.186), .39*sea, 5.17);
    wave(vec2(-.076,.348), .32*sea, .23);
    wave(vec2(.292,.316), .23*sea, 2.51);
    wave(vec2(-.467,-.171), .14*sea, .72);
    wave(vec2(-.295,.607), .142*chop, 1.29);
    wave(vec2(.19,.87), .092*chop, 2.94);
    wave(vec2(-.934,.525), .068*chop, 4.19);
    vec2 axes = vec2(1.)-squeeze.xy;
    float determinant = axes.x*axes.y-squeeze.z*squeeze.z;
    vec2 slope = (gradient*axes.yx + gradient.yx*squeeze.z)/max(.16,determinant);
    surface = vec4(slope, (point.y-position.y)/sea, (1.-determinant)/sea);
    wash = vec2(oldPeak/sea,fetch);
    gl_Position = projectionMatrix*viewMatrix*vec4(point,1.);
  }
`;

const ocean = /* glsl */ `
  varying vec4 surface;
  varying vec2 wash;
  vec4 wind(vec2 p) {return texture2D(field, (p+.5)/256.);}
  void main(){
    vec3 v = normalize(cameraPosition-point);
    vec2 p = point.xz;
    float distanceToEye = length(cameraPosition-point);
    vec4 shore = bank(p);
    float shade = .48*shore.g+.26*bank(p+.54).g+.26*bank(p-.54).g;
    // Cross-wind interference persists between towers where long waves
    // cannot develop. Sample in wind-aligned frames to avoid regular stripes.
    mat2 yaw = mat2(.80,.60,-.60,.80);
    vec2 q = yaw*p;
    // Breaking wavelets shear along the trough and break up the larger rollers.
    vec2 wakeNoise = wind(p*1.7+vec2(.18,-.92)*time).gb-.5;
    vec4 large = wind(q*vec2(2.4,3.33)+vec2(-.84,-3.24)*time);
    vec4 small = wind(p*vec2(7.85,11.12)+large.gb*2.87+vec2(1.05,-7.18)*time);
    vec4 fine = wind(q*vec2(25.5,38.8)+small.gb*4.34+vec2(2.46,-11.3)*time);
    vec2 riffle = (.37*(large.gb-.5)+.19*(fine.gb-.5))*yaw + .29*(small.gb-.5);
    vec2 ripple = riffle*(1.12+.31*wash.y+.55*shore.a) + .19*wakeNoise;
    vec3 normal = normalize(vec3(-surface.x+ripple.x,1.,-surface.y+ripple.y));
    vec3 ray = reflect(-v,normal);
    float grazing = 1.-clamp(dot(normal,v),0.,1.);
    float shine = clamp(dot(normal,normalize(sun+v)),0.,1.);

    // Trace the reflected ray through the world-space pier height field.
    // Lit concrete and sky stay visible as the broken image of the skyline.
    float occlusion = 0.;
    for(int i=0;i<10;i++){
      float s = float(i)+.23;
      float travel = .61*s*s+.35*s;
      float above = bank(p+travel*ray.xz).b*205.-max(0.,point.y+129.)-travel*max(.035,ray.y);
      occlusion = max(occlusion,smoothstep(.34,1.86,above)*(1.-travel*.006));
    }
    float warm = smoothstep(-.6,.72,-dot(ray.xz,sun.xz));
    vec3 reflectedPier = mix(vec3(.151,.24,.325),vec3(.58,.66,.67),warm*(1.-.52*shade));
    vec2 cloudUV = mix(ray.xy,ray.zy,smoothstep(.42,.79,abs(ray.x)))*vec2(6.,8.6)+vec2(19.+.009*time,7.);
    float cloud = .61*n(cloudUV)+.39*n(cloudUV*2.13);
    vec3 skyLight = mix(skyTint(ray),vec3(.9,.96,1.),.49*smoothstep(.53,.85,cloud)*smoothstep(.05,.24,ray.y));
    // Below the reflected horizon the next swell screens the bright sky.
    skyLight = mix(vec3(.11,.41,.53),skyLight,smoothstep(-.24,.06,ray.y));
    vec3 reflection = mix(skyLight,reflectedPier,occlusion);
    // Deep water absorbs red. Light transmitted through the thin rim of
    // a compressed wave shifts the crest toward clear green, especially
    // if sun and viewer are on opposite sides.
    float depth = fbm(p*.037+ripple*.23) - .18*wash.y;
    vec3 body = mix(vec3(.029,.237,.32),vec3(.047,.57,.572),smoothstep(.16,.77,depth));
    float backlight = smoothstep(-.84,.46,-dot(v,sun));
    float crest = smoothstep(-.13,.53,.146*surface.z+.76*surface.w-.44*ripple.y);
    float facing = smoothstep(.17,.94,dot(normal,sun));
    vec3 light = vec3(.098,.824,.732);
    body = mix(body,light,crest*(.23+.40*backlight+.24*facing));
    body *= (.76+.32*facing)*(1.-shade*vec3(.17,.30,.21)-.15*shore.r);
    float fresnel = .105+.73*pow(grazing,3.39) + .060*(1.-wash.y);
    vec3 col = mix(body,reflection,fresnel);
    float glint = .24*pow(shine,96.)+1.49*pow(shine,1300.);
    col += (1.-shade)*vec3(1.,.94,.8)*glint;

    // Pin surf to the waterline. Waves wash up a solid face then leave a
    // wider lace of bubbles drifting back out. In the sheltered channels
    // most white water comes from those impacts and the spillway jets.
    vec2 drift = vec2(.53,-.72)*time;
    vec2 flow = p+.49*wakeNoise+.49*large.gb+.26*small.gb+.18*drift;
    vec4 bubbles = wind(flow*vec2(38.,49.));
    vec4 fizz = wind((yaw*flow+.07*drift)*84.);
    float froth = .22*bubbles.a+.18*fizz.a+.16*fine.a+.13*large.r+.18*small.r+.13*bubbles.r;
    float pulse = clamp(.57+.21*surface.z+.69*surface.w+.21*(large.r-.5),.09,1.);
    float runup = shore.r+.24*pulse+.43*(large.r-.5)+.23*(small.r-.5)+.12*(bubbles.r-.5);
    float edge = smoothstep(.78,1.09,runup+.15*(froth-.5));
    float spent = smoothstep(.52,.95,runup)*smoothstep(.32,.63,froth);
    float wake = smoothstep(.37,.95,shore.a+.57*(froth-.48)+.36*(large.r-.5));
    float breaking = smoothstep(.24,.54,surface.w+.047*surface.z+.24*(large.r-.5)+.48*wakeNoise.x);
    float relict = smoothstep(.20,.63,wash.x+.24*(small.r-.5));
    float tips = (breaking+.6*relict)*smoothstep(.27,.60,froth)*(.29+.71*wash.y);
    float foam = clamp(.63*edge+.84*spent+.97*wake+tips,0.,1.);
    col = mix(col,vec3(.37,.776,.763),clamp(.64*shore.a+.16*spent+.13*relict,0.,1.));
    vec3 milk = vec3(.92,.995,.99)-shade*vec3(.24,.17,.10);
    col = mix(col,milk*(.88+.16*facing),foam);
    col = mix(distanceFog(col),vec3(.91,.955,.978),smoothstep(180.,504.,distanceToEye));
    // Alpha controls screen-space contact shading in the daylight pass.
    // Most enclosure and shadowing are already in the waterline atlas.
    gl_FragColor = outputColor(col,.42);
    #include <colorspace_fragment>
  }
`;

function seaGeometry() {
  // A single continuous grid concentrates the fine tessellation where
  // runners reach the sea, independent of the length of the current seed.
  const coarse = matchMedia('(pointer: coarse)').matches;
  const g = new T.PlaneGeometry(2, 2, coarse ? 152 : 200, coarse ? 360 : 464);
  const vertices = g.attributes.position;
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i),
      u = vertices.getY(i) + 0.36;
    const v = u < 0 ? -u / 0.64 : u / 1.36;
    const z = u < 0 ? -89 * v - 194 * v ** 3 - 910 * v ** 19 : 216 * v + 410 * v ** 2 + 630 * v ** 31;
    vertices.setXYZ(i, 56 * x + 100 * x ** 3 + 930 * x ** 13, seaY, -finish - 10 + z);
  }
  return g;
}

const pour = /* glsl */ `
  attribute vec4 current;
  uniform float time;
  varying vec3 point;
  varying vec4 plume;
  varying vec2 extent;
  void main(){
    float flight = current.y;
    float phase = (flight-time)*7.+current.z;
    float wobble = .53*sin(phase)+.32*cos(phase*1.91)+.15*sin(phase*3.23);
    point = position;
    point.x += wobble*clamp(flight,0.,1.)*(.032+flight*.021);
    point.z += clamp(flight,0.,1.)*(.056+flight*.05)*sin(phase*1.43);
    plume = current;
    extent = uv;
    gl_Position = projectionMatrix*viewMatrix*vec4(point,1.);
  }
`;

const cascade = /* glsl */ `
  varying vec4 plume;
  varying vec2 extent;
  void main() {
    float u = plume.x, fall = plume.y;
    float fine = plume.w;
    float spread = smoothstep(.31,1.4,fall);
    float travel = (fall-time)*3.1;
    vec2 p = vec2(extent.x*2.1+plume.z,travel);
    float roil = fbm(p*vec2(.79,1.85));
    p.x += (roil-.5)*(.22+spread*.64);
    float strands = n(p*vec2(3.4,.95))*.61 + n(p*vec2(9.5,2.1))*.39;
    // The same texture stretches as the water picks up speed. Break up each
    // thread with smaller pockets of white water near the foot of the fall.
    float tumble = smoothstep(.38,2.4,fall);
    float curl = fbm(p*vec2(3.2,7.1)+vec2(1.69*roil,1.17*strands));
    float streak = mix(roil,curl,.78*tumble);
    float froth = .46*streak + .27*strands + .16*n(p*vec2(5.2,6.5))+.11*n(p*vec2(15.,25.));
    float rim = abs(u*2.-1.);
    float shimmer = smoothstep(.52,.81,strands+.11*rim);
    float broken = smoothstep(.284,.622,(streak*.58+strands*.42) - .17*rim - fine*.079);
    float coverage = mix(.997,.066+.934*broken,spread);
    coverage *= (1.-smoothstep(.59,1.,rim))*(1.-.45*fine);
    float translucent = smoothstep(.03,.7,fall);
    vec3 deep = mix(vec3(.066,.414,.473),vec3(.46,.704,.746),translucent);
    float white = smoothstep(.289,.788, froth+.078*spread+.12*(u-.5)+.09*fine);
    vec3 c = mix(deep,vec3(.945,.988,.985),white*mix(.63,1.,translucent));
    c += vec3(.13,.12,.102)*shimmer;
    c += .18*(1.-smoothstep(.01,.19,abs(fall)));
    c *= .64+.36*smoothstep(-.91,-.08,fall);
    c = mix(c,vec3(.932,.992,1.),(1.-smoothstep(0.,2.3,extent.y))*.79);
    gl_FragColor = outputColor(distanceFog(c*sprayLight(point)),coverage);
    #include <colorspace_fragment>
  }
`;

// Adjacent streams leave the same sill at different velocities. Flight time
// spaces rings down each parabola and drives the accelerating foam texture.
function jets(x: number, top: number, z: number, width: number, height: number, random: () => number) {
  const vertices: number[] = [],
    indices: number[] = [],
    current: number[] = [],
    uv: number[] = [];
  const count = Math.max(5, Math.ceil(width * 1.2));
  const flight = Math.sqrt((height + 0.56) / 4.9);
  const steps = Math.max(21, Math.ceil(flight * 9));
  for (let i = 0; i < count * 2 + 1; i++) {
    const fringe = i >= count;
    const outlet = (fringe ? i - count : i + 0.5) / count - 0.5;
    const velocity = fringe ? 2.1 + random() * 1.01 : 1.55 + random() * 0.67;
    const wide = (width / count) * (fringe ? 0.31 + random() * 0.39 : 1.76);
    const seed = random() * 63;
    const drift = (random() - 0.5) * 0.095 + outlet * 0.18;
    const sides = fringe ? 3 : 6;
    // A shallow flow runs from the intake grate across the dark sill.
    // Negative time keeps the highlights moving continuously over its lip.
    for (let j = -1; j <= steps; j++) {
      const t = Math.max(0, (flight * j) / steps);
      const head = height + 0.074 - 4.9 * t * t;
      const distance = j < 0 ? -2.34 : 2.8 * velocity * (1 - Math.exp(-t / 2.8)) + 0.39 * t;
      const travel = t * drift + Math.sin(4.2 * t + seed) * Math.min(0.089, t * 0.059);
      const size = wide * (0.87 + 0.13 * Math.cos(6 * t + seed) * Math.min(1, t) + 0.064 * t);
      for (let c = 0; c <= sides; c++) {
        const u = c / sides;
        const offset = outlet * width + travel + size * (u - 0.5);
        const curve = Math.sin(u * Math.PI) * (fringe ? 0.12 : 0.33) * Math.min(1, t * 1.56);
        const k = vertices.length / 3;
        vertices.push(x + offset, top - height + head + 0.075 * curve, z + 0.045 + distance + curve);
        current.push(u, j < 0 ? -2.34 / (velocity + 0.39) : t, seed, +fringe);
        uv.push(offset, head);
        if (j >= 0 && c) indices.push(k - sides - 2, k - 1, k, k, k - sides - 1, k - sides - 2);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  g.setAttribute('current', new T.Float32BufferAttribute(current, 4));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(indices);
  return g;
}

const gust = /* glsl */ `
  uniform float time;
  varying vec3 point;
  varying vec4 mote;
  attribute vec4 spray;
  void main(){
    vec2 delta = uv*2.-1.;
    if (abs(spray.w)>1.) {
      // Small sheets torn off the crest follow the same falling arc. Stretch
      // along projected velocity, so a view from above shows round splashes.
      float age = fract(spray.x + time/abs(spray.w));
      float flight = age*abs(spray.w);
      float distance = 2.8*spray.y*(1.-exp(-flight/2.8))+.39*flight;
      point = position+vec3((spray.z-.5)*.48*flight,-4.9*flight*flight,distance);
      float mist = step(spray.w,0.);
      float width = mix(.006+.022*spray.z,(.069+.235*flight)*(.54+.64*spray.z),mist);
      point.xz += mist*flight*vec2(.18*sin(spray.x*75.),.3*spray.z);
      vec4 view = viewMatrix*vec4(point,1.);
      vec3 velocity = mat3(viewMatrix)*vec3(0.,-9.8*flight,spray.y);
      view.xy += delta*width+delta.y*velocity.xy*(.005+mist*.023);
      mote = vec4(delta,age,mist*2.);
      gl_Position = projectionMatrix*view;
      return;
    }
    float mist = spray.w;
    float age = fract(spray.x + time*mix(1.44,.41,mist)*spray.z);
    float phi = spray.y;
    point = position;
    point.xz += vec2(cos(phi),sin(phi))*age*spray.z*mix(1.8,2.7,mist);
    point.y += spray.z*mix(5.9*age*(1.-age),age*3.18,mist);
    float size = mix(.022,1.68,mist)*spray.z*(.68+age);
    vec4 view = viewMatrix*vec4(point,1.);
    view.xy += size*delta*vec2(1.,mix(1.8,.93,mist));
    mote = vec4(delta,age,mist);
    gl_Position = projectionMatrix*view;
  }
`;

const spray = /* glsl */ `
  varying vec4 mote;
  void main() {
    float bubble = 1.-smoothstep(.01,1.,dot(mote.xy,mote.xy));
    float fog = n(mote.xy*2.3+point.xz*.45-time*.28);
    float opacity = mix(.95,.109+.3*fog,min(1.,mote.w));
    if(mote.w>1.) opacity = .035+.19*fog;
    opacity *= bubble*sin(mote.z*3.14159);
    gl_FragColor = outputColor(distanceFog(vec3(.918,.985,1.)*sprayLight(point)),opacity);
    #include <colorspace_fragment>
  }
`;

function foam(
  x: number,
  top: number,
  bottom: number,
  d: number,
  z: number,
  width: number,
  random: () => number,
) {
  const pos: number[] = [],
    uv: number[] = [],
    spray: number[] = [],
    index: number[] = [];
  const flight = Math.sqrt((top - bottom) / 4.9);
  const count = flight > 1 ? 178 + Math.ceil(width * flight * 29) : 178;
  for (let i = 0; i < count; i++) {
    const falling = i >= 178;
    const u = x + width * 1.08 * (random() - 0.5);
    const origin = falling ? -d : z + (random() - 0.5) * 2.44;
    const phase = random(),
      angle = random() * Math.PI * 2,
      size = 0.55 + random();
    for (let j = 0; j < 4; j++) {
      pos.push(u, falling ? top : bottom, origin);
      uv.push(j % 2, j >> 1);
      if (falling) spray.push(phase, 1.44 + angle * 0.26, size - 0.55, i % 4 ? flight : -flight);
      else spray.push(phase, angle, size, +(i < 32));
    }
    const k = i * 4;
    index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setAttribute('spray', new T.Float32BufferAttribute(spray, 4));
  g.setIndex(index);
  g.boundingSphere = new T.Sphere(
    new T.Vector3(x, (top + bottom) / 2, z),
    Math.hypot((top - bottom) / 2, width * 0.5 + 7),
  );
  return g;
}

// Each gull has a swept outer wing and a short tail. Flapping is concentrated
// at the wrist and punctuated by gliding, without changing the body silhouette.
function gulls(scene: T.Scene, random: () => number) {
  const pos: number[] = [],
    tint: number[] = [],
    triangles: number[] = [];
  const motions: { x: number; y: number; z: number; phase: number; speed: number }[] = [];
  for (let i = 0; i < 24; i++) {
    const group = Math.floor(i / 4);
    const k = pos.length / 3;
    const d = group === 5 ? finish + 34 : 43 + group * 104;
    // Keep the inland circling paths above the tallest relay masts.
    const altitude = group === 5 ? seaY + 9 : height(track(d), d) + (group ? 27 : 20);
    motions.push({
      x: random() * 8 - 4,
      y: altitude + random() * 6,
      z: -d - random() * 17,
      phase: i * 0.39 + random(),
      speed: 0.22 + 0.048 * random(),
    });
    for (const sign of [-1, 1]) {
      const base = pos.length / 3;
      for (const [x, y, z, c] of [
        [0.048, 0.0, -0.13, 0.86],
        [0.05, 0.018, 0.13, 0.42],
        [0.49, 0.187, -0.176, 0.86],
        [0.42, 0.136, 0.073, 0.54],
        [0.795, 0.135, -0.054, 0.42],
        [0.78, 0.096, 0.029, 0.17],
        [1.1, 0.033, 0.204, 0.042],
        [0.84, 0.083, 0.09, 0.061],
      ]) {
        pos.push(x * sign, y, z);
        tint.push(c * 0.95, c, c * 1.016);
      }
      for (const j of [0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4, 4, 5, 6, 5, 7, 6]) triangles.push(base + j);
    }
    pos.push(0, 0.006, -0.37, 0, -0.078, 0.04, 0, 0.04, 0.07, -0.15, 0.005, 0.42, 0.15, 0.005, 0.42);
    for (const c of [0.99, 0.53, 0.93, 0.69, 0.66]) tint.push(c * 0.972, c, c);
    for (const j of [
      16, 0, 17, 16, 8, 17, 16, 18, 0, 16, 18, 8, 0, 17, 1, 8, 17, 9, 17, 18, 19, 17, 18, 20, 19, 20, 18, 0, 8,
      1, 1, 8, 9,
    ])
      triangles.push(k + j);
  }
  const g = new T.BufferGeometry();
  const verts = new T.Float32BufferAttribute(pos, 3).setUsage(T.DynamicDrawUsage);
  g.setAttribute('position', verts);
  g.setAttribute('color', new T.Float32BufferAttribute(tint, 3));
  g.setIndex(triangles);
  const flock = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }));
  flock.frustumCulled = false;
  scene.add(flock);
  const v = new T.Vector3(),
    turn = new T.Euler();
  return (time: number) => {
    for (const [i, m] of motions.entries()) {
      const a = m.speed * time + m.phase;
      const x = m.x + 16 * Math.cos(a),
        y = m.y + 1.5 * Math.sin(2 * a),
        z = m.z - 9 * Math.sin(a);
      const beat = Math.max(0, Math.sin(0.89 * time + m.phase));
      const lift = 0.52 * beat * Math.cos(time * 7.6 + m.phase);
      turn.set(
        0.08 * Math.sin(a),
        Math.atan2(16 * Math.sin(a), 9 * Math.cos(a)),
        0.26 + 0.16 * Math.cos(a),
        'YXZ',
      );
      for (let j = i * 21; j < (i + 1) * 21; j++) {
        v.fromArray(pos, j * 3);
        v.y += lift * v.x * v.x;
        v.applyEuler(turn);
        verts.setXYZ(j, x + v.x, y + v.y, z + v.z);
      }
    }
    verts.needsUpdate = true;
  };
}

// Bake the short wind waves once. Integer wave numbers give a continuous
// slope across tile boundaries. R remains independent noise for the clouds.
function waveField(random: () => number) {
  const pixels = Uint8Array.from({ length: 256 * 256 * 4 }, () => random() * 255);
  const phase = Float32Array.from({ length: 256 }, (_, i) => Math.sin((i * Math.PI) / 128));
  const components = Array.from({ length: 24 }, () => {
    const x = Math.round(random() * 53) - 26,
      y = 7 + Math.round(random() * 27);
    const amp = 19 / Math.hypot(x, y);
    return { x, y, offset: Math.floor(random() * 256), a: x * amp, b: y * amp };
  });
  for (let i = 0; i < 256 * 256; i++) {
    let sx = 128,
      sy = 128;
    for (const wave of components) {
      const f = phase[(wave.x * (i % 256) + wave.y * (i >> 8) + wave.offset) & 255];
      sx += f * wave.a;
      sy += f * wave.b;
    }
    pixels[4 * i + 1] = Math.max(0, Math.min(255, sx));
    pixels[4 * i + 2] = Math.max(0, Math.min(255, sy));
  }
  // The free alpha channel holds a seamless network of foam cells.
  // Generate once per course without consuming the waterfall random stream.
  const foamRandom = randomSource(58007);
  const centres = Float32Array.from({ length: 512 }, () => 0.08 + 0.84 * foamRandom());
  for (let i = 0; i < 256 * 256; i++) {
    const x = (i & 255) / 16,
      y = (i >> 8) / 16;
    let first = 10,
      second = 10;
    for (let j = (y | 0) - 1; j <= (y | 0) + 1; j++)
      for (let k = (x | 0) - 1; k <= (x | 0) + 1; k++) {
        const id = 2 * ((j & 15) * 16 + (k & 15));
        const dx = k + centres[id] - x,
          dy = j + centres[id + 1] - y;
        const d = dx * dx + dy * dy;
        if (d < first) {
          second = first;
          first = d;
        } else if (d < second) second = d;
      }
    pixels[4 * i + 3] = 255 * Math.max(0, 1 - 2.32 * (Math.sqrt(second) - Math.sqrt(first)));
  }
  const field = new T.DataTexture(pixels, 256, 256);
  field.wrapS = field.wrapT = T.RepeatWrapping;
  field.minFilter = T.LinearMipMapLinearFilter;
  field.magFilter = T.LinearFilter;
  field.generateMipmaps = true;
  field.needsUpdate = true;
  return field;
}

// Beyond the city, an eroded shelf drops into salt water. Three independent
// ridgelines descend towards the open ocean, breaking into small headlands.
const relief = /* glsl */ `
  varying vec3 point;
  varying vec3 slope;
  void main() {
    point = position;
    slope = normal;
    gl_Position = projectionMatrix*viewMatrix*vec4(point,1.);
  }
`;

const stone = /* glsl */ `
  varying vec3 slope;
  void main() {
    vec3 dir = point-cameraPosition;
    float d = length(dir);
    vec3 norm = normalize(slope);
    vec2 world = vec2(point.z*.93-point.x*.42, abs(point.x)+point.y*.87);
    vec2 face = vec2(point.z+point.x*.38,point.y+point.z*.07);
    float gullies = fbm(world*vec2(.171,.112));
    float ledges = fbm(face*vec2(.235,.356)+gullies*1.8);
    float grit = n(1.36*world+.71*face);
    float strata = ledges*.48 + gullies*.32 + grit*.2;
    float rock = smoothstep(.31,.78,strata+.085*norm.y);
    vec3 shale = mix(vec3(.204,.308,.372),vec3(.574,.616,.607),rock);
    float greenery = smoothstep(.21,.72,norm.y+.88*(gullies-.5)+.15-.23*(ledges-.5));
    vec3 scrub = mix(vec3(.029,.139,.217),vec3(.444,.591,.283),gullies*.72+grit*.28);
    // Pale wash just above high water, with cooler, darker stone below it.
    float above = point.y+129.+1.37*(strata-.5);
    vec3 col = mix(shale,scrub,greenery*smoothstep(.36,2.75,above));
    float light = smoothstep(-.14,.89,dot(norm,sun)+(strata-.5)*.67);
    col *= mix(vec3(.46,.63,.86),vec3(1.17,1.14,1.05),light);
    col *= mix(.61,1.,smoothstep(-.12,1.28,above));
    col = mix(col,vec3(.91,.98,1.),.73*(1.-smoothstep(.08,.53,above)));
    // Salt haze is thickest near the water and bluer along a distant crest.
    float up = clamp(dir.y/d,0.,1.);
    vec3 mist = mix(vec3(.686,.846,.949),vec3(.424,.651,.79),smoothstep(.0,.275,up));
    float air = 1.-exp(-.00312*d-.000003*d*d-.17*(1.-smoothstep(.0,31.,above)));
    col = mix(col,mist,air);
    float horizon = 1.-smoothstep(.025,.21,up);
    col = mix(col,skyTint(dir/d),smoothstep(350.,720.,d)*(.093+.72*horizon));
    gl_FragColor = outputColor(col,1.);
    #include <colorspace_fragment>
  }
`;

function headlands(scene: T.Scene, material: T.Material) {
  const random = randomSource(90713);
  const field = Float32Array.from({ length: 256 * 256 }, () => random() * 2 - 1);
  const fade = (u: number) => u * u * (3 - 2 * u);
  const sample = (x: number, z: number) => field[((z & 255) << 8) + (x & 255)];
  function land(x: number, z: number) {
    const i = Math.floor(x),
      j = Math.floor(z);
    const u = fade(x - i),
      v = fade(z - j);
    return (
      (1 - v) * ((1 - u) * sample(i, j) + u * sample(i + 1, j)) +
      v * ((1 - u) * sample(i, j + 1) + u * sample(i + 1, j + 1))
    );
  }
  for (const side of [-1, 1])
    for (let layer = 0; layer < 3; layer++) {
      const stride = 2.64 + 1.33 * layer;
      const rows = Math.ceil(1470 / stride);
      const columns = 38 - layer * 6;
      const positions = new Float32Array((rows + 1) * (columns + 1) * 3);
      const idx: number[] = [];
      const phase = side * (7.32 + layer * 31.8);
      for (let row = 0; row <= rows; row++) {
        const d = -410 + stride * row;
        const end = fade(Math.min(1, (row * stride) / 131, ((rows - row) * stride) / 131));
        const shore = 165 + 91 * layer + 26 * land(phase, d * 0.009) + 6 * land(phase, d * 0.031);
        const grade = Math.max(-130, Math.min(12, -0.232 * d));
        const promontory = 24 * land(phase, d * 0.006) + 11 * land(phase, d * 0.019);
        const tide = (143 + grade) * (0.51 + layer * 0.25) + layer * 19 + promontory;
        for (let c = 0; c <= columns; c++) {
          const f = c / columns;
          const x = shore + f * (181 + 28 * layer);
          const h = Math.sin(Math.PI * f);
          const u = x * side + 242 * layer;
          const basin = land(u * 0.019, d * 0.014);
          const crag = 1 - Math.abs(land(u * 0.041 + basin * 0.41, d * 0.038));
          const ridges =
            basin * 16 + 12 * (crag - 0.54) + 4.5 * land(u * 0.113, d * 0.134) + 1.6 * land(u * 0.23, d * 0.28);
          const y = -143 + Math.max(2, tide + ridges * (1 + layer * 0.27)) * Math.pow(h, 0.88) * end;
          const i = row * (columns + 1) + c;
          positions.set([x * side, y, -d], i * 3);
          if (!c || !row) continue;
          const a = i - columns - 2,
            b = i - columns - 1;
          if (side > 0) idx.push(a, b, i, a, i, i - 1);
          else idx.push(a, i, b, a, i - 1, i);
        }
      }
      const geometry = new T.BufferGeometry();
      geometry.setAttribute('position', new T.BufferAttribute(positions, 3));
      geometry.setIndex(idx);
      geometry.computeVertexNormals();
      scene.add(new T.Mesh(geometry, material));
    }
}

export function coast(scene: T.Scene) {
  const random = randomSource(54345);
  const field = waveField(random);
  const time = { value: 0 };
  const shore = shoreline();
  field.addEventListener('dispose', () => shore.map.dispose());

  function surface(vertexShader: string, fragment: string, transparent = false) {
    return new T.ShaderMaterial({
      uniforms: {
        field: { value: field },
        outlet: { value: finish },
        time,
        shoreTransform: { value: shore.transform },
        coastMap: { value: shore.map },
      },
      vertexShader,
      fragmentShader: common + fragment,
      transparent,
      forceSinglePass: true,
      toneMapped: false,
      side: T.DoubleSide,
      depthWrite: !transparent,
    });
  }
  const skyMaterial = surface(
    `
    varying vec3 point;
    void main() {
      point = position;
      gl_Position = (projectionMatrix * vec4(mat3(viewMatrix)*point,1.)).xyww;
    }`,
    sky,
  );
  skyMaterial.depthWrite = false;
  const globe = new T.Mesh(new T.SphereGeometry(5, 32, 24), skyMaterial);
  globe.frustumCulled = false;
  globe.renderOrder = 5;
  scene.add(globe, new T.Mesh(seaGeometry(), surface(swell, ocean)));

  const falls = surface(pour, cascade, true);
  const sprayMaterial = surface(gust, spray, true);
  // The depth buffer still sees the masonry behind translucent water. Keep
  // its remaining visibility in alpha so contact shadows don't outline it.
  for (const water of [falls, sprayMaterial]) {
    water.blending = T.CustomBlending;
    water.blendSrc = T.SrcAlphaFactor;
    water.blendDst = T.OneMinusSrcAlphaFactor;
    water.blendSrcAlpha = T.ZeroFactor;
    water.blendDstAlpha = T.OneMinusSrcAlphaFactor;
  }
  const duct = new T.BoxGeometry();
  const lining = new T.MeshLambertMaterial({ color: 0x273f42 });
  function waterfall(x: number, top: number, d: number, width: number, bottom = seaY) {
    const height = top - bottom;
    if (height <= 0) return;
    const mouth = new T.Mesh(duct, lining);
    mouth.position.set(x, top - 0.31, -d - 0.555);
    mouth.scale.set(width + 0.26, 0.72, 1.18);
    mouth.receiveShadow = true;
    scene.add(mouth);
    const water = new T.Mesh(jets(x, top, -d, width, height, random), falls);
    const t = Math.sqrt(height / 4.9);
    const z = -d + 0.045 + 5.42 * (1 - Math.exp(-t / 2.8)) + 0.39 * t;
    if (bottom === seaY) shore.splash(x, z, width);
    const mist = new T.Mesh(foam(x, top, bottom, d, z, width, random), sprayMaterial);
    mist.renderOrder = 1;
    scene.add(water, mist);
  }

  headlands(scene, surface(relief, stone));
  const birds = gulls(scene, random);
  function update(t: number) {
    time.value = t;
    birds(t);
  }
  return { waterfall, obstruction: shore.obstruction, update, field };
}
