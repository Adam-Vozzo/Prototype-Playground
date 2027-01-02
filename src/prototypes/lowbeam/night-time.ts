// The Q6 reads 02:17 as the shutters open. The world clock advances on
// foot as well as on the road, and holds still in menus and paused replays.
const start=2*60+17;
export function nightTime(seconds:number){
  const minutes=(start+Math.floor(Math.max(0,seconds)/60))%(24*60);
  return String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0');
}
