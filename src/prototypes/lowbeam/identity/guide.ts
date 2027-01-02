// Cards are local to the manual, so switching topic never re-enters a
// paused drive. The owning panel still handles Escape and the pad's B key.
const driving=[
 ['Accelerate','W / Up','RT'],
 ['Brake · hold to reverse','S / Down','LT'],
 ['Steer','A D / Left Right','Left stick'],
 ['Boost','Shift','A'],
 ['Handbrake','Space','X'],
 ['Camera','C','Y'],
 ['Look back','Hold Q','Hold LB'],
 ['Radio','R','D-pad right'],
 ['Map','M','View / Select'],
 ['Call a tow','E','RB'],
 ['Pause','Esc / P','Start']
];
const walking=[
 ['Move','WASD','Left stick'],
 ['Look','Drag / Arrows','Right stick'],
 ['Interact','E','A / RB'],
 ['Crouch','C','R3'],
 ['Find car or keys','G','Y'],
 ['Drink','F','X'],
 ['Smoke','Q','LB'],
 ['Radio','R','—'],
 ['Map','M','View'],
 ['Phone','Esc','Menu / B']
];

function bindings(rows:string[][]){
 return `<table><thead><tr><th scope="col">Action</th><th scope="col">Keyboard</th><th scope="col">Controller</th></tr></thead>
  <tbody>${rows.map(([name,keys,pad])=>`<tr><th scope="row">${name}</th><td>${keys}</td><td>${pad}</td></tr>`).join('')}</tbody></table>`;
}
const tip=(title:string,copy:string)=>`<p><strong>${title}</strong> ${copy}</p>`;
const cards=[
 ['Driving',
  tip('Steer in short taps.','Release the key to centre the wheels. The car keeps its heading. Tap the opposite key to straighten up. Brake before bends.')+
  tip('Take an exit.','Steer into the left or right exit lane before the motorway splits. In Free roam, press M or choose Map to open the navigation map.')+
  bindings(driving)+
  tip('Shifting.','Hold the brake after stopping to select R. The accelerator stops you, then selects first. Hold the rear-view key to check the other direction.')+
  tip('North Quay.','Choose North or South in Settings before starting Free roam. Two lanes in each direction. A median separates opposing traffic.')+
  tip('Set GPS.','With the map open, use Up and Down to choose a place. Press Enter to set a route. Follow the mint arrows and steer into the marked lane.')+
  tip('Night Owl.','On the map, press G or tap the pump. Confirm the route. Follow the blue signs into the left pull-off and stop next to dispenser 02.')+
  tip('At the pumps.','Press 1 or X to refuel and 2 or Y to repair. Both are free. Press Esc or B to leave, check behind you and steer right to merge.')+
  tip('Parking.','Drive through the opening on the left and stop inside Bay 06 or Overlook 07. Park beside a viewing deck for Photo mode or a rest kiosk to recharge boost.')+
  tip('Recovery.','At zero condition, engine power is restricted. Use E or RB to review a tow to the nearest station for up to ¥180. Fuel-only recovery is free.')+
  tip('Build boost.','Slip behind traffic or pass close. Lift off boost before the heat needle reaches the red.')],
 ['Events',
  tip('Free roam','Explore the motorway network. Choose Port circuit for the original loop. Both let you earn without a bet. Pause and choose Bank to keep your passes.')+
  tip('Race list','Stake cash on a rival. Win to get your stake back, take the prize and meet the next driver. Beat Rei for the Ibis and Touring aero.')+
  tip('Time trial','Finish a lap of the port to save a ghost. Race the blue car to improve your record.')+
  tip('Radio relay','Follow the lit arrows over the lanes and reach the finish before the deadline. Hit the centre for extra boost. Soundcheck unlocks the Tobi.')+
  tip('Nami Pass','Brake before tight bends. Clip the striped inside edge at speed without hitting the rail. Seven clean apexes inside the time limit earn bronze and Sunward.')],
 ['On foot',bindings(walking)+
  tip('Rest stops','Buy a coffee at Tern Point or tea at Nami Pass. Step away from the counter to drink or smoke. Use the ashtray at the counter to put out a cigarette.')+
  tip('Bay 06','Choose Walk in the garage. Try the drinks machine for three deliveries and new paints. Open a car door to climb inside.')+
  tip('Overlook 07','Choose Car meet. Press G for directions and E to talk to a driver. In a pair run, take turns following and leading to unlock High Water on the radio.')],
 ['Photo',
  tip('Open the camera.','Press F on the road, in the garage or during a replay. You can also choose Photo mode while paused. Press F or Esc to return.')+
  tip('Frame the shot.','Drag to orbit, tap to focus and pinch or use W and S to move. Press G for a grid, H to hide controls or R to reset the angle.')+
  tip('Save a print.','Press P to save a PNG without the interface.')+
  tip('Replay a pass.','Choose Watch replay after a run. Space pauses or plays, the left and right arrows skip two seconds and C changes the view.')]
];

export function guide(){
 return `<div class="lb-manual">
   <div class="lb-tabs" role="group" aria-label="Control cards">
    ${cards.map(([title],i)=>`<button type="button" data-card="${i}" aria-controls="lb-card-${i}" aria-pressed="${i===0}">${title}</button>`).join('')}
   </div>
   ${cards.map(([title,content],i)=>`<section id="lb-card-${i}" aria-label="${title}" ${i?'hidden':''}>${content}</section>`).join('')}
   <button type="button" class="lb-next-card">Next card · ${cards[1][0]}<i data-ico="arrow"></i></button>
  </div>`;
}

export function bindGuide(ui:HTMLElement){
 const picks=Array.from(ui.querySelectorAll<HTMLButtonElement>('[data-card]'));
 const pages=ui.querySelectorAll<HTMLElement>('.lb-manual section');
 const next=ui.querySelector<HTMLButtonElement>('.lb-next-card')!;
 let index=0;
 function turn(i:number){
   picks[index].setAttribute('aria-pressed','false');
   pages[index].hidden=true;
   index=i;
   pages[i].hidden=false;
   picks[i].setAttribute('aria-pressed','true');
   next.firstChild!.textContent='Next card · '+cards[(i+1)%cards.length][0];
   ui.querySelector('.lb-sheet')!.scrollTop=0;
 }
 picks.forEach((button,i)=>{button.onclick=()=>turn(i);});
 next.onclick=()=>{
   turn((index+1)%cards.length);
   picks[index].focus({preventScroll:true});
 };
}
