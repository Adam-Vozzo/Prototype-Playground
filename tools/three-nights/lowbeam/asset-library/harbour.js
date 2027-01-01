import * as T from 'three';
import { route } from '../../../../src/prototypes/lowbeam/route.ts';
import { pavementTexture,createRoad } from '../../../../src/prototypes/lowbeam/road.ts';
import { createHarbour } from '../../../../src/prototypes/lowbeam/harbour/index.ts';
import { createViaduct } from '../../../../src/prototypes/lowbeam/viaduct.ts';
import { layerStar } from '../../../../src/prototypes/lowbeam/sky.ts';

export function harbourViews() {
  const views=[];
  const pose=(s,eye,target,fov=43)=>({
    s,eye,target,fov,location:route.district(s)+' · '+s+' m'
  });
  const roadside=(s,x,y,at,dx,dy,fov)=>pose(s,route.at(s,x,y).toArray(),route.at(at,dx,dy).toArray(),fov);
  function add(i,...cameras){
    views.push({id:'HB-'+String(i).padStart(2,'0'),scene:'harbour',views:cameras});
  }
  add(1,pose(3860,[1998,76,128],[2134,54,194],48));
  add(2,pose(417,[78,100,-266],[-95,68,-392],48),pose(460,[234,100,-310],[340,57,-386],48));
  add(3,pose(1720,[873,3,-1167],[950,2,-1267],44));
  add(4,pose(1750,[816,68,-1119],[926,52,-1288],47),pose(1700,[924,54,-1237],[875,29,-1291],53));
  add(5,pose(1800,[998,21,-1148],[948,-4,-1256],47));
  add(6,pose(1920,[915,46,-993],[1000,3,-844],44),pose(1996,[989,9,-915],[1034,-1,-880],32));
  add(7,pose(1030,[128,-1,-1004],[127,-7,-1031],36),pose(1021,[111,-7,-1015],[122,-7,-1028],32));
  add(8,pose(1007,[131,2,-1003],[104,-8,-985],39));
  add(9,pose(4525,[1435,-2,359],[1414,-6,356],51));
  add(10,pose(58,[-31,-3,-74],[-50,-9,-61],43),pose(62,[-47,-8,-46],[-54,-8,-55],39));
  add(11,roadside(5578,-7,8.1,5596,-22,5.39,42));
  add(12,roadside(5710,-2.1,8.3,5747,-22,6.9,38),roadside(5781,-8.7,5.85,5770,-22,6.42,37));
  add(13,pose(145,[-171,2,-143],[-130,-7,-161],43));
  add(14,pose(116,[-97,2,-109],[-118,-9,-151],45));
  add(15,roadside(1498,1.7,3.8,1579,0,24,54),roadside(1802,-2.7,2.1,1872,0,18,51));
  add(16,roadside(57,-2.44,2.43,94,0,6,41));
  add(17,roadside(1579,2.53,4.41,1592,5.95,7.99,29),roadside(1580,3.51,1.46,1588,7.1,1.18,38));
  add(18,roadside(308,-3.81,1.73,317,-7.29,2.74,43));
  add(19,roadside(36,-1.47,2.01,51,0,6.41,31));
  add(20,roadside(440,-2.11,1.61,451,0,7.29,34));
  add(21,roadside(4909,2.71,1.74,4927,.24,3.26,48));
  add(22,roadside(3007,-2.78,2.13,3029,-3.35,3.11,48));
  add(23,roadside(1990,-1.4,.67,1998,-.37,.47,39));
  return views;
}

export function harbour(renderer,settings,hdr){
  const scene=new T.Scene();
  scene.background=new T.Color(0x111823);
  scene.fog=new T.FogExp2(0x17202b,.0025);
  const grain=pavementTexture();
  const road=createRoad(scene,grain);
  const structure=createViaduct(scene,grain,road);
  const district=createHarbour(scene,route);
  const sky=layerStar(scene,grain);
  return {
    scene,
    draw(camera,row,view) {
      const {s,seconds=0}=view;
      const drive={s,x:-1.84,brake:0,clock:seconds,speed:0,yaw:0,car:0,vehicles:[]};
      sky.update(camera,seconds);
      district.update(s,seconds,camera);
      road.update(drive,0,settings.wet,true);
      road.uniforms.player.value.w=0;
      road.lamps.lampPos.value.y-=48;
      structure.update(s);
      road.reflect(renderer,camera,hdr?1:0);
    },
    dispose(){
      district.dispose();structure.dispose();road.dispose();sky.dispose();grain.dispose();
    }
  };
}
