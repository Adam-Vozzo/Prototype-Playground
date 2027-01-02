import * as THREE from 'three';
import { rain } from '../cars/finish-detail';
import { makeAtlas } from './atlas';
import { Panels } from './mesh';
import { shapes, lengthOf } from './dimensions';
import { body } from './body';
import { cabin } from './cabin';
import { fascia } from './fascia';
import { runningGear } from './wheels';
import { freight } from './truck';
import { contactMaterial, nightMaterial } from './lighting';

/** Stationary fixtures, in metres relative to the parked car. */
export type FleetLamp = { position: THREE.Vector3; color: THREE.Color; power: number };

/** Rigid transform in metres, centred on the road with -Z forward and +X right. */
export type FleetCar = {
  matrix: THREE.Matrix4;
  /** 0 hatch, 1 sedan, 2 taxi, 3 wagon, 4 courier van, 5 box truck. */
  kind: number;
  /** Packed sRGB 0xRRGGBB. */
  paint: number;
  /** Streetlight intensity from 0 to 1. */
  light: number;
  /** Stop lamps, 0 or 1. */
  brake: number;
  /** Metres per second. */
  speed: number;
  /** Stable traffic identity, independent of draw order and camera. */
  id?: number;
  /** Local left = -1, off = 0, local right = 1. */
  signal?: number;
  /** Fraction retained when a trailing vehicle obstructs a chase lens. */
  visibility?: number;
  parked?: boolean;
  /** The two sides of a parking row stay lit even when the player walks away. */
  fixtures?: readonly FleetLamp[];
  /** Station offset, lane, yaw and the local canopy's signed sRGB accent. */
  bay?: THREE.Vector4;
};

// Each flasher relay has a slightly different period. Sample the same
// filament rise and decay when paused, seeking or returning to the mirror.
function flasher(car:FleetCar,seconds:number) {
  if(!car.signal) return 0;
  const id=car.id??0;
  const period=.663+(id%9)*.008;
  const cycle=seconds/period+id*.381966;
  const t=(cycle-Math.floor(cycle))*period;
  return Math.sign(car.signal)*Math.max(0,Math.min(1,t/.035,(period*.56-t)/.066));
}

function dynamic(count:number, width:number) {
  return new THREE.InstancedBufferAttribute(new Float32Array(count*width),width)
    .setUsage(THREE.DynamicDrawUsage);
}

function upload(attribute:THREE.InstancedBufferAttribute,count:number) {
  attribute.clearUpdateRanges();
  attribute.addUpdateRange(0,count*attribute.itemSize);
  attribute.needsUpdate=true;
}

// Keep a whole emitter in one attribute. Half-unit RGB steps fit exactly in
// 24 bits, including the high-power sodium fittings at the ends of the row.
function lampData(attribute:THREE.InstancedBufferAttribute,index:number,lamp?:FleetLamp) {
  if(!lamp) { attribute.setXYZW(index,0,0,0,0); return; }
  const {position:p,color:c,power}=lamp;
  const r=Math.round(c.r*power*2), g=Math.round(c.g*power*2), b=Math.round(c.b*power*2);
  attribute.setXYZW(index,p.x,p.y,p.z,65536*r+256*g+b);
}

// One shared phase and one shadow per vehicle. In the narrow overlap both
// meshes get the same coverage value and draw complementary sets of pixels.
const fullDetail=30, lastDetail=38;
export function createFleet(scene:THREE.Scene,capacity:number) {
  const atlas=makeAtlas();
  const beads=rain();
  const road=nightMaterial(atlas);
  const close=nightMaterial(atlas,beads);
  const shade=contactMaterial();
  function batch(shape:typeof shapes[number],near:boolean) {
    const panels=new Panels(near);
    body(panels,shape);
    cabin(panels,shape);
    fascia(panels,shape);
    if(shape.kind===5) freight(panels,shape);
    runningGear(panels,shape);
    const geometry=panels.build();
    const traffic=dynamic(capacity,4);
    geometry.setAttribute('traffic',traffic);
    const coverage=dynamic(capacity,4);
    geometry.setAttribute('coverage',coverage);
    const key=near?dynamic(capacity,4):undefined;
    const fill=near?dynamic(capacity,4):undefined;
    const bay=near?dynamic(capacity,4):undefined;
    if(key&&fill&&bay){
      geometry.setAttribute('parkKey',key);
      geometry.setAttribute('parkFill',fill);
      geometry.setAttribute('parkBay',bay);
    }
    const mesh=new THREE.InstancedMesh(geometry,near?close:road,capacity);
    mesh.name='Traffic • '+shape.label+(near?' • close':'');
    mesh.count=0;
    mesh.visible=false;
    mesh.frustumCulled=false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const colors=dynamic(capacity,3);
    mesh.instanceColor=colors;
    scene.add(mesh);
    return {mesh,traffic,colors,coverage,key,fill,bay};
  }
  const distant=shapes.map(shape=>batch(shape,false));
  const nearby=shapes.map(shape=>batch(shape,true));
  const batches=[...distant,...nearby];
  const plane=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  const footprint=dynamic(capacity,4);
  const shadow=dynamic(capacity,3);
  plane.setAttribute('footprint',footprint);
  plane.setAttribute('shadow',shadow);
  const contact=new THREE.InstancedMesh(plane,shade,capacity);
  contact.count=0;
  contact.name='Traffic • contact';
  contact.visible=false;
  contact.frustumCulled=false;
  contact.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(contact);
  const color=new THREE.Color();
  const fleetWhite=new THREE.Color(0xf0efe7);
  const spin=new WeakMap<THREE.Matrix4,{last:number; angle:number}>();
  const centre=new THREE.Vector3();

  function submit(batch:typeof batches[number],car:FleetCar,phase:number,relay:number,detail:number) {
    const {mesh,traffic,colors,coverage,key,fill,bay}=batch;
    const index=mesh.count++;
    mesh.setMatrixAt(index,car.matrix);
    coverage.setXYZW(index,car.visibility??1,relay,detail,car.kind);
    colors.setXYZ(index,color.r,color.g,color.b);
    traffic.setXYZW(index,car.light,car.parked?-1:car.brake,car.speed,phase);
    if(key&&fill&&bay){
      lampData(key,index,car.fixtures?.[0]);
      lampData(fill,index,car.fixtures?.[1]);
      if(car.bay)car.bay.toArray(bay.array,index*4);
      else bay.setXYZW(index,0,0,0,0);
    }
  }

  function update(vehicles:readonly FleetCar[],seconds:number,eye?:THREE.Vector3,wet=0):void {
    close.uniforms.wet.value=wet;
    for(const batch of batches) batch.mesh.count=0;
    let count=0;
    for(let i=0;i<vehicles.length&&count<capacity;i++) {
      const car=vehicles[i];
      const shape=shapes[car.kind];
      if(!shape) continue;
      // The eye is the main camera, including on foot. Reuse its selection
      // for mirrors and wet pavement. An unlocated model study gets the close mesh.
      const d2=eye?centre.setFromMatrixPosition(car.matrix).distanceToSquared(eye):0;
      const detail=Math.fround(1-THREE.MathUtils.smoothstep(d2,fullDetail**2,lastDetail**2));
      color.setHex(car.paint);
      // Courier vans keep their high-visibility ivory paint with a fleet tint.
      if(car.kind===4) color.lerp(fleetWhite,.66);
      // Matrix identity survives visibility sorting. A new matrix still gets
      // a consistent initial angle for callers that rebuild the array each frame.
      let wheel=spin.get(car.matrix);
      if(!wheel) {
        const angle=car.parked?(car.id??0)*2.4:car.speed*seconds/shape.radius;
        wheel={last:seconds,angle:angle%(2*Math.PI)};
        spin.set(car.matrix,wheel);
      }
      wheel.angle=(wheel.angle+(seconds-wheel.last)*car.speed/shape.radius)%(2*Math.PI);
      wheel.last=seconds;
      const relay=car.parked?0:flasher(car,seconds);
      if(detail>0)submit(nearby[car.kind],car,wheel.angle,relay,detail);
      if(detail<1)submit(distant[car.kind],car,wheel.angle,relay,detail);
      contact.setMatrixAt(count,car.matrix);
      footprint.setXYZW(count,car.kind===5?1.18:shape.w,lengthOf(shape)/2,shape.axles[0],shape.axles[1]);
      let dx=0,dz=0;
      if(car.fixtures)for(const lamp of car.fixtures) {
        if(!lamp)continue;
        const strength=.27*lamp.power/((lamp.position.lengthSq()+1)*lamp.position.y);
        dx-=lamp.position.x*strength;
        dz-=lamp.position.z*strength;
      }
      shadow.setXYZ(count,dx,dz,car.visibility??1);
      count++;
    }
    for(const {mesh,traffic,colors,coverage,key,fill,bay} of batches) {
      mesh.visible=mesh.count>0;
      if(!mesh.visible) continue;
      upload(mesh.instanceMatrix,mesh.count);
      upload(colors,mesh.count);
      upload(traffic,mesh.count);
      upload(coverage,mesh.count);
      if(key&&fill&&bay){upload(key,mesh.count);upload(fill,mesh.count);upload(bay,mesh.count);}
    }
    contact.count=count;
    contact.visible=count>0;
    if(count) {
      upload(footprint,count);
      upload(shadow,count);
      upload(contact.instanceMatrix,count);
    }
  }

  function dispose():void {
    for(const {mesh} of batches) {
      scene.remove(mesh);
      mesh.dispose();
      mesh.geometry.dispose();
    }
    scene.remove(contact);
    contact.dispose();
    plane.dispose();
    road.dispose();
    close.dispose();
    beads.dispose();
    shade.dispose();
    atlas.dispose();
  }
  return {update,dispose};
}
