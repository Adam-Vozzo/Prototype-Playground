import * as THREE from 'three';

// Small, indexed body panels. Vertices are split at material boundaries and creases.
export type Point = [number, number, number];
export type UV = [number, number];
export type Rect = [number, number, number, number];
export const up: Point = [0, 1, 0];
export const down: Point = [0, -1, 0];
export const sides = [-1, 1] as const;
export const side = (s: number): Point => [s, 0, 0];
export const end = (s: number): Point => [0, 0, s];

export function mix(a: Point, b: Point, t: number): Point {
  return [a[0] + (b[0]-a[0])*t, a[1] + (b[1]-a[1])*t, a[2] + (b[2]-a[2])*t];
}

export function unit(x: number, y: number, z: number): Point {
  const n = Math.hypot(x, y, z) || 1;
  return [x/n, y/n, z/n];
}

export const surface = {
  enamel: 0, plain: 1, glass: 2, metal: 3, print: 4, wheel: 5,
  tail: 6, stop: 7, beam: 8, amber: 9, marker: 10, lantern: 11, plate: 12,
  corrugated: 13, checker: 14, lampPrint: 15, turn: 16, cluster: 17,
  alloy: 18, // Rotating metal. The wheel hub's local (y,z) is carried in UV.
} as const;

// Tint, surface code and gloss. Glass reuses the three tint channels for
// the position of the driver's headrest, shared across all its windows.
export type Finish = readonly [number, number, number, Point?];
export const coat = {
  body: [0xffffff, surface.enamel, .85],
  recess: [0xbec0c1, surface.enamel, .42],
  lip: [0xe4e7ec, surface.enamel, .68],
  void: [0x0e1014, surface.plain, .013],
  seal: [0x191c21, surface.plain, .07],
  rubber: [0x222427, surface.plain, .04],
  tread: [0x141619, surface.plain, .023],
  plastic: [0x35373a, surface.plain, .13],
  cladding: [0x505355, surface.plain, .25],
  windows: [0x1c2933, surface.glass, 1.08],
  mirror: [0x3e505c, surface.glass, 1.55],
  bright: [0xb8bec0, surface.metal, 1.5],
  satin: [0xa4a9a8, surface.metal, .68],
  iron: [0x606871, surface.metal, .28],
  gunmetal: [0x434950, surface.metal, .37],
  rim: [0xbfc1bd, surface.metal, .92],
  face: [0xffffff, surface.wheel, .57],
  tail: [0xff0d06, surface.tail, .42],
  stop: [0xfe1308, surface.stop, .40],
  head: [0xfff4df, surface.beam, .34],
  amber: [0xff8b20, surface.amber, .34],
  turn: [0xff8b20, surface.turn, .34],
  marker: [0xff1809, surface.marker, .36],
  cluster: [0x941e13, surface.cluster, .42],
  reflector: [0x941e13, surface.plain, .42],
  clear: [0xc4beb0, surface.metal, .55],
  plate: [0xffffff, surface.plate, .17],
  sign: [0xfff1c3, surface.lantern, .28],
  letters: [0xffffff, surface.lampPrint, .28],
  ivory: [0xe4e0d6, surface.plain, .46],
  vinyl: [0xffffff, surface.print, .16],
  rib: [0xccccca, surface.corrugated, .36],
  check: [0xffffff, surface.checker, .85],
  gold: [0xe9942b, surface.plain, .32],
  blue: [0x183c54, surface.plain, .36],
  turquoise: [0x16888f, surface.plain, .29],
} as const satisfies Record<string, Finish>;

const tintCache = new Map<number, THREE.Color>();
const full: Rect = [0, 0, 1, 1];
const triangle = new THREE.Triangle();
const faceNormal = new THREE.Vector3();
const stride = 13;

// Join identical corners across neighbouring quads. Compare the packed values
// exactly so a coincident door seam or a change of normal never gets smoothed.
function weld(vertices:Float32Array,indices:number[]) {
  const count=vertices.length/stride;
  const bits=new Uint32Array(vertices.buffer);
  const table=new Uint32Array(2**Math.ceil(Math.log2(count*2)));
  const map=new Uint32Array(count);
  const mask=table.length-1;
  let unique=0;
  for(let i=0;i<count;i++) {
    const p=i*stride;
    let h=0;
    for(let j=0;j<stride;j++) h=Math.imul(h^bits[p+j],31);
    let slot=(h^(h>>>16))&mask;
    while(table[slot]) {
      const other=(table[slot]-1)*stride;
      let j=0;
      while(j<stride && bits[other+j]===bits[p+j]) j++;
      if(j===stride) break;
      slot=(slot+1)&mask;
    }
    if(!table[slot]){
      vertices.copyWithin(unique*stride,p,p+stride);
      table[slot]=++unique;
    }
    map[i]=table[slot]-1;
  }
  for(let i=0;i<indices.length;i++) indices[i]=map[indices[i]];
  return vertices.slice(0,unique*stride);
}

export class Panels {
  readonly near:boolean;
  private vertices: Float32Array;
  private used=0;
  private indices: number[] = [];

  constructor(near = false) {
    // Write directly into the eventual float layout. A close shell has about
    // 60k corners before welding, so growing a JS array per model is expensive.
    this.near=near;
    this.vertices=new Float32Array((near?65536:12288)*stride);
  }

  // Corners run around the surface. 'out' picks winding, including for mirrored panels.
  patch(a: Point, b: Point, c: Point, d: Point, f: Finish, out: Point,
        rect: Rect = full, normals?: Point[], uv?: UV[]) {
    triangle.a.fromArray(a);
    triangle.b.fromArray(b);
    triangle.c.fromArray(c);
    const abc=triangle.getArea()>1e-9;
    if (abc) triangle.getNormal(faceNormal);
    let acd=false;
    if (c!==d) {
      triangle.b.fromArray(c);
      triangle.c.fromArray(d);
      acd=triangle.getArea()>1e-9;
      if (!abc && acd) triangle.getNormal(faceNormal);
    }
    // The arch can clip a whole band or one corner of a band.
    if (!abc && !acd) return;
    const flip = faceNormal.x*out[0] + faceNormal.y*out[1] + faceNormal.z*out[2] < 0;
    if (flip) faceNormal.negate();
    let tint = tintCache.get(f[0]);
    if (!tint) {
      tint = new THREE.Color(f[0]);
      tintCache.set(f[0], tint);
    }
    const first = this.used / stride;
    if(this.used+4*stride>this.vertices.length){
      const expanded=new Float32Array(this.vertices.length*2);
      expanded.set(this.vertices);
      this.vertices=expanded;
    }
    const buffer=this.vertices;
    const mapped = f[1]>=surface.glass && f[1]!==surface.metal && f[1]!==surface.corrugated &&
      f[1]!==surface.checker && f[1]!==surface.lantern;
    const tintR=f[3]?.[0]??tint.r, tintG=f[3]?.[1]??tint.g, tintB=f[3]?.[2]??tint.b;
    const points = [a, b, c, d];
    for (let i = 0; i < 4; i++) {
      if((i===1&&!abc)||(i===3&&!acd)) continue;
      const p = points[i];
      const n = normals?.[i];
      const j=this.used;
      buffer[j]=p[0];buffer[j+1]=p[1];buffer[j+2]=p[2];
      buffer[j+3]=n?.[0]??faceNormal.x;buffer[j+4]=n?.[1]??faceNormal.y;buffer[j+5]=n?.[2]??faceNormal.z;
      buffer[j+6]=tintR;buffer[j+7]=tintG;buffer[j+8]=tintB;
      buffer[j+9]=f[1];buffer[j+10]=f[2];
      buffer[j+11]=mapped?uv?.[i][0]??(i===1||i===2?rect[2]:rect[0]):0;
      buffer[j+12]=mapped?uv?.[i][1]??(i<2?rect[1]:rect[3]):0;
      this.used+=stride;
    }
    if (flip) {
      this.indices.push(first,first+2,first+1);
      if (abc&&acd) this.indices.push(first,first+3,first+2);
    } else {
      this.indices.push(first,first+1,first+2);
      if (abc&&acd) this.indices.push(first,first+2,first+3);
    }
  }

  box(x: number, y: number, z: number, w: number, h: number, l: number, f: Finish) {
    const x0 = x-w/2, x1 = x+w/2, y0 = y-h/2, y1 = y+h/2, z0 = z-l/2, z1 = z+l/2;
    for (const s of sides) {
      const px = x+s*w/2, py = y+s*h/2, pz = z+s*l/2;
      this.patch([px,y1,z0],[px,y1,z1],[px,y0,z1],[px,y0,z0],f,side(s));
      this.patch([x0,py,z0],[x1,py,z0],[x1,py,z1],[x0,py,z1],f,[0,s,0]);
      this.patch([x0,y1,pz],[x1,y1,pz],[x1,y0,pz],[x0,y0,pz],f,end(s));
    }
  }

  // Shaped bar, roof rail, hinge, exhaust, etc. The first two points are its axis.
  tube(a: Point, b: Point, r: number, f: Finish, count=6, cap?: Finish) {
    const axis = unit(b[0]-a[0], b[1]-a[1], b[2]-a[2]);
    const u: Point = Math.abs(axis[1])>.999 ? [1,0,0] : unit(-axis[2],0,axis[0]);
    const v: Point = [axis[1]*u[2],axis[2]*u[0]-axis[0]*u[2],-axis[1]*u[0]];
    function circle(p: Point, i: number): Point {
      const angle = i*2*Math.PI/count;
      const x = Math.cos(angle)*r, y = Math.sin(angle)*r;
      return [p[0]+x*u[0]+y*v[0],p[1]+x*u[1]+y*v[1],p[2]+x*u[2]+y*v[2]];
    }
    let p = circle(a,0), q = circle(b,0);
    for (let i=1;i<=count;i++) {
      const t = circle(a,i), w = circle(b,i);
      this.patch(p,q,w,t,f,[p[0]-a[0],p[1]-a[1],p[2]-a[2]]);
      if (cap) {
        this.patch(q,w,b,b,cap,axis);
        this.patch(p,t,a,a,cap,[-axis[0],-axis[1],-axis[2]]);
      }
      p=t; q=w;
    }
  }

  // A horizontal section with chamfered corners. Used for bumpers, mirrors and trim.
  section(x: number, y: number, z: number, width: number, length: number, bevel: number): Point[] {
    const a = width/2, b = length/2;
    return [[x-a+bevel,y,z-b],[x+a-bevel,y,z-b],[x+a,y,z-b+bevel],[x+a,y,z+b-bevel],
      [x+a-bevel,y,z+b],[x-a+bevel,y,z+b],[x-a,y,z+b-bevel],[x-a,y,z-b+bevel]];
  }

  connect(lower: Point[], upper: Point[], f: Finish) {
    for (let i=0;i<lower.length;i++) {
      const j=(i+1)%lower.length;
      this.patch(lower[i],lower[j],upper[j],upper[i],f,
        [lower[j][2]-lower[i][2],0,lower[i][0]-lower[j][0]]);
    }
  }

  cap(ring: Point[], f: Finish, out=up) {
    for (let i=1;i<ring.length-1;i++) this.patch(ring[0],ring[i],ring[i+1],ring[i+1],f,out);
  }

  build() {
    const g = new THREE.BufferGeometry();
    const data = new THREE.InterleavedBuffer(weld(this.vertices.subarray(0,this.used),this.indices),stride);
    g.setAttribute('position', new THREE.InterleavedBufferAttribute(data,3,0));
    g.setAttribute('normal', new THREE.InterleavedBufferAttribute(data,3,3));
    g.setAttribute('finish', new THREE.InterleavedBufferAttribute(data,4,6));
    g.setAttribute('sheen', new THREE.InterleavedBufferAttribute(data,1,10));
    g.setAttribute('uv', new THREE.InterleavedBufferAttribute(data,2,11));
    g.setIndex(this.indices);
    g.computeBoundingBox();
    return g;
  }
}
