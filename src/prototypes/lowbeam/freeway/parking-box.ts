// Painted brackets measured from the surveyed centre of the bay.
// Keep this module independent of the survey so the HUD can use it before
// the motorway bundle loads. The driver's reference point is the rear of
// the front seats, between the axles, in forward and reverse.
export const parkingBox={length:3.36,width:1.55,stopSpeed:1.05};
export const parkingCentre=(hall:boolean)=>hall?-10.55:-9.2;
export function inParkingBox(hall:boolean,x:number,ds:number){
  return Math.abs(ds)<parkingBox.length&&Math.abs(x-parkingCentre(hall))<parkingBox.width;
}
