import { unit, type Panels, type Point, type UV, type Finish, type Rect } from './mesh';

// Near-only pressings. A panel, the bevels around its perimeter and the return
// behind it use one parameterisation. U runs across, V down, depth is in metres.
export type Die = (u:number, v:number, depth:number)=>Point;
export type Fold = [inset:number, depth:number, finish:Finish];
export const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;
export const clamp=(t:number)=>Math.max(0,Math.min(t,1));
export const ease=(t:number)=>clamp(t)**2*(3-2*clamp(t));
export const delta=(a:Point,b:Point):Point=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
export const dot=(a:Point,b:Point)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
export function cross(a:Point,b:Point):Point {
  return unit(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]);
}

export function normal(die:Die,u:number,v:number,out:Point,d=0) {
  const du=delta(die(u+.001,v,d),die(u-.001,v,d));
  const dv=delta(die(u,v+.001,d),die(u,v-.001,d));
  const n=cross(du,dv);
  return dot(n,out)<0 ? unit(-n[0],-n[1],-n[2]):n;
}

export function sheet(m:Panels,die:Die,out:Point,f:Finish,cols:number,rows:number,rect?:Rect) {
  let prev:Point[]=[],ns:Point[]=[];
  for(let j=0;j<=rows;j++){
    const v=j/rows;
    const row:Point[]=[],norms:Point[]=[];
    for(let i=0;i<=cols;i++){
      const u=i/cols;
      row.push(die(u,v,0));
      norms.push(normal(die,u,v,out));
      if(i&&j) {
        const [x,y,r,b]=rect??[0,0,1,1];
        m.patch(prev[i-1],prev[i],row[i],row[i-1],f,out,
          [lerp(x,r,(i-1)/cols),lerp(y,b,(j-1)/rows),lerp(x,r,u),lerp(y,b,v)],
          [ns[i-1],ns[i],norms[i],norms[i-1]]);
      }
    }
    prev=row; ns=norms;
  }
}

// Join matching loops. The local cross product also handles a nearly vertical
// wall (e.g. where the lip of a reflector turns back into the lamp housing).
function returnWall(m:Panels,a:Point[],b:Point[],f:Finish,flip:number) {
  const ns:Point[]=[];
  for(let i=0;i<a.length;i++){
    const j=(i+1)%a.length;
    const across=delta(a[j],a[(i+a.length-1)%a.length]);
    const toward=delta(b[i],a[i]);
    const n=cross(across,toward);
    ns.push([flip*n[0],flip*n[1],flip*n[2]]);
  }
  for(let i=0;i<a.length;i++){
    const j=(i+1)%a.length;
    const n=ns[i],q=ns[j];
    m.patch(a[i],a[j],b[j],b[i],f,[n[0]+q[0],n[1]+q[1],n[2]+q[2]],undefined,[n,q,q,n]);
  }
}

/** Rounded opening. Each fold describes an inset and the skin leading to
 * the next fold. The final surface has continuous normals and one set of UVs,
 * including across the curved corners of a lens. */
export function pressing(m:Panels,die:Die,out:Point,w:number,h:number,r:number,
                         folds:Fold[],cols=1,rows=1,steps=2,rect:Rect=[0,0,1,1]) {
  // A long, curved belt moulding can turn back across its centre line.
  // Determine handedness on the die once, then follow its winding all round.
  const du=delta(die(1,.5,0),die(0,.5,0)),dv=delta(die(.5,1,0),die(.5,0,0));
  const flip=dot(cross(du,dv),out)<0?-1:1;
  let last:Point[]|undefined;
  let prev:Finish=folds[0][2];
  for(let layer=0;layer<folds.length;layer++) {
    const [inset,depth,finish]=folds[layer];
    const face=layer===folds.length-1;
    const width=w-2*inset,height=h-2*inset;
    const radius=Math.max(.001,Math.min(r-inset,.49*Math.min(width,height)));
    const rx=radius/width,ry=radius/height;
    const point=(u:number,v:number):Point=>die((inset+width*u)/w,(inset+height*v)/h,depth);
    const boundary:Point[]=[];
    const lip:UV[]=[];
    for(let i=0;i<=steps;i++){
      const a=i*Math.PI/(2*steps);
      lip.push([rx*(1-Math.cos(a)),ry*(1-Math.sin(a))]);
    }
    for(let i=1;i<cols;i++)lip.push([lerp(rx,1-rx,i/cols),0]);
    for(let i=steps;i>=0;i--)lip.push([1-lip[i][0],lip[i][1]]);
    for(const [u,v] of lip)boundary.push(point(u,v));
    for(let j=1;j<rows;j++)boundary.push(point(1,lerp(ry,1-ry,j/rows)));
    for(let i=lip.length-1;i>=0;i--)boundary.push(point(lip[i][0],1-lip[i][1]));
    for(let j=rows-1;j>0;j--)boundary.push(point(0,lerp(ry,1-ry,j/rows)));
    if(last)returnWall(m,last,boundary,prev,flip);
    last=boundary;
    prev=finish;
    if(!face)continue;
    let prevRow:Point[]=[],prevN:Point[]=[],prevUV:UV[]=[];
    for(let j=0;j<=rows;j++){
      const pts:Point[]=[],ns:Point[]=[],uv:UV[]=[];
      for(let i=0;i<lip.length;i++){
        const [u,lo]=lip[i], v=lerp(lo,1-lo,j/rows);
        pts.push(point(u,v));
        ns.push(normal(die,(inset+width*u)/w,(inset+height*v)/h,out,depth));
        uv.push([lerp(rect[0],rect[2],u),lerp(rect[1],rect[3],v)]);
        // At a wraparound lamp the last cell faces almost ninety degrees
        // away from the first. Use its local normal to orient the triangles.
        if(i&&j)m.patch(prevRow[i-1],prevRow[i],pts[i],pts[i-1],finish,ns[i],undefined,
          [prevN[i-1],prevN[i],ns[i],ns[i-1]],[prevUV[i-1],prevUV[i],uv[i],uv[i-1]]);
      }
      prevRow=pts; prevN=ns; prevUV=uv;
    }
  }
}
