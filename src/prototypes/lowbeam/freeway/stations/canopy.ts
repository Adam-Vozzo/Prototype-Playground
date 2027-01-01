import { Kit, cream, gold, green, deep, charcoal, zinc, grey, cement, metal, stone, roof, glow, both, trim, flashing } from './stock.ts';
import { fascia, owl, hours, word, petrol, self, site, depot } from './print.ts';

const columns=[-10,-3,3,10];

// The canopy cantilevers over the lane from four tapered knees. Put the
// deep end of the folded beam against the column, behind the dispensers.
function pier(f:Kit,x:number,detail:boolean) {
  if (!detail) {
    f.slab(x,.244,-1.065,.648,.49,.596,.078,cement,stone);
    f.slab(x,2.447,-1.065,.451,4.071,.482,.055,cream);
    f.block(x,4.461,1.094,.344,.345,8.008,cream);
    f.block(x,2.382,-.815,.297,3.703,.033,green);
    const a=x-.153,b=x+.153;
    for (const u of [a,b]) f.quad([u,3.464,-.956],[u,4.279,3.427],
      [u,4.328,3.427],[u,4.328,-.956],cream,1);
    f.quad([a,3.464,-.956],[b,3.464,-.956],[b,4.279,3.427],[a,4.279,3.427],zinc,metal);
    f.block(x,.603,-1.065,.482,.179,.521,deep);
  } else {
    f.block(x,.476,-1.065,.541,.081,.553,zinc,metal);
    for (const k of both) {
      f.block(x+k*.148,1.94,-.787,.032,2.871,.033,gold);
      f.block(x+k*.218,.514,-.834,.064,.098,.063,grey,metal);
      const side=x+k*.155;
      f.quad([side,3.627,-.711],[side,4.049,1.534],
        [side,4.207,1.534],[side,4.207,-.711],deep,1);
      for (const [y,z] of [[3.753,-.602],[4.111,-.602],[4.111,1.357]]) {
        f.block(side,y,z,.038,.059,.064,zinc,metal);
      }
    }
    f.block(x,3.531,-.799,.36,.477,.053,zinc,metal);
    f.pipe([[x-.238,.15,-1.266],[x-.238,3.947,-1.266],[x-.238,4.23,-1.46],
      [x-.238,4.62,-1.46]],.06,grey,metal,8);
    for (const h of [.93,2.71,3.85]) f.block(x-.235,h,-1.264,.154,.048,.163,zinc,metal);
  }
}

// Servicing the two end signs leaves a small hatch in each soffit. The
// switched feed meets the existing transverse rail at x = ±12 m.
function inspection(f:Kit) {
  for(const k of both){
    const x=k*11.113,z=4.008;
    f.block(x,4.592,z,.837,.045,.651,grey,metal);
    f.block(x,4.567,z,.768,.02,.589,0xb3b5a8);
    f.block(k*11.767,4.582,z,.492,.045,.051,zinc,metal);
    f.block(k*12,4.577,z,.118,.062,.145,grey,metal);
    for(const a of both){
      f.block(x+a*.239,4.556,z+.289,.128,.031,.058,zinc,metal);
      f.block(x+a*.289,4.552,z-.199,.044,.016,.051,charcoal,metal);
    }
    f.block(x,4.554,z-.201,.144,.02,.025,zinc,metal);
  }
  // Replacement sheet with dark flashing and standing seams. Move this
  // one assembly in whole sheet widths, inside the existing parapet.
  f.block(0,6.10,1.052,3.439,.023,3.122,charcoal,flashing);
  f.block(0,6.12,1.052,3.28,.028,2.965,0x84918c,flashing);
  for(let i=-4;i<=5;i++){
    f.block((i-.5)/2.75,6.142,1.052,.035,.034,2.961,zinc,flashing);
  }
}

export function canopy(f:Kit,detail:boolean) {
  for (const x of columns) pier(f,x,detail);
  if (!detail) {
    f.slab(0,4.651,1.144,28.45,.092,8.603,.533,0xc7c7b4,roof);
    f.slab(0,4.769,1.144,28.679,.169,8.677,.564,cream);
    f.slab(0,4.866,1.144,28.753,.078,8.74,.574,gold,glow+1.36);
    f.slab(0,5.31,1.144,28.676,.833,8.713,.569,deep);
    f.slab(0,5.76,1.144,28.746,.087,8.749,.579,0x60eeaf,glow+.45);
    f.slab(0,5.898,1.144,28.786,.207,8.773,.596,cream);
    f.slab(0,6.018,1.144,28.718,.063,8.705,.577,zinc,metal);
    f.slab(0,6.062,1.144,28.418,.067,8.403,.552,grey,roof);
    f.panel(0,5.309,5.588,5.825,.823,.11,fascia,.88);
    for (const k of both) {
      f.set(k*14.385,0,1.145,k*Math.PI*.5,()=>{
        f.panel(0,5.308,.026,5.751,.81,.111,fascia,1.06);
        f.panel(-3.328,5.312,.03,.806,.32,.103,depot,.78,deep,'depot');
        for(const y of [5.184,5.318,5.452])f.block(3.357,y,.017,.721,.079,.063,gold,trim);
      });
      f.block(k*7.872,5.324,5.526,8.844,.17,.067,green,glow+.12);
      f.block(k*7.872,5.166,5.523,8.844,.053,.054,gold,trim);
    }
    f.panel(-12.926,5.309,5.573,1.087,.68,.103,hours,.92);
    f.panel(12.987,5.309,5.574,.613,.694,.1,petrol,.91);
    f.set(0,0,-3.225,Math.PI,()=>f.panel(0,5.304,.019,5.63,.786,.081,fascia,.59));
  } else {
    inspection(f);
    for (let j=-6;j<=6;j++) f.block(2*j,4.599,1.122,.023,.036,8.142,grey,metal);
    for (const k of both) for (let j=0;j<3;j++) {
      const a=k*(3.061+j*.155);
      f.quad([a,5.101,5.54],[a+.091,5.101,5.54],[a+.189,5.52,5.54],
        [a+.098,5.52,5.54],gold,glow);
    }
    for (const z of [-2.793,5.064]) f.block(0,4.577,z,27.514,.107,.148,grey,metal);
    for (const x of [-13.64,13.64]) f.block(x,6.154,1.13,.146,.142,7.896,zinc,metal);
    for (const z of [-2.793,5.072]) f.block(0,6.157,z,27.251,.148,.133,zinc,metal);
    for (const k of both) for (const x of [-11.84,11.84]) {
      f.block(x,6.152,1.144+k*3.752,.363,.149,.458,charcoal,metal);
    }
  }
  // Same centres as the road's forecourt emitters. No extra scene lights.
  // A 1.584 m housing leaves 36 mm to the nearest transverse beam.
  for (let x=-12;x<=12;x+=4) for (const z of [.25,2.9]) {
    if (!detail) {
      f.block(x,4.568,z,1.584,.098,.526,grey,metal);
      f.block(x,4.501,z,1.423,.042,.378,z===.25?0xb3ffe5:0xfff1d2,glow+2.28);
    } else {
      for (const k of both) {
        f.block(x+k*.748,4.519,z,.09,.068,.487,zinc,metal);
        f.block(x,4.531,z+k*.231,1.457,.057,.049,zinc,metal);
      }
    }
  }
}

// A double-sided cabinet on a protected foot. It is turned a little
// towards the mainline, independent of the station roof's grade.
export function totem(f:Kit,detail:boolean) {
  f.set(0,0,0,-1.318,()=>{
    if (!detail) {
      f.slab(0,.112,0,3.41,.248,1.473,.32,cement,stone);
      f.slab(0,.245,0,3.38,.068,1.443,.308,gold);
      for (const k of both) {
        f.block(k*.752,1.71,0,.359,2.888,.405,green);
        f.block(k*.752,.433,0,.457,.381,.494,charcoal,metal);
      }
      f.slab(0,4.438,0,2.837,4.785,.518,.097,cream);
      f.slab(0,6.864,0,2.927,.096,.593,.113,gold,glow+.55);
      for (const k of both) f.set(0,0,0,k===1?0:Math.PI,()=>{
        f.panel(0,5.487,.322,2.508,2.512,.096,owl,1.13);
        f.panel(0,3.997,.326,2.51,.469,.097,word,1.19);
        f.panel(-.892,3.186,.314,.752,1.012,.079,petrol,1.04);
        f.panel(.401,3.186,.318,1.702,1.012,.085,hours,1.024);
        f.panel(0,2.401,.315,2.508,.402,.071,site,.91,deep,true);
        for (const a of both) f.block(a*.752,1.246,.223,.063,1.579,.056,0x64ffb6,glow+.82);
      });
    } else {
      for (const k of both) {
        f.set(1.425*k,0,0,k*Math.PI/2,()=>{
          f.block(0,4.53,0,.308,4.55,.047,green);
          f.block(0,4.531,.036,.072,4.449,.029,gold,glow);
        });
        f.block(k*.752,.303,0,.558,.081,.657,zinc,metal);
        for (const q of both) f.block(k*.752,.367,q*.279,.09,.082,.066,grey,metal);
      }
      f.panel(0,1.419,.264,1.39,.467,.17,self,.61);
    }
  });
}
