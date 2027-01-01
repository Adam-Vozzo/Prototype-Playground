import * as T from 'three'
import {air} from './air.ts'
import {depot} from './depot.ts'
import {expressway} from './expressway.ts'
import {rig,opposite} from './freighter.ts'
import {structures,windows,type Surfaces} from './fabric.ts'
import {shore} from './shore.ts'
import {Layout} from './layout.ts'
import {basin,sky,weather} from './weather.ts'
import {glints,glows} from './lamps.ts'

function mount(root:T.Group,seconds:T.IUniform<number>,maps?:Surfaces){
  const layout=new Layout()
  depot(layout)
  expressway(layout)
  rig(layout)
  opposite(layout)
  shore(layout)
  const wind=weather(seconds)
  const rooms=windows()
  const parts=[
    structures(layout,wind,rooms,maps),basin(wind),sky(wind),
    glows(layout.lamps,wind),glints(layout.lamps,wind),air(wind),
  ]
  root.add(...parts)
  return ()=>{
    for(const part of parts){
      part.geometry.dispose()
      part.material.dispose()
    }
    wind.field.value.dispose()
    rooms.dispose()
    root.clear()
  }
}

/** The workshop owns the optional shared maps. Only a walk or its Eye
 * photograph can draw the extension, including in the floor reflection. */
export function createExterior(scene:T.Scene,maps?:Surfaces){
  const root=new T.Group()
  root.name='North Quay · Exterior'
  root.visible=false
  scene.add(root)
  const seconds={value:0}
  // The workshop compiles the full scene while opening. Supply the meshes
  // up front, including when the opening camera faces away from the quay.
  const release=mount(root,seconds,maps)
  // Mirror projection is flipped on X and its eye is below the slab.
  // Check a symmetric, padded box around the doorway for both views.
  const gate=new T.Box3(new T.Vector3(2.29,-2.89,9.55),new T.Vector3(8.72,2.89,10.32))
  const clip=new T.Matrix4(),view=new T.Frustum()
  function update(dt:number,camera:T.PerspectiveCamera,walking:boolean){
    // Keep time with the original hull through orbit and vehicle swaps.
    // Each pass supplies its own view matrix and eye in the shaders.
    seconds.value=(seconds.value+dt)%4096
    root.visible=walking
    if(!walking)return
    if(!camera.parent&&camera.position.z<9.4){
      clip.compose(camera.position,camera.quaternion,camera.scale).invert().premultiply(camera.projectionMatrix)
      root.visible=view.setFromProjectionMatrix(clip).intersectsBox(gate)
    }
  }
  function dispose(){
    root.removeFromParent()
    release()
  }
  return {update,dispose}
}
