import { tobiMotor } from './motor-tobi'
import { assemble } from './assembly'
import type { Coupe } from './index'
import { TOBI_BODY } from './tobi-spec'
import { tobiLid, tobiPanels } from './tobi-panels'
import { rearPane, tobiCanopy } from './tobi-canopy'
import { tobiCabin } from './tobi-cabin'
import { tobiEntry } from './tobi-entry'
import { tobiOptics } from './tobi-optics'
import { tobiAero, tobiTouring } from './tobi-aero'
import { tobiHardware } from './tobi-hardware'
import { turbines } from './tobi-wheels'
import { sealedBeam, stackedLamps, tobiAtlas, tobiFoil } from './tobi-finish'

export { TOBI_BODY, TOBI_HEAD, TOBI_TAIL } from './tobi-spec'

/** Kogane Tobi 16T. The compact body and turbine wheels share the same
 * driving and workshop controls as the two longitudinal sports cars. */
export function createTobi(color:number):Coupe {
  return assemble(color,{
    name:'Kogane Tobi 16T',layout:'front',
    entry:tobiEntry,
    lid:tobiLid,motor:tobiMotor,
    body(parts,cuts,hood){
      tobiPanels(parts,cuts,hood)
      tobiCanopy(parts,cuts)
      tobiCabin(parts,cuts)
      tobiOptics(parts)
    },
    spoiler:tobiAero,touring:tobiTouring,
    decoration:{tail:stackedLamps,tailBand:[.185,.797],head:sealedBeam,atlas:tobiAtlas,foil:tobiFoil,compact:true},
    hardware:tobiHardware,
    hatch:rearPane,
    wheels:turbines,
    driver:{x:-.0236,y:.043,z:-.201,scale:.99},
    outlets:[{...TOBI_BODY.exhaust,yaw:-.044,pitch:-.027,scale:.81}],
  })
}
