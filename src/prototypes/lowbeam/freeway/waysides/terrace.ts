import { Yard, type District, sides, timber, steel, stone, paint, lit, rubber,
  ash, oak, walnut, bronze, nickel, amber, iron, tar, opal, black } from './joinery.ts';
import { badge } from './lettering.ts';

export function bench(f:Yard,x:number,z:number,angle:number){
  f.set(x,0,z,angle,()=>{
    if(!f.fine){
      for(const k of sides){
        f.block(k*.66,.027,0,.2,.054,.52,iron,steel);
        f.block(k*.66,.225,0,.093,.356,.334,iron,steel);
        f.block(k*.66,.63,-.21,.071,.62,.065,iron,steel);
      }
      for(let i=0;i<4;i++)f.block(0,.432,-.199+.13*i,1.93,.063,.119,i%2?oak:ash,timber);
      for(let i=0;i<3;i++)f.block(0,.595+.143*i,-.147,1.93,.127,.068,i%2?ash:oak,timber);
    }else for(const k of sides){
      f.pipe([[k*.66,.426,.164],[k*.66,.66,.164],[k*.66,.66,-.178]],.024,nickel,steel,6);
      for(let i=0;i<3;i++)f.disc(k*.66,.595+.143*i,-.105,.011,.012,bronze);
    }
  });
}

function pierLamp(f:Yard,k:number,color:number){
  const x=7.1*k;
  if(!f.fine){
    f.slab(x,.038,-.82,.38,.076,.38,.04,iron,steel);
    f.turn(x,0,-.82,[[.076,.125],[.44,.094],[.55,.062],[3.64,.047],[3.64,0]],color,paint,8);
    f.pipe([[x,3.28,-.82],[x,3.57,-.82],[x,3.64,-.63],[x,3.64,.07],[x,3.55,.07]],.047,iron,steel,8);
    f.turn(x,0,.07,[[3.41,.255],[3.45,.255],[3.56,.091],[3.56,0]],iron,steel);
    f.turn(x,0,.07,[[3.305,0],[3.323,.12],[3.41,.188]],opal,lit+1);
  }else{
    f.pin(x,-.82,.39,.43,.103,bronze);
    f.pin(x,-.82,3.06,3.2,.073,iron);
    f.pipe([[x,3.13,-.82],[x,3.625,-.24]],.026,bronze);
    for(const side of sides)for(const end of sides)f.pin(x+.122*side,-.82+.122*end,.075,.104,.029,nickel,steel,6);
  }
}

export function terrace(f:Yard,d:District,lookout:boolean){
  // A 160 mm raised island. The lower 100 mm of turned-down edge absorbs
  // the small variation in grade across the two ends of a rigid platform.
  if(!f.fine){
    f.slab(0,-.16,0,19.88,.24,3.34,.46,0x979184,stone);
    f.slab(0,-.023,0,19.81,.046,3.29,.47,lookout?0x9f7654:0x908e81,lookout?timber:stone);
    f.block(0,-.064,1.674,18.86,.048,.018,d.color,paint);
    for(const k of sides){
      for(let i=0;i<4;i++)f.block(k*(5.6+i),-.065,1.69,.45,.047,.018,amber,paint);
      f.block(k*9.34,.35,.49,.095,.7,.095,iron,steel);
      f.block(k*9.34,.715,.49,.115,.07,.115,d.accent,lit);
      f.block(k*9.34,.155,.49,.17,.31,.17,d.color,paint);
    }
    for(let i=-6;i<=6;i++)f.block(i*1.55,.54,-1.56,.064,1.08,.066,iron,steel);
    f.block(0,1.08,-1.56,18.76,.082,.125,lookout?oak:nickel,lookout?timber:steel);
    f.block(0,.16,-1.56,18.64,.064,.05,iron,steel);
    // A low blade faces traffic in both directions without obstructing
    // the view over the rail from the observation instruments.
    f.slab(-8.62,.05,.31,.45,.1,.6,.062,black,steel);
    f.block(-8.62,1.28,.31,.142,2.44,.145,iron,steel);
    f.backToBack(-8.62,2.68,.31,-1.22,1.96,.64,.176,badge(d),1.4,d.color);
    f.set(-8.62,2.285,.31,-1.22,()=>f.block(0,0,0,1.95,.05,.113,d.accent,lit));
    f.block(-8.62,.915,.31,.155,.49,.158,d.color,paint);
  }else{
    for(let i=-6;i<=6;i++)f.block(i*1.55,.056,-1.56,.158,.112,.152,iron,steel);
    for(let i=0;i<4;i++)f.block(0,.33+.18*i,-1.56,18.6,.017,.018,nickel,steel);
    for(let i=-9;i<=9;i++)f.block(i,-.094,1.679,.012,.109,.024,tar,rubber);
    for(let i=-4;i<=4;i++){
      const z=i*.34;
      f.block(0,.002,z,19.02,.004,.009,walnut,lookout?timber:stone);
    }
    for(const k of sides){
      f.block(9.34*k,.775,-.535,.047,.055,2.055,nickel,steel);
      f.block(9.34*k,.387,-.535,.042,.044,2.055,iron,steel);
    }
  }
  for(const k of sides)pierLamp(f,k,d.color);
}
