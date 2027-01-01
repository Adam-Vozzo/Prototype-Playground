import { AdditiveBlending, BoxGeometry, DynamicDrawUsage, Euler, InstancedMesh, Matrix4, ShaderMaterial, Sphere, Vector3 } from 'three'
import type { Group, MeshStandardMaterial } from 'three'

export type Outlet={x:number,y:number,z:number,yaw:number,pitch:number,scale?:number}
const standard:Outlet[]=[{x:-.545,y:.179,z:2.303,yaw:-.073,pitch:.018}]

/**
 * A small gas volume just past the exhaust tip. Integrating the ray through
 * the plume gives it a blue centre from behind and a tapered amber edge from
 * the side. Nothing is submitted while the engine is under steady load.
 */
export function afterfire(root:Group, bore:MeshStandardMaterial, outlets=standard) {
  const uniforms={power:{value:0},age:{value:0}}
  const material=new ShaderMaterial({
    uniforms, depthWrite:false, transparent:true, blending:AdditiveBlending,
    vertexShader:`
      varying vec3 localEye;
      varying vec3 entry;
      varying float bank;
      void main() {
        bank=float(gl_InstanceID);
        mat4 world=modelMatrix*instanceMatrix;
        localEye=inverse(mat3(world))*(cameraPosition-world[3].xyz);
        entry=position;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }
    `,
    fragmentShader:`
      varying vec3 localEye;
      varying vec3 entry;
      varying float bank;
      uniform float power;
      uniform float age;
      void main() {
        vec3 ray=normalize(entry-localEye);
        vec3 room=(vec3(.5)-entry*sign(ray))/max(abs(ray),vec3(.00001));
        float stride=min(room.x,min(room.y,room.z))/14.;
        vec3 p=entry+.5*stride*ray;
        vec3 light=vec3(0.);
        float phase=age*133.+bank*2.46;
        for(int i=0;i<14;i++){
          float z=clamp(p.z+.5,0.,1.);
          float a=z*12.-phase;
          vec2 bend=z*vec2(.072*sin(a),.09*z+.054*cos(a*1.32));
          vec2 r=p.xy-bend;
          float blur=dot(r,r);
          float spread=.22*(1.+.15*sin(a)+.064*sin(a*1.86+phase))*(1.-smoothstep(.09,1.,z));
          float rim=length(r)/(.01+spread);
          float core=exp(-blur*94.)*(1.-smoothstep(.09,.53,z));
          float flare=exp(-rim*rim*1.5)*smoothstep(.04,.26,z)*(1.-smoothstep(.35,1.,z));
          float ring=exp(-pow(abs(rim-.71)*4.,2.))*(1.-smoothstep(.08,.52,z));
          light+=vec3(.93,1.69,5.2)*core+vec3(6.3,1.58,.18)*flare+vec3(1.,.18,.85)*ring;
          p+=ray*stride;
        }
        float flicker=1.-bank*(.099+.136*sin(phase*1.22));
        gl_FragColor=vec4(light*stride*power*flicker,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
  // The twin outlets share one draw. The second exhaust gets its own
  // pressure pulse and eddy phase.
  const jets=new InstancedMesh(new BoxGeometry(),material,outlets.length)
  jets.name='Lift-off flare'
  jets.instanceMatrix.setUsage(DynamicDrawUsage)
  jets.boundingSphere=new Sphere(new Vector3(0,.2,2.359),.97)
  jets.visible=false
  root.add(jets)
  const frame=new Matrix4(),size=new Vector3()
  const axes=outlets.map(tip=>new Matrix4().makeRotationFromEuler(new Euler(-tip.pitch,tip.yaw,0,'YXZ')))
  let age=1, peak=0, load=0
  function show() {
    const t=age/.154
    const power=t<1?peak*(1-t)**1.21*(.77+.23*Math.cos(t*16)):0
    uniforms.power.value=power
    uniforms.age.value=age
    jets.visible=power>.023
    if(!jets.visible)return
    for(let i=0;i<outlets.length;i++) {
      const tip=outlets[i]
      const pulse=i===0?1:.862-.204*Math.cos(t*19)
      const scale=tip.scale??1
      const length=(.118+.266*power*pulse)*scale
      const z=.5*length-.014*scale
      frame.copy(axes[i]).scale(size.set(.241*scale,.241*scale,length))
      frame.setPosition(tip.x+tip.yaw*z,tip.y+tip.pitch*z,tip.z+z)
      jets.setMatrixAt(i,frame)
    }
    jets.instanceMatrix.needsUpdate=true
  }
  function pop(force=1) {
    if(age<.11)return
    peak=Math.max(0,Math.min(1,force))
    age=load=0
    show()
  }
  function update(dt:number,speed:number,throttle:number) {
    age+=dt
    const gas=Math.min(1,Math.max(0,throttle))
    if(speed>24&&load>.67&&gas<.41&&age>.64)pop(.82)
    load+=(gas*gas-load)*(1-Math.exp(-dt*3.3))
    if(speed<1)load=0
    show()
    bore.emissiveIntensity=.003+gas**4*Math.min(1,Math.abs(speed)/55)*.05+uniforms.power.value*1.2
  }
  return { pop, update, dispose:()=>material.dispose() }
}
