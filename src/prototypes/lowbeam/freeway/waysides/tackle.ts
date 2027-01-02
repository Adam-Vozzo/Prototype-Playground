import { Yard, type District, sides, timber, steel, paint, canvas, lit,
  oak, ash, walnut, iron, bronze, nickel, milk, opal, black, vermilion } from './joinery.ts';
import { worktop, pegboard } from './fitout.ts';
import { packet, shopCounter } from './lures.ts';
import { sign, story, notice } from './lettering.ts';

function landingNet(f:Yard,x:number,z:number){
  const y=1.812;
  if(!f.fine){
    f.pin(x,z,.031,y-.23,.022,nickel);
    f.pin(x,z,.016,.51,.029,black);
    const loop=[];
    for(let i=0;i<=16;i++){
      const a=i*Math.PI/8;
      loop.push([x+.234*Math.sin(a),y-.266*Math.cos(a),z] as [number,number,number]);
    }
    f.pipe(loop,.021,dark,steel,1,6);
  }else{
    for(let i=-3;i<=3;i++){
      const t=i/3.5,width=.225*Math.sqrt(1-t*t),h=.257*Math.sqrt(1-t*t);
      f.pipe([[x-.232*t,y-h,z],[x-.151*t,y-.056,z-.194],[x-.232*t,y+h,z]],.005,milk,canvas,1,4);
      f.pipe([[x-width,y+.263*t,z],[x,y+.213*t,z-.194],[x+width,y+.263*t,z]],.005,milk,canvas,1,4);
    }
  }
}
const dark=0x115268;

export function tackle(f:Yard,d:District){
  if(!f.fine){
    f.block(0,1.194,-1.201,4.92,2.383,.12,walnut,timber);
    for(const k of sides){
      for(const z of [-1.13,.98]){
        const h=z<0?2.536:2.439;
        f.block(k*2.39,h/2,z,.135,h,.133,d.color,paint);
        f.slab(k*2.39,.072,z,.231,.144,.223,.03,iron,steel);
      }
      f.block(0,k<0?2.454:2.351,k*1.049-.081,5.108,.132,.146,oak,timber);
      f.block(0,k<0?1.834:2.13,k*1.049-.081,5.064,.067,.086,nickel,steel);
    }
    // Folded zinc shed roof and a canvas valance with a narrow drip edge.
    f.pitch(0,2.503,-.044,.049,()=>{
      f.block(0,0,0,5.733,.082,2.866,dark,paint);
      f.block(0,.027,1.435,5.816,.145,.067,nickel,steel);
    });
    f.block(0,2.229,1.328,5.667,.37,.03,d.color,canvas);
    f.block(0,2.056,1.358,5.661,.049,.031,d.accent,paint);
    for(const k of sides)f.block(k*1.611,2.354,1.371,.069,.142,.197,iron,steel);
    f.panel(0,2.318,1.512,3.69,.641,.086,sign(d),.964,iron);
    f.block(0,2.217,.82,4.648,.068,.081,opal,lit+1);
    for(const k of sides)f.block(k*2.207,2.288,.909,.053,.122,.277,nickel,steel);
    f.block(-.103,.408,.56,4.077,.816,.552,d.color,paint);
    f.slab(-.103,.856,.562,4.25,.084,.677,.043,oak,worktop);
    f.block(-.106,.077,.853,4.129,.091,.074,iron,steel);
    f.block(0,1.505,-1.099,4.338,1.69,.094,0x354345,pegboard);
    f.panel(.045,1.549,-1.014,1.223,1.043,.049,story(d),.84,oak);
    // A portable ice chest with two over-centre catches.
    f.slab(-3.579,.311,.694,1.233,.622,.673,.043,dark,paint);
    f.slab(-3.579,.682,.694,1.268,.12,.716,.044,milk,paint);
    f.panel(-3.57,.362,1.052,.438,.229,.04,notice(6),.86,milk);
    for(const k of sides)f.block(-3.579+.466*k,.551,1.053,.082,.205,.048,nickel,steel);
    // A freestanding rod cradle and two companion hoop nets.
    for(const x of [3.245,4.655]){
      f.block(x,.061,.157,.131,.122,.751,oak,timber);
      f.block(x,.613,.024,.11,1.137,.093,ash,timber);
    }
    for(const y of [.176,1.071])f.block(3.95,y,.146,1.541,.106,.232,walnut,timber);
    f.block(-4.96,.147,-.297,1.244,.294,.543,d.color,paint);
    f.block(-4.96,.859,-.54,.094,1.451,.082,iron,steel);
    f.block(-4.96,1.282,-.443,1.164,.107,.213,oak,timber);
    for(const k of sides){
      f.pipe([[-4.96+.293*k,1.298,-.395],[-4.96+.293*k,1.298,-.239],[-4.96+.293*k,1.339,-.233]],.019,nickel,steel,1,6);
    }
  }else{
    for(let j=0;j<15;j++){
      f.pitch((j-7)*.384,2.563,-.044,.049,()=>f.block(0,0,0,.022,.062,2.873,nickel,steel));
    }
    for(const k of sides){
      f.pipe([[k*2.34,1.929,.979],[k*2.015,2.289,.979]],.032,ash,timber);
      f.block(.045+k*.635,1.55,-1.003,.036,1.126,.032,nickel,steel);
      f.block(.045,1.55+k*.541,-1.003,1.299,.036,.032,nickel,steel);
      f.block(k*1.433,.731,-.863,1.307,.054,.598,oak,timber);
      for(let i=0;i<4;i++){
        const x=k*(.946+i*.319);
        f.block(x,.829,-.878,.289,.143,.318,i%2?0x993724:0x1e5058,paint);
        f.block(x,.895,-.878,.302,.026,.338,nickel,steel);
        f.panel(x,.816,-.713,.132,.063,.007,notice(i%2?7:6));
      }
    }
    shopCounter(f);
    for(let i=0;i<12;i++)f.block(-2.21+i*.403,1.181,-1.287,.068,2.281,.063,oak,timber);
    f.panel(-4.963,.158,-.015,.431,.219,.024,notice(7),1,iron);
  }
  for(const k of sides)for(let i=0;i<6;i++)for(let j=0;j<4;j++){
    packet(f,(.881+i*.219)*k,1.042+j*.27,i,j,k);
  }
  for(let i=0;i<7;i++){
    const x=3.356+.199*i,z=.152,top=2.558+.667*Math.sin(i*.836);
    if(!f.fine){
      f.pin(x,z,.229,.806,.027,ash,timber,6);
      f.pipe([[x,.805,z],[x,1.149,z],[x+.062,top,z-.14]],.013,i%2?black:vermilion,steel,1,6);
      f.disc(x,.662,.253,.061,.081,i%2?nickel:bronze,steel,8);
    }else{
      f.disc(x,.662,.26,.042,.014,black,steel,8);
      f.pipe([[x,.659,.252],[x+.05,.714,.271],[x+.05,.714,.311]],.009,nickel,steel,1,4);
      for(const k of [.36,.72,.998]){
        const ax=x+.062*k,ay=1.149+(top-1.149)*k,az=.152-.14*k;
        f.pipe([[ax,ay,az],[ax,ay,az+.036]],.006,nickel,steel,1,4);
        f.ring(ax,ay,az+.022,.022,az+.028,.022,nickel,steel,1,6);
      }
      f.pipe([[x,.662,.253],[x,1.15,.184],[x+.062,top,.044]],.0016,milk,canvas,1,4);
    }
  }
  landingNet(f,-5.253,-.281);
  landingNet(f,-4.677,-.281);
}
