import { Yard, type District, sides, timber, steel, glass, paint, canvas, lit, paper,
  oak, ash, walnut, iron, bronze, nickel, milk, opal, black, vermilion } from './joinery.ts';
import { sign } from './lettering.ts';
import { lantern } from './ramen.ts';
import { bench } from './terrace.ts';
import { chart, compass, viewer } from './instruments.ts';
import { post, bunting } from './fitout.ts';

function signal(f:Yard,d:District){
  if(!f.fine){
    f.slab(0,.062,0,.971,.124,.946,.128,iron,steel);
    f.turn(0,0,0,[[.119,.3],[.242,.277],[.382,.111],[4.803,.045],[4.884,.053],[4.934,0]],milk,paint,10);
    f.pipe([[-1.286,4.086,0],[1.286,4.086,0]],.043,bronze);
    for(const k of sides){
      f.pipe([[0,4.694,0],[1.158*k,4.086,0],[.11*k,.417,0]],.013,nickel,steel,1,6);
      f.pipe([[1.113*k,4.086,0],[.276*k,.514,.302],[.356*k,.126,.333]],.009,iron,steel,1,6);
      f.pin(k*.816,0,4.127,4.244,.062,k===1?vermilion:0x0ebb83,lit+1);
    }
    // Sewn signal flags ride the right halyard. Carry the distance from
    // that edge into the vertex shader so the grommets never pull away.
    for(let i=0;i<3;i++){
      const top=3.791-.797*i;
      const edge=(t:number,drop:number):[number,number,number]=>{
        const y=top-.423*drop;
        return [1.158-(4.086-y)*.286+.91*t,y-.043*t-.033*Math.sin(4.4*t)*t,
          .108*t*Math.sin(t*7.1+i+.32*drop)];
      };
      for(let j=0;j<12;j++){
        const a=j/12,b=(j+1)/12;
        const color=j<6?(i===0?vermilion:i===1?d.color:d.accent):i===2?black:milk;
        f.quad(edge(a,0),edge(b,0),edge(b,1),edge(a,1),color,bunting);
      }
      for(const t of [0,1]){
        const [x,y]=edge(0,t);
        f.disc(x,y,.017,.018,.032,bronze,steel,6);
      }
    }
    f.pin(0,0,4.833,4.965,.082,d.accent,lit+1);
  }else{
    for(const k of sides){
      f.pipe([[k*.061,1.731,0],[k*.14,1.652,.067],[k*.18,1.661,.078]],.023,bronze);
      f.pipe([[k*.371,.127,k*.338],[k*.069,1.1,0]],.044,nickel);
      for(const j of sides)f.pin(k*.355,j*.338,.119,.162,.043,bronze,steel,6);
    }
  }
}

function beacon(f:Yard,d:District){
  if(!f.fine){
    f.turn(0,0,0,[[0,.759],[.151,.759],[.213,.616],[.34,.616],[.38,.508]],iron,steel,12);
    for(let i=0;i<4;i++){
      f.turn(0,.38+i*.463,0,[[0,.508-i*.038],[.463,.47-i*.038]],i%2?milk:d.color,paint,12);
    }
    f.turn(0,0,0,[[2.232,.356],[2.342,.573],[2.425,.573],[2.425,0]],iron,steel);
    f.turn(0,0,0,[[2.426,.372],[3.232,.372]],0xffbe63,paper);
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      f.pin(.394*Math.cos(a),.394*Math.sin(a),2.421,3.24,.026,bronze);
    }
    f.turn(0,0,0,[[3.221,0],[3.221,.52],[3.309,.52],[3.606,.052],[3.793,.034],[3.797,0]],d.color,paint);
  }else{
    for(const y of [2.485,2.667,2.821,2.975,3.146])f.pin(0,0,y,y+.025,.386,bronze,steel,16);
    f.block(0,.957,.476,.296,.82,.067,iron,steel);
    f.block(0,.957,.519,.218,.67,.041,0x235057,glass);
    f.disc(.069,.861,.561,.019,.024,bronze);
    for(const k of sides)f.block(-.139,.956+k*.242,.553,.052,.054,.044,nickel,steel);
  }
}

function lights(f:Yard){
  for(const x of [-5.65,5.65]){
    if(!f.fine){
      f.slab(x,.091,-.899,.348,.182,.349,.035,iron,steel);
      f.block(x,1.809,-.899,.152,3.44,.151,walnut,post);
      f.block(x,3.32,-.502,.148,.167,1.268,oak,timber);
      f.slab(x,3.558,-.899,.251,.09,.253,.034,bronze,steel);
    }else f.pipe([[x,2.67,-.899],[x,3.29,-.206]],.045,bronze);
  }
  if(!f.fine)f.pipe([[-5.65,3.274,.049],[-2.825,2.884,.049],[0,2.749,.049],[2.825,2.884,.049],[5.65,3.274,.049]],.012,black,steel,32,6);
  for(let j=-5;j<=5;j++)lantern(f,j*1.029,2.756+.0173*j*j,.049,j%2?0xff7949:opal,j%2?.135:.092);
}

function hide(f:Yard,d:District){
  // An observation blind leaves an open slot at a seated eye height.
  if(!f.fine){
    for(const k of sides){
      f.block(k*1.216,1.217,-.836,.122,2.434,.123,oak,post);
      f.block(k*1.216,.102,-.836,.188,.204,.187,iron,steel);
      f.pitch(k*1.216,2.349,-.4,.142,()=>f.block(0,0,0,.104,.123,1.673,ash,timber));
    }
    for(const y of [.303,.566,.826,1.087,1.958,2.214])f.block(0,y,-.894,2.333,.236,.063,y<1.9?oak:ash,timber);
    f.block(0,1.218,-.67,2.371,.068,.441,walnut,timber);
    f.pitch(0,2.452,-.389,.142,()=>f.block(0,0,0,2.844,.104,1.794,d.color,paint));
    f.block(0,2.261,-.612,1.625,.061,.058,d.accent,lit);
    f.block(0,2.309,-.733,1.673,.055,.318,iron,steel);
    f.slab(1.737,.281,-.139,.722,.561,1.26,.067,iron,steel);
  }else{
    f.slab(1.737,.561,-.139,.669,.024,1.207,.061,walnut,canvas);
    for(let j=0;j<33;j++){
      const x=1.739+.246*Math.cos(13.34*j),z=-.124+.525*Math.sin(j*1.71);
      const h=1.135+.327*Math.sin(5.343*j);
      f.pipe([[x,.55,z],[x+.017,.839,z+.036],[x+.154,h,z+.049]],.014,j%2?0x91a345:0xab864c,canvas,1,4);
      const k=j%2?1:-1;
      f.quad([x,.67,z],[x+.043,.819,z+.035],[x+.143*k,h-.065,z+.14*k],
        [x+.04*k,h-.143,z+.072*k],j%3?0x537138:0x83913c,canvas);
      if(j%3===0)f.pipe([[x+.154,h,z+.049],[x+.187,h+.165,z+.062]],.026,walnut,timber,1,6);
    }
    for(let i=-3;i<=3;i++)f.pitch(i*.378,2.524,-.389,.142,()=>f.block(0,0,0,.036,.043,1.798,bronze,steel));
  }
}

export function lookout(f:Yard,d:District){
  const offset=d.id===18?-.407:0;
  f.set(offset,0,-.72,d.id===11?.175:-.19,()=>viewer(f,d));
  f.set(-3.138,0,-.682,.16,()=>chart(f,d));
  f.set(2.56,0,.37,0,()=>compass(f,d));
  bench(f,-5.176,.418,Math.PI);
  if(!f.fine){
    // Mount the district plate on the aisle side of the bench. The
    // viewer and compass stay clear of the lettering from both roads.
    f.block(-5.176,.741,.61,1.823,.387,.043,iron,paint);
    f.panel(-5.176,.741,.653,1.75,.338,.03,sign(d),.747,d.color);
  }
  if(d.id===5)f.set(4.86,0,-.318,0,()=>signal(f,d));
  if(d.id===9)f.set(4.94,0,-.326,0,()=>beacon(f,d));
  if(d.id===11){lights(f);bench(f,4.526,.418,Math.PI);}
  if(d.id===18){
    f.set(4.753,0,0,0,()=>hide(f,d));
    bench(f,4.753,.249,Math.PI);
  }
}
