// Pure coordinates keep the race, camera and flare rig independent of whether
// the player has unlocked or constructed the second body.
export const IBIS_TAIL={x:.617,y:.683,z:2.079} as const
export const IBIS_HEAD={x:.555,y:.672,z:-1.916} as const
export const IBIS_BODY={
  length:4.28, width:1.92, height:1.26, wheelbase:2.52,
  frontZ:-1.29, rearZ:1.23, tyreRadius:.325,
  eye:{x:.335,y:1.018,z:-.304},
  cockpit:{x:.31,y:1.032,z:-.665},
  exhaust:{x:.107,y:.224,z:2.136},
} as const

// The crown lies just behind the driver's head. The header is lower and
// carries the gasket, sunvisors and mirror in all three representations.
export function ibisRoofY(q:number,t:number){
  return IBIS_BODY.height+.0055-.067*(1-t)**4-.027*t**4-.008*(1-2*t)**2
    -.039*(.47*q*q+.53*q**8)
}
