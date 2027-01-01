import {
  BufferGeometry, Color, Euler, Float32BufferAttribute, Matrix4, Mesh, Vector3,
  type Material, type Object3D,
} from 'three'

// Workshop dimensions in millimetres. Only the finished mesh and scene graph use metres.
export type Point = [number, number, number]
export type Pair = [number, number]
export type Finish = readonly [color: number, roughness: number, sheen: number, grain: number, gain?: number]
type Surface = (u: number, v: number) => Point
type Mapping = (u: number, v: number) => Pair
type Shade = (u: number, v: number) => number
type Layout = 'trim' | 'glass' | 'crystal' | 'ink' | 'pointer'
export const tau = 2 * Math.PI
export const lerp = (a: number, b: number, t: number) => a + t * (b - a)
export const signedPow = (n: number, exponent: number) => Math.sign(n) * Math.abs(n) ** exponent
export const mix = (a: Point, b: Point, k: number): Point =>
  [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)]
const unitUV: Mapping = (u, v) => [u, v]

// Four circular shoulders and four straight sides. Sharing this contour
// between a casting and its lens keeps square corners seated at oblique angles.
export function rectangle(u: number, w: number, h: number, r: number): Pair {
  const k = (u * 4) % 4, q = Math.floor(k), t = (k - q) * 2
  const a = (q + Math.min(1, t)) * tau / 4
  const x = q === 0 || q === 3 ? 1 : -1, y = q < 2 ? 1 : -1
  const straight = Math.max(0, t - 1)
  return [x * (w-r) * (q%2 ? 1 : 1-2*straight) + r*Math.cos(a),
    y * (h-r) * (q%2 ? 1-2*straight : 1) + r*Math.sin(a)]
}

/** Bake the stationary parts into one draw per shader. A moving part gets a separate batch. */
export class Parts {
  private positions: number[] = []
  private paint: number[] = []
  private response: number[] = []
  private uv: number[] = []
  private indices: number[] = []
  private optional: number[] = []
  private joins: number[] = []
  private placement = new Matrix4()
  private point = new Vector3()
  private color = new Color()

  get vertexCount() { return this.positions.length / 3 }
  get fixedCount() { return this.indices.length }

  // Keep a removable run at the end of this batch's index buffer. The
  // vertices stay in place, including the spans tracked by centreMirror.
  last(draw: () => void) {
    const start = this.indices.length
    draw()
    this.optional.push(...this.indices.splice(start))
  }

  at(position: Point, [pitch, yaw, roll]: Point, add: () => void) {
    const parent = this.placement
    this.placement = new Matrix4().makeRotationFromEuler(new Euler(pitch, yaw, roll, 'YXZ'))
      .setPosition(...position).premultiply(parent)
    add()
    this.placement = parent
  }

  skin(nx: number, ny: number, finish: Finish, point: Surface, uv = unitUV, shade?: Shade, closed = false) {
    const base = this.positions.length / 3
    const [tint, roughness, shine, grain, gain = 1] = finish
    const c = this.color.setHex(tint).multiplyScalar(gain)
    for (let j = 0; j <= ny; ++j) {
      const v = j / ny
      for (let i = 0; i <= nx; ++i) {
        const u = i / nx
        const p = this.point.set(...point(u, v)).applyMatrix4(this.placement)
        const ao = shade ? shade(u, v) : 1
        this.positions.push(p.x * .001, p.y * .001, p.z * .001)
        this.uv.push(...uv(u, v))
        this.paint.push(c.r * ao, c.g * ao, c.b * ao)
        this.response.push(roughness, shine * ao, grain)
        const k = base + j * (nx + 1) + i
        if (closed && i === nx) this.joins.push(k - nx, k)
        // Form triangles on each side of the horizontal edge. At the centre of
        // a cap the edge collapses, so only the perimeter contributes triangles.
        if (i === 0) continue
        const a = (k - 1) * 3, b = a + 3
        if (this.positions[a] === this.positions[b] && this.positions[a+1] === this.positions[b+1]
          && this.positions[a+2] === this.positions[b+2]) continue
        if (j > 0) this.indices.push(k - 1, k - nx - 1, k)
        if (j < ny) this.indices.push(k - 1, k, k + nx)
      }
    }
    return base
  }

  quad(f: Finish, a: Point, b: Point, c: Point, d: Point, uv?: Mapping) {
    return this.skin(1, 1, f, (u, v) => mix(mix(a, b, u), mix(d, c, u), v), uv)
  }

  // Radius and depth, from the outer wall to the inside of the bezel.
  turn(f: Finish, [x, y, z]: Point, profile: Pair[], n = 40, shade?: Shade) {
    const m = profile.length - 1
    this.skin(n, m, f, (u, v) => {
      const [r, d] = profile[Math.round(v * m)]
      return [x + r * Math.cos(u * tau), y + r * Math.sin(u * tau), z + d]
    }, unitUV, shade, true)
  }

  disc(f: Finish, [x, y, z]: Point, radius: number, uv = unitUV, n = 48) {
    this.skin(n, 1, f,
      (u, v) => [x + radius * v * Math.cos(u * tau), y + radius * v * Math.sin(u * tau), z],
      (u, v) => uv(.5 + .5 * v * Math.cos(u * tau), .5 + .5 * v * Math.sin(u * tau)))
  }

  // Rounded perimeter with a second, smaller radius rounding the lip towards the driver.
  block(f: Finish, [x, y, z]: Point, [w, h, d]: Point, radius = 1, bevel = 0) {
    const r = Math.min(radius, w * .49, h * .49)
    const b = Math.min(bevel, r * .95, d * .48)
    const n = r < 2 ? 1 : r < 6 ? 2 : 4
    const perimeter = (u: number, inset: number, depth: number): Point => {
      const id = Math.round(u * (n + 1) * 4) % ((n + 1) * 4)
      const quadrant = Math.floor(id / (n + 1))
      const a = (quadrant + id % (n + 1) / n) * tau * .25
      const dx = (quadrant === 0 || quadrant === 3) ? 1 : -1
      return [x + dx * (w / 2 - r) + Math.cos(a) * (r - inset),
        y + (quadrant < 2 ? 1 : -1) * (h / 2 - r) + Math.sin(a) * (r - inset), z + depth]
    }
    const count = (n + 1) * 4
    const front = d / 2
    const rings: Pair[] = [[0, -front], [0, front - b]]
    if (b) rings.push([b * .29, front - b * .29], [b, front])
    this.skin(count, rings.length - 1, f,
      (u, v) => perimeter(u, ...rings[Math.round(v * (rings.length - 1))]), unitUV, undefined, true)
    this.skin(count, 1, f, (u, v) => v ? perimeter(u, b, front) : [x, y, z + front])
  }

  rail(f: Finish, curve: (t: number) => Point, radius: number | ((t: number) => number), n: number, sides = 6) {
    const points = Array.from({ length: n + 1 }, (_, i) => new Vector3(...curve(i / n)))
    let up: Vector3
    const frames = points.map((_, i) => {
      const axis = points[Math.min(n, i + 1)].clone().sub(points[Math.max(0, i - 1)]).normalize()
      if (!up) up = Math.abs(axis.y) > .85 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0)
      const right = up.clone().cross(axis).normalize()
      up = axis.cross(right)
      return [right, up]
    })
    this.skin(sides, n, f, (u, v) => {
      const j = Math.round(v * n)
      const p = points[j], [a, b] = frames[j]
      const r = typeof radius === 'number' ? radius : radius(v)
      const s = Math.cos(u * tau) * r, t = Math.sin(u * tau) * r
      return [p.x + s * a.x + t * b.x, p.y + s * a.y + t * b.y, p.z + s * a.z + t * b.z]
    }, unitUV, undefined, true)
  }

  rod(f: Finish, a: Point, b: Point, r: number, r2 = r, sides = 6) {
    this.rail(f, t => mix(a, b, t), t => lerp(r, r2, t), 1, sides)
  }

  geometry(layout: Layout = 'trim') {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new Float32BufferAttribute(this.positions, 3))
    if (layout !== 'glass' && layout !== 'crystal') geometry.setAttribute('color', new Float32BufferAttribute(this.paint, 3))
    if (layout === 'ink' || layout === 'glass' || layout === 'crystal') geometry.setAttribute('uv', new Float32BufferAttribute(this.uv, 2))
    geometry.setIndex(this.optional.length ? this.indices.concat(this.optional) : this.indices)
    if (layout === 'trim') geometry.setAttribute('response', new Float32BufferAttribute(this.response, 3))
    if (layout === 'trim' || layout === 'crystal') {
      geometry.computeVertexNormals()
      const normals = geometry.getAttribute('normal')
      const a = new Vector3(), b = new Vector3()
      for (let i = 0; i < this.joins.length; i += 2) {
        const j = this.joins[i], k = this.joins[i + 1]
        a.fromBufferAttribute(normals, j).add(b.fromBufferAttribute(normals, k)).normalize()
        normals.setXYZ(j, a.x, a.y, a.z)
        normals.setXYZ(k, a.x, a.y, a.z)
      }
    }
    return geometry
  }

  mesh(parent: Object3D, material: Material, name: string, layout: Layout = 'trim') {
    const mesh = new Mesh(this.geometry(layout), material)
    mesh.name = name
    parent.add(mesh)
    return mesh
  }
}

