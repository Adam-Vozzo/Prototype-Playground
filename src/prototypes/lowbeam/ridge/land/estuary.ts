import {smooth} from '../../route.ts';
import {apron} from '../route.ts';

// In the connected world the last 80 m of the approach are a viaduct.
// Keep its landward abutment at grade. The seaward end must be under the
// harbour even where the original rally survey rises over 400 m. A fixed
// vertical offset used to leave peaks poking through the N4 / N6 fork.
export function headland(x:number,y:number,z:number){
  const side=Math.max(0,Math.abs(x)-42);
  const across=z+side*.45;
  if(across< -60)return y;
  const flank=smooth(side/448);
  const inner=apron-247*flank;
  if(across<=inner)return y;
  const outer=apron+61+flank*(38+29*Math.sin(x*.011)+13*Math.sin(x*.042));
  // Ease into the head of the bay. Taper to a common submerged bed.
  return y+(Math.min(y,-12)-y)*smooth((across-inner)/(outer-inner));
}
