import { type Yard, type Point, steel, paint, stone, rubber, iron, nickel, black, sides } from '../freeway/waysides/joinery.ts';

// Galvanised edges, blue-green bridge enamel and the darker inside faces
// of the same steel sections. Yard keeps them in the existing PA batch.
export const frame=0x618688,web=0x37626b,recess=0x203e47,zinc=0x9baeb0,seal=0x283337;
export const pierX=1.78,bearing=6.085;

type Caps='start'|'finish'|'both'|'none';
// Join vertical cuts through a channel. Adjacent pieces can share an
// edge without duplicate end plates or faces hidden under a cap.
export function section(f:Yard,l:Point[],r:Point[],color:number,finish:number,caps:Caps,faces=[0,1,2,3]){
  for(const i of faces)f.quad(l[i],l[(i+1)%4],r[(i+1)%4],r[i],color,finish);
  if(caps==='both'||caps==='start')f.quad(l[0],l[1],l[2],l[3],color,finish);
  if(caps==='both'||caps==='finish')f.quad(r[0],r[1],r[2],r[3],color,finish);
}

export function rake(f:Yard,x:number,y:number,X:number,Y:number,z:number,h:number,d:number,
  color:number,finish=paint,caps:Caps='none'){
  const a=z-d/2,b=z+d/2;
  const edge=(x:number,y:number):Point[]=>[[x,y,a],[x,y,b],[x,y+h,b],[x,y+h,a]];
  section(f,edge(x,y),edge(X,Y),color,finish,caps);
}

// The hex head shares a ring of vertices with the bevel. No buried cap.
export function stud(f:Yard,x:number,y:number,z:number,k:number,r=.022,color=zinc){
  f.ring(x,y,z,r,z+k*r*.62,r*.88,color,steel,1,6);
  f.ring(x,y,z+k*r*.62,r*.88,z+k*r*.62,0,color,steel,1,6);
}

export function plinth(f:Yard,x:number,z:number,ground:number,w:number,d:number,top:number){
  f.slab(x,(ground+top)/2-.008,z,w,top-ground+.016,d,.058,0x939792,stone);
  f.block(x,top+.027,z,w-.109,.062,d-.109,recess,steel);
  if(!f.fine)return;
  // Bedding joint, chamfered concrete cap and four anchor nuts with washers.
  f.slab(x,ground+.024,z,w+.045,.057,d+.045,.072,0x535d5d,stone);
  f.slab(x,top-.041,z,w+.009,.056,d+.009,.061,0xa6aaa2,stone);
  f.block(x,top+.005,z,w-.055,.02,d-.055,seal,rubber);
  for(const i of sides)for(const j of sides){
    const X=x+i*(w/2-.115),Z=z+j*(d/2-.115);
    f.pipe([[X,top+.057,Z],[X,top+.073,Z]],.045,iron,steel,1,8);
    f.pipe([[X,top+.072,Z],[X,top+.119,Z]],.031,zinc,steel,1,6);
  }
}

// The end and intermediate piers use the same elastomeric bearings. The
// flange underside is the datum shared by the curved apron and rigid span.
export function seat(f:Yard,x:number,z:number){
  f.block(x,bearing-.086,z,.61,.176,.56,black,rubber);
  if(f.fine)for(const h of [.019,.151])
    f.block(x,bearing-h,z,.705,.039,.615,zinc,steel);
}

// One 300 mm attention strip. The domes are shallow enough to read by
// specular response at grazing angles. Neither the route nor the grade moves.
export function warning(f:Yard,x:number,y:number,z:number){
  const color=0xd09331;
  if(!f.fine){
    f.block(x,y+.004,z,.295,.011,1.8,color,stone);
    return;
  }
  for(let j=0;j<6;j++){
    const Z=z+(j-2.5)*.3;
    f.block(x,y+.004,Z,.296,.012,.296,j===1?0xc79742:color,stone);
    f.pitch(x,y+.01,Z,-Math.PI/2,()=>{
      for(let u=-2;u<=2;u++)for(let v=-2;v<=2;v++)
        f.ring(.055*u,.055*v,0,.013,.005,0,0xe2aa51,stone,1,8);
    });
  }
}

// Slotted trench inlet, with a recessed dark bed between the bright webs.
export function drain(f:Yard,x:number,y:number,z:number,size:number){
  f.block(x,y+.004,z,.193,.012,size,black,rubber);
  if(!f.fine)return;
  for(const k of sides)f.block(x+.09*k,y+.012,z,.014,.012,size-.004,nickel,steel);
  const count=Math.ceil(size/.048),pitch=size/count;
  for(let i=0;i<count;i++)f.block(x,y+.011,z-size/2+(i+.5)*pitch,.171,.011,pitch*.49,zinc,steel);
}
