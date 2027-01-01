import { Yard, type District, sides, steel, rubber, paint, lit, glass, timber,
  oak, bronze, black, nickel, milk, iron, amber } from './joinery.ts';
import { story } from './lettering.ts';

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
    for(const k of sides){
      f.pipe([[k*.249,1.488,.01],[k*.249,1.446,.123],[k*.252,1.438,.221]],.014,nickel,steel,4);
      f.pipe([[k*.252,1.438,.135],[k*.252,1.438,.248]],.023,black,rubber);
    }
  }
  f.pitch(0,1.573,0,.07,()=>{
    if(!f.fine){
      f.ring(0,0,-.156,.148,-.048,.201,d.color,paint,1,18);
      f.ring(0,0,-.048,.201,.097,.208,d.color,paint,1,18);
      f.disc(0,0,.115,.21,.02,nickel,steel,18);
      f.disc(0,0,-.147,.148,.017,black,rubber,18);
      f.disc(0,0,.127,.179,.015,iron,paint,16);
      for(const k of sides){
        f.disc(k*.074,.046,-.159,.065,.094,iron);
        f.disc(k*.074,.046,-.245,.066,.014,nickel);
        f.disc(k*.074,.046,-.26,.053,.001,0x174554,glass);
        f.disc(k*.045,.061,.147,.045,.029,nickel);
        f.disc(k*.045,.061,.188,.035,.043,black,rubber);
        f.disc(k*.045,.061,.189,.021,.002,0x288ca1,glass);
      }
    }else{
      f.block(0,-.055,.131,.126,.112,.012,black,paint);
      f.block(0,-.037,.143,.066,.013,.014,nickel,steel);
      f.disc(0,-.082,.162,.035,.028,bronze);
      f.disc(0,-.082,.165,.022,.006,nickel);
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4;
        f.disc(.157*Math.cos(a),.157*Math.sin(a),.135,.009,.01,nickel,steel,6);
      }
      for(const k of sides){
        f.disc(k*.045-.005,.07,.191,.004,.003,0xc0fbff,lit,6);
        f.disc(k*.074-.014,.063,-.262,.012,.003,0x8cc3bd,glass,8);
      }
    }
  });
}

export function chart(f:Yard,d:District){
  if(!f.fine){
    for(const k of sides){
      f.block(.77*k,.047,0,.246,.094,.365,iron,steel);
      f.block(.77*k,.839,0,.108,1.507,.119,oak,timber);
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
