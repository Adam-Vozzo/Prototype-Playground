import { coat, Panels, side, sides, type Point, type UV, type Finish } from './mesh';
import type { Shape } from './dimensions';
import { castWheels } from './cast-wheels';

// A rolled tyre bead, rounded sidewall and inset wheel dish. The atlas spins inside
// the lip, so tyre contact and the silhouette never flutter when a car idles.
export function runningGear(m: Panels, shape: Shape) {
  if(m.near)return castWheels(m,shape);
  const {kind, w, radius:r, axles} = shape;
  const truck = kind===5;
  const style=[0,1,3,2,3,3][kind];
  const steps=20;
  const tread=truck?.255:kind===4?.215:.195;
  for (const z of axles) for (const s of sides) {
    const tandem = truck && z>0;
    const outer = (tandem ? 1.164 : w)-.018;
    const inner = outer-tread;
    type Ring = [number, number, Finish, number];
    // [distance from centreline, radius, finish on following strip, outward normal angle]
    const profile: Ring[] = [
      [inner,.84,coat.tread,-1.57], [inner+.019,.984,coat.tread,-.40],
      [outer-.028,1,coat.rubber,.23], [outer-.005,.93,coat.rubber,1.16],
      [outer,.768,coat.tread,1.59], [outer-.012,.674,coat.rim,1.62],
      [outer-.008,.635,coat.iron,1.82], [outer-.032,.60,coat.face,1.57],
    ];
    function pt(x: number, scale:number, angle:number): Point {
      return [s*x,r+r*scale*Math.cos(angle),z+r*scale*Math.sin(angle)];
    }
    function normal(yaw:number, angle:number): Point {
      return [s*Math.sin(yaw),Math.cos(yaw)*Math.cos(angle),Math.cos(yaw)*Math.sin(angle)];
    }
    const coord = (a:number, rad:number):UV=>[style+.5+Math.sin(a)*rad,.5-Math.cos(a)*rad];
    for (let j=0;j<steps;j++) {
      const a=2*Math.PI*j/steps, b=2*Math.PI*(j+1)/steps;
      for (let i=1;i<profile.length;i++) {
        const [x0,r0,f,t0]=profile[i-1], [x1,r1,,t1]=profile[i];
        const n = [normal(t0,a),normal(t0,b),normal(t1,b),normal(t1,a)];
        m.patch(pt(x0,r0,a),pt(x0,r0,b),pt(x1,r1,b),pt(x1,r1,a),f,normal((t0+t1)/2,a),undefined,n);
      }
      const hub: Point = [s*(outer-.032),r,z];
      m.patch(pt(outer-.032,.60,a),pt(outer-.032,.60,b),hub,hub,coat.face,side(s),undefined,undefined,
        [coord(a,.48),coord(b,.48),coord(a,0)]);
      const core: Point=[s*inner,r,z];
      m.patch(pt(inner,.84,a),pt(inner,.84,b),core,core,coat.tread,side(-s));
      if (tandem) {
        const x=inner-.021, x2=x-tread;
        m.patch(pt(x,1,a),pt(x,1,b),pt(x2,1,b),pt(x2,1,a),coat.tread,normal(0,a));
        for (const face of [x,x2]) {
          const p:Point=[s*face,r,z];
          m.patch(pt(face,1,a),pt(face,1,b),p,p,coat.rubber,side(face===x?s:-s));
        }
      }
    }
    if (style===3) m.tube([s*(outer-.05),r,z],[s*(outer+.005),r,z],r*.155,coat.iron,8,coat.satin);
  }
}
