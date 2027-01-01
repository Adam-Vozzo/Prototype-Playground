// QA only. A cautious driver keeps to the slow lane and takes the two
// signposted left exits to Market Slip. The drive never reads this module.
export function commute(d,departing=false){
  const trip=d.freeway;
  const {link,s,half}=trip,v=d.speed;
  const target=trip.places.find(p=>p.kind==='fuel'&&p.link===37);
  const gap=target.link===link.id?target.s-s:Infinity;
  const through=link.id===1&&link.length-s<190;
  // Our road joins the outside lane. Look for a gap after the merge.
  const goLeft=link.id===3&&s<420&&d.x>0;
  const conflict=goLeft&&d.vehicles.some(c=>c.x<0&&Math.abs(c.s-d.s)<17);
  const roll=departing&&d.x<-4.4;
  const parking=!departing&&gap<144;
  let aim=through?half-2.4:conflict?2.4:2.4-half;
  if(roll)aim=-2.4;
  if(parking){
    // Lead the taper by a little under a second. On exit, wait until
    // the car is moving before unwinding the steering into the running lane.
    const u=Math.max(0,Math.min(1,(144-gap+v*.72)/90));
    aim=-2.4-6.8*u*u*(3-2*u);
  }
  let speed=through||conflict?25:departing?23:34;
  if(link.id===3&&s<53)speed=25;
  for(let ahead=2;ahead<180;ahead+=6){
    const k=Math.abs(d.road.frame(d.s+ahead).curve);
    speed=Math.min(speed,Math.sqrt(5.4/Math.max(.00001,k)+12*Math.max(0,ahead-v*.55)));
  }
  if(!departing)speed=Math.min(speed,Math.sqrt(14**2+11*Math.max(0,gap-145)),
    Math.sqrt(8.7*Math.max(0,gap-1.9)));
  for(const c of d.vehicles){
    const z=c.s-d.s-c.long-2.3;
    if(z<0||z>84||Math.min(Math.abs(c.x-d.x),Math.abs(c.x-aim))>c.wide+1.32)continue;
    speed=Math.min(speed,Math.max(0,c.speed+(z-15)*.43));
  }
  const bend=d.road.frame(d.s+.4*v).curve*v*v;
  const across=aim-d.x;
  const side=bend+3.56*across-3.23*d.lateral-.39*(d.yawRate*v-bend);
  const lock=side*(.104+6.7/Math.max(100,v*v))-.43*d.steer;
  const halt=parking&&gap<4;
  return {gas:+(!halt&&v<speed-.15),brake:+(halt?v>.4:v>speed+.72),steer:v<3||Math.abs(lock)<.21?0:Math.sign(lock),
    hand:halt&&v<2,boost:false,ready:!departing&&!!(trip.arrival||trip.servicing)};
}
