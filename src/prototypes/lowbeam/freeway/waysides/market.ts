import { Yard, type District, sides, amber, timber, steel, canvas, paint, lit,
  oak, ash, iron, nickel, milk, opal, black } from './joinery.ts';
import { sign, story } from './lettering.ts';
import { lantern } from './ramen.ts';
import { punnet } from './produce.ts';
import { card, tag, weight } from './wrappers.ts';
import { curtain, peel, pressed, spun, post } from './fitout.ts';

function scale(f:Yard){
  // Platform scale perched on the stepped bed in the middle of the pass.
  const y=.822;
  if(!f.fine){
    f.slab(0,y+.023,.701,.436,.046,.342,.027,iron,steel);
    pressed(f,0,y+.077,.894,.427,.092,.282,0xb8b5a0,paint);
    f.pin(0,.73,y+.117,y+.161,.088,nickel);
    f.slab(0,y+.167,.705,.421,.021,.308,.031,nickel,steel);
  }
  if(f.fine)f.panel(-.062,y+.079,.895,.189,.071,0,weight,.74);
  if(f.fine)for(let j=0;j<3;j++)f.block(.076+j*.043,y+.069,.9,.032,.024,.012,j?iron:0xb2361e,paint);
  // A folded paper carrier with two bent cord handles, open at the top.
  const base=y+.177;
  for(const k of sides){
    if(!f.fine){
      f.block(.136*k,base+.126,.712,.006,.252,.173,0xaf7445,canvas);
      f.block(0,base+.125,.712+.085*k,.276,.25,.005,0xce9059,canvas);
      continue;
    }
    f.pipe([[-.064,base+.23,.712+k*.08],[-.071,base+.308,.712+k*.072],[0,base+.335,.712+k*.069],
      [.073,base+.316,.712+k*.074],[.067,base+.23,.712+k*.08]],.004,ash,timber,10,4);
  }
  if(!f.fine)return;
  f.block(0,base+.151,.712,.265,.025,.166,0x975120,canvas);
  for(let i=0;i<3;i++)spun(f,(i-1)*.086,base+.197,.711,
    [[-.039,.022],[.001,.048],[.037,.033],[.044,0]],i===1?0xe1650a:0xee7e16,peel,9);
  f.panel(0,base+.129,.801,.183,.159,.002,card(2));
}

export function market(f:Yard,d:District){
  if(!f.fine){
    // Four trestles, stepped beds and a loading shelf below the fruit.
    for(let j=-1.5;j<=1.5;j++){
      const x=j*1.55;
      for(const z of [-.49,.714])f.block(x,.402,z,.107,.803,.106,oak,post);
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
        f.block(k*2.594,h/2,z,.109,h,.109,oak,post);
        f.slab(k*2.594,.077,z,.226,.154,.224,.026,iron,steel);
      }
      f.block(0,k<0?2.788:2.471,k*1.076-.134,5.53,.144,.128,oak,timber);
      for(const z of [-1.329,-.912])f.block(k*2.469,.802,z,.084,1.604,.082,oak,timber);
    }
    // Striped sailcloth wraps a broad rising canopy. Scallops hang free.
    for(let i=-6;i<=6;i++){
      const x=i*.45,c=i%2?d.color:milk;
      f.pitch(x,2.69,-.024,.156,()=>f.block(0,0,0,.45,.049,3.083,c,canvas));
      for(let j=0;j<10;j++){
        const a=-Math.PI/2+j*Math.PI/10,b=a+Math.PI/10;
        const left=x+.225*Math.sin(a),right=x+.225*Math.sin(b);
        const edge=(t:number):[number,number,number]=>[x+.225*Math.sin(t),2.304-.195*Math.cos(t),1.507+.019*Math.sin(3*t+i)];
        f.quad([left,2.45,1.496],[right,2.45,1.496],edge(b),edge(a),c,canvas);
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
      if(j===2&&(i===-1||i===0||i===2))continue;
      f.slab(x,y+.169,z,.619,.338,.398,.027,(i+j)%3===0?0x34634b:0xa96c3b,paint);
    }
    f.backToBack(-3.34,1.448,-.441,-.184,1.131,.967,.132,story(d),.862,d.color);
    f.block(-3.34,.519,-.44,.181,1.038,.179,oak,timber);
    f.slab(-3.34,.042,-.44,.584,.084,.476,.04,iron,steel);
  }else{
    for(let i=-3;i<=3;i++){
      for(let j=0;j<3;j++){
        const x=i*.687,z=-1.13,y=.572+j*.503;
        if(j===2&&(i===-1||i===0||i===2))continue;
        for(const k of sides){
          f.block(x,y+.226,z+.202*k,.198,.056,.015,black,paint);
          f.set(x,y,z+.203*k,k<0?Math.PI:0,()=>{
            f.panel(-.171,.149,.007,.172,.149,.005,card(2));
            f.block(.174,.165,.004,.041,.308,.013,(i+j)%2?0xaa9c76:0x8a5830,canvas);
            f.block(.068,.109,.004,.127,.081,.009,0xd4bc94,paint);
            for(let n=0;n<3;n++)f.block(.067,.085+.022*n,.009,.102,.006,.003,iron,paint);
          });
          f.block(x,y+.312,z+.211*k,.647,.038,.035,ash,timber);
        }
      }
    }
    for(let i=0;i<4;i++){
      const x=-.943+i*.223;
      f.block(x,1.659,-1.116,.195,.16,.296,0xa67046,canvas);
      f.panel(x,1.652,-.965,.107,.09,.006,card(2));
    }
    for(const k of sides){
      f.block(k*1.842,2.349,.36,.05,.067,1.101,iron,steel);
      f.pipe([[k*1.842,2.323,.451],[k*1.842,2.266,.451]],.011,nickel);
      curtain(f,k*1.842,2.282,.451,.339,.46,tag(3),k*.36);
      f.pipe([[k*2.594,1.988,.94],[k*2.16,2.455,.94]],.036,ash,timber);
      f.pitch(2.578*k,2.599,-.005,.156,()=>f.block(0,0,0,.065,.098,3.02,oak,timber));
    }
  }
  scale(f);
  for(let i=-3;i<=3;i++)for(let j=0;j<3;j++){
    if(i===0&&j===0)continue;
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
