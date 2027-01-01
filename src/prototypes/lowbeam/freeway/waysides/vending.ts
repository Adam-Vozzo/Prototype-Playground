import { Yard, type District, sides, timber, steel, paint, lit, rubber, glass,
  nickel, milk, opal, iron, blue, amber, vermilion, black, ash, oak } from './joinery.ts';
import { sign, notice, story } from './lettering.ts';

function cooler(f:Yard,x:number,model:number,d:District){
  const shell=[0xf7dbc0,d.color,vermilion,0xf7b831][model];
  const cold=model!==2;
  f.set(x,0,-.632,0,()=>{
    if(!f.fine){
      f.slab(0,.069,0,.961,.138,.683,.036,iron,steel);
      f.slab(0,1.014,0,1.034,1.787,.749,.052,shell,paint);
      f.block(-.083,1.371,.395,.782,.883,.049,black,rubber);
      if(model===1)f.panel(-.083,1.371,.424,.721,.798,.013,story(d),1.27,iron);
      else{
        for(let j=0;j<3;j++){
          const y=1.102+.271*j;
          f.block(-.083,y+.032,.425,.731,.187,.012,cold?0x9bcbc9:0xd9914a,lit);
          f.block(-.083,y-.092,.463,.751,.052,.097,cold?0x28758d:vermilion,paint);
        }
      }
      // Recesses have a return at the top and a lip along the bottom.
      f.block(-.044,.389,.384,.778,.288,.052,iron,rubber);
      f.block(-.044,.386,.416,.695,.22,.017,black,glass);
      f.block(-.044,.494,.441,.715,.038,.069,nickel,steel);
      f.block(-.044,.289,.448,.715,.046,.078,nickel,steel);
      f.block(.384,1.182,.408,.114,.577,.093,iron,steel);
      f.block(.383,1.344,.456,.089,.062,.02,blue,lit);
      f.block(-.059,.725,.401,.564,.097,.049,black,rubber);
    }else{
      if(model!==1)for(let j=0;j<3;j++)for(let i=0;i<6;i++){
        const cx=-.383+.12*i,y=1.102+.271*j;
        const c=[blue,opal,0x89c146,vermilion,amber,0x4961af][(i+model*2+j)%6];
        f.turn(cx,y-.067,.463,[[0,.032],[.127,.032],[.138,.028],[.156,.027],[.156,0]],c,paint,6);
        f.pin(cx,.463,y+.07,y+.077,.032,nickel,steel,6);
        f.pin(cx,.463,y+.012,y+.037,.033,milk,paint,6);
        f.disc(cx,y-.091,.524,.018,.014,cold?blue:amber,lit,8);
      }
      for(const k of sides){
        f.block(-.044+.35*k,.391,.449,.033,.215,.082,iron,steel);
        f.block(.483*k,.327,-.343,.04,.426,.08,nickel,steel);
      }
      f.panel(.383,1.255,.464,.1,.044,.01,notice(8),.83,iron);
      f.disc(.384,1.175,.473,.042,.021,nickel);
      f.block(.383,1.175,.476,.009,.066,.012,black,rubber);
      f.disc(.383,1.023,.484,.031,.043,vermilion,paint);
      f.panel(-.044,.39,.432,.122,.062,.008,notice(9),.77,black);
      for(let j=0;j<6;j++)f.block(.008,.208+.068*j,-.389,.756,.032,.033,black,rubber);
      f.block(-.06,.737,.43,.382,.021,.025,nickel,steel);
      f.block(.301,.769,.392,.149,.138,.059,iron,steel);
      f.block(.303,.784,.424,.116,.062,.017,black,rubber);
    }
  });
}

function table(f:Yard,x:number){
  if(!f.fine){
    f.set(x,0,.016,0,()=>{
      for(let i=-2;i<=2;i++)f.block(0,.791,.152*i,2.22,.065,.14,i%2?ash:oak,timber);
      f.block(0,.37,0,1.488,.065,.05,iron,steel);
      for(const k of sides){
        for(const z of [.649,.836])f.block(0,.436,k*z,2.26,.069,.17,ash,timber);
        f.block(k*.744,.372,0,.092,.085,1.785,iron,steel);
        f.block(k*.744,.729,0,.091,.089,.755,iron,steel);
        for(const j of sides)f.pitch(k*.744,.38,j*.386,-.576*j,()=>f.block(0,0,0,.094,.908,.083,iron,steel));
      }
    });
  }else{
    f.pin(x-.32,.187,.824,.955,.044,milk,paint);
    f.pin(x-.32,.187,.947,.98,.047,black,rubber);
    f.pin(x+.31,-.122,.824,.961,.034,amber,paint);
    f.pin(x+.31,-.122,.958,.971,.034,nickel,steel);
  }
}

export function vending(f:Yard,d:District){
  if(!f.fine){
    // A shallow mono-pitch shelter with steel knees and a corrugated
    // eave projects well past the cabinet doors.
    for(const k of sides){
      for(const z of [-1.267,1.04]){
        f.slab(k*2.54,.074,z,.274,.148,.272,.034,iron,steel);
        f.block(k*2.54,1.301,z,.112,2.444,.112,d.color,paint);
      }
      f.pitch(k*2.54,2.466,.02,-.068,()=>f.block(0,0,0,.109,.152,2.937,iron,steel));
      f.block(0,2.348,k*.944,5.17,.107,.126,d.color,paint);
    }
    f.pitch(0,2.556,.014,-.068,()=>{
      f.block(0,0,0,5.787,.064,2.984,0x83a5ad,glass);
      for(const k of sides)f.block(0,.022,k*1.488,5.865,.119,.087,d.color,paint);
    });
    f.block(0,2.288,.942,4.26,.02,.081,blue,lit+1);
    f.block(0,2.58,1.565,2.654,.596,.119,iron,paint);
    f.panel(0,2.58,1.638,2.584,.52,.037,sign(d),1.29,d.color);
    for(let i=0;i<2;i++){
      f.slab(-3.388+i*.512,.446,-.434,.475,.892,.536,.072,d.color,paint);
      f.slab(-3.388+i*.512,.89,-.434,.488,.124,.549,.07,nickel,steel);
      f.pin(-3.388+i*.512,-.425,.95,.977,.128,black,rubber);
    }
  }else{
    for(let i=-6;i<=6;i++)f.pitch(i*.437,2.612,.014,-.068,()=>f.block(0,0,0,.048,.101,2.976,nickel,steel));
    for(const k of sides){
      f.pipe([[2.54*k,1.833,1.04],[2.54*k,2.467,.44]],.035,iron);
      f.pipe([[2.54*k,1.833,-1.267],[2.54*k,2.334,-.723]],.035,iron);
    }
  }
  for(let i=0;i<4;i++)cooler(f,(i-1.5)*1.12,i,d);
  table(f,4.728);table(f,-5.04);
}
