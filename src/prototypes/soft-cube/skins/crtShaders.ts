// GLSL for the CRT stack: the cabinets, and the tube faces with their live pictures.

const common = /* glsl */ `
  uniform vec3 uHalf;   // room half extents
  uniform vec2 uLightH; // ceiling panel half size
  float h1(vec2 p){ vec3 a = fract(p.xyx * vec3(.1031,.103,.0973)); a += dot(a, a.yzx + 33.33); return fract((a.x + a.y) * a.z); }
  float h3(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
  float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
    return mix(mix(h1(i), h1(i+vec2(1,0)), f.x), mix(h1(i+vec2(0,1)), h1(i+1.), f.x), f.y); }
  float n3(vec3 p){
    vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
    return mix(mix(mix(h3(i), h3(i+vec3(1,0,0)), f.x), mix(h3(i+vec3(0,1,0)), h3(i+vec3(1,1,0)), f.x), f.y),
               mix(mix(h3(i+vec3(0,0,1)), h3(i+vec3(1,0,1)), f.x), mix(h3(i+vec3(0,1,1)), h3(i+1.), f.x), f.y), f.z);
  }
  // What a mirror at P facing along R sees of the room: white walls, and the light panel overhead.
  vec3 roomEnv(vec3 P, vec3 R, float blur){
    vec3 env = vec3(.5, .49, .48) * (.75 + .35 * R.y);
    if (R.y > .02) {
      vec2 hit = P.xz + R.xz * ((uHalf.y - P.y) / R.y);
      vec2 d = abs(hit) - uLightH;
      float s = blur * (1. + (uHalf.y - P.y));
      env += vec3(3.4, 3.3, 3.1) * (1. - smoothstep(-s, s, d.x)) * (1. - smoothstep(-s, s, d.y));
    }
    return env;
  }
  vec3 roomLight(vec3 N, vec3 albedo){
    vec3 Ld = normalize(vec3(-.22, 1., .38));
    float wrap = max((dot(N, Ld) + .35) / 1.35, 0.);
    vec3 amb = mix(vec3(.2,.195,.19), vec3(.5,.49,.48), .5 + .5*N.y);
    return albedo * (amb + wrap * .92);
  }
`;

export const caseVertex = /* glsl */ `
  attribute float aMat;
  attribute vec3 aLocal;
  uniform vec2 uWhip;
  varying vec3 vP; varying vec3 vL; varying vec3 vN; varying vec3 vNl; varying vec3 vW; varying float vMat;
  void main(){
    vec3 p = position;
    if (aMat > 8.5) p.xz += uWhip * aLocal.y * aLocal.y;
    vP = p; vL = aLocal; vMat = aMat; vNl = normal;
    vN = normalize(mat3(modelMatrix) * normal);
    vec4 w = modelMatrix * vec4(p, 1.);
    vW = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

export const caseFragment = /* glsl */ `
  uniform float uKind;     // 0 console, 1 table set, 2 portable
  uniform vec3 uSetHalf;
  uniform vec4 uScreen;    // centre xy, half size
  uniform vec3 uScreenCol; // light coming off this set's own tube
  uniform float uWarm;     // valves lit
  uniform vec3 uAbove;     // half footprint of the set sitting on this one (x, z), and how firmly it sits
  uniform float uFlash;
  varying vec3 vP; varying vec3 vL; varying vec3 vN; varying vec3 vNl; varying vec3 vW; varying float vMat;
  ${common}
  void main(){
    vec3 N = normalize(vN), Nl = normalize(vNl);
    vec3 V = normalize(cameraPosition - vW);
    vec3 R = reflect(-V, N);
    vec3 P = vP;
    float m = vMat;
    vec3 alb = vec3(.5); float spec = .04; float blur = .3; float metal = 0.; vec3 glow = vec3(0.);
    float dusty = 1.;
    // The moulding / carcass colour of each set.
    vec3 caseCol; float caseSpec = .05;
    if (uKind < .5) {
      // Walnut veneer under old lacquer: figure runs along the cabinet, round its sides and over its top.
      vec3 w = abs(Nl.x) > .7 ? vec3(P.z, P.y, P.x) : abs(Nl.y) > .7 ? vec3(P.x, P.z, P.y) : P;
      float warp = n3(vec3(w.x * 2.2, w.y * 9., w.z * 2. + 3.));
      float figure = sin((w.y * 34. + warp * 7. + n2(vec2(w.x * 1.3, w.y * 3.)) * 5.));
      float fibre = n3(vec3(w.x * 9., w.y * 330., w.z * 20.));
      float pore = smoothstep(.72, .9, n3(vec3(w.x * 30., w.y * 420., w.z * 9.)));
      caseCol = mix(vec3(.105, .048, .02), vec3(.3, .155, .062), .5 + .32 * figure + .26 * (fibre - .5));
      caseCol *= 1. - .45 * pore;
      // Ring marks, bleached patches and scratches from decades of things put on top of it.
      float sun = smoothstep(.35, .8, n3(P * vec3(3., 3., 3.) + 11.));
      caseCol = mix(caseCol, caseCol * vec3(1.25, 1.2, 1.05) + .012, sun * .5);
      float scratch = smoothstep(.93, .97, n3(vec3(P.x * 14. + P.y * 9., P.y * 260. - P.x * 90., P.z * 30.)));
      caseCol = mix(caseCol, vec3(.4, .27, .15), scratch * .5);
      caseSpec = .11 * (1. - .7 * scratch) * (1. - .5 * pore);
    } else if (uKind < 1.5) {
      // ABS that was once cream. The bromine has come up: tobacco yellow, worst where the sun got at it.
      float cloud = n3(P * 5.5 + 2.);
      float yellow = clamp(.35 + .5 * cloud + .5 * smoothstep(-.05, .2, P.y) - .25 * smoothstep(.1, .21, P.z), 0., 1.);
      caseCol = mix(vec3(.62, .585, .47), vec3(.54, .4, .17), yellow * .85);
      caseCol *= .94 + .1 * n3(P * 380.);
      float streak = smoothstep(.5, .85, n3(vec3(P.x * 55., P.y * 2.5, P.z * 55.))) * smoothstep(.2, -.15, P.y);
      caseCol = mix(caseCol, vec3(.2, .16, .1), streak * .3);
      float scuff = smoothstep(.86, .93, n3(vec3(P.x * 30. + P.y * 40., P.y * 90., P.z * 60.)));
      caseCol = mix(caseCol, vec3(.25, .23, .2), scuff * .3);
      caseSpec = .07;
    } else {
      // Pebbled charcoal plastic, greyed where hands and bags have rubbed it.
      float pebble = n3(P * 520.);
      caseCol = vec3(.034, .033, .036) * (.75 + .5 * pebble);
      float rub = smoothstep(.55, .9, n3(P * vec3(14., 14., 14.) + 5.));
      caseCol = mix(caseCol, vec3(.105, .1, .095), rub * .55);
      caseSpec = .09 + .08 * pebble;
    }
    if (m < .5) { alb = caseCol; spec = caseSpec; blur = uKind < .5 ? .16 : .45; }
    else if (m < 1.5) {
      // The mask round the tube: near-black, sloping in to the glass, lit by its own picture.
      alb = uKind < .5 ? vec3(.07, .058, .04) : uKind < 1.5 ? vec3(.03, .029, .027) : vec3(.016, .016, .018);
      if (uKind < .5) alb = mix(alb, vec3(.42, .33, .16), smoothstep(.965, .985, max(abs(vL.x) / .225, abs(vL.y) / .168)) * .8); // gilt edge
      alb *= .8 + .4 * n3(vL * 300.);
      spec = .08; blur = .4;
      float r = pow(pow(abs(vL.x) / uScreen.z, 4.) + pow(abs(vL.y) / uScreen.w, 4.), .25);
      glow = uScreenCol * (.07 * smoothstep(1.5, 1., r) * max(Nl.z, 0.) + .5 * smoothstep(1.12, .99, r) * (1. - Nl.z * .85));
      dusty = .5;
    } else if (m < 2.5) {
      if (uKind < .5) {
        // Painted hardboard, dark, with a thin gilt line round the tube.
        alb = vec3(.05, .036, .024) * (.75 + .5 * n3(P * 260.));
        spec = .04;
      } else {
        // Brushed aluminium, fingered and pitted.
        float brush = n3(vec3(P.x * 6., P.y * 700., 1.));
        alb = vec3(.58, .58, .57) * (.74 + .34 * brush);
        float pit = smoothstep(.8, .95, n3(P * 150.));
        alb = mix(alb, vec3(.2, .19, .17), pit * .5);
        metal = .75; spec = .5; blur = .5 + .5 * brush;
        // Channel numbers and legends long since worn to ghosts: a printed ring round each dial.
        vec2 d = P.xy - vec2(.121, .04);
        float ring = abs(length(d) - .031);
        float tick = step(.5, fract(atan(d.y, d.x) * 13. / 6.2832)) * smoothstep(.0045, .0035, ring);
        alb = mix(alb, vec3(.05), tick * .6);
      }
      dusty = .6;
    } else if (m < 3.5) {
      // Dials: a fluted grip, a pointer line, a metal cap.
      float rad = length(vL.xy);
      float ang = atan(vL.y, vL.x);
      vec3 body = uKind < .5 ? vec3(.06, .035, .02) : uKind < 1.5 ? caseCol * vec3(.62, .58, .5) : vec3(.02);
      float flute = .5 + .5 * sin(ang * 26.);
      float side = 1. - abs(Nl.z);
      alb = body * (1. - .55 * flute * side);
      spec = .2; blur = .35;
      float cap = smoothstep(.62, .58, rad) * step(.5, Nl.z);
      vec3 capCol = uKind < .5 ? vec3(.62, .47, .2) : vec3(.6, .6, .6);
      float spun = .8 + .2 * sin(rad * 140.);
      alb = mix(alb, capCol * spun, cap);
      metal = cap * .7;
      float pointer = smoothstep(.07, .04, abs(vL.x)) * step(0., vL.y) * step(.5, Nl.z) * step(.2, rad);
      alb = mix(alb, uKind < 1.5 ? vec3(.8, .76, .6) : vec3(.85, .3, .1), pointer);
      dusty = .5;
    } else if (m < 4.5) {
      if (uKind < .5) {
        // Speaker cloth: a coarse gold-brown weave, sagging, furred with dust.
        vec2 q = P.xy * vec2(620., 620.);
        float warpT = .5 + .5 * sin(q.x), weftT = .5 + .5 * sin(q.y);
        float over = step(.5, fract(floor(q.x / 3.14159) * .5 + floor(q.y / 3.14159) * .5));
        float weave = mix(warpT, weftT, over);
        alb = mix(vec3(.2, .13, .055), vec3(.5, .38, .17), weave);
        alb *= .7 + .45 * n3(vec3(P.xy * 60., 3.));
        float cone = smoothstep(.07, .055, length(P.xy - vec2(.24, -.042)));
        alb *= 1. - .25 * cone; // the speaker behind shows through as a darker round
        float fleck = step(.5, fract(q.x * .159 * .25)) * step(.9, fract(q.y * .159 * .125));
        alb = mix(alb, vec3(.6, .5, .25), fleck * .5); // a gold thread every few rows
        spec = .0;
      } else if (uKind < 1.5) {
        // Moulded slots.
        float slot = smoothstep(.32, .4, abs(fract(vL.y * 85.) - .5)) * step(abs(vL.x), .044);
        alb = mix(caseCol * .9, vec3(.02, .018, .014), 1. - slot);
        if (slot < .5) spec = 0.;
      } else {
        // Punched holes.
        vec2 q = vL.xy * 260.;
        q.x += .5 * floor(q.y);
        float hole = smoothstep(.36, .28, length(fract(q) - .5)) * step(abs(vL.x), .026) * step(abs(vL.y), .022);
        alb = mix(vec3(.5, .5, .49), vec3(.01), hole);
        metal = .6 * (1. - hole); spec = .3;
      }
      dusty = .7;
    } else if (m < 5.5) {
      // The back: pressed board or thin plastic, slotted to let the heat out.
      alb = uKind < .5 ? vec3(.1, .075, .05) * (.7 + .6 * n3(P * 190.)) : uKind < 1.5 ? caseCol * vec3(.78, .72, .62) : caseCol * 1.2;
      float region = max(step(.6, Nl.y) * step(abs(P.x), uSetHalf.x * .52), step(Nl.z, -.6) * step(abs(P.y), uSetHalf.y * .4));
      float pitch = uKind < .5 ? 46. : 58.;
      float slot = smoothstep(.2, .28, abs(fract(P.x * pitch) - .5)) * region * step(abs(P.x), uSetHalf.x * .6);
      alb = mix(alb, vec3(.012, .01, .008), slot);
      // Valve heaters, seen through the slots.
      float ember = slot * uWarm * (.4 + .6 * n3(vec3(P.x * 9., P.z * 9., 2.)));
      glow = vec3(1., .33, .06) * ember * (uKind < 1.5 ? .5 : .12);
      spec = .03 * (1. - slot);
    } else if (m < 6.5 || m > 8.5) {
      alb = vec3(.66, .66, .65); metal = 1.; spec = .9; blur = .12;
      if (m < 6.5 && uKind < .5) alb = vec3(.62, .48, .22) * (.8 + .3 * n3(P * 200.)); // brass trim
      dusty = .25;
    } else if (m < 7.5) {
      if (uKind < .5) {
        alb = mix(vec3(.5, .38, .15), vec3(.07, .035, .016), smoothstep(-.3, -.22, vL.y));
        metal = smoothstep(-.22, -.3, vL.y) * .8; spec = .2;
      } else { alb = vec3(.018); spec = .03; }
    } else {
      alb = vec3(.6, .57, .47) * (.9 + .12 * n3(P * 300.)); spec = .2; blur = .3;
    }

    // Dust lies on everything that faces up; grime gathers low down and under whatever sits on top.
    float up = smoothstep(.5, .96, Nl.y);
    float lint = n3(P * vec3(34., 34., 34.));
    float dust = up * (.3 + .55 * lint) * dusty;
    float ao = mix(.5, 1., smoothstep(-uSetHalf.y, -uSetHalf.y + .07, P.y));
    if (uAbove.z > 0.) {
      float d = max(abs(P.x - uAbove.x * 0.) - uAbove.x, abs(P.z) - uAbove.y);
      float under = smoothstep(.07, -.02, d) * up * uAbove.z;
      ao *= 1. - .6 * under;
      dust *= 1. - .8 * smoothstep(.01, -.02, d) * uAbove.z; // a clean rectangle where the set above keeps the dust off
    }
    ao *= mix(.72, 1., smoothstep(-.6, .3, N.y));
    alb = mix(alb, vec3(.47, .45, .42), dust * .62);
    spec *= 1. - dust * .9;
    metal *= 1. - dust * .7;

    vec3 col = roomLight(N, alb) * (1. - metal * .82);
    float F = spec + (1. - spec) * pow(1. - max(dot(N, V), 0.), 5.) * (spec > 0. ? .55 : 0.);
    vec3 env = roomEnv(vW, R, blur);
    col += env * F * mix(vec3(1.), alb, metal) * mix(.42, 1., metal);
    col *= ao;
    col += glow + uFlash * vec3(.7, .8, 1.) * (.25 + .5 * alb);
    gl_FragColor = vec4(col, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export const screenVertex = /* glsl */ `
  varying vec2 vUv; varying vec3 vN; varying vec3 vW;
  void main(){
    vUv = uv;
    vN = normalize(mat3(modelMatrix) * normal);
    vec4 w = modelMatrix * vec4(position, 1.);
    vW = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

export const screenFragment = /* glsl */ `
  uniform float uTime;
  uniform float uFrame;   // steps at the field rate; drives the snow
  uniform float uChan;    // 0 snow, 1 colour bars, 2 test card, 3 dusk, 4 leader
  uniform float uMono;    // 1 = black-and-white tube
  uniform float uLines;   // scanlines down the picture
  uniform float uAspect;  // width / height of the opening
  uniform vec4 uPower;    // raster width, raster height, brightness, warmth (0 cold .. 1 warmed up)
  uniform vec4 uSig;      // roll (pictures), tear, snow, hum
  uniform vec4 uMag;      // degauss wobble, degauss phase, purity error, seed
  uniform vec2 uMagPos;
  uniform vec4 uCrack;    // centre xy (glass uv), amount, seed
  uniform vec3 uMean;     // average colour of the picture, for veiling glare
  uniform float uFlash;
  uniform vec3 uWindow;   // where the bright open side of the room is, as this tube sees it
  varying vec2 vUv; varying vec3 vN; varying vec3 vW;
  ${common}
  const float TAU = 6.2831853;
  vec3 bars(float x){
    float i = floor(clamp(x, 0., .9999) * 7.);
    // white, yellow, cyan, green, magenta, red, blue at three-quarter amplitude
    vec3 c = vec3(step(i, 0.5) + step(abs(i - 1.), .5) + step(abs(i - 4.), .5) + step(abs(i - 5.), .5),
                  step(i, 3.5),
                  step(i, .5) + step(abs(i - 2.), .5) + step(abs(i - 4.), .5) + step(abs(i - 6.), .5));
    return min(c, 1.) * .75;
  }
  vec3 picture(vec2 p, float chan){
    // p: -1..1, y up.
    vec2 u = p * .5 + .5;
    if (chan < .5) return vec3(.02);
    if (chan < 1.5) {
      if (u.y > .33) return bars(u.x);
      if (u.y > .25) {
        float i = floor(u.x * 7.);
        return mod(i, 2.) < .5 ? bars((6.5 - i) / 7.) : vec3(.075);
      }
      float x = u.x * 6.;
      vec3 c = x < 1. ? vec3(0., .13, .3) : x < 2. ? vec3(1.) : x < 3. ? vec3(.2, 0., .42) : vec3(.075);
      if (x > 4.3 && x < 5.2) c = vec3(.035 + .04 * floor((x - 4.3) / .3));
      return c;
    }
    if (chan < 2.5) {
      // A test card: grey field, white grid, a big circle of bars, steps and gratings.
      vec2 q = vec2(p.x * 1.333, p.y);
      vec2 gcell = abs(fract(q * 3.5 + .5) - .5) / 3.5;
      float grid = smoothstep(.012, .006, min(gcell.x, gcell.y));
      vec3 c = mix(vec3(.3), vec3(.85), grid);
      // castellations round the border
      float edge = max(abs(p.x), abs(p.y));
      if (edge > .9) c = vec3(step(.5, fract((abs(p.x) > abs(p.y) ? p.y : p.x) * 5.)));
      float r = length(q);
      if (r < .82) {
        float y = q.y / .82;
        if (y > .55) c = vec3(.9);
        else if (y > .18) c = bars(q.x / 1.5 + .5);
        else if (y > -.05) c = vec3(step(abs(q.x), .01) + step(abs(y - .065), .012)) * .9;
        else if (y > -.4) c = vec3(.5 + .5 * sin(q.x * q.x * sign(q.x) * 190. + q.x * 40.)) * .85;
        else if (y > -.66) c = vec3(floor((q.x / 1.5 + .5) * 6.) / 5.);
        else c = vec3(.7, .08, .06);
        c = mix(vec3(.9), c, smoothstep(.82, .8, r));
      }
      for (int k = 0; k < 4; k++) {
        vec2 cc = vec2(k < 2 ? -1.05 : 1.05, mod(float(k), 2.) < .5 ? -.72 : .72);
        float rr = length(q - cc);
        if (rr < .2) c = vec3(.5 + .5 * cos(atan(q.y - cc.y, q.x - cc.x) * 16.)) * step(.04, rr);
      }
      return c;
    }
    if (chan < 3.5) {
      // The late film: dusk over water. A low sun, hills sliding past, its light on the swell.
      float t = uTime * .05;
      float hz = -.12;
      vec3 sky = mix(vec3(.95, .42, .12), vec3(.12, .1, .38), smoothstep(hz, .95, p.y));
      sky = mix(sky, vec3(1., .75, .35), exp(-abs(p.y - hz) * 5.) * .6);
      vec2 sun = vec2(.25 + .2 * sin(t * .7), hz + .2);
      float sd = length((p - sun) * vec2(1.333, 1.));
      sky += vec3(1., .85, .5) * (smoothstep(.17, .15, sd) + .35 * exp(-sd * 4.));
      float cloud = n2(vec2(p.x * 2. + t * 2., p.y * 9.)) * smoothstep(.1, .6, p.y);
      sky = mix(sky, vec3(.5, .22, .28), smoothstep(.5, .8, cloud) * .6);
      vec3 c = sky;
      for (int k = 0; k < 3; k++) {
        float f = float(k);
        float ridge = hz + .3 - f * .11 + (n2(vec2(p.x * (1.6 + f) + t * (3. + f * 4.) + f * 7., f)) - .5) * (.34 - f * .06)
                    + (n2(vec2(p.x * 9. + t * 20. * (1. + f), f + 3.)) - .5) * .04;
        c = mix(c, mix(vec3(.3, .16, .3), vec3(.03, .02, .06), f / 2.), smoothstep(.006, -.006, p.y - ridge));
      }
      if (p.y < hz) {
        float d = hz - p.y;
        vec3 water = mix(vec3(.5, .22, .16), vec3(.02, .03, .09), smoothstep(0., .7, d));
        float glint = n2(vec2(p.x * 14. / (.3 + d * 3.) + t * 9., d * 70. - uTime * 1.5));
        float path = exp(-abs(p.x - sun.x) * (5. - d * 3.));
        water += vec3(1., .7, .35) * smoothstep(.55, .8, glint) * path * 1.1;
        c = water;
      }
      return c;
    }
    // A film leader: sweep hand, rings and a cross, flecked with dirt.
    vec2 q = vec2(p.x * 1.333, p.y);
    float r = length(q);
    float a = fract(atan(q.x, q.y) / TAU);
    float beat = fract(uTime * .8);
    vec3 c = vec3(a < beat ? .13 : .46);
    c = mix(c, vec3(.9), smoothstep(.02, .012, abs(r - .8)) + smoothstep(.02, .012, abs(r - .64)));
    c = mix(c, vec3(.03), smoothstep(.012, .006, min(abs(q.x), abs(q.y))));
    float secs = floor(uTime * .8);
    c *= .8 + .2 * h1(vec2(secs, 3.));
    c = mix(c, vec3(.9), step(.992, h1(floor(q * 40.) + secs * 7.)));
    c = mix(c, vec3(.02), smoothstep(.006, .0, abs(q.x - (h1(vec2(floor(uTime * 12.), 1.)) * 3. - 1.5))) * .6);
    return c;
  }
  vec3 hue(vec3 c, float a){
    float cs = cos(a), sn = sin(a);
    vec3 k = vec3(.57735);
    return c * cs + cross(k, c) * sn + k * dot(k, c) * (1. - cs);
  }
  void main(){
    vec3 N = normalize(vN);
    vec3 V = normalize(cameraPosition - vW);
    vec2 g = vUv; // glass, -1..1 across the opening in the bezel

    // ---- broken glass: sectors of a spider's web about the blow ----
    vec2 cd = (g - uCrack.xy) * vec2(uAspect, 1.);
    float cr = length(cd), ca = atan(cd.y, cd.x);
    float rays = 9.;
    float sector = floor(ca / TAU * rays + .5 * sin(ca * 3. + uCrack.w * 9.) + uCrack.w * 5.);
    float sh = h1(vec2(sector, uCrack.w * 91.));
    float extent = uCrack.z * (.55 + 1.5 * sh);
    float sa = (ca / TAU * rays + .5 * sin(ca * 3. + uCrack.w * 9.) + uCrack.w * 5.) - sector;
    float cline = 0., cglint = 0., shard = 0.;
    if (uCrack.z > .001) {
      float w = max(fwidth(cr) * 1.1, .0022);
      // radial cracks run out along the sector edges, wandering a little
      float edge = min(sa, 1. - sa) * cr * (TAU / rays);
      float reach = uCrack.z * (.6 + 1.4 * h1(vec2(sector + (sa > .5 ? 1. : 0.), uCrack.w * 91.)));
      edge += (n2(vec2(cr * 17., sector + (sa > .5 ? 1. : 0.))) - .5) * .05 * smoothstep(0., .3, cr);
      float radial = smoothstep(w, 0., abs(edge)) * smoothstep(reach, reach * .85, cr);
      // rings join them, each sector at its own distances
      float ringPos = cr * (2.2 + 2.6 * sh) / max(uCrack.z, .05) + sh * 7. + (sa - .5) * (sh - .5) * 1.4;
      float ring = smoothstep(w * 3.4 / max(uCrack.z, .05), 0., abs(fract(ringPos) - .5)) * step(h1(vec2(floor(ringPos), sector + 3.)), .5)
                 * smoothstep(extent, extent * .7, cr);
      cline = max(radial, ring);
      shard = smoothstep(extent, extent * .8, cr) * (h1(vec2(sector, floor(ringPos))) - .5);
      // crushed white at the point of the blow
      cglint = smoothstep(.07 * uCrack.z, 0., cr) * (.5 + .5 * n2(cd * 160.));
    }

    // ---- the raster ----
    vec2 q = g / .94 + shard * .05 * uCrack.z;
    // degauss: the whole picture swims
    float dg = uMag.x;
    q += dg * vec2(sin(q.y * 7. + uMag.y * 31.) * .06 + sin(uMag.y * 47.) * .03, cos(q.x * 6. + uMag.y * 27.) * .05);
    vec2 raster = q; // position on the tube face
    q = clamp(q / max(uPower.xy, vec2(.002)), -40., 40.);
    float inside = (1. - smoothstep(1., 1.03, abs(q.x))) * (1. - smoothstep(1. - .02 / max(uPower.y, .01), 1. + .02 / max(uPower.y, .01), abs(q.y)));
    // corners of the tube mask
    vec2 mq = abs(raster) - vec2(.86);
    float maskd = length(max(mq, 0.)) - .14;
    float mask = 1. - smoothstep(-.012, .012, maskd);

    float line = (q.y * .5 + .5) * uLines;
    float li = floor(line);
    // tearing: bands of lines lose horizontal lock and skew away
    float band = n2(vec2(li * .045, uFrame * .37));
    float tear = uSig.y * (pow(band, 3.) * 2.2 - .12) * (h1(vec2(li, uFrame)) * .5 + .75);
    q.x += tear + uSig.w * exp(-clamp(1. - q.y, 0., 9.) * 7.) * sin(uFrame * 1.7) * .5;
    // vertical hold: the frame slides, with the blanking bar between pictures
    float fy = fract(q.y * .5 + .5 + uSig.x);
    float vbar = smoothstep(.035, .02, min(fy, 1. - fy));
    q.y = fy * 2. - 1.;

    vec3 col;
    float conv = .004 + dg * .05 + uMag.z * .012 * exp(-dot(raster - uMagPos, raster - uMagPos) * 2.);
    if (uMono > .5) {
      col = vec3(dot(picture(q, uChan), vec3(.3, .59, .11)));
    } else {
      col = vec3(picture(q - vec2(conv, 0.), uChan).r, picture(q, uChan).g, picture(q + vec2(conv, conv * .5), uChan).b);
    }
    col *= 1. - vbar;
    col += vbar * smoothstep(.012, .0, abs(min(fy, 1. - fy) - .028)) * .5;
    // snow: every field a fresh throw of the dice, smeared along the line
    vec2 cell = vec2(floor((q.x * .5 + .5) * uLines * uAspect * .8), li);
    float snow = mix(h1(cell + uFrame * vec2(13.7, 7.3)), h1(cell + vec2(1., 0.) + uFrame * vec2(13.7, 7.3)), .5);
    snow = snow * snow * 1.5;
    float snowMix = clamp(uSig.z + abs(tear) * 6., 0., 1.);
    col = mix(col, vec3(snow), snowMix);
    // hum bar drifting up the picture
    col *= 1. - .12 * uSig.w * (.5 + .5 * sin(q.y * 3. + uTime * 4.));

    if (uMono > .5) {
      col = col * vec3(.8, .9, 1.05);
    } else {
      // purity: a magnetised shadow mask lands the beams on the wrong phosphors
      vec2 md = raster - uMagPos;
      float mag = uMag.z * exp(-dot(md, md) * 2.2) + dg * (.6 + .4 * sin(raster.x * 4. + raster.y * 5. + uMag.y * 20.));
      float sw = sin(raster.x * 5.5 + uMag.w * 20.) + cos(raster.y * 4.5 - uMag.w * 13.) + atan(md.y, md.x);
      col = mix(col, hue(col + mag * .12, mag * (2.2 + sw * 1.3)), clamp(mag * 1.6, 0., 1.));
      // a tube not yet warm is dim and reddish
      col *= mix(vec3(1.05, .62, .5), vec3(1.), uPower.w);
    }
    col *= uPower.z * inside;
    // the collapsing raster concentrates the whole beam in a line, then a spot
    float squeeze = 1. / sqrt(max(uPower.x * uPower.y, .0004));
    col *= min(squeeze, 9.);

    // ---- the tube face: lines, phosphor, glare ----
    float fw = fwidth(line);
    float scan = .5 + .5 * cos(line * TAU);
    float lum = dot(col, vec3(.3, .59, .11));
    col *= mix(1., mix(.42, 1., scan) * 1.3, (1. - smoothstep(.3, .75, fw)) * (1. - .45 * clamp(lum, 0., 1.)));
    if (uMono < .5) {
      float tx = raster.x * uLines * uAspect * 1.5;
      float tw = fwidth(tx);
      float ph = fract(tx + .5 * floor(line * .5));
      vec3 triad = clamp(1.5 - abs(ph * 3. - vec3(.5, 1.5, 2.5)) * 1.5, 0., 1.) * 1.9 + .25;
      col *= mix(vec3(1.), triad, 1. - smoothstep(.2, .55, tw));
    }
    float vig = 1. - .28 * dot(raster, raster) * dot(raster, raster);
    col *= vig * mask;
    // bloom: bright picture leaks into the glass around it, and into the black of the mask
    vec3 mean = uMean * uPower.z * min(squeeze, 1.8);
    float rd = max(max(abs(raster.x) - uPower.x, abs(raster.y) - uPower.y), 0.);
    col += mean * (.05 + .2 * exp(-rd * 9.)) * (.4 + .6 * mask) * (1. - .5 * inside);
    // a raster squeezed to a line or a spot burns with a halo round it
    float small = 1. - smoothstep(.02, .5, uPower.x * uPower.y);
    col += (uMean + .25) * uPower.z * small * mask * exp(-length(raster / (uPower.xy + vec2(.05, .035))) * 1.1) * 2.2;
    col = col * (1. + .35 * lum);

    // ---- the glass in front of it ----
    vec3 body = roomLight(N, vec3(.028, .034, .031));
    float dustn = n2(g * 70.) * .6 + n2(g * 9. + 4.) * .6;
    float film = .25 + .5 * dustn + .7 * smoothstep(.55, 1.05, max(abs(g.x), abs(g.y)));
    // a hand once wiped an arc through the dust
    float wipe = smoothstep(.2, .0, abs(length(g - vec2(.5, -1.3)) - 1.15 + .1 * n2(g * 5.))) * step(g.x, .6);
    film *= 1. - .6 * wipe;
    body += roomLight(N, vec3(.3, .29, .27)) * film * .12;
    vec3 Rn = N;
    if (cline > 0. || cglint > 0.) Rn = normalize(N + (vec3(h1(vec2(sector, 1.)), h1(vec2(sector, 2.)), 0.) - .5) * .5 * cline);
    vec3 R = reflect(-V, Rn);
    float F = .045 + .955 * pow(1. - max(dot(N, V), 0.), 5.);
    vec3 env = min(roomEnv(vW, R, .07), vec3(1.7)); // the panel overhead, dulled by the grey of the glass
    // The bright open side of the room, seen in the bulge of the glass: a tall soft window.
    vec3 Lw = uWindow;
    vec3 Lr = normalize(cross(vec3(0., 1., 0.), Lw)), Lu = cross(Lw, Lr);
    vec3 dR = R - Lw;
    float wr = dot(dR, Lr), wu = dot(dR, Lu);
    float win = exp(-wr * wr * 380. - wu * wu * 95.) * step(0., dot(R, Lw));
    env += vec3(1., 1., .98) * win * (19. - 7. * film);
    col += body + env * F * (1. - .3 * film);
    // fracture faces: dark where they swallow the picture, bright where they catch the panel
    float catchLight = .25 + .75 * h1(vec2(sector, floor(cr * 30.)));
    col = mix(col, vec3(.02), cline * .55);
    col += vec3(.75, .8, .78) * (cline * catchLight * .55 + cglint * .8) * (.4 + env * .25);
    col += shard * shard * 1.2 * vec3(.08, .1, .09) * uCrack.z;
    col += uFlash * vec3(.75, .85, 1.);
    gl_FragColor = vec4(col, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export const cableVertex = /* glsl */ `
  attribute vec3 color;
  attribute float aAlong;
  varying vec3 vColor; varying vec3 vN; varying vec3 vW; varying float vAlong;
  void main(){
    vColor = color; vAlong = aAlong;
    vN = normal; vW = position;
    gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.);
  }
`;
export const cableFragment = /* glsl */ `
  varying vec3 vColor; varying vec3 vN; varying vec3 vW; varying float vAlong;
  ${common}
  void main(){
    vec3 N = normalize(vN);
    vec3 V = normalize(cameraPosition - vW);
    // Old flex: scuffed, dusty on top, kinked where it was wound round the set for years.
    vec3 alb = vColor * (.75 + .5 * n2(vec2(vAlong * 90., 2.)));
    alb = mix(alb, vec3(.4, .38, .35), smoothstep(.4, 1., N.y) * .3);
    vec3 col = roomLight(N, alb);
    col += roomEnv(vW, reflect(-V, N), .5) * .035;
    gl_FragColor = vec4(col, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;
