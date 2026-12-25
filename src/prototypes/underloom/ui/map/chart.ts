/**
 * The map's picture: every known room as a box of gauze, sewn round its edges in its region's thread, hanging in the dark. Drawn by the
 * game's own renderer into a small target in the interface's big texels. See-through is done with holes, as in real gauze, so nothing
 * needs sorting. Which rooms show, and how, is a tiny texture; the geometry is built once and never changes.
 */
import * as T from 'three';
import type { Atlas } from '../../world/atlas';
import type { P3 } from '../../world/types';
import type { Laid, Spot } from './lay';

export interface View {
  target: T.Vector3;
  dist: number;
  /** 0 looks north. */
  yaw: number;
  /** Down from level, radians. */
  pitch: number;
}
export interface Strand {
  a: P3;
  b: P3;
  color: number;
  /** Texels across, 1 to 3. */
  wide?: number;
  /** Shown through whatever is in front. */
  over?: boolean;
  /** Hidden until then, seconds on the map's clock; sewn from a to b. */
  born?: number;
  lit?: number;
}
export const FOV = 24;
const GAUZE = /* glsl */ `
  float bayer(vec2 p){
    ivec2 q = ivec2(p) & 3;
    int n = q.x + q.y * 4;
    int t[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);
    return (float(t[n]) + .5) / 16.;
  }
  float rough(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }`;

/** What the picture needs to know about one room. */
export interface RoomLook {
  /** 0 not shown, 1 outline, 2 whole. */
  kind: number;
  /** 0 sunk in the dark .. 1. */
  lit: number;
  /** 0, 1 under the pointer, 2 chosen. */
  mark: number;
  here: boolean;
}

export function makeChart(atlas: Atlas, laid: Laid) {
  const ids = [...laid.spots.keys()],
    index = new Map(ids.map((id, i) => [id, i])),
    N = ids.length;
  const tintOf = (id: string) => new T.Color().setHex(atlas.rooms.get(id)!.region.tint, T.NoColorSpace);

  /* ---------- what each room looks like just now ---------- */
  const state = new Float32Array(N * 2 * 4);
  const stateTex = new T.DataTexture(state, N, 2, T.RGBAFormat, T.FloatType);
  const uniforms = {
    uState: { value: stateTex },
    uRes: { value: new T.Vector2(320, 180) },
    uNow: { value: 0 },
    uBack: { value: new T.Color(0x14110d) },
    uSew: { value: 0.32 },
  };

  /** How high a room is drawn. Open land gets a hem to stand in, not a box. */
  const rise = (s: Spot) => (s.open ? Math.min(6, s.size[1]) : s.size[1]);

  /* ---------- gauze ---------- */
  const box = new T.InstancedBufferGeometry();
  {
    // four walls and a floor, seen from inside; nobody needs a ceiling on a map
    const pos: number[] = [],
      nor: number[] = [];
    const quad = (p: number[][], n: number[]) => {
      for (const i of [0, 1, 2, 0, 2, 3]) {
        pos.push(...p[i]);
        nor.push(...n);
      }
    };
    quad([[0, 0, 0], [0, 0, 1], [1, 0, 1], [1, 0, 0]], [0, 1, 0]);
    quad([[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]], [0, 0, 1]);
    quad([[1, 0, 1], [0, 0, 1], [0, 1, 1], [1, 1, 1]], [0, 0, -1]);
    quad([[0, 0, 1], [0, 0, 0], [0, 1, 0], [0, 1, 1]], [1, 0, 0]);
    quad([[1, 0, 0], [1, 0, 1], [1, 1, 1], [1, 1, 0]], [-1, 0, 0]);
    box.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    box.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
    const min = new Float32Array(N * 3),
      size = new Float32Array(N * 3),
      tint = new Float32Array(N * 3),
      room = new Float32Array(N);
    ids.forEach((id, i) => {
      const s = laid.spots.get(id)!;
      min.set([s.at[0] - s.size[0] / 2, s.at[1], s.at[2] - s.size[2] / 2], i * 3);
      size.set([s.size[0], rise(s), s.size[2]], i * 3);
      tint.set(tintOf(id).toArray(), i * 3);
      room[i] = i;
    });
    box.setAttribute('iMin', new T.InstancedBufferAttribute(min, 3));
    box.setAttribute('iSize', new T.InstancedBufferAttribute(size, 3));
    box.setAttribute('iTint', new T.InstancedBufferAttribute(tint, 3));
    box.setAttribute('iRoom', new T.InstancedBufferAttribute(room, 1));
    box.instanceCount = N;
  }
  const gauze = new T.ShaderMaterial({
    uniforms,
    side: T.FrontSide,
    vertexShader: /* glsl */ `
      attribute vec3 iMin, iSize, iTint; attribute float iRoom;
      uniform sampler2D uState; uniform float uNow, uSew;
      varying vec3 vP, vN, vTint, vSize; varying vec4 vLook; varying float vCome, vHere;
      void main(){
        vLook = texelFetch(uState, ivec2(int(iRoom), 0), 0);
        vec4 more = texelFetch(uState, ivec2(int(iRoom), 1), 0);
        vHere = more.x;
        // the cloth comes in behind the thread
        vCome = clamp((uNow - vLook.w - uSew * .6) / uSew, 0., 1.);
        vN = normal; vTint = iTint; vSize = iSize;
        vP = position * iSize;
        gl_Position = projectionMatrix * viewMatrix * vec4(iMin + vP, 1.);
        if(vLook.x < 1.5) gl_Position = vec4(2., 2., 2., 1.);
      }`,
    fragmentShader: /* glsl */ `
      ${GAUZE}
      uniform vec3 uBack; uniform float uNow;
      varying vec3 vP, vN, vTint, vSize; varying vec4 vLook; varying float vCome, vHere;
      void main(){
        bool ground = vN.y > .5;
        float up = vP.y / vSize.y;
        // walls thin out as they rise, so you always look down into the room
        float holes = ground ? .97 : mix(.66, .1, pow(clamp(up, 0., 1.), .55));
        if(!ground) holes *= .55 + .45 * smoothstep(60., 12., vSize.y);
        holes *= vCome * mix(.45, 1., vLook.y);
        if(vLook.z > 1.5) holes = min(1., holes + (ground ? .1 : .12));
        if(holes < bayer(gl_FragCoord.xy)) discard;
        vec2 q = ground ? vP.xz : vec2(vP.x + vP.z, vP.y);
        // the weave stays a few texels wide from any distance
        float mesh = exp2(ceil(log2(max(fwidth(q.x) + fwidth(q.y), .01) * 1.6)));
        vec2 cell = floor(q / mesh);
        float over = mod(cell.x + cell.y, 2.) * 2. - 1.;
        float tone = ground ? .4 : abs(vN.x) > .5 ? .25 : .19;
        // a turned hem inside the edge of the floor
        if(ground){
          vec2 e = min(vP.xz, vSize.xz - vP.xz);
          tone += .07 * step(min(e.x, e.y), 1.6);
        } else tone *= 1.15 - .5 * up;
        tone *= 1. + over * (ground ? .045 : .1);
        // chalk rule every ten metres, to judge a room by
        if(ground && mesh < 4.){
          vec2 g = abs(fract(q / 10.) - .5) * 10.;
          tone *= 1. - .12 * step(5. - mesh * .3, max(g.x, g.y));
        }
        vec3 c = vTint * tone;
        c = mix(c, vec3(dot(c, vec3(.3, .59, .11))), .12);
        float glow = vHere * (.5 + .12 * sin(uNow * 2.4)) + (vLook.z > 1.5 ? .3 : vLook.z > .5 ? .18 : 0.);
        c += (vTint * .5 + vec3(.16, .14, .1)) * glow * (ground ? .5 : .16);
        gl_FragColor = vec4(mix(uBack, c, vLook.y), 1.);
      }`,
  });
  const cloth = new T.Mesh(box, gauze);
  cloth.frustumCulled = false;

  /* ---------- thread ---------- */
  function lines(count: number, over: boolean) {
    const g = new T.InstancedBufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, -1, 0, 1, 1, 0, 0, 1, 0], 3));
    const a = new T.InstancedBufferAttribute(new Float32Array(count * 3), 3),
      b = new T.InstancedBufferAttribute(new Float32Array(count * 3), 3),
      c = new T.InstancedBufferAttribute(new Float32Array(count * 3), 3),
      /** room or -1, width, which edge (order of sewing, 0..1), brightness */
      s = new T.InstancedBufferAttribute(new Float32Array(count * 4), 4),
      /** born, for strands; is it a plain warp thread */
      e = new T.InstancedBufferAttribute(new Float32Array(count * 2), 2);
    for (const [k, v] of Object.entries({ iA: a, iB: b, iCol: c, iStyle: s, iMore: e })) g.setAttribute(k, v);
    const m = new T.ShaderMaterial({
      uniforms,
      depthTest: !over,
      depthWrite: !over,
      side: T.DoubleSide,
      vertexShader: /* glsl */ `
        attribute vec3 iA, iB, iCol; attribute vec4 iStyle; attribute vec2 iMore;
        uniform sampler2D uState; uniform vec2 uRes; uniform float uNow, uSew;
        varying float vS, vPx, vAcross, vWide, vCome, vAlong, vWeight, vHere, vPlain; varying vec3 vCol; varying vec4 vLook;
        void main(){
          vLook = vec4(2., iStyle.w, 0., iMore.x);
          vHere = 0.;
          if(iStyle.x > -.5){
            vLook = texelFetch(uState, ivec2(int(iStyle.x), 0), 0);
            vHere = texelFetch(uState, ivec2(int(iStyle.x), 1), 0).x;
          }
          vWeight = iStyle.x > -.5 ? iStyle.w : 1.;
          vPlain = iMore.y;
          vCol = iCol;
          vCome = clamp((uNow - vLook.w) / uSew * 1.6 - iStyle.z, 0., 1.);
          vS = vPx = vAcross = vWide = vAlong = 0.;
          vec4 A = projectionMatrix * viewMatrix * vec4(iA, 1.), B = projectionMatrix * viewMatrix * vec4(iB, 1.);
          const float NEAR = 1.;
          float s = 0., e = 1.;
          if((A.w < NEAR && B.w < NEAR) || vLook.x < .5 || vCome <= 0.){ gl_Position = vec4(2., 2., 2., 1.); return; }
          if(A.w < NEAR){ s = (NEAR - A.w) / (B.w - A.w); A = mix(A, B, s); }
          else if(B.w < NEAR){ e = (NEAR - A.w) / (B.w - A.w); B = mix(A, B, e); }
          vec2 a = A.xy / A.w * uRes * .5, b = B.xy / B.w * uRes * .5, d = b - a;
          float L = max(length(d), .001), M = max(distance(iA, iB), .01);
          vec2 dir = d / L, nrm = vec2(-dir.y, dir.x);
          if(nrm.y > 0. || (nrm.y == 0. && nrm.x < 0.)) nrm = -nrm; // the dark side is always underneath
          float wide = vLook.x < 1.5 ? 1. : iStyle.y;
          if(vLook.z > 1.5) wide = max(wide, 2.);
          vWide = wide;
          float shade = vLook.x < 1.5 || vPlain > .5 || vLook.y < .8 ? 0. : 1.;
          vAcross = position.y < 0. ? -wide * .5 : wide * .5 + shade;
          float t = position.x;
          vec2 p = mix(a, b, t) + dir * (t * 2. - 1.) * .5 + nrm * vAcross;
          // stitches a few texels long at any distance: their length in metres doubles as you go away, and a whole number fits each edge
          float P = exp2(ceil(log2((vLook.x < 1.5 ? 6. : 7.5) * M * (e - s) / L)));
          vAlong = mix(s, e, t);
          vS = vAlong * max(1., floor(M / max(P, 1.) + .5));
          vPx = t * L;
          vec4 q = mix(A, B, t);
          gl_Position = vec4(p / (uRes * .5) * q.w, q.z - .0012 * q.w, q.w);
        }`,
      fragmentShader: /* glsl */ `
        ${GAUZE}
        uniform vec3 uBack;
        varying float vS, vPx, vAcross, vWide, vCome, vAlong, vWeight, vHere, vPlain; varying vec3 vCol; varying vec4 vLook;
        void main(){
          if(vAlong > vCome) discard;
          float f = fract(vS), n = vWide * .5;
          vec3 bone = vec3(.902, .863, .753);
          if(vPlain > .5){ gl_FragColor = vec4(mix(uBack, vCol, vLook.y * (mod(floor(gl_FragCoord.y / 3.), 2.) < .5 ? 1. : .72)), 1.); return; }
          if(vLook.x < 1.5){
            // chalk: short, dry, skipping
            if(f < .14 || f > .72 || rough(vec2(floor(vS * 9.), vCol.r)) < .16) discard;
            vec3 c = mix(bone, vCol, .35) * (.55 + .3 * vWeight) * (vLook.z > .5 ? 1.7 : 1.);
            gl_FragColor = vec4(mix(uBack, c, vLook.y), 1.);
            return;
          }
          bool sewn = f > .1 && f < .84;
          if(vAcross > n){ // its shadow, and the needle holes between
            if(!sewn && f > .06 && f < .88) discard;
            gl_FragColor = vec4(uBack * .45, 1.);
            return;
          }
          if(!sewn) discard;
          float twist = mod(floor(vPx), 4.);
          vec3 c = mix(vCol, bone, .16) * (twist < 1. ? .74 : 1.02) * (vWide > 1.5 && vAcross > 0. ? .74 : 1.);
          c = mix(c, bone * (twist < 1. ? .8 : 1.08), max(vLook.z > 1.5 ? .85 : vLook.z > .5 ? .4 : 0., vHere * .62));
          c *= mix(.62, 1., vWeight);
          gl_FragColor = vec4(mix(uBack, c, vLook.y), 1.);
        }`,
    });
    const mesh = new T.Mesh(g, m);
    mesh.frustumCulled = false;
    g.instanceCount = 0;
    return {
      mesh,
      put(i: number, A: P3, B: P3, col: T.Color, room: number, wide: number, order: number, lit: number, born = -9, plain = 0) {
        a.setXYZ(i, ...A);
        b.setXYZ(i, ...B);
        c.setXYZ(i, col.r, col.g, col.b);
        s.setXYZW(i, room, wide, order, lit);
        e.setXY(i, born, plain);
      },
      flush(n: number) {
        g.instanceCount = n;
        for (const v of [a, b, c, s, e]) v.needsUpdate = true;
      },
      max: count,
      dispose() {
        g.dispose();
        m.dispose();
      },
    };
  }
  /** Twelve edges: the floor first and boldest, then the corners, then the top, thin. Under the sky there is no top. */
  const edges = (s: Spot) => {
    const [x, y, z] = s.at,
      [w, , d] = s.size,
      x0 = x - w / 2,
      x1 = x + w / 2,
      z0 = z - d / 2,
      z1 = z + d / 2,
      y1 = y + rise(s);
    const rim = (q: number): [P3, P3][] => [
      [[x0, q, z0], [x1, q, z0]],
      [[x1, q, z0], [x1, q, z1]],
      [[x1, q, z1], [x0, q, z1]],
      [[x0, q, z1], [x0, q, z0]],
    ];
    const post = ([[x0, z0], [x1, z0], [x1, z1], [x0, z1]] as const).map(([a, b]) => [[a, y, b], [a, y1, b]] as [P3, P3]);
    return [...rim(y).map((e) => ({ e, wide: 2, order: 0, lit: 1 })), ...post.map((e) => ({ e, wide: 1, order: 0.3, lit: 0.55 })), ...(s.open ? [] : rim(y1).map((e) => ({ e, wide: 1, order: 0.6, lit: 0.3 })))];
  };
  const seams = lines(N * 12, false),
    chosen = lines(12, true),
    strands = lines(420, false),
    above = lines(160, true),
    warp = lines(110, false);
  let n = 0;
  ids.forEach((id, i) => {
    const col = tintOf(id);
    for (const e of edges(laid.spots.get(id)!)) seams.put(n++, e.e[0], e.e[1], col, i, e.wide, e.order, e.lit);
  });
  seams.flush(n);
  {
    // The rest of the loom: warp threads a long way off, there to slide past each other when you turn.
    const c = new T.Color().setHex(0x6b5f49, T.NoColorSpace);
    for (let i = 0; i < warp.max; i++) {
      const a = i * 2.399,
        r = 420 + ((i * 97) % 53) * 9;
      const x = Math.cos(a) * r,
        z = Math.sin(a) * r;
      warp.put(i, [x, -420, z], [x, 520, z], c, -1, 1, 0, 0.16 + 0.2 * (((i * 31) % 17) / 17), -9, 1);
    }
    warp.flush(warp.max);
  }

  /* ---------- the dark it hangs in ---------- */
  const flat = 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, .9999, 1.); }';
  const dark = new T.ShaderMaterial({
    depthWrite: false,
    depthTest: false,
    uniforms: { uBack: uniforms.uBack, uHigh: { value: new T.Color() }, uLow: { value: new T.Color() } },
    vertexShader: flat,
    fragmentShader: /* glsl */ `
      ${GAUZE}
      varying vec2 v; uniform vec3 uBack, uHigh, uLow;
      void main(){
        float y = floor((v.y * 9.) + bayer(gl_FragCoord.xy) - .5) / 9.;
        vec3 c = y > .5 ? mix(uBack, uHigh, (y - .5) * 2.) : mix(uLow, uBack, y * 2.);
        gl_FragColor = vec4(c, 1.);
      }`,
  });
  const sheet = new T.Mesh(new T.PlaneGeometry(2, 2), dark);
  sheet.frustumCulled = false;
  sheet.renderOrder = -10;
  warp.mesh.renderOrder = -9;
  above.mesh.renderOrder = 8;
  chosen.mesh.renderOrder = 9;
  const scene = new T.Scene();
  scene.add(sheet, warp.mesh, cloth, seams.mesh, strands.mesh, above.mesh, chosen.mesh);

  const shot = new T.WebGLRenderTarget(320, 180, { type: T.UnsignedByteType, magFilter: T.NearestFilter, minFilter: T.NearestFilter });
  const paste = new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    transparent: true,
    uniforms: { t: { value: shot.texture }, uShare: { value: new T.Vector2(1, 1) } },
    vertexShader: flat,
    fragmentShader: 'varying vec2 v; uniform sampler2D t; uniform vec2 uShare; void main(){ gl_FragColor = texture2D(t, v * uShare); }',
  });
  const pane = new T.Mesh(new T.PlaneGeometry(2, 2), paste);
  pane.frustumCulled = false;
  const glass = new T.Scene();
  glass.add(pane);
  const eye = new T.PerspectiveCamera(FOV, 1, 1, 4000),
    square = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  let W = 320,
    H = 180;
  const v = new T.Vector3(),
    ray = new T.Raycaster(),
    from = new T.Vector2();
  const spot = { x: 0, y: 0, depth: 0 };
  const clear = new T.Color();

  const chart = {
    get w() {
      return W;
    },
    get h() {
      return H;
    },
    index,
    size(w: number, h: number) {
      W = Math.max(8, w);
      H = Math.max(8, h);
      if (shot.width < W || shot.height < H) shot.setSize(Math.max(W, shot.width), Math.max(H, shot.height));
    },
    /** How one room looks. `born`: when its thread starts to go in; leave out to keep the last. */
    room(id: string, l: RoomLook, born?: number) {
      const i = index.get(id)!;
      state[i * 4] = l.kind;
      state[i * 4 + 1] = l.lit;
      state[i * 4 + 2] = l.mark;
      if (born !== undefined) state[i * 4 + 3] = born;
      state[(N + i) * 4] = l.here ? 1 : 0;
    },
    /** Seconds one edge takes to sew. */
    pace(s: number) {
      uniforms.uSew.value = Math.max(0.001, s);
    },
    choose(id: string | null) {
      let k = 0;
      if (id) {
        const col = tintOf(id);
        for (const e of edges(laid.spots.get(id)!)) chosen.put(k++, e.e[0], e.e[1], col, index.get(id)!, 1, 0, e.lit * 0.8);
      }
      chosen.flush(k);
    },
    strands(list: Strand[]) {
      let u = 0,
        o = 0;
      const col = new T.Color();
      for (const s of list) {
        const to = s.over ? above : strands,
          i = s.over ? o++ : u++;
        if (i >= to.max) continue;
        to.put(i, s.a, s.b, col.setHex(s.color, T.NoColorSpace), -1, s.wide ?? 1, 0, s.lit ?? 1, s.born ?? -9);
      }
      strands.flush(Math.min(u, strands.max));
      above.flush(Math.min(o, above.max));
    },
    /** Look from here. The shift moves the middle of the picture, in texels, clear of the panels. */
    aim(view: View, shiftX = 0, shiftY = 0) {
      const c = Math.cos(view.pitch);
      eye.position.set(view.target.x + Math.sin(view.yaw) * c * view.dist, view.target.y + Math.sin(view.pitch) * view.dist, view.target.z + Math.cos(view.yaw) * c * view.dist);
      eye.lookAt(view.target);
      eye.aspect = W / H;
      eye.near = Math.max(1, view.dist * 0.02);
      eye.far = view.dist + 1600;
      if (shiftX || shiftY) eye.setViewOffset(W, H, -shiftX, -shiftY, W, H);
      else eye.clearViewOffset();
      eye.updateProjectionMatrix();
      eye.updateMatrixWorld();
    },
    /** Colours of the dark: lighter the higher you look, and green towards the water. */
    mood(y: number) {
      const k = T.MathUtils.clamp((y + 250) / 550, 0, 1);
      const mix = (a: number, b: number, c: T.Color) => c.setHex(a, T.NoColorSpace).lerp(new T.Color().setHex(b, T.NoColorSpace), k);
      mix(0x0d1312, 0x1d1a17, uniforms.uBack.value);
      mix(0x15201d, 0x302b26, dark.uniforms.uHigh.value);
      mix(0x070c0c, 0x13110e, dark.uniforms.uLow.value);
    },
    /** World to texels from the top left. The object is reused. */
    project(p: P3) {
      v.set(...p).applyMatrix4(eye.matrixWorldInverse);
      spot.depth = -v.z;
      v.applyMatrix4(eye.projectionMatrix);
      spot.x = (v.x * 0.5 + 0.5) * W;
      spot.y = (0.5 - v.y * 0.5) * H;
      return spot;
    },
    /** The room under a point, in texels: of those the pointer goes through, the one it goes nearest the middle of. */
    pick(x: number, y: number, among: (id: string) => boolean): string | null {
      from.set((x / W) * 2 - 1, 1 - (y / H) * 2);
      ray.setFromCamera(from, eye);
      const b = new T.Box3(),
        hit = new T.Vector3();
      let best: string | null = null,
        least = Infinity;
      for (const id of ids) {
        if (!among(id)) continue;
        const s = laid.spots.get(id)!;
        b.min.set(s.at[0] - s.size[0] / 2, s.at[1], s.at[2] - s.size[2] / 2);
        b.max.set(s.at[0] + s.size[0] / 2, s.at[1] + s.size[1], s.at[2] + s.size[2] / 2);
        if (!ray.ray.intersectBox(b, hit)) continue;
        const reach = Math.hypot(...s.size) / 2,
          off = ray.ray.distanceToPoint(v.set(s.at[0], s.at[1] + s.size[1] * 0.3, s.at[2])) / reach + hit.distanceTo(ray.ray.origin) / 6000;
        if (off < least) {
          least = off;
          best = id;
        }
      }
      return best;
    },
    /** Where on a room's floor a point of the picture is, kept inside its walls. */
    floor(x: number, y: number, id: string): P3 {
      const s = laid.spots.get(id)!;
      from.set((x / W) * 2 - 1, 1 - (y / H) * 2);
      ray.setFromCamera(from, eye);
      const o = ray.ray.origin,
        d = ray.ray.direction,
        t = d.y < -0.01 ? (s.at[1] - o.y) / d.y : 0;
      const put = (k: 0 | 2) => {
        const v = k ? o.z + d.z * t : o.x + d.x * t;
        return Math.max(s.at[k] - s.size[k] * 0.45, Math.min(s.at[k] + s.size[k] * 0.45, t ? v : s.at[k]));
      };
      return [put(0), s.at[1], put(2)];
    },
    /** The picture's own right and up, in the world, for moving it about. */
    axes(right: T.Vector3, up: T.Vector3) {
      right.setFromMatrixColumn(eye.matrixWorld, 0);
      up.setFromMatrixColumn(eye.matrixWorld, 1);
    },
    /** Draw into a rectangle of the screen, in the canvas's own pixels from the bottom left. `bare`: no dark behind, to lie over the game. */
    render(renderer: T.WebGLRenderer, now: number, to: { x: number; y: number; w: number; h: number }, bare = false) {
      stateTex.needsUpdate = true;
      uniforms.uNow.value = now;
      uniforms.uRes.value.set(W, H);
      sheet.visible = warp.mesh.visible = !bare;
      const auto = renderer.autoClear,
        alpha = renderer.getClearAlpha();
      renderer.getClearColor(clear);
      const view = renderer.getViewport(new T.Vector4()),
        cut = renderer.getScissor(new T.Vector4()),
        test = renderer.getScissorTest();
      renderer.autoClear = false;
      shot.viewport.set(0, 0, W, H);
      shot.scissor.set(0, 0, W, H);
      shot.scissorTest = true;
      renderer.setRenderTarget(shot);
      renderer.setClearColor(0, 0);
      renderer.clear();
      renderer.render(scene, eye);
      renderer.setRenderTarget(null);
      renderer.setClearColor(clear, alpha);
      paste.uniforms.uShare.value.set(W / shot.width, H / shot.height);
      const whole = Math.abs(to.h / H - Math.round(to.h / H)) < 0.01,
        filter = whole ? T.NearestFilter : T.LinearFilter;
      if (shot.texture.magFilter !== filter) {
        shot.texture.magFilter = filter;
        shot.texture.needsUpdate = true;
      }
      renderer.setViewport(to.x, to.y, to.w, to.h);
      renderer.setScissor(to.x, to.y, to.w, to.h);
      renderer.setScissorTest(true);
      renderer.render(glass, square);
      renderer.setScissorTest(test);
      renderer.setViewport(view);
      renderer.setScissor(cut);
      renderer.autoClear = auto;
    },
    /** Compile the shaders and send the threads over before anybody is waiting for them, by drawing it all once, very small. */
    warm(renderer: T.WebGLRenderer) {
      renderer.compile(glass, square);
      const was = renderer.getRenderTarget();
      shot.viewport.set(0, 0, 8, 8);
      shot.scissor.set(0, 0, 8, 8);
      shot.scissorTest = true;
      for (let i = 0; i < N; i++) state[i * 4] = 2;
      stateTex.needsUpdate = true;
      renderer.setRenderTarget(shot);
      renderer.render(scene, eye);
      renderer.setRenderTarget(was);
      state.fill(0);
    },
    dispose() {
      for (const l of [seams, chosen, strands, above, warp]) l.dispose();
      box.dispose();
      gauze.dispose();
      dark.dispose();
      paste.dispose();
      sheet.geometry.dispose();
      pane.geometry.dispose();
      stateTex.dispose();
      shot.dispose();
    },
  };
  return chart;
}
export type Chart = ReturnType<typeof makeChart>;
