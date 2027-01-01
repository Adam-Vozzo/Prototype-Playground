import {drivers,type Profile} from '../drive.ts';
import {berthDrum} from '../workshop/locations.ts';

// The counter, oil drum and ramp shelf exist in room coordinates. The
// order, HUD, delivery animation and collectible paint share one index.
export const calls=[
 {name:'Nao',drink:'Black coffee',place:'Office sill',tint:0x824b32,paint:'Roast',can:'#281816',
   x:-2.78,y:.961,z:9.869,yaw:Math.PI,
   hint:'The lit office window beside the machine.',
   ask:'“I’m on air until four. Leave mine on the sill?”',
   thanks:'“You just saved the late show. Look in the paint rack.”'},
 {name:'Kei',drink:'Citrus soda',place:'Ferry berth',tint:0x9dc134,paint:'Sudachi',can:'#bdcf32',
   x:berthDrum.x+.019,y:berthDrum.lid,z:berthDrum.z-.041,yaw:1.17,
   hint:'Under the open shutter. Find the blue drum on the quay.',
   ask:'“On the drum by the pallet, please. Both hands full.”',
   thanks:'“A light just like this shines on my street. Try it on the car.”'},
 {name:'Tetsu',drink:'Milk tea',place:'End of the ramp',tint:0xdea668,paint:'Barley gold',can:'#c17832',
   x:-22.72,y:1.092,z:-29.359,yaw:0,
   hint:'Follow the long orange lane to the shelf below the sign.',
   ask:'“I drew the long shift in the loading lane. Bring something hot.”',
   thanks:'“I owe you one. I left that gold mix by the spray gun.”'},
] as const;

export const crewPaint=['Breakwater','Ultramarine','Post horn','Orchid','Storm glass'];
export const colours=[
 ['Porcelain',0xc7cbd2],['Racing red',0xb31e15],['Ink blue',0x273c68],['Kelp',0x22544b],
 ['Carbon',0x202227],['Citrus',0xf59f19],['Plum',0x664269],['Ice',0x8fbcc6],
 ['Marina',0x0c6c7f],['Sakura',0xd0788a],['Ultraviolet',0x494081],['Champagne',0xdebe82],
 ...calls.map(item=>[item.paint,item.tint] as const),
 ...drivers.map((driver,i)=>[crewPaint[i],driver.paint] as const),
] as const;
export const canPaint=(p:Profile,i:number)=>!!colours[i]&&(i<8||(i<12?!!p.air[2]:i<15?!!(p.rounds&(1<<(i-12))):!!(p.dinner&(1<<(i-15)))));
export const swatch=(code:number)=>'#'+code.toString(16).padStart(6,'0');
export function collect(p:Profile,i:number){
 if(!calls[i]||p.carry!==i||p.rounds&(1<<i))return false;
 p.rounds|=1<<i;p.carry=-1;
 return true;
}
