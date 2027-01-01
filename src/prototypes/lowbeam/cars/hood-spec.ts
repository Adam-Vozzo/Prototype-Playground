// All lengths in metres in car space, with the nose along -Z. The moving
// panel remains over the parked footprint. Aim at the engine after lifting.
export const hoodSpecs=[
  {
    trigger:{x:0,y:.66,z:-2.04}, aim:{x:0,y:.63,z:-1.45},
    eye:{x:.49,y:1.59,z:-2.72}, duration:1.12,angle:63*Math.PI/180,
    hinge:{x:0,y:.796,z:-.855},
  },
  {
    trigger:{x:0,y:.88,z:1.74}, aim:{x:0,y:.722,z:1.15},
    eye:{x:-.596,y:1.658,z:2.43}, duration:1.24,angle:-55*Math.PI/180,
    hinge:{x:0,y:.823,z:.51},
  },
  {
    trigger:{x:0,y:.704,z:-1.63}, aim:{x:0,y:.63,z:-1.235},
    eye:{x:.43,y:1.52,z:-2.36}, duration:.98,angle:68*Math.PI/180,
    hinge:{x:0,y:.788,z:-.814},
  }
] as const
