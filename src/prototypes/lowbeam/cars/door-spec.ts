import { IBIS_BODY } from './ibis-spec.ts'
import { TOBI_BODY } from './tobi-spec.ts'

// Absolute coordinates in the workshop. Walk to the right of the car with
// room for the window, then duck through the aperture before sitting down.
// The driving camera advances from the seated point to clear the dashboard.
export const driverDoors=[
  {
    hinge:{x:.843,y:.538,z:-.877},angle:58*Math.PI/180,
    handle:{x:.863,y:.708,z:.435},
    approach:{x:2.5,y:1.61,z:.682},
    entry:{x:.79,y:1.032,z:.16},
    eye:{x:.337,y:1.12,z:.106},
  },
  {
    hinge:{x:.846,y:.533,z:-.871},angle:61*Math.PI/180,
    handle:{x:.872,y:.736,z:.148},
    approach:{x:2.5,y:1.61,z:.366},
    entry:{x:.765,y:.941,z:-.18},
    eye:IBIS_BODY.eye,
  },
  {
    hinge:{x:.742,y:.535,z:-.748},angle:57*Math.PI/180,
    handle:{x:.79,y:.672,z:.492},
    approach:{x:2.5,y:1.61,z:.684},
    entry:{x:.728,y:1.067,z:.088},
    eye:{x:TOBI_BODY.eye.x,y:TOBI_BODY.eye.y-.022,z:TOBI_BODY.eye.z+.06},
  },
] as const
