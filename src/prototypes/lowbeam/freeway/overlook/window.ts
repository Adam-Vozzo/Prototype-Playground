import { type Kit,both,metal,stone,tyre,rubber,glow,shutter,glass } from '../stations/stock.ts';
import { alloy,back,blue,cast,iron,ivory,orange,signal,turquoise } from './layout.ts';
import { clock,counter,fire,level,panorama,permit,poster,quay,speaker,ticket } from './print.ts';

// Z starts at the back of the wall. Even the front lip and handset must
// fit in the 500 mm between this edge and the swept aisle.
function callbox(f:Kit,detail:boolean){
  if(!detail){
    f.slab(0,1.585,.194,.812,1.122,.225,.046,ivory);
    f.block(-.215,1.58,.311,.291,.897,.029,iron,metal);
    f.panel(.139,1.889,.329,.405,.291,.037,speaker,.46,iron);
    f.block(.139,1.584,.318,.403,.206,.055,blue);
    f.block(.139,1.342,.322,.393,.191,.042,iron,metal);
    f.block(.139,1.348,.361,.321,.067,.049,rubber,tyre);
    f.block(.139,1.403,.347,.311,.017,.023,0xffb469,glow);
    return;
  }
  // End cradles locate the handset clear of the plate. The cable runs
  // between the lower earpiece and the gland above the steel sill.
  for(const sign of both){
    const h=1.586+sign*.323;
    f.block(-.213,h,.343,.186,.155,.079,blue);
    f.block(-.213,h-.069,.376,.212,.023,.125,alloy,metal);
    f.pipe([[-.214,h,.37],[-.214,h,.423]],.083,0x205758,metal,1,12);
    f.pipe([[-.214,h,.418],[-.214,h,.443]],.068,0x326d68,metal,1,12);
  }
  f.pipe([[-.214,1.273,.414],[-.214,1.414,.444],[-.214,1.779,.444],[-.214,1.905,.414]],.039,0x376e68,metal,9,10);
  f.pipe([[-.21,1.204,.412],[-.23,1.119,.422],[-.334,1.083,.397],[-.463,1.184,.28],
    [-.46,1.296,.227],[-.403,1.337,.193]],.014,rubber,tyre,16);
  for(let j=0;j<7;j++)f.block(-.014+.049*j,1.585,.356,.028,.133,.025,0x84ffbc,signal);
  f.panel(.118,1.273,.394,.236,.11,.012,ticket,0,ivory);
  for(const x of [-.348,.345])for(const h of [1.083,2.061]){
    f.ring(x,h,.304,.013,.313,0,iron,metal,1,6);
  }
}

function display(f:Kit,detail:boolean){
  if(!detail){
    f.block(0,1.728,.101,1.83,1.243,.048,0xa7835b);
    f.panel(-.372,1.709,.179,.707,.891,.061,poster,.591,iron);
    f.panel(.362,2.019,.176,.463,.378,.065,permit,.378,blue);
    f.block(.427,1.542,.222,.642,.047,.204,iron,metal);
    return;
  }
  for(const x of [-.628,-.134])f.block(x,2.151,.184,.118,.044,.019,0xcfbb88);
  // Night permits slip into the rails of the pigeonholes. Keep a gap
  // in the last row where a driver has already collected a tag.
  for(let i=0;i<2;i++){
    f.block(.421,1.166+i*.187,.194,.716,.024,.158,iron,metal);
    for(let j=0;j<2;j++){
      if(i===0&&j===1)continue;
      const x=.243+j*.34,y=1.268+i*.187;
      f.panel(x,y,.222,.263,.123,.107,ticket,.343,ivory);
      f.block(x,y-.071,.249,.301,.043,.041,turquoise);
    }
  }
  for(const x of [.166,.393,.621]){
    f.tube(x,1.566,x,1.708,.044,.041,x<.35?orange:blue,10,.238);
    f.tube(x,1.692,x,1.717,.044,.044,alloy,10,.238);
    f.ring(x,1.636,.282,.024,.286,0,ivory,1,1,10);
  }
}

function nightWindow(f:Kit,detail:boolean){
  if(!detail){
    f.block(0,.484,.166,9.39,1.001,.248,cast,stone);
    f.block(0,2.67,.06,9.387,3.398,.084,0x6b6560,stone);
    f.block(0,3.417,.174,9.386,1.918,.224,ivory,stone);
    for(const x of [-4.52,-.067,4.512])f.block(x,1.706,.188,.336,1.54,.254,blue);
    for(const x of [-2.293,2.253]){
      f.block(x,1.035,.262,4.295,.118,.401,alloy,metal);
      f.block(x,2.431,.246,4.297,.152,.346,turquoise);
      f.block(x,2.346,.324,3.881,.038,.122,0xffc283,glow);
      for(const s of both)f.block(x+s*2.032,1.721,.28,.081,1.324,.157,alloy,metal);
      f.block(x,.811,.309,4.169,.206,.062,turquoise);
      f.block(x,.689,.305,4.169,.052,.053,orange);
    }
    f.block(-2.263,3.102,.312,4.143,1.064,.137,blue);
    f.panel(-2.263,3.106,.405,3.817,.919,.045,counter,.734,blue);
    f.block(2.255,3.1,.306,4.134,1.049,.141,0x738586,shutter);
    f.panel(2.738,1.729,.146,2.824,1.194,.056,panorama,.728,blue);
    f.panel(.811,1.936,.128,.827,.488,.042,level,.62,blue);
    f.panel(.811,1.438,.124,.787,.367,.035,ticket,.42,iron);
    f.block(-3.612,1.73,.171,1.161,1.23,.174,0x2c4347,shutter);
    f.panel(-3.603,1.892,.288,.561,.561,.063,clock,.566,iron);
    f.panel(-3.611,1.336,.29,.809,.373,.052,level,.525,blue);
    f.set(0,0,.012,Math.PI,()=>f.panel(0,2.83,.001,5.471,.687,.099,quay,.371,iron));
  }else{
    for(const x of [-4.511,-.059,4.501]){
      f.block(x,2.244,.317,.172,4.024,.084,0x415156,metal);
      for(const h of [.283,2.482,4.117])f.block(x,h,.379,.206,.057,.071,alloy,metal);
    }
    for(const x of [-2.289,2.246]){
      for(let i=0;i<11;i++)f.block(x-1.857+i*.369,.326,.296,.018,.652,.019,iron,metal);
      f.block(x,.971,.418,4.193,.041,.109,rubber,tyre);
      f.block(x,3.908,.296,4.234,.061,.05,orange);
      for(const side of both)f.block(x+side*1.742,2.391,.408,.084,.193,.081,iron,metal);
    }
    for(const x of [-1.013,.308,4.198])f.block(x,1.722,.297,.044,1.269,.118,alloy,metal);
    f.block(1.272,1.722,.205,.044,1.269,.206,alloy,metal);
    for(const x of [1.33,3.14]){
      f.block(x,3.114,.389,1.677,.796,.051,blue);
      for(let j=0;j<8;j++)f.block(x,2.808+.093*j,.431,1.554,.04,.072,iron,metal);
    }
    f.block(-2.969,1.723,.299,.046,1.268,.127,alloy,metal);
    for(const x of [-2.72,-1.922])f.block(x,1.746,.209,.043,1.221,.14,iron,metal);
    // Drain the drip lip into the service trunk at the end of the case.
    f.pipe([[-4.451,.108,.398],[-4.451,.752,.398],[-4.39,.945,.394],[-4.333,1.007,.39]],.034,iron,metal,6);
  }
  f.set(-2.398,0,0,0,()=>callbox(f,detail));
  f.set(-1.043,0,0,0,()=>display(f,detail));
}

// The feet straddle the kerb beam. The open-front case protects the
// bottle under a glazed indicator strip, behind the bumper line.
function cabinet(f:Kit,detail:boolean){
  if(!detail){
    for(const k of both)f.block(k*.304,-.011,.255,.117,.452,.137,iron,metal);
    f.block(0,1.037,.089,.883,1.836,.132,0x803324);
    f.block(0,1.155,.16,.723,.849,.033,0x2a3537);
    f.block(0,.434,.229,.879,.613,.214,0xa63828);
    f.block(0,1.748,.229,.879,.401,.214,0x803324);
    for(const k of both)f.block(k*.392,1.144,.236,.109,.831,.19,0x933627);
    f.block(0,1.705,.333,.611,.203,.029,0x20414a,glass);
    f.block(0,1.664,.334,.752,.177,.032,ivory);
    f.panel(0,1.667,.355,.468,.158,.009,fire,.65,iron);
    f.block(0,1.865,.324,.185,.054,.089,0xff5024,glow);
    return;
  }
  f.tube(-.059,.742,-.059,1.287,.132,.132,0xbb3727,12,.315);
  f.tube(-.059,1.287,-.059,1.376,.132,.046,0xbb3727,12,.315);
  f.tube(-.059,.856,-.059,1.014,.134,.134,ivory,12,.315);
  f.block(-.059,1.395,.316,.079,.083,.091,iron,metal);
  f.block(-.003,1.446,.328,.243,.045,.079,rubber,tyre);
  f.pipe([[-.087,1.39,.313],[-.241,1.288,.347],[-.257,.933,.333],[-.24,.791,.341]],.017,rubber,tyre,9);
  for(const y of [.793,1.501])f.block(-.381,y,.291,.042,.187,.072,alloy,metal);
  f.pipe([[.304,.979,.317],[.304,.997,.405],[.304,1.233,.405],[.304,1.261,.318]],.017,alloy);
}

export function fittings(f:Kit,detail:boolean){
  f.set(0,0,back,0,()=>nightWindow(f,detail));
  for(const k of both)f.set(k*10.914,.656,back,0,()=>cabinet(f,detail));
}
