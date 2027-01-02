import { type Yard, nickel, steel } from '../freeway/waysides/joinery.ts';

// The paving and the underside of a shoe already close these pieces. Use
// the kit's indexed ring for exposed faces, especially the small hardware.
export function stud(f:Yard,x:number,y:number,z:number,r:number,h:number,c=nickel,finish=steel,n=6){
  f.pitch(x,y,z,-Math.PI/2,()=>{
    if(h>0)f.ring(0,0,0,r,h,r,c,finish,1,n);
    f.ring(0,0,h,r,h,0,c,finish,1,n);
  });
}

export function flat(f:Yard,x:number,y:number,z:number,w:number,d:number,c:number,finish:number){
  const u=x-w/2,v=x+w/2,a=z-d/2,b=z+d/2;
  f.quad([u,y,a],[v,y,a],[v,y,b],[u,y,b],c,finish);
}

// Wear stays on the working face, with a feathered end in the direction
// of travel. Each repeat has its own deterministic grain.
export function score(f:Yard,x:number,y:number,z:number,w:number,d:number,c:number,finish:number){
  f.quad([x,y,z],[x+w*.81,y,z+d*.22],[x+w,y,z+d*.53],[x+w*.24,y,z+d],c,finish);
}
