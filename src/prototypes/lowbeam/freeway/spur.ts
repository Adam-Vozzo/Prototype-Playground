import {smooth} from '../route.ts';

// The local road leaves the far end of Tern Point's car park, perpendicular
// to the expressway. Keep the mileposts in the saved highway survey stable.
export const spur={
  road:108,from:17,station:1706,edge:-40.8,half:8,lead:280,
  stop:6287,cap:6310,turnStart:5979,turnEnd:6030,turnEdge:-19.56,
} as const;
export const teaHouse={id:68,link:spur.road,s:spur.stop,name:'Nami Pass',kind:'vista'} as const;
export const mouth=(link:number,s:number)=>link===spur.from&&Math.abs(s-spur.station)<spur.half;

export function turningBay(s:number){
  const station=s-spur.lead;
  const end=Math.min((station-spur.turnStart)/9,(spur.turnEnd-station)/4);
  return (-spur.turnEdge-4.8)*smooth(end);
}
