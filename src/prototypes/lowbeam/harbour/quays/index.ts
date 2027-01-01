import * as T from 'three'
import type { Course } from '../districts'
import type { Environment } from '../surfaces'
import type { Lamps } from '../water'
import { Block } from '../geometry'
import { foundry } from './foundry'
import { finish } from './paint'
import { marketLine, workLights } from './line'
import { commuter } from './train'
import { landing } from './landing'
import { forecourt } from './forecourts'

export function createQuays(route: Course, env: Environment, lights: Lamps) {
  const poles=workLights(route)
  const skin=finish(env,poles)
  const yard=foundry(lights,skin.material,skin.trucks)
  const apron=new T.Mesh(yard.b.finish(),skin.material)
  apron.name='Foundry loading yards'
  apron.add(yard.traffic)
  const line=marketLine(route,lights,skin.material,poles)
  const service=commuter(line,skin.material)
  const jetty=landing(lights), coldStore=new Block()
  forecourt(jetty,lights,true)
  forecourt(coldStore,lights,false)
  const pier=new T.Mesh(jetty.finish(),skin.material)
  pier.name='Customs ferry landing'
  const depot=new T.Mesh(coldStore.finish(),skin.material)
  depot.name='Freight Basin cold store'
  return {
    cells:[apron,...line.cells,pier,depot],
    trains:service.trains,
    update(seconds:number, range?:T.Sphere) {
      if(apron.visible)yard.update(seconds)
      service.update(seconds,range)
    },
    dispose() {
      yard.traffic.dispose()
      service.dispose()
      skin.dispose()
    },
  }
}
