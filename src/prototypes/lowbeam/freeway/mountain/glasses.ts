import { Yard,ash,black,bronze,glass,iron,nickel,paint,rubber,sides,steel } from '../waysides/joinery.ts';
import { pressed,spun } from '../waysides/fitout.ts';
import { signs } from './panels.ts';
import { crown,lookout,telescope } from './lookout.ts';

const teal=0x286065,cast=0xb8bcb3,enamel=0x233c41;
const wrinkle=26,optic=27;

// A retired coin viewer. The pivot axis passes through the optical body,
// with two small lenses facing the walker and the sun hoods out over the sea.
export function fieldGlasses(f:Yard){
  const {x,z,eye,yaw,pitch}=telescope;
  f.set(-z-lookout.s,crown,x,Math.PI/2-yaw,()=>{
    const n=f.fine?24:8;
    spun(f,0,0,0,[[0,.287],[.025,.287],[.033,.267],[.033,0]],iron,steel,n);
    spun(f,0,0,0,[[.032,.19],[.072,.169],[.125,.13],[.158,.12],[.954,.096],[1.02,.114],[1.056,.114],[1.056,0]],teal,wrinkle,n);
    for(const h of [.133,.963,1.034])f.pin(0,0,h,h+.016,h<.3?.143:.12,nickel,steel,n);
    f.pin(0,0,1.047,1.107,.076,black,rubber,n);
    f.pin(0,0,1.088,1.138,.109,nickel,steel,n);
    f.slab(0,1.156,0,.512,.092,.158,.033,teal,wrinkle);
    if(f.fine){
      // Azimuth scale wrapped directly around the lower bearing.
      f.pin(0,0,1.059,1.092,.097,iron,paint,32);
      for(let i=-12;i<=12;i++)f.set(0,1.09,0,i*.116,()=>{
        const h=i%4===0?.02:.011;
        f.block(0,-h*.5,-.097,.002,h,.002,i===0?0xff8764:ash,paint);
      });
      f.block(0,1.123,-.113,.006,.028,.008,0xa14a25,paint);
      for(const s of sides){
        f.disc(s*.19,1.156,-.077,.018,.009,nickel,steel,6);
        f.disc(s*.19,1.156,-.085,.008,.002,iron,steel,6);
        f.block(s*.189,1.209,0,.041,.024,.122,iron,steel);
      }
      f.block(0,1.158,-.08,.233,.052,.005,enamel,paint);
      f.block(0,1.17,-.084,.197,.003,.005,bronze,steel);
      for(let i=-8;i<=8;i++)f.block(i*.01,1.151,-.086,.0024,i%4===0?.025:.012,.006,ash,paint);
    }
    if(f.fine){
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4,u=.231*Math.sin(a),v=.231*Math.cos(a);
        f.pin(u,v,.033,.04,.025,black,rubber);
        f.pin(u,v,.04,.067,.019,nickel,steel,6);
      }
      // Recessed access door and the old coin return, now blanked off.
      f.set(0,.654,-.036,Math.PI,()=>{
        pressed(f,0,0,.125,.173,.331,.13,enamel,paint,.013);
        pressed(f,0,0,.13,.157,.316,.012,cast,steel);
        f.panel(0,.067,.132,.137,.107,.001,signs.optics,.057,iron);
        pressed(f,0,-.061,.153,.097,.05,.024,iron,paint);
        f.block(0,-.062,.155,.065,.011,.004,black,rubber);
        for(const a of sides)for(const b of sides)f.disc(.061*a,.139*b,.134,.006,.007,iron,steel,6);
      });
    }
    for(const s of sides){
      f.slab(s*.218,1.341,0,.064,.418,.138,.024,teal,wrinkle);
      f.set(s*.218,eye,0,s*Math.PI/2,()=>{
        f.disc(0,0,.041,.079,.104,teal,paint,n);
        f.disc(0,0,.057,.061,.017,nickel,steel,n);
        f.disc(0,0,.064,.049,.009,iron,steel,n);
        if(f.fine){
          f.disc(0,0,.07,.023,.009,bronze,steel,8);
          for(let i=-4;i<=4;i++){
            const a=i*.256;
            f.block(.039*Math.sin(a),.039*Math.cos(a),.065,.003,i===0?.011:.006,.004,ash,paint);
          }
        }
      });
    }
    f.pitch(0,eye,0,-pitch,()=>{
      f.set(0,0,0,Math.PI,()=>{
        // The retaining plate faces the eye. The top slopes down into a
        // rain lip at the objectives and the eyecups seal on the dark side.
        pressed(f,0,.002,.105,.357,.243,.206,cast,steel,.028);
      });
      f.slab(0,-.018,-.084,.332,.188,.089,.028,iron,paint);
      f.block(0,-.007,-.132,.327,.018,.009,bronze,steel);
      for(const s of sides){
        // Shaded retaining rings, filters and moulded rubber eyecups.
        f.set(.087*s,0,0,0,()=>{
          if(f.fine){
            f.slab(0,.126,-.017,.09,.01,.123,.01,iron,wrinkle);
            for(let k=0;k<6;k++)f.block(0,.133,-.056+.016*k,.062,.005,.007,black,rubber);
          }
        });
        f.pitch(.087*s,.023,0,Math.PI/2,()=>{
          spun(f,0,0,0,[[.084,.077],[.111,.078],[.12,.071],[.235,.071],[.242,.072]],enamel,paint,n);
          f.pin(0,0,.226,.245,.075,nickel,steel,n);
          f.pin(0,0,.245,.248,.065,0x27344c,glass,n);
          spun(f,0,0,0,[[.248,.064],[.253,.046],[.257,.023],[.258,0]],0x141d28,optic,n);
          if(f.fine){
            spun(f,0,0,0,[[.249,.064],[.284,.064],[.284,.069],[.244,.069]],black,rubber,n);
            f.pin(0,0,.149,.166,.072,bronze,steel,n);
          }
        });
        f.pitch(.039*s,.024,0,-Math.PI/2,()=>{
          spun(f,0,0,0,[[.12,.044],[.143,.04],[.167,.033],[.199,.033],[.202,.027],[.197,.025]],black,rubber,n);
          f.pin(0,0,.156,.166,.036,cast,steel,n);
          f.pin(0,0,.183,.19,.024,0x153044,glass,n);
          spun(f,0,0,0,[[.19,.024],[.191,.02],[.193,.011],[.1935,0]],0x0b2738,optic,n);
          if(f.fine)for(const y of [.17,.177,.184])f.pin(0,0,y,y+.003,.0345,0x494a50,rubber,n);
        });
        const h=s*.158;
        f.pipe([[s*.129,-.024,-.111],[h,-.038,-.181],[s*.19,-.043,-.234],[s*.19,-.143,-.255],[s*.17,-.168,-.241],[s*.131,-.1,-.063]],.012,nickel,steel,f.fine?21:1);
        f.pitch(s*.191,-.095,-.246,.173,()=>{
          spun(f,0,0,0,[[-.056,.011],[-.053,.018],[-.049,.02],[.05,.02],[.054,.018],[.056,.012]],black,rubber,f.fine?12:6);
          if(f.fine){
            for(let k=-2;k<=2;k++)f.pin(0,0,k*.017-.002,k*.017+.002,.021,0x343a41,rubber,10);
            for(const j of sides)f.pin(0,0,j*.05-.005,j*.05+.005,.0215,cast,steel,12);
          }
        });
        if(f.fine){
          for(const j of sides)f.disc(s*.136,j*.062,-.127,.006,.008,nickel,steel,6);
          for(const j of sides)f.block(s*.136,j*.062,-.136,.008,.0015,.002,black,rubber);
          f.disc(.085*s,-.047,-.126,.011,.007,enamel,wrinkle,n);
          f.disc(.085*s,-.047,-.133,.005,.003,cast,steel,6);
        }
      }
      f.disc(0,-.062,-.106,.033,.05,black,rubber,n);
      f.disc(0,-.062,-.155,.023,.006,bronze,steel,n);
      if(f.fine){
        f.disc(0,-.062,-.16,.016,.003,enamel,paint,n);
        f.block(0,-.062,-.164,.003,.023,.003,ash,paint);
        for(let i=0;i<28;i++){
          const a=i*Math.PI/14;
          f.block(.032*Math.cos(a),-.062+.032*Math.sin(a),-.146,.004,.004,.026,0x656972,steel);
        }
      }
    });
  });
}
