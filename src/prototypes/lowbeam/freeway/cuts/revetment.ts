import {Yard,sides,iron,nickel,steel,stone,lit} from '../waysides/joinery.ts';

// Access from the ventilation plant to both tower doors. Low sodium lamps
// rake the slab. Ocean-facing grilles, switchboard and cage stairs establish
// its scale from the other decks without another light or draw call.
export function pumpHouse(f:Yard,cap:number,shafts:boolean){
  f.set(0,cap,-11,0,()=>{
    const pale=0x878583,marine=0x356b76;
    f.block(0,-.411,0,25.91,2.164,17.98,0x5a5a52,stone);
    f.block(0,.667,0,26.26,.438,18.17,pale,stone);
    f.block(0,2.792,-4.84,13.632,4.016,6.71,0x939486,stone);
    f.block(0,4.917,-4.84,14.45,.343,7.514,0x55645c,steel);
    f.block(0,4.316,-1.487,13.632,.31,.134,marine,steel);
    for(const side of sides){
      f.block(3.15*side,2.21,-1.352,3.62,2.814,.293,iron,steel);
      f.block(3.15*side,2.08,-1.165,3.37,2.37,.134,marine,steel);
      f.block(3.15*side,3.667,-.963,1.49,.091,.329,0xffb154,lit);
      f.block(3.15*side,3.815,-1.051,1.86,.215,1.092,iron,steel);
      if(shafts)f.block(9*side,1.674,3.835,1.164,1.898,.182,0x2e3c40,steel);
      else{
        // Connect the low headhouse to the exhaust mains on the outer quay.
        f.block(9.17*side,1.29,2.6,3.28,.87,4.68,0x5b6868,steel);
        f.block(9.17*side,1.761,2.6,3.47,.145,4.89,nickel,steel);
        for(const i of [-1,1]){
          const u=side*(9.13+i*.77);
          f.pipe([[side*6.63,3.33,-5+i],[u,3.33,-5+i],[u,3.01,-1+i],[u,2.69,1+i],[u,1.77,3+i]],.389,0x91a3a3,steel,f.fine?7:1,f.fine?6:4);
        }
      }
      for(const h of [1.422,1.955]){
        f.block(0,h,8.868,26,.058,.061,nickel);
        f.block(12.915*side,h,0,.061,.058,17.82,nickel);
      }
      for(let j=0;j<=10;j+=f.fine?1:2)f.pin(12.91*side,8.868-j*1.775,.84,1.968,.056,iron,steel,4);
      if(f.fine){
        for(let j=0;j<12;j++)f.block(side*3.15,1.137+j*.184,-1.075,3.37,.042,.067,iron,steel);
        if(shafts)for(let j=0;j<11;j++)f.block(side*9,2.61+j*.394,3.09,3.75,.033,.079,nickel,steel);
      }
    }
    for(let j=-7;j<=7;j+=f.fine?1:2)f.pin(1.632*j,8.868,.81,1.988,.056,iron,steel,4);
    for(let j=-1;j<=1;j++){
      f.block(3*j,5.643,-4.792,2.132,1.583,3.162,0x5c6260,steel);
      f.block(3*j,5.664,-3.182,1.92,1.202,.12,iron,steel);
      f.block(3*j,6.453,-4.792,2.367,.095,3.395,nickel,steel);
    }
    if(f.fine)for(const x of [-.33,.33])f.pin(x,-1.137,.81,6.119,.047,nickel,steel,5);
    if(f.fine)for(let j=0;j<17;j++)f.block(0,1.139+j*.282,-1.137,.703,.049,.063,nickel,steel);
    f.block(0,2.911,-1.046,1.179,1.214,.136,0x625852,steel);
  });
}
