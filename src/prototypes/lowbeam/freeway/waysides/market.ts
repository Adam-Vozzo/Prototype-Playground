import { Yard, type District, sides, amber, timber, steel, canvas, paint, lit,
  oak, ash, iron, nickel, milk, opal, black } from './joinery.ts';
import { sign, story, notice } from './lettering.ts';
import { lantern } from './ramen.ts';

const crop=[
  [0xfc6936,0xea5123,0xfe7734],
  [0xf1bc2e,0xffcd33,0xffb539],
  [0x93c062,0x8aba53,0xa9cd71],
];
function punnet(f:Yard,x:number,y:number,z:number,variety:number,price:boolean){
  const shell=[0x668f38,0xeead42,0xf5e9cf][variety];
  if(!f.fine){
    f.block(x,y+.025,z,.681,.05,.468,oak,timber);
    for(const k of sides){
      f.block(x+.327*k,y+.101,z,.028,.115,.466,ash,timber);
      f.block(x,y+.091,z+.223*k,.631,.084,.024,shell,paint);
    }
    // Tinted packing paper keeps the three rows legible after the
    // individual fruit become smaller than a pixel.
    f.block(x,y+.076,z,.622,.052,.415,crop[variety][1],canvas);
  }else{
    const radius=variety===2?.096:.077;
    const n=variety===2?3:4;
    for(let i=0;i<2;i++)for(let j=0;j<n;j++){
      const px=x+(j-(n-1)*.5)*(.60/n),pz=z+(i-.5)*.198;
      const a=radius*(1+.043*Math.sin(73*x+13*j+5*i));
      const color=crop[variety][(j+i+Math.round(Math.abs(x)*3))%3];
      f.turn(px,y+.051,pz,[[.042,a*.924],[a,a],[1.64*a,a*.86],[1.95*a,a*.38],[1.89*a,0]],color,paint,7);
    }
    if(price){
      f.block(x+.132,y+.23,z+.198,.024,.247,.023,iron,steel);
      f.panel(x+.132,y+.346,z+.224,.246,.134,.018,notice(variety),.91,iron);
    }
    for(const k of sides)f.block(x+.248*k,y+.154,z+.224,.049,.115,.026,ash,timber);
  }
}

export function market(f:Yard,d:District){
  if(!f.fine){
    // Four trestles, stepped beds and a loading shelf below the fruit.
    for(let j=-1.5;j<=1.5;j++){
      const x=j*1.55;
      for(const z of [-.49,.714])f.block(x,.402,z,.107,.803,.106,oak,timber);
      f.block(x,.744,.108,.094,.086,1.52,ash,timber);
    }
    for(let i=0;i<3;i++){
      f.block(0,.791+i*.178,.711-i*.51,4.904,.062,.505,ash,timber);
      if(i>0)f.block(0,.69+i*.178,.94-i*.51,4.853,.157,.055,oak,timber);
    }
    for(const k of sides){
      f.block(0,.206,k*.461+.156,4.914,.089,.05,ash,timber);
      for(const z of [-1.21,.94]){
        const h=z<0?2.84:2.514;
        f.block(k*2.594,h/2,z,.109,h,.109,oak,timber);
        f.slab(k*2.594,.077,z,.226,.154,.224,.026,iron,steel);
      }
      f.block(0,k<0?2.788:2.471,k*1.076-.134,5.53,.144,.128,oak,timber);
      for(const z of [-1.329,-.912])f.block(k*2.469,.802,z,.084,1.604,.082,oak,timber);
    }
    // Striped sailcloth wraps a broad rising canopy. Scallops hang free.
    for(let i=-6;i<=6;i++){
      const x=i*.45,c=i%2?d.color:milk;
      f.pitch(x,2.69,-.024,.156,()=>f.block(0,0,0,.45,.049,3.083,c,canvas));
      for(let j=-3;j<=3;j++){
        const u=j*.063;
        const h=.152+Math.sqrt(Math.max(.001,.224*.224-u*u));
        f.block(x+u,2.451-.5*h,1.495,.064,h,.041,c,canvas);
      }
    }
    f.panel(0,2.821,1.56,3.27,.534,.088,sign(d),1.23,d.color);
    for(const k of sides)f.block(k*1.228,2.612,1.461,.056,.366,.083,iron,steel);
    f.block(0,2.299,.886,4.93,.061,.072,opal,lit+1);
    f.block(0,2.359,.886,5.239,.076,.161,nickel,steel);
    // Sorting shelves and returnable cases read from the opposite side.
    for(let j=0;j<3;j++)f.block(0,.534+.503*j,-1.118,5.027,.078,.451,oak,timber);
    for(let i=-3;i<=3;i++)for(let j=0;j<3;j++){
      const x=i*.687,z=-1.13,y=.572+j*.503;
      f.slab(x,y+.169,z,.619,.338,.398,.027,i%2?0x438c63:0xb17c42,paint);
    }
    f.backToBack(-3.34,1.448,-.441,-.184,1.131,.967,.132,story(d),.862,d.color);
    f.block(-3.34,.519,-.44,.181,1.038,.179,oak,timber);
    f.slab(-3.34,.042,-.44,.584,.084,.476,.04,iron,steel);
  }else{
    for(let i=-3;i<=3;i++){
      for(let j=0;j<3;j++){
        const x=i*.687,z=-1.13,y=.572+j*.503;
        for(const k of sides){
          f.block(x,y+.226,z+.202*k,.198,.056,.015,black,paint);
          f.block(x,y+.312,z+.211*k,.647,.038,.035,ash,timber);
        }
      }
    }
    for(const k of sides){
      f.pipe([[k*2.594,1.988,.94],[k*2.16,2.455,.94]],.036,ash,timber);
      f.pitch(2.578*k,2.599,-.005,.156,()=>f.block(0,0,0,.065,.098,3.02,oak,timber));
    }
  }
  for(let i=-3;i<=3;i++)for(let j=0;j<3;j++){
    punnet(f,i*.692,.822+j*.178,.709-.51*j,(i+j+3)%3,j===2&&i%2===0);
  }
  for(const k of sides)lantern(f,k*2.355,2.363,.984,amber,.217);
  // A loaded pallet jack waiting for the next delivery.
  f.set(4.561,0,-.267,.32,()=>{
    if(!f.fine){
      for(const k of sides){
        for(const z of [-.246,.362]){
          f.disc(k*.498,.119,z,.119,.1,black);
          f.disc(k*.498,.119,z+.008,.057,.025,iron);
        }
        f.block(k*.507,.186,.026,.116,.112,.809,amber,paint);
      }
      for(const x of [-.47,0,.47])f.block(x,.274,0,.455,.085,.942,oak,timber);
      f.pipe([[.523,.228,0],[.86,.838,0],[.992,.98,0]],.038,amber,paint);
      f.pipe([[.922,.918,-.189],[.922,.918,.189]],.036,black);
    }
    for(const k of sides)for(const j of sides)punnet(f,k*.348,.316,j*.23,k>0?2:1,false);
  });
}
