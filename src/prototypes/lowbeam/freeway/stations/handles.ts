import { Kit, charcoal, deep, enamel, fuelLamp, grey, metal, repairLamp, rubber, spareLamp, tyre, zinc, both } from './stock.ts';
import { owl, wrench } from './print.ts';

const amber=0xffb81e, mint=0x65e5b2, brass=0xe6a546;
type Point=[number,number,number];

// A convex octagonal casting with a rolled rim facing the customer.
function casting(f:Kit,profile:[number,number][],z:number,depth:number,color:number) {
  const cx=profile.reduce((sum,p)=>sum+p[0],0)/8;
  const cy=profile.reduce((sum,p)=>sum+p[1],0)/8;
  const back=profile.map(([x,y]):Point=>[x,y,z-depth]);
  const rim=profile.map(([x,y]):Point=>[x,y,z-.012]);
  const face=profile.map(([x,y]):Point=>[x*.85+cx*.15,y*.85+cy*.15,z]);
  for (let i=0;i<8;i++) {
    const j=(i+1)%8;
    f.quad(back[i],back[j],rim[j],rim[i],color,enamel);
    f.quad(rim[i],rim[j],face[j],face[i],color,enamel);
  }
  for (const ring of [face,back]) for (let i=1;i<7;i+=2) {
    f.quad(ring[0],ring[i],ring[i+1],ring[i+2],color,enamel);
  }
}

function socket(f:Kit,service:boolean,active:boolean) {
  // The projecting metal lips sit below the 180 mm illuminated label.
  f.block(0,1.009,.031,.418,.466,.047,rubber,tyre);
  for (const k of both) {
    f.block(k*.208,1.004,.074,.018,.471,.101,grey,metal);
    f.block(k*.196,1.003,.118,.013,.428,.016,zinc,metal);
    f.block(k*.162,.813,.062,.025,.026,.034,zinc,metal);
  }
  f.block(0,.784,.073,.428,.031,.102,grey,metal);
  f.block(0,1.236,.074,.428,.026,.092,grey,metal);
  f.block(0,.781,.126,.256,.009,.012,service?mint:amber);
  f.block(0,.994,.062,.212,.366,.029,charcoal);
  f.pipe([[-.155,1.185,.049],[-.155,1.185,.102]],.037,zinc,metal,1,12);
  f.pipe([[-.155,1.185,.097],[-.155,1.185,.11]],.032,deep,metal,1,12);
  const lamp=active?(service?repairLamp:fuelLamp):spareLamp;
  f.pipe([[-.155,1.185,.106],[-.155,1.185,.12]],.027,service?mint:amber,lamp,1,12);
}

function nozzle(f:Kit) {
  // The steel nose slips back into a cuff above the trigger.
  f.pipe([[.066,1.177,.047],[.066,1.177,.102]],.047,grey,metal,1,10);
  f.pipe([[.066,1.177,.098],[.066,1.177,.112]],.041,rubber,tyre,1,10);
  f.pipe([[.066,1.177,.093],[.066,1.177,.151],[.043,1.161,.178],
    [.003,1.13,.178]],.021,zinc,metal,6);
  f.pipe([[.012,1.139,.177],[.034,1.155,.177]],.032,brass,metal);
  casting(f,[[-.108,1.089],[-.104,1.137],[-.062,1.17],[.003,1.17],
    [.044,1.132],[.034,1.103],[-.029,1.049],[-.085,1.047]],.228,.105,amber);
  f.panel(-.035,1.113,.235,.063,.062,.01,owl,.384);
  f.pipe([[-.071,1.074,.173],[-.066,1.031,.173],[-.036,.966,.173],
    [.019,.868,.173],[.036,.838,.173]],.046,amber,enamel,9,10);
  for (let i=0;i<4;i++) {
    const h=.909+i*.021,x=.019-(h-.868)*.559;
    f.pipe([[x-.032,h-.018,.192],[x-.016,h-.009,.215],
      [x+.006,h+.003,.22],[x+.028,h+.016,.204]],.0045,0xcf8713,enamel,4,6);
  }
  f.pipe([[-.014,1.101,.17],[.088,1.071,.17],[.125,1.035,.17],
    [.125,.959,.17],[.091,.911,.17],[.016,.904,.17]],.016,grey,metal,10);
  f.pipe([[-.007,1.086,.172],[.026,1.026,.172],[.047,.969,.172],
    [.083,.948,.172]],.013,zinc,metal,6,6);
  f.pipe([[.03,.849,.173],[.052,.811,.173]],.041,charcoal,tyre);
  f.pipe([[.049,.817,.173],[.066,.787,.173]],.04,zinc,metal,1,6);
  f.pipe([[.063,.794,.173],[.083,.744,.162]],.03,rubber,tyre);
  f.pipe([[.07,.778,.169],[.078,.758,.165]],.037,brass,metal,1,6);
}

function airWrench(f:Kit) {
  // A short pneumatic impact gun with a stepped anvil and brass inlet.
  f.pipe([[-.16,1.095,.162],[-.096,1.095,.162]],.055,grey,metal,1,10);
  f.pipe([[-.149,1.095,.162],[-.135,1.095,.162]],.058,rubber,tyre,1,10);
  casting(f,[[-.126,1.049],[-.126,1.148],[-.092,1.175],[.028,1.175],
    [.062,1.146],[.062,1.066],[.023,1.028],[-.091,1.028]],.225,.121,mint);
  f.panel(-.04,1.103,.231,.086,.086,.011,wrench,.421);
  for (let i=0;i<3;i++) f.block(-.094,1.079+i*.022,.225,.012,.011,.006,deep);
  f.pipe([[.049,1.102,.16],[.089,1.102,.16]],.053,deep,metal,1,10);
  f.pipe([[.089,1.102,.16],[.121,1.102,.16]],.039,zinc,metal);
  f.pipe([[.119,1.102,.16],[.139,1.102,.16]],.023,charcoal,metal,1,6);
  f.pipe([[.138,1.102,.16],[.183,1.102,.16]],.032,zinc,metal,1,6);
  f.block(.157,1.1,.078,.074,.069,.079,grey,metal);
  f.block(.038,.982,.154,.04,.055,.049,brass);
  casting(f,[[-.081,1.055],[.01,1.055],[.049,.964],[.067,.876],
    [.062,.839],[-.057,.839],[-.075,.908],[-.083,1.013]],.199,.092,mint);
  f.block(-.006,.934,.167,.072,.122,.081,charcoal,tyre);
  for (let i=0;i<4;i++) f.block(-.006,.892+i*.028,.211,.058,.01,.009,grey,tyre);
  f.block(0,.842,.155,.151,.026,.103,deep,metal);
  f.pipe([[.011,.84,.158],[.011,.799,.158]],.035,zinc,metal,1,6);
  f.pipe([[.011,.804,.158],[.011,.749,.158]],.031,brass,metal,1,10);
  f.pipe([[.011,.788,.158],[.011,.767,.158]],.035,grey,metal);
}

function hose(f:Kit,service:boolean) {
  const start=service?.541:.153,side=service?1.097:1.344,top=service?.563:.819;
  const z=service?.102:.159,low=service?.516:.334,span=side-start;
  f.pipe([[start,.753,.159],[start+.069*span,.749+(low-.749)*.52,z],
    [start+.242*span,low+.037,z],[start+.59*span,low,z-.004],
    [start+.86*span,low+.141,z-.012],[side,.975,z-.072],
    [side,1.932,z-.157],[side-.056,2.296,z-.237],[(side+top)*.5,2.365,-.233],
    [top+.041,2.381,-.27],[top,2.421,-.275]],service?.02:.029,rubber,tyre,34);
  f.pipe([[top,2.389,-.275],[top,2.513,-.275]],.049,charcoal,metal);
  f.pipe([[top,2.38,-.275],[top,2.408,-.275]],.047,zinc,metal,1,6);
  f.pipe([[top,2.405,-.275],[top,2.448,-.275]],.051,service?mint:amber,enamel);
  f.pipe([[top,2.448,-.275],[top,2.481,-.275]],.063,zinc,metal,1,6);
}

export function handles(f:Kit,active:boolean) {
  for (const service of [false,true]) {
    f.set(service?.53:.07,0,0,0,()=>{
      socket(f,service,active);
      if (service) airWrench(f); else nozzle(f);
    });
    hose(f,service);
  }
}
