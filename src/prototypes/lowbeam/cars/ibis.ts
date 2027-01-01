import { ibisMotor } from './motor-ibis'
import { assemble } from './assembly'
import { ibisEntry } from './ibis-entry'
import { IBIS_BODY } from './ibis-spec'
import { axles, ibisLid, ibisPanels } from './ibis-panels'
import { ibisCanopy } from './ibis-canopy'
import { ibisOptics } from './ibis-optics'
import { ibisSpoiler } from './ibis-aero'
import { ibisFoil, rings, ringV } from './ibis-finish'
import { sides } from './loft'
import type { Coupe } from './index'

export { IBIS_BODY, IBIS_HEAD, IBIS_TAIL } from './ibis-spec'

/** Kogane Ibis M36, rear-mid-engine V6. No meshes are made before selection. */
export function createIbis(color:number):Coupe {
  const tip=IBIS_BODY.exhaust
  return assemble(color,{
    name:'Kogane Ibis M36',
    layout:'mid',entry:ibisEntry,
    lid:ibisLid,motor:ibisMotor,
    body(parts,cuts,hood) {
      ibisPanels(parts,cuts,hood)
      ibisCanopy(parts,cuts,hood)
      ibisOptics(parts)
    },
    spoiler:ibisSpoiler,
    decoration:{tail:rings,tailBand:[ringV(0),1],foil:ibisFoil},
    driver:{x:.025,y:-.013,z:-.365,scale:.921},
    sportAxles:axles,
    outlets:sides.map(s=>({x:s*tip.x,y:tip.y,z:tip.z,yaw:.047*s,pitch:-.046})),
  })
}
