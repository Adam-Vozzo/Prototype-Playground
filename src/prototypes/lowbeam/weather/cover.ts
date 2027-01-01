import { smooth } from '../route.ts';

// The lighting transition begins 5 m before the portal and continues 15 m
// inside. Airborne water only gets the approach, up to the physical roof.
const portal = smooth(5 / 20);
export function openAir(enclosure: number) {
  return 1 - smooth(enclosure / portal);
}

// The cabin receives the ambient rain already scaled by the lighting
// transition. Recover its covered fraction without changing the drive API.
export function glassRain(wet: number, rain: number) {
  const outside = smooth((wet - .85) / .15);
  return rain > 0 && rain < outside ? outside * openAir(1 - rain / outside) : rain;
}
