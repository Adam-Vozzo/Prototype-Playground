import { Yard, type District, sides, timber, steel, glass, paint, lit, rubber,
  oak, iron, bronze, nickel, milk, black, opal, vermilion } from './joinery.ts';
import { sign, story, notice } from './lettering.ts';

function buoy(f:Yard,x:number,y:number,z:number){
  // Each sector meets the next on its radius. Four white tape bands
  // wrap the tube, including its inner face.
  const point=(j:number,k:number):[number,number,number]=>{
    const a=j*Math.PI/12,t=k*Math.PI/4,r=.262+.053*Math.cos(t);
    return [x+r*Math.sin(a),y+r*Math.cos(a),z+.053*Math.sin(t)];
  };
  for(let j=0;j<24;j++){
    const c=j%6<2?milk:vermilion;
    for(let k=0;k<8;k++){
      f.quad(point(j,k),point(j,k+1),point(j+1,k+1),point(j+1,k),c,rubber);
    }
  }
}

export function landing(f:Yard,d:District){
  // A ticket window with a counter slot and a roofed boarding queue. Its
  // headroom and width follow the covered gangways on the island ferry.
  if(!f.fine){
    f.slab(-1.832,.457,-.108,3.198,.914,2.054,.108,d.color,paint);
    f.slab(-1.832,2.259,-.108,3.293,.274,2.144,.109,d.color,paint);
    f.slab(-1.832,2.467,-.108,3.541,.171,2.364,.117,milk,paint);
    f.slab(-1.832,2.579,-.108,3.596,.067,2.392,.118,d.color,paint);
    f.block(-1.836,1.526,-1.082,3.064,1.235,.101,milk,paint);
    // A sliding sash leaves the ticket trays and the clerk's worktop in
    // view. The light is tucked behind the edge of the shutter box.
    f.block(-1.836,1.515,-1.014,2.745,.937,.049,0x425455,paint);
    f.block(-1.836,2.097,.051,2.554,.053,.216,opal,lit);
    f.block(-1.808,1.461,-.947,1.616,.671,.146,iron,paint);
    for(const h of [1.162,1.451,1.742])f.block(-1.808,h,-.849,1.69,.037,.183,oak,timber);
    for(let i=-3;i<=3;i++){
      const x=-1.808+i*.224;
      for(let j=0;j<2;j++){
        if(j===1&&i===1)continue;
        const h=.102+.023*((i+3+j)%4);
        f.block(x,1.179+j*.289+h/2,-.827,.168,h,.074,(i+j)%2?milk:0xfcbc57,paint);
      }
    }
    for(const x of [-3.299,-.35]){
      for(const z of [-1.051,.846])f.block(x,1.52,z,.142,1.246,.132,milk,paint);
      f.block(x,1.516,-.538,.061,1.185,.896,0x1d566a,glass);
      f.block(x,1.52,.015,.066,1.206,.081,nickel,steel);
    }
    for(const x of [-2.479,-1.1])f.block(x,1.518,.877,.082,1.229,.106,milk,paint);
    f.block(-1.794,1.949,.858,1.324,.348,.026,0x235164,glass);
    f.block(-1.794,1.773,.88,1.341,.037,.054,nickel,steel);
    f.panel(-1.794,1.921,.896,.452,.184,.032,notice(10),.69,iron);
    f.slab(-1.795,.96,.846,1.642,.092,.698,.049,oak,timber);
    f.block(-1.837,2.279,1.002,2.625,.481,.177,d.color,paint);
    f.panel(-1.837,2.279,1.157,2.594,.469,.089,sign(d),.92,d.color);
    f.panel(-2.896,1.589,.933,.617,.547,.041,story(d),.93,iron);
    f.block(-.707,1.512,.848,.749,1.217,.05,0x255168,glass);
    f.block(-2.891,1.512,.848,.811,1.217,.05,0x255168,glass);
    f.disc(-.707,1.713,.94,.244,.09,iron);
    f.disc(-.707,1.713,.955,.213,.019,opal,lit,20);
    f.block(-.707,1.767,.974,.019,.134,.023,black,steel);
    f.block(-.632,1.713,.974,.152,.017,.023,black,steel);
    // The curved canopy has a separate inner sheet and boxed edges.
    for(let i=0;i<12;i++){
      const a=-1.37+(i+.5)*2.74/12;
      f.pitch(2.663,2.149+.709*Math.cos(a),-.109+1.153*Math.sin(a),Math.atan(.615*Math.tan(a)),()=>{
        const length=Math.hypot(.709*Math.sin(a),1.153*Math.cos(a))*2.74/12+.009;
        f.block(0,0,0,5.551,.052,length,0x398583,paint);
      });
    }
    for(const k of sides){
      const z=-.109+k*1.133;
      f.block(2.66,2.246,z,5.587,.136,.097,d.color,paint);
      f.block(2.663,2.153,z-.045*k,5.426,.051,.058,opal,lit);
      for(const x of [.214,2.668,5.117]){
        f.block(x,1.11,z,.083,2.22,.084,nickel,steel);
        f.slab(x,.074,z,.212,.148,.22,.035,iron,steel);
      }
      f.block(2.661,.948,z,4.966,.063,.086,milk,paint);
      f.block(2.661,.167,z,4.966,.058,.068,iron,steel);
    }
    f.block(2.653,.04,-.107,5.201,.08,2.177,iron,steel);
    for(let i=0;i<16;i++)f.block(.246+i*.32,.096,-.107,.303,.034,2.104,oak,timber);
    f.backToBack(4.636,2.411,-.067,-Math.PI/2,1.082,.317,.085,notice(10),.757,d.color);
    for(const k of sides)f.block(4.636,2.674,-.067+k*.38,.039,.294,.04,nickel,steel);
  }else{
    f.panel(-1.791,.667,.932,.231,.112,.042,notice(8),.7,black);
    f.block(-1.794,1.023,.847,.382,.044,.313,iron,steel);
    f.block(-1.794,1.05,.887,.325,.018,.254,nickel,steel);
    for(let j=0;j<=7;j++)f.block(-2.592+j*.224,1.459,-.843,.016,.581,.128,nickel,steel);
    for(const h of [1.216,1.505])f.block(-1.808,h,-.771,1.629,.036,.057,bronze,steel);
    f.block(-2.205,1.003,.379,.31,.188,.272,black,rubber);
    f.block(-2.205,1.149,.336,.268,.144,.144,iron,steel);
    f.block(-2.205,1.147,.412,.197,.065,.013,0x65ecdb,lit);
    f.block(-2.205,1.222,.336,.157,.064,.018,milk,paint);
    f.pin(-1.318,1.068,1.006,1.023,.079,iron);
    f.turn(-1.318,1.023,1.068,[[0,.073],[.043,.062],[.062,.031],[.062,0]],bronze);
    f.pin(-1.318,1.068,1.085,1.103,.016,nickel);
    f.set(-2.268,1.006,1.042,.197,()=>{
      f.block(0,.014,0,.18,.028,.098,milk,paint);
      f.block(.052,.03,0,.041,.004,.096,d.color,paint);
    });
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6;
      f.disc(-.707+.176*Math.sin(a),1.713+.176*Math.cos(a),.971,.012,.017,iron,steel,6);
    }
    for(const z of [-1.248,1.029])for(let i=0;i<24;i++)f.block(.332+.202*i,.558,z,.023,.755,.024,nickel,steel);
    for(const x of [.214,2.668,5.117]){
      f.pipe([[x,2.227,-1.241],[x,2.616,-.877],[x,2.798,-.109],[x,2.616,.659],[x,2.227,1.023]],.042,nickel,steel,14,6);
      for(const k of sides)f.pipe([[x,1.878,k*1.13-.109],[x,2.584,k*.68-.109]],.025,iron);
    }
    for(const x of [1.311,3.872]){
      f.block(x,.683,1.071,.101,.474,.102,iron,steel);
      buoy(f,x,.684,1.172);
    }
    for(let i=0;i<8;i++)f.block(-2.78,.194+i*.074,-1.142,.776,.033,.071,nickel,steel);
    f.block(-1.836,1.53,-1.148,2.827,.944,.124,0x2a4d59,glass);
  }
  for(const x of [-6.31,-5.32,-4.33]){
    if(!f.fine)f.turn(x,0,.922,[[0,.191],[.064,.181],[.083,.119],[.589,.087],[.607,.129],[.656,.128],[.656,0]],d.color,paint,10);
    else{
      f.pin(x,.922,.489,.561,.097,bronze);
      if(x< -4.8)f.pipe([[x,.517,.929],[x+.491,.338,.91],[x+.991,.517,.929]],.026,milk,timber,7,6);
    }
  }
}
