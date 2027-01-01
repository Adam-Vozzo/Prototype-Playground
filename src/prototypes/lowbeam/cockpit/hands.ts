import { DoubleSide, Euler, InstancedMesh, Matrix4, MeshBasicMaterial, type Group } from 'three'
import type { Parts, Point } from './geometry'

/** A fixed bearing in a dial's local frame. The hand rotates about its own Z. */
export function pivot(base:Point, angles:Point, [x,y,z]:Point, lift:number, scale=1) {
  const pose=new Matrix4().makeRotationFromEuler(new Euler(...angles,'YXZ')).setPosition(...base)
  pose.multiply(new Matrix4().makeTranslation(x,y,z+lift)).multiply(new Matrix4().makeScale(scale,scale,1))
  pose.elements[12]*=.001
  pose.elements[13]*=.001
  pose.elements[14]*=.001
  return pose
}

// Aster and Tobi each have three identical pointer blanks at two sizes.
// One instanced draw leaves room for an independently moving selector.
export function hands(frame:Group, name:string, blade:Parts, mounts:[Matrix4,Matrix4,Matrix4],
  sweep:(fraction:number)=>number) {
  const light=new MeshBasicMaterial({vertexColors:true,side:DoubleSide,fog:false})
  const pointers=new InstancedMesh(blade.geometry('pointer'),light,3)
  pointers.name=name+' / revs, speed and pressure'
  frame.add(pointers)
  const matrix=new Matrix4(), angles=[NaN,NaN,NaN]
  function point(i:number,fraction:number) {
    const a=-sweep(fraction)
    if(angles[i]===a)return false
    angles[i]=a
    pointers.setMatrixAt(i,matrix.makeRotationZ(a).premultiply(mounts[i]))
    return true
  }
  return {
    update(rpm:number,speed:number,pressure:number) {
      const a=point(0,rpm/9000),b=point(1,speed),c=point(2,(pressure+.5)/2)
      if(a||b||c)pointers.instanceMatrix.needsUpdate=true
    },
    dispose(){pointers.dispose();light.dispose()},
  }
}
