import { asterMotor } from './motor-aster'
import { assemble } from './assembly'
import { asterEntry } from './aster-entry'
import { asterLid, panels } from './panels'
import { cabin } from './cabin'
import { fascia } from './fascia'
import { spoiler } from './aero'

export { travelScale } from './rolling'
export { HEAD, TAIL } from './fascia'
export type { RimFinish, Wing } from './finishes'
export type { Livery } from './finish-detail'

/** Metres, Y up, looking along -Z. Steering is positive to the driver's right. */
export function createCoupe(color:number) {
  return assemble(color,{
    name:'Kogane Aster 26R',
    layout:'front',entry:asterEntry,
    lid:asterLid,motor:asterMotor,
    body(parts,cuts,hood) {
      panels(parts,cuts,hood)
      cabin(parts,cuts)
      fascia(parts)
    },
    spoiler,
  })
}

export type Coupe = ReturnType<typeof createCoupe>
