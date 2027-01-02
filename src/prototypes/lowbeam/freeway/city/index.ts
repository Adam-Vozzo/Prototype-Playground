import { pass } from '../layout/pass.ts'
import { createCuts, earthworks } from '../cuts/index.ts'
import * as T from 'three'
import { allLinks } from '../layout/index.ts'
import { allFuelSites, placeSites } from '../service-sites.ts'
import { allPlaces } from '../navigation.ts'
import type { FreewayLayer } from '../view.ts'
import { Blocks, streets } from './blocks.ts'
import { Parcels } from './parcels.ts'
import { wharves } from './shore.ts'
import { districts } from './districts.ts'
import { finishes, frontage } from './finish.ts'
import { waterfront } from './water.ts'
import { industry, port } from './port.ts'
import { railway, transit } from './transit.ts'
import { distantLots, skyline } from './horizon.ts'
import { terrain } from './coast.ts'
import { beacons, power } from './beacons.ts'
import { addresses } from './identity.ts'
import { canopy, groves } from './groves.ts'
import { vapour } from './kilns.ts'

function* build() {
  const city=new Blocks(),sites=new Parcels()
  // Reserve the toe of Nami and the approach across the water.
  for(let s=0;s<=900;s+=16){
    const p=pass.at(s)
    sites.reserve(p.x,p.z,56,56)
  }
  // Sweep both left shoulders through the 18 m wide garage, rest,
  // meet and vista aprons. Cover the metre buffer between samples.
  for(const site of placeSites) {
    const road=allLinks[site.link]
    for(let ds=-120;ds<=120;ds+=6) {
      const plaza=site.kind==='rest'
      const p=road.at(site.s+ds,plaza?-21:-9)
      const size=plaza?54:22
      sites.reserve(p.x,p.z,size,size)
    }
  }
  // Follow the local left approach on each carriageway, including the
  // return forecourt around a bend. The centre strip clears the pumps.
  for (const site of allFuelSites) {
    const road=allLinks[site.link]
    for (let ds=-160;ds<=160;ds+=8) {
      const forecourt=Math.abs(ds)<=72
      const p=road.at(site.s+ds,forecourt?-13:-9)
      const size=forecourt?40:30
      sites.reserve(p.x,p.z,size,size)
    }
  }
  for (const place of allPlaces) {
    if (place.kind==='toll' || place.kind==='sprint') {
      const p=allLinks[place.link].at(place.s)
      sites.reserve(p.x,p.z,48,48)
    }
  }
  yield
  const cuts=yield* earthworks(city,sites)
  const structures=yield* port(city,sites)
  const local=railway(city,sites)
  yield
  const wind=yield* power(city,sites,structures)
  yield* addresses(city,sites,structures)
  yield* terrain(city,sites,structures)
  const land=wharves(city,sites)
  yield
  yield* districts(city,sites)
  const cells=city.finish()
  yield
  const distant=distantLots(cells)
  yield
  return {land,cells,structures,local,distant,wind,cuts,atlas:frontage()}
}

type City=Awaited<ReturnType<typeof generate>> & {trees:HTMLCanvasElement}
let prepared: City|undefined, pending: Promise<void>|undefined

async function generate() {
  const scheduler=(globalThis as {scheduler?:{yield?:()=>Promise<void>}}).scheduler
  const work=build()
  let then=performance.now()
  for (;;) {
    const step=work.next()
    if (step.done) return step.value
    if (performance.now()-then>6) {
      if (scheduler?.yield) await scheduler.yield()
      else await new Promise<void>(resolve=>setTimeout(resolve,0))
      then=performance.now()
    }
  }
}

async function load() {
  const [city,trees]=await Promise.all([generate(),canopy()])
  prepared={...city,trees}
}

export function prepareCity(): Promise<void> {
  return pending ??= load().catch(error=>{pending=undefined;throw error})
}

export function createCity(scene: T.Scene,grain: T.Texture): FreewayLayer {
  if (!prepared) throw Error('Await prepareCity() before creating the freeway city')
  const root=new T.Group()
  root.name='Lowbeam · waterfront'
  const skin=finishes(prepared.atlas,grain)
  const bay=waterfront(grain)
  const steam=vapour(grain)
  const backdrop=skyline(prepared.distant,skin.map)
  const roadCuts=createCuts(root,prepared.cuts,grain)
  const ground=new T.Mesh(prepared.land.clone(),skin.apron)
  ground.name='Reclaimed land'
  ground.renderOrder=92
  const landmarks=industry(root,skin.steel,prepared.structures)
  const marks=beacons(root,prepared.wind,skin.steel)
  const line=transit(scene,root,prepared.local)
  const foliage=groves(prepared.trees)
  const blocks=streets(prepared.cells,skin.shell,bay.glow,bay.streak,foliage.material,skin.flights)
  blocks.lights.onBeforeRender=bay.viewport
  root.add(ground,bay.water,backdrop,steam,...blocks.meshes)
  scene.add(root)
  let disposed=false
  return {
    update(view,camera) {
      const t=view.seconds*view.motion
      roadCuts.update(view,camera)
      bay.update(t,view.wet)
      steam.material.uniforms.clock.value=t
      landmarks.update(t,camera)
      marks.update(t,camera)
      line.update(t,camera)
      foliage.update(t)
      blocks.update(view,camera)
    },
    dispose() {
      if (disposed) return
      disposed=true
      root.removeFromParent()
      for (const mesh of blocks.meshes) mesh.geometry.dispose()
      landmarks.dispose()
      marks.dispose()
      line.dispose()
      foliage.dispose()
      steam.geometry.dispose()
      steam.material.dispose()
      backdrop.geometry.dispose()
      backdrop.material.dispose()
      skin.dispose()
      ground.geometry.dispose()
      roadCuts.dispose()
      bay.dispose()
    },
  }
}
