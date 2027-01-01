import { createPass, preparePass } from '../../../../src/prototypes/lowbeam/ridge/index.ts';
import { ridge } from '../../../../src/prototypes/lowbeam/ridge/route.ts';
import { pavementTexture } from '../../../../src/prototypes/lowbeam/road.ts';

// Every kilometre stone is measured in the ascending direction. Beyond
// the finish line both aprons are still built and can be inspected.
export function passViews(){
  const rows=[];
  function add(number,group,name,source,...shots){
    const id='MT-'+String(number).padStart(2,'0');
    const views=shots.map(([s,x,y,at,side,h,fov=46])=>({
      s,x,eye:ridge.at(s,x,y).toArray(),target:ridge.at(at,side,h).toArray(),fov,location:'Nami Pass · '+Math.round(s)+' m'
    }));
    rows.push({id,name,group,source:'ridge/'+source+'.ts',scene:'pass',category:'Ridge',views});
  }
  const hamlet=(i,name,source,...shots)=>add(i,'Village',name,'hamlet/'+source,...shots);
  hamlet(1,'Mill Village lower lane','village',[637,2.3,4.2,660,-13.3,3],[669,-1.8,1.62,686,-12.8,2.45]);
  hamlet(2,'Yamaguchi store','houses',[1120,-3.86,1.5,1112,-10.72,2.53,56]);
  hamlet(3,'Namioto inn','inn',[866,1.84,3.61,878,-14.31,3.59,43],[874.58,-5.39,1.86,877,-9.77,2.275,44]);
  hamlet(4,'Sugisawa mill','mill',[734,2.03,3.64,745,-15.95,3.54],[756,-3.15,1.58,745,-15.6,3.3]);
  hamlet(5,'Shiomi ice works','breakwater',[9,1.2,3.21,19.67,-14.96,3]);
  hamlet(6,'Slipway and skiff','slipway',[38.1,-4,2.53,43.1,-11.62,1.59],[54,-4.3,2.22,48.86,-13.24,2]);
  hamlet(7,'Namimori shrine','shrine',[5033.23,2.85,2.01,5033.2,-13.22,3.45,48],[5023,-1.22,1.73,5033,-10.6,2.83,43]);
  hamlet(8,'Mill Village spring lane','village',[957,2.34,4.2,941,-11.5,2.68]);
  hamlet(9,'Thatched tea room','summit',[5927,.5,3.15,5938,-14.99,3.6],[5938.46,-5.28,2.317,5938,-9.71,2.381,31]);
  hamlet(10,'Summit relay','relay',[5871,-3.1,8.37,5891,-15.81,15.82,72],[5864,-3.82,13.59,5883,-15.23,15.44,66]);
  hamlet(11,'Relay service hut','relay',[5865,-3.6,1.61,5876,-13.9,2.6,47]);
  add(12,'Roadside','Start and finish gates','signs',[5987,-1.8,1.95,6000,0,3.9,42],[-14,-2,2,0,0,4,45]);
  hamlet(13,'Namiura fishery','breakwater',[-47,1.31,4.37,-38.73,-15.31,2.57]);
  hamlet(14,'Pickup and fish crates','workyard',[35.86,-4.79,2.17,31.08,-10.43,1.12,31]);
  hamlet(15,'Log yard and loader','mill',[724,-3.81,1.93,728.7,-10.41,1.66,32],[712,-3.21,1.67,715,-12,.97,35]);
  hamlet(16,'Drinks and vending','fixtures',[948.7,-3.45,1.34,952,-7.199,1.417,42]);
  hamlet(17,'Lookout and binoculars','summit',[5819.5,-3.9,2.24,5824,-13.62,1.9,38]);
  hamlet(18,'Last light shelter','summit',[6064,1.43,3.78,6074,-14.71,3.3]);
  hamlet(19,'Washing basin','shrine',[5037,-5,1.72,5040.22,-11.41,1.52,31]);
  hamlet(20,'Hill gardens','garden',[793,.926,3.1,790,-11.03,2.88,44],[885,-4.86,1.211,885.17,-8.05,.541,29]);
  hamlet(21,'Timber and plaster houses','houses',[792,-1.4,2.6,805,-14.42,2.99],[817,1,2.1,823,-13.68,3.2]);
  hamlet(22,'Service poles and wires','lines',[859,-2.34,5.1,866,-7,8.1,33]);
  add(23,'Roadside','Kite Bridge','kite',[2840,-2.1,5.3,2942,0,13,39],[3072,3.4,2.02,3021,-1.2,8.8,48]);
  add(24,'Roadside','Asphalt and edge paint','asphalt',[3498,-1.8,2.13,3507,0,.2,45]);
  add(25,'Roadside','Wire rope barriers','shoulder',[5681,3.66,1.44,5684,5.14,.66,46]);
  add(26,'Roadside','Concrete parapets','shoulder',[164,3.22,1.3,167,5.16,.52]);
  add(27,'Roadside','Corrugated steel rail','shoulder',[1430,3.3,1.52,1434,5.1,.57]);
  add(28,'Roadside','Sector and split boards','signs',[1190,-2.6,1.54,1196,-5.78,2.19,27],[1494,-2.62,1.64,1500,-5.4,2.096,24]);
  const bend=ridge.turns.find(b=>b.arc>130);
  const mid=(bend.start+bend.end)/2;
  add(29,'Roadside','Convex mirrors and chevrons','signs',[mid-4,-2.21,1.79,mid,-5.36,2.83,31],[mid-75,-1.7,2.01,mid-40,-4.83,1.82]);
  add(30,'Roadside','Hairpin warnings','signs',[bend.start-110,-2.4,1.64,bend.start-104,-5.353,2.23,25]);
  add(31,'Landscape','Cloud Forest canopy','forest/crown',[3413,-2.1,2.65,3448,-3.92,6.6,56],[3611,-3.1,1.9,3619,-11.2,6.92,55]);
  add(32,'Landscape','Bluff and rock cuts','land/rocks',[3204,1.18,2.84,3217,-11,4.02,51],[4704,2.21,3.71,4720,-14.61,4.632,53]);
  add(33,'Landscape','Bay and headlands','horizon/bay',[173,2.47,2.3,199,65,4.86,46]);
  add(34,'Landscape','First light','horizon/sky',[5720,2.1,3.35,5746,21.63,8.14,52]);
  return rows;
}

export async function mountain(){
  await preparePass();
  const grain=pavementTexture();
  const pass=createPass(grain,null);
  return {
    scene:pass.scene,
    draw(camera,row,view){
      const s=view.s;
      const d={road:ridge,rally:{road:ridge},s,x:-1.94,yaw:0,speed:0,clock:1.2,gas:0,brake:0,car:0};
      pass.update(d,camera,{quality:2,wet:.55,motion:1});
      pass.surface.lights.player.value.set(68,s,0,0);
      pass.surface.lights.lampPos.value.y-=48;
      return pass.glaze.draw;
    },
    dispose(){pass.dispose();grain.dispose();}
  };
}
