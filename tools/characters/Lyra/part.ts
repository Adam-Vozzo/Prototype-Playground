import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { enamel } from '../../../src/prototypes/characters/enamel';

export async function show(data:string, [x,y,d,w,h,scale]:number[]) {
  const {scene}=await new GLTFLoader().loadAsync(data);
  const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
  renderer.setSize(Math.round(w*scale),Math.round(h*scale));
  renderer.setClearColor(0x51494f);
  const camera=new T.OrthographicCamera(-w/400,w/400,h/400,-h/400,0.01,80);
  const center=new T.Vector3(-d/200,(1340-y)/200,(x-735)/200);
  scene.traverse(m=>{if(m instanceof T.Mesh)m.material=enamel(m.material)});
  const frames:Record<string,string>={};
  for (const [key,yaw,tilt] of [['profile',Math.PI/2,0],['front',0,0],['back',Math.PI,0],['angle',.68,.16],['below',1.05,-.45]] as const) {
    camera.position.set(-Math.sin(yaw)*Math.cos(tilt),Math.sin(tilt),Math.cos(yaw)*Math.cos(tilt)).multiplyScalar(16).add(center);
    camera.lookAt(center);
    renderer.render(scene,camera);
    frames[key]=renderer.domElement.toDataURL('image/png').split(',')[1];
  }
  return frames;
}
