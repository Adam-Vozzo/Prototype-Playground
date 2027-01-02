import * as THREE from 'three';
import { makeAtlas } from './atlas';
import { Panels } from './mesh';
import { shapes, lengthOf } from './dimensions';
import { body } from './body';
import { cabin } from './cabin';
import { fascia } from './fascia';
import { runningGear } from './wheels';
import { freight } from './truck';
import { contactMaterial, nightMaterial } from './lighting';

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

// The caller owns culling and transforms. No camera queries, scene traversal,
// bounding-sphere recomputation or per-vehicle scene objects in the render loop.
export function createFleet(scene:THREE.Scene,capacity:number) {
  const atlas=makeAtlas();
  const material=nightMaterial(atlas);
  const shade=contactMaterial();
  const batches=shapes.map(shape=>{
    const panels=new Panels();
    body(panels,shape);
    cabin(panels,shape);
    fascia(panels,shape);
    if(shape.kind===5) freight(panels,shape);
    runningGear(panels,shape);
    const geometry=panels.build();
    const traffic=dynamic(capacity,4);
    geometry.setAttribute('traffic',traffic);
    const coverage=dynamic(capacity,2);
    geometry.setAttribute('coverage',coverage);
    const mesh=new THREE.InstancedMesh(geometry,material,capacity);
    mesh.name='Traffic • '+shape.label;
    mesh.count=0;
    mesh.visible=false;
    mesh.frustumCulled=false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const colors=dynamic(capacity,3);
    mesh.instanceColor=colors;
    scene.add(mesh);
    return {shape,mesh,traffic,colors,coverage};
  });
  const plane=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  const footprint=dynamic(capacity,4);
  plane.setAttribute('footprint',footprint);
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

  function update(vehicles:readonly FleetCar[],seconds:number):void {
    for(const batch of batches) batch.mesh.count=0;
    let count=0;
    for(let i=0;i<vehicles.length&&count<capacity;i++) {
      const car=vehicles[i];
      const batch=batches[car.kind];
      if(!batch) continue;
      const {shape,mesh,traffic,colors}=batch;
      const index=mesh.count++;
      mesh.setMatrixAt(index,car.matrix);
      batch.coverage.setXY(index,car.visibility??1,flasher(car,seconds));
      color.setHex(car.paint);
      // Courier vans keep their high-visibility ivory paint with a fleet tint.
      if(car.kind===4) color.lerp(fleetWhite,.66);
      colors.setXYZ(index,color.r,color.g,color.b);
      // Matrix identity survives visibility sorting. A new matrix still gets
      // a consistent initial angle for callers that rebuild the array each frame.
      let wheel=spin.get(car.matrix);
      if(!wheel) {
        wheel={last:seconds,angle:(car.speed*seconds/shape.radius)%(2*Math.PI)};
        spin.set(car.matrix,wheel);
      }
      wheel.angle=(wheel.angle+(seconds-wheel.last)*car.speed/shape.radius)%(2*Math.PI);
      wheel.last=seconds;
      traffic.setXYZW(index,car.light,car.parked?-1:car.brake,car.speed,wheel.angle);
      contact.setMatrixAt(count,car.matrix);
      footprint.setXYZW(count,car.kind===5?1.18:shape.w,lengthOf(shape)/2,shape.axles[0],shape.axles[1]);
      count++;
    }
    for(const {mesh,traffic,colors,coverage} of batches) {
      mesh.visible=mesh.count>0;
      if(!mesh.visible) continue;
      upload(mesh.instanceMatrix,mesh.count);
      upload(colors,mesh.count);
      upload(traffic,mesh.count);
      upload(coverage,mesh.count);
    }
    contact.count=count;
    contact.visible=count>0;
    if(count) {
      upload(footprint,count);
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
    material.dispose();
    shade.dispose();
    atlas.dispose();
  }
  return {update,dispose};
}
