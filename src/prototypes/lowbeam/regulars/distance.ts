import {BufferAttribute,type SkinnedMesh} from 'three';

export type Sampling='across'|'along'|'both'|'cord'|'omit';
type Change={start:number;end:number;replacement:number[]};

// Every retained corner still points at the original skinned vertex. Keep
// the entire boundary of a sewn patch, including its intermediate samples,
// so two panels cannot pull apart when an elbow or knee flexes.
export class Distance {
 private edits:Change[]=[];

 reduce(grid:number[][],flip:boolean,mode:Sampling,start:number,end:number){
  const rows=grid.length-1,cols=grid[0].length-1;
  if(mode==='omit'){
   this.edits.push({start,end,replacement:[]});
   return;
  }
  const cord=mode==='cord';
  const du=cord||mode!=='along'&&rows>2?2:1;
  const dv=!cord&&mode!=='across'&&cols>2?2:1;
  if(du===1&&dv===1)return;
  const replacement:number[]=[];
  const triangle=(a:number,b:number,c:number)=>{
   if(flip)replacement.push(a,c,b);
   else replacement.push(a,b,c);
  };
  const ring:number[]=[];
  for(let j=0;j<rows;j+=dv){
   const y=Math.min(j+dv,rows);
   for(let i=0;i<cols;i+=du){
    const x=Math.min(i+du,cols);
    const a=grid[j][i],b=grid[j][x],c=grid[y][x],d=grid[y][i];
    const bottom=!cord&&j===0&&x-i>1,top=!cord&&y===rows&&x-i>1;
    const left=i===0&&y-j>1,right=x===cols&&y-j>1;
    if(!(bottom||top||left||right)){
     triangle(a,b,d);triangle(b,c,d);
     continue;
    }
    // Fan out from the opposite corner. A fan rooted on a split edge
    // would create a triangle with all three points on that edge.
    ring.length=0;
    ring.push(a);if(bottom)ring.push(grid[j][i+1]);
    ring.push(b);if(right)ring.push(grid[j+1][x]);
    ring.push(c);if(top)ring.push(grid[y][i+1]);
    ring.push(d);if(left)ring.push(grid[j+1][i]);
    const base=bottom?(right?d:c):top?(right?a:b):left?b:a;
    const k=ring.indexOf(base);
    for(let n=1;n<ring.length-1;n++)triangle(base,ring[(k+n)%ring.length],ring[(k+n+1)%ring.length]);
   }
  }
  if(replacement.length<end-start)this.edits.push({start,end,replacement});
 }

 install(mesh:SkinnedMesh,scale:number){
  const geo=mesh.geometry,source=geo.index!;
  if(!this.edits.length)return;
  // A close run and a distant run overlap on the common triangles.
  // Compute normals on the complete, close mesh before partitioning.
  const full=source.count;
  let near=0,extra=0;
  for(const edit of this.edits){near+=edit.end-edit.start;extra+=edit.replacement.length;}
  const data=new Uint16Array(full+extra);
  let a=0,b=near,c=full,last=0;
  for(const {start,end,replacement} of this.edits){
   data.set(source.array.subarray(start,end),a);a+=end-start;
   data.set(source.array.subarray(last,start),b);b+=start-last;
   data.set(replacement,c);c+=replacement.length;
   last=end;
  }
  data.set(source.array.subarray(last),b);
  geo.setIndex(new BufferAttribute(data,1));
  select(mesh,near,full,scale);
 }
}

function select(mesh:SkinnedMesh,near:number,full:number,scale:number){
 const geo=mesh.geometry;
 geo.setDrawRange(0,full);
 mesh.onBeforeRender=(_renderer,_scene,camera)=>{
  const p=camera.projectionMatrix.elements;
  if(p[15]!==0||camera.userData.fullCar===true)return;
  const m=mesh.matrixWorld.elements,eye=camera.matrixWorld.elements;
  const x=eye[12]-m[12],y=eye[13]-m[13]-.9*scale,z=eye[14]-m[14];
  const cut=6.4*p[5]*scale;
  if(x*x+y*y+z*z>cut*cut)geo.setDrawRange(near,geo.index!.count-near);
 };
 mesh.onAfterRender=()=>geo.setDrawRange(0,full);
}
