/**
 * Two things about shadows. The first half draws them: a near and a far shadow
 * map that follow the player. The second half makes them real: over a pit, the
 * shadow of a registered solid is a floor, drawn as a dark slab and walkable.
 */
import { BufferAttribute, BufferGeometry, DepthTexture, DoubleSide, DynamicDrawUsage, LessEqualCompare, LinearFilter, Matrix4, Mesh, NearestFilter, OrthographicCamera, Scene, ShaderMaterial, UnsignedByteType, UnsignedIntType, Vector3, WebGLRenderTarget, type Object3D, type WebGLRenderer } from 'three';
import { AIR, COMMON, LIGHT } from './glsl';
import { depthOf, U } from './materials';
import type { Hull, Pit } from './types';

export interface ShadowMaps {
  /** `cull` is called before each map is drawn, with the square it covers, to hide what cannot fall inside it. */
  render(renderer: WebGLRenderer, scene: Scene, terrain: Object3D, focus: Vector3, look: Vector3, cull?: (at: Vector3, right: Vector3, up: Vector3, half: number) => void): void;
  dispose(): void;
}

/** `lazy`: the far map is redrawn only every this many frames; it hardly changes. */
export function createShadowMaps(size: number, lazy = 2, far = 260): ShadowMaps {
  let frame = 0;
  const make = () => {
    const depthTexture = new DepthTexture(size, size, UnsignedIntType);
    depthTexture.compareFunction = LessEqualCompare;
    depthTexture.minFilter = depthTexture.magFilter = LinearFilter;
    const t = new WebGLRenderTarget(size, size, { depthTexture, type: UnsignedByteType, minFilter: NearestFilter, magFilter: NearestFilter, generateMipmaps: false });
    return t;
  };
  const maps = [
    { rt: make(), half: 26, cam: new OrthographicCamera(), m: U.uShMNear, tex: U.uShNear },
    { rt: make(), half: far, cam: new OrthographicCamera(), m: U.uShMFar, tex: U.uShFar },
  ];
  U.uShPx.value = 1 / size;
  const bias = new Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  const right = new Vector3(), up = new Vector3(), at = new Vector3(), dir = new Vector3(), Y = new Vector3(0, 1, 0);
  const holder = new Scene();
  const hidden: Object3D[] = [];
  const swapped: [Mesh, Mesh['material']][] = [];

  return {
    render(renderer, scene, terrain, focus, look, cull) {
      // A map has to have been drawn once before anything may read it, even at night.
      if (!frame)
        for (const m of maps) {
          renderer.setRenderTarget(m.rt);
          renderer.clear(true, true, false);
        }
      renderer.setRenderTarget(null);
      for (const m of maps) m.tex.value = m.rt.depthTexture;
      if (U.uSunOn.value < 0.01) return void frame++;
      dir.copy(U.uSun.value);
      dir.y = Math.max(dir.y, 0.025);
      dir.normalize();
      // Swap every caster to its depth twin; hide everything else.
      hidden.length = swapped.length = 0;
      scene.traverseVisible((o) => {
        const mesh = o as Mesh;
        if (!mesh.isMesh) return;
        // Only mat() materials have a depth twin.
        if (mesh.userData.noShadow || (mesh.material as ShaderMaterial).userData.vertex === undefined) hidden.push(mesh);
        else swapped.push([mesh, mesh.material]);
      });
      for (const o of hidden) o.visible = false;
      for (const [mesh, m] of swapped) mesh.material = depthOf(m as ShaderMaterial);
      const parent = terrain.parent;
      holder.add(terrain);
      const auto = renderer.autoClear;
      renderer.autoClear = false;
      const skipFar = frame++ % lazy !== 0;
      for (const m of maps) {
        const { cam, half } = m;
        if (skipFar && half === far) continue;
        // Look a little ahead of the player, and snap to texels so edges never crawl.
        at.copy(focus).addScaledVector(look, half * 0.45);
        right.crossVectors(Y, dir).normalize();
        up.crossVectors(dir, right);
        const texel = (half * 2) / size;
        const u = Math.round(at.dot(right) / texel) * texel, v = Math.round(at.dot(up) / texel) * texel;
        const w = at.dot(dir);
        at.set(0, 0, 0).addScaledVector(right, u).addScaledVector(up, v).addScaledVector(dir, w);
        cam.left = cam.bottom = -half;
        cam.right = cam.top = half;
        cam.near = 0;
        cam.far = 1600;
        cam.position.copy(at).addScaledVector(dir, 800);
        cam.matrixAutoUpdate = false;
        cam.matrix.makeBasis(right, up, dir).setPosition(cam.position);
        cam.matrixWorld.copy(cam.matrix);
        cam.matrixWorldNeedsUpdate = false;
        cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
        cam.updateProjectionMatrix();
        cull?.(at, right, up, half);
        m.m.value.copy(bias).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
        m.tex.value = null; // never sample the map being written
        renderer.setRenderTarget(m.rt);
        renderer.clear(true, true, false);
        cam.matrixWorldAutoUpdate = false;
        renderer.render(holder, cam);
        renderer.render(scene, cam);
        m.tex.value = m.rt.depthTexture;
      }
      renderer.setRenderTarget(null);
      renderer.autoClear = auto;
      parent?.add(terrain);
      for (const [mesh, m] of swapped) mesh.material = m;
      for (const o of hidden) o.visible = true;
    },
    dispose() {
      for (const m of maps) {
        m.rt.depthTexture?.dispose();
        m.rt.dispose();
      }
    },
  };
}

// ---------------------------------------------------------------- floors

type P2 = [number, number];
/** Andrew's monotone chain. */
function hull2(pts: P2[]): P2[] {
  pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o: P2, a: P2, b: P2) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo: P2[] = [], hi: P2[] = [];
  for (const p of pts) {
    while (lo.length > 1 && cross(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop();
    lo.push(p);
  }
  for (let i = pts.length - 1; i >= 0; i--) {
    const p = pts[i];
    while (hi.length > 1 && cross(hi[hi.length - 2], hi[hi.length - 1], p) <= 0) hi.pop();
    hi.push(p);
  }
  lo.pop();
  hi.pop();
  return lo.concat(hi);
}

/** Where a solid's shadow lands on the plane at height y, as a convex outline (counter-clockwise in x,z). */
export function castOn(h: Hull, sun: Vector3, y: number): P2[] {
  const sy = Math.max(sun.y, 0.02), out: P2[] = [];
  for (const p of h) {
    const k = Math.max(0, p.y - y) / sy;
    out.push([p.x - sun.x * k, p.z - sun.z * k]);
  }
  return hull2(out);
}
/** Signed distance inside a convex outline: positive inside. */
export function depthIn(poly: P2[], x: number, z: number): number {
  let d = Infinity;
  for (let i = 0; i < poly.length; i++) {
    const [ax, az] = poly[i], [bx, bz] = poly[(i + 1) % poly.length];
    const ex = bx - ax, ez = bz - az, l = Math.hypot(ex, ez) || 1;
    d = Math.min(d, (ex * (z - az) - ez * (x - ax)) / l);
  }
  return d;
}

export interface FloorSource {
  y: number;
  pits: Pit[];
  hulls: Hull[];
}

export interface ShadowFloors {
  mesh: Mesh;
  /** Recompute for the places near the player. */
  update(sources: FloorSource[], sun: Vector3, on: boolean): void;
  /** Height of the shadow floor here, or null. */
  at(x: number, z: number): number | null;
  dispose(): void;
}

const MAX = 6000;
export function createShadowFloors(): ShadowFloors {
  const g = new BufferGeometry();
  const pos = new BufferAttribute(new Float32Array(MAX * 3), 3);
  const nor = new BufferAttribute(new Float32Array(MAX * 3), 3);
  pos.setUsage(DynamicDrawUsage);
  nor.setUsage(DynamicDrawUsage);
  g.setAttribute('position', pos);
  g.setAttribute('normal', nor);
  const m = new ShaderMaterial({
    glslVersion: '300 es',
    uniforms: U,
    side: DoubleSide,
    vertexShader: `out vec3 vP,vB,vN;${COMMON}void main(){vP=position;vN=normal;vB=bend(vP);gl_Position=projectionMatrix*viewMatrix*vec4(vB,1.);}`,
    fragmentShader: `in vec3 vP,vB,vN;out vec4 outColor;${COMMON}${AIR}${LIGHT}
      void main(){float h=clamp(vP.x*.01,.02,23.98);
      vec3 c=pal(GA,h)*pal(AMB,h)*.5;
      c*=.9+.2*vnoise(vP.xz*1.7);
      if(vN.y<.5)c*=.45;
      /* flecks, as if the shadow were deep */
      vec2 q=vP.xz*2.2,i=floor(q);float s=h12(i);
      if(vN.y>.5)c+=pal(INK,h)*.0+vec3(.5,.55,.8)*step(.955,s)*smoothstep(.13,.02,length(fract(q)-.5))*(.5+.5*sin(uTime*1.3+s*90.))*.8;
      c=air(c,vP,vB);outColor=vec4(encode(c),1.);}`,
  });
  const mesh = new Mesh(g, m);
  mesh.frustumCulled = false;
  mesh.userData.noShadow = true;
  let polys: { poly: P2[]; y: number }[] = [];
  let n = 0;
  const put = (x: number, y: number, z: number, nx: number, ny: number, nz: number) => {
    if (n >= MAX) return;
    pos.setXYZ(n, x, y, z);
    nor.setXYZ(n++, nx, ny, nz);
  };
  return {
    mesh,
    update(sources, sun, on) {
      polys = [];
      n = 0;
      if (on)
        for (const s of sources)
          for (const h of s.hulls) {
            const poly = castOn(h, sun, s.y);
            if (poly.length < 3) continue;
            // Skip shadows that miss every pit.
            const near = s.pits.some((p) => {
              const r = p.shape === 'circle' ? p.r : Math.hypot(p.hw, p.hd);
              return depthIn(poly, p.x, p.z) > -r - 0.01;
            });
            if (!near) continue;
            polys.push({ poly, y: s.y });
            const y = s.y - 0.03, b = s.y - 0.38;
            for (let i = 1; i < poly.length - 1; i++) {
              put(poly[0][0], y, poly[0][1], 0, 1, 0);
              put(poly[i + 1][0], y, poly[i + 1][1], 0, 1, 0);
              put(poly[i][0], y, poly[i][1], 0, 1, 0);
            }
            for (let i = 0; i < poly.length; i++) {
              const [ax, az] = poly[i], [bx, bz] = poly[(i + 1) % poly.length];
              const l = Math.hypot(bx - ax, bz - az) || 1, nx = (bz - az) / l, nz = -(bx - ax) / l;
              put(ax, y, az, nx, 0, nz); put(bx, y, bz, nx, 0, nz); put(ax, b, az, nx, 0, nz);
              put(bx, y, bz, nx, 0, nz); put(bx, b, bz, nx, 0, nz); put(ax, b, az, nx, 0, nz);
            }
          }
      g.setDrawRange(0, n);
      mesh.visible = n > 0;
      if (n) {
        pos.clearUpdateRanges();
        nor.clearUpdateRanges();
        pos.addUpdateRange(0, n * 3);
        nor.addUpdateRange(0, n * 3);
        pos.needsUpdate = nor.needsUpdate = true;
      }
    },
    at(x, z) {
      let y: number | null = null;
      // A little kindness at the edges.
      for (const p of polys) if (depthIn(p.poly, x, z) > -0.35 && (y === null || p.y > y)) y = p.y;
      return y;
    },
    dispose() {
      g.dispose();
      m.dispose();
    },
  };
}
