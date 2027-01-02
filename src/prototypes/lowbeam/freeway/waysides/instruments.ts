import { Yard, type District, sides, steel, rubber, paint, lit, glass, timber,
  oak, bronze, black, nickel, milk, iron, amber } from './joinery.ts';
import { story } from './lettering.ts';
import { spun, post, lens } from './fitout.ts';
import { optics } from './wrappers.ts';

function objective(f:Yard,x:number,y:number,z:number,scale:number,front:boolean){
  // The retaining ring sits proud of the glass. Close to the visitor the
  // same profile is a soft rubber eyecup, on the far end a metal shade.
  const r=scale;
  f.pitch(x,y,z,front?Math.PI/2:-Math.PI/2,()=>{
    spun(f,0,0,0,[[0,.94*r],[.42*r,r],[.582*r,.943*r],[.592*r,.737*r],[.49*r,.695*r],[0,.7*r]],
      front?black:iron,front?rubber:steel,18);
    spun(f,0,0,0,[[.031*r,.694*r],[.062*r,.689*r],[.065*r,.602*r],[.042*r,.6*r]],bronze,steel,18);
    spun(f,0,0,0,[[.034*r,.606*r],[.099*r,.487*r],[.15*r,.31*r],[.181*r,0]],0x135569,lens,18);
  });
}

export function viewer(f:Yard,d:District){
  // The optical unit tilts inside the fork. Its lowest corner clears the
  // bridge between the arms. Two rear eyecups face the standing visitor.
  if(!f.fine){
    f.turn(0,0,0,[[0,.335],[.053,.335],[.092,.193],[.121,.193],[.21,.111],[1.086,.085],[1.106,.118],[1.2,.118],[1.2,0]],d.color,paint);
    f.pin(0,0,1.20,1.256,.098,bronze);
    f.turn(0,0,0,[[1.256,.114],[1.314,.112],[1.343,.173],[1.343,0]],nickel,steel);
    for(const k of sides){
      f.pipe([[0,1.287,0],[k*.174,1.337,0],[k*.253,1.467,0],[k*.253,1.573,0]],.033,nickel,steel,6,8);
      f.pipe([[k*.179,1.573,0],[k*.298,1.573,0]],.052,iron);
      f.pipe([[k*.281,1.573,0],[k*.316,1.573,0]],.044,bronze);
    }
  }else{
    for(let i=0;i<6;i++){
      const t=i*Math.PI/3;
      f.pin(.263*Math.sin(t),.263*Math.cos(t),.052,.078,.022,nickel,steel,6);
    }
    f.pin(0,0,.201,.23,.117,nickel);
    f.pin(0,0,1.079,1.098,.105,bronze);
    f.pin(0,0,.278,.305,.113,iron);
    f.pin(0,0,1.132,1.164,.121,iron);
    for(let i=0;i<32;i++){
      const a=Math.PI*i/16;
      f.pin(.122*Math.sin(a),.122*Math.cos(a),1.138,i%4===0?1.161:1.148,.0027,milk,paint,4);
    }
    f.set(0,.824,.098,0,()=>{
      f.block(0,0,0,.14,.117,.043,iron,steel);
      f.panel(0,0,.026,.132,.091,.006,optics);
      for(const k of sides)f.disc(k*.059,0,.029,.004,.005,nickel,steel,6);
    });
    for(const k of sides){
      f.pipe([[k*.249,1.488,.01],[k*.249,1.446,.123],[k*.252,1.438,.221]],.014,nickel,steel,4);
      f.pipe([[k*.252,1.438,.135],[k*.252,1.438,.248]],.023,black,rubber);
    }
  }
  f.pitch(0,1.573,0,.07,()=>{
    if(!f.fine){
      f.ring(0,0,-.156,.148,-.048,.201,d.color,paint,1,26);
      f.ring(0,0,-.048,.201,.097,.208,d.color,paint,1,26);
      f.pitch(0,0,0,Math.PI/2,()=>spun(f,0,0,0,[[.095,.207],[.098,.21],[.112,.21],
        [.115,.207],[.115,.179],[.115,0]],nickel,steel,32));
      f.disc(0,0,-.147,.148,.017,black,rubber,18);
      f.disc(0,0,.127,.179,.015,iron,paint,32);
      for(const k of sides){
        f.disc(k*.074,.046,-.159,.065,.094,iron);
        f.disc(k*.074,.046,-.245,.066,.014,nickel);
        f.disc(k*.074,.046,-.26,.053,.018,0x174554,glass);
        f.disc(k*.045,.061,.147,.045,.029,nickel);
        f.disc(k*.045,.061,.188,.035,.043,black,rubber);
        f.disc(k*.045,.061,.189,.021,.002,0x288ca1,glass);
      }
    }else{
      f.pitch(0,0,0,Math.PI/2,()=>{
        spun(f,0,0,0,[[.115,.204],[.12,.203],[.125,.199],[.125,.184],[.121,.178]],bronze,steel,32);
      });
      f.ring(0,0,-.049,.204,-.031,.204,nickel,steel,1,18);
      f.block(0,-.061,.133,.15,.12,.015,black,paint);
      f.block(0,-.026,.143,.097,.024,.014,nickel,steel);
      f.block(0,-.026,.151,.064,.007,.005,black,rubber);
      f.panel(-.112,-.039,.13,.056,.04,.004,optics);
      for(let j=0;j<7;j++)f.block(.113,.004-j*.011,.129,.042,.004,.004,black,rubber);
      f.disc(0,-.084,.168,.035,.029,bronze,steel,18);
      f.disc(0,-.084,.171,.022,.006,nickel);
      f.block(.009,-.081,.175,.018,.003,.005,black,paint);
      for(let j=0;j<12;j++){
        const a=j*Math.PI/6;
        f.disc(.035*Math.cos(a),-.084+.035*Math.sin(a),.167,.004,.022,iron,steel,6);
      }
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4;
        f.disc(.157*Math.cos(a),.157*Math.sin(a),.135,.009,.01,nickel,steel,6);
        f.block(.157*Math.cos(a),.157*Math.sin(a),.136,.009,.002,.003,black,rubber);
      }
      for(const k of sides){
        objective(f,k*.045,.061,.188,.038,true);
        objective(f,k*.074,.046,-.26,.063,false);
        f.ring(k*.045,.061,.151,.036,.158,.036,bronze,steel,1,14);
        f.block(k*.062,-.113,.143,.013,.013,.011,nickel,steel);
      }
    }
  });
}

export function chart(f:Yard,d:District){
  if(!f.fine){
    for(const k of sides){
      f.block(.77*k,.047,0,.246,.094,.365,iron,steel);
      f.block(.77*k,.839,0,.108,1.507,.119,oak,post);
      f.block(.77*k,1.926,0,.153,.079,.146,bronze,steel);
    }
    f.block(0,1.352,.018,1.71,1.325,.153,iron,paint);
    f.panel(0,1.352,.118,1.473,1.176,.031,story(d),.94,d.color);
    f.block(0,2.064,.122,1.918,.097,.447,d.color,paint);
    f.block(0,2.004,.238,1.28,.028,.062,milk,lit);
  }else{
    for(const k of sides){
      f.block(k*.779,1.352,.126,.074,1.263,.072,bronze,steel);
      for(const y of [.806,1.891])f.disc(k*.777,y,.172,.018,.015,nickel,steel,6);
    }
    for(let i=0;i<5;i++)f.block(0,.944+.175*i,-.071,1.248,.091,.029,oak,timber);
  }
}

export function compass(f:Yard,d:District){
  if(!f.fine){
    f.slab(0,.056,0,.658,.112,.616,.06,iron,steel);
    f.turn(0,0,0,[[.112,.27],[.192,.184],[.817,.146],[.89,.298],[.90,0]],d.color,paint,10);
    f.turn(0,0,0,[[.88,.305],[.902,.388],[.966,.392],[.982,.376],[.982,.33],[.957,.33]],bronze,steel,24);
    // Material 12 engraves a compass rose registered to the real map north.
    f.pin(0,0,.924,.96,.334,0x153043,12,24);
  }else{
    f.pin(0,0,.961,.986,.022,amber,steel);
    for(const k of sides)for(const j of sides)f.pin(k*.234,j*.225,.109,.136,.026,nickel,steel,6);
  }
}
