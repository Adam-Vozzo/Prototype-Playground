// The captures are local review media. Copy the referenced subpaths from
// the original Lowbeam proof archive into lowbeam.local/places/ before building.
// Keep the ID when a close-up or a model is replaced, so notes still attach.
const cards=[];
function section(category,group,items){
 for(const [id,name,source,...files] of items){
  cards.push({id,name,category,group,source:source+'.ts',images:files.map(file=>'places/'+file)});
 }
}

section('Harbour loop','Quay skyline',[
 ['HB-01','Harbour wheel','harbour/wheel','harbour/finishing/wheel.jpg','harbour/finishing/edge.jpg','quays/after/wheel.jpg'],
 ['HB-02','Office towers and illuminated crowns','harbour/districts','quays/after/menu.jpg','structure1/park.jpg','harbour/finalGame/6300.jpg'],
 ['HB-03','Sodium-lit water and ship reflections','harbour/water','harbour/finishing/feeder.jpg','harbour/finishing/port.jpg','quays/detail2/mooring.jpg'],
]);

section('Harbour loop','Working port',[
 ['HB-04','Ship-to-shore gantry cranes','harbour/terminal','harbour/finishing/low.jpg','harbour/finishing/feeder.jpg','quays/after/crane.jpg'],
 ['HB-05','Container feeder','harbour/terminal','harbour/finishing/feeder.jpg','harbour/finishing/low.jpg','harbour/finishing/port.jpg'],
 ['HB-06','Storage tanks and pipe gantries','harbour/works','quays/detail2/tanks.jpg','quays/detail2/depot.jpg'],
 ['HB-07','Foundry Row loading shed and trucks','harbour/quays/foundry','quays/detail2/docks.jpg','quays/detail2/yard.jpg','quays/after/0945.jpg'],
 ['HB-08','Steel and container yard','harbour/quays/foundry','quays/detail2/yard.jpg','quays/detail2/stacks.jpg','quays/after/0970.jpg'],
 ['HB-09','Quayside depot','harbour/quays/forecourts','quays/detail2/depot.jpg','quays/detail2/port.jpg','quays/after/4525.jpg'],
 ['HB-10','Bus shelter and service island','harbour/quays/forecourts','quays/detail2/stop.jpg','quays/detail2/depot.jpg','quays/after/4630.jpg'],
 ['HB-11','Market Line rail viaduct','harbour/quays/line','quays/detail2/track.jpg','quays/detail2/train.jpg','quays/after/5610.jpg'],
 ['HB-12','Night commuter train','harbour/quays/train','quays/detail2/train.jpg','quays/after/5610left.jpg','quays/after/5660cab.jpg','quays/after/5700.jpg'],
 ['HB-13','Ferry landing and mooring','harbour/quays/landing','quays/detail2/mooring.jpg','quays/detail2/landing.jpg','quays/after/6815.jpg'],
 ['HB-14','Harbour ferry','harbour/quays/landing','quays/detail2/landing-later.jpg','quays/detail2/mooring-later.jpg','quays/after/6860.jpg'],
]);

section('Harbour loop','Customs Loop',[
 ['HB-15','Lantern crossing and cable anchors','structures','quays/after/bridge.jpg','structure1/deck.jpg','structure1/exit.jpg'],
 ['HB-16','Road deck and overhead crossings','structures','quays/detail2/port.jpg','structure1/over.jpg','structure1/start.jpg'],
 ['HB-17','Lamp posts and bridge barriers','viaduct','quays/after/crossing.jpg','structure1/arch.jpg','structure1/bridge.jpg'],
 ['HB-18','Retaining walls and sound baffles','viaduct','harbour/finalGame/0.jpg','harbour/finalGame/2300.jpg','structure1/mouth.jpg'],
 ['HB-19','Green overhead route boards','signs','sign2/board.jpg','sign2/gate.jpg','sign2/start.jpg'],
 ['HB-20','Amber warnings and curve arrows','signs','sign1/led.jpg','sign1/bend2.jpg','sign1/warning.jpg'],
 ['HB-21','Warm tunnel bore and kerbs','tubes','quays/after/cut.jpg','sign1/mouth.jpg'],
 ['HB-22','Cool tiled bore and escape recess','tubes','sign2/emergency.jpg','quays/after/narrows.jpg','sign2/driver.jpg'],
 ['HB-23','Wet expressway surface','road','harbour/finalGame/1990.jpg','harbour/finalGame/4250.jpg','quays/after/0970.jpg'],
]);

section('Weather','Street and spray',[
 ['WX-01','Rain in the headlights','weather/rain','weather/proof/rain.png','weather/proof/quay.png','weather/proof/portrait.png'],
 ['WX-02','Tyre mist and lorry wake','weather/batch','weather/proof/truck.png','weather/proof/wake.png'],
 ['WX-03','Tunnel spray and lighting','weather/index','weather/proof/tunnel.png','weather/proof/upshift.png'],
 ['WX-04','Barrier sparks','weather/index','weather/proof/spark.png','weather/proof/quay.png'],
]);

section('Weather','Inside the car',[
 ['WX-05','Wiper arms and rubber blades','windscreen/blades','windscreen/proof/crest.png','windscreen/proof/aster.png','windscreen/proof/ibis.png','windscreen/proof/tobi.png'],
 ['WX-06','Rain on the windscreen','windscreen/water','weather/proof/dash.png','windscreen/proof/mist.png','windscreen/proof/integrated.png'],
 ['WX-07','Tint and glass highlights','windscreen/optics','windscreen/proof/tile.png','windscreen/proof/tunnel.png','windscreen/proof/ultra.png','windscreen/proof/wide.png'],
]);

section('Workshop','Bay 06',[
 ['WS-01','Service hall and inspection pit','workshop/hall','exterior/game/enter.jpg','workshop/kit03/bay.png','exterior/game/room-2.jpg'],
 ['WS-02','Lifting jack and creeper','workshop/service','workshop/details-final/gear.png','workshop/kit03/gear.png','exterior/game/enter.jpg'],
 ['WS-03','Air wrench, sockets and hose','workshop/service','workshop/details-final/tools.png','workshop/kit03/tools.png','walk-f/crouch.jpg'],
 ['WS-04','Workbench, spanners and drawers','workshop/fittings','workshop/details-final/bench.png','walk-f/work.jpg','workshop/details-final/weld.png'],
 ['WS-05','Gas bottles and paint counter','workshop/fittings','workshop/details-final/weld.png','walk-f/paint.jpg'],
 ['WS-06','Fans and supply lines','workshop/utilities','workshop/details-final/air.png','workshop/details-final/bench.png','exterior/game/room-0.jpg'],
 ['WS-07','Tyre stock and rims','workshop/stock','walk-f/tyres.jpg','workshop/kit03/red.png'],
 ['WS-08','Office glazing and service hatch','workshop/crew','workshop/details-final/office.png','walk-f/eye.jpg','walk-f/office.jpg'],
 ['WS-09','Key cabinet and lockers','on-foot/stations','walk-f/keys.jpg','workshop/details-final/office.png'],
 ['WS-10','Drinks cabinet and dispensing slot','on-foot/drinks','workshop/details-final/coffee.png','walk-f/machine.jpg','walk-f/machine3.jpg'],
 ['WS-11','Cans and counter top','on-foot/tin','walk-f/lime.jpg','walk-f/shelf.jpg'],
]);

section('Workshop','Quay entrance',[
 ['WS-12','Rolling shutters and fascia','workshop/hall','exterior/game/eye-wide.jpg','exterior/game/room-0.jpg','exterior/fourth/roof.jpg'],
 ['WS-13','Gate passage and dock lights','workshop/exterior/lamps','walk-f/exit.jpg','exterior/fourth/edge.jpg','exterior/game/quay.jpg'],
 ['WS-14','Loading containers and boxes','workshop/exterior/depot','exterior/fourth/boxes.jpg','exterior/fourth/shore.jpg','walk-f/berth.jpg'],
 ['WS-15','Quayside rail and bollards','workshop/exterior/shore','exterior/fourth/edge.jpg','exterior/fourth/east.jpg','exterior/fourth/west.jpg'],
 ['WS-16','Freighter and mooring lights','workshop/exterior/freighter','exterior/game/eye-bow.jpg','exterior/game/ship.jpg','exterior/fourth/ship.jpg'],
 ['WS-17','Cable bridge from the bay','workshop/exterior/expressway','exterior/game/eye-span.jpg','exterior/fourth/pier.jpg','exterior/fourth/west.jpg'],
]);

section('Overlook','Overlook 07',[
 ['OV-01','Rooftop parking deck and paint','meet/apron','meet/v3/roof.jpg','meet/v3/entry.jpg','meet/v3/ramp.jpg'],
 ['OV-02','Stairs, rails and perimeter','meet/deck','meet/v3/north.jpg','meet/v3/wheel.jpg','meet/v3/southern.jpg'],
 ['OV-03','Flyover above the meet','meet/deck','meet/v3/east.jpg','meet/v3/ramp.jpg','meet/v3/tetsu.jpg'],
 ['OV-04','Driver parking lineup','meet/layout','meet/v3/headlights.jpg','meet/v3/cover.jpg','meet/v3/yuri.jpg','meet/v3/tetsu.jpg'],
]);

section('Overlook','Night Udon',[
 ['OV-05','Kiosk and steel awning','kiosk/canopy','kiosk/proof-final/hero.png','kiosk/proof-final/front.png','meet/v3/diner.jpg','kiosk/proof-final/walk.png'],
 ['OV-06','Rear shutters, meter and vents','kiosk/wall','kiosk/proof-final/back.png','kiosk/proof-final/corner.png','kiosk/proof-final/side.png'],
 ['OV-07','Roof vents and box sign','kiosk/canopy','kiosk/proof-final/roof.png','kiosk/proof-final/behind.png','kiosk/proof-final/under.png'],
 ['OV-08','Lit menu and vending controls','kiosk/print','kiosk/proof-final/eye.png','kiosk/proof-final/leftEdge.png','kiosk/proof-final/crouch.png'],
 ['OV-09','Udon kitchen behind glass','kiosk/kitchen','kiosk/proof-final/kitchen.png','kiosk/proof-final/front.png'],
 ['OV-10','Serving hatch and hot bowl','kiosk/service','kiosk/proof-final/pickup.png','kiosk/proof-final/lean.png','kiosk/proof-final/crouch.png'],
 ['OV-11','Drink selection and can rack','kiosk/drinks','kiosk/proof-final/cans.png','kiosk/proof-final/rightEdge.png','kiosk/proof-final/tin.png'],
]);

section('Overlook','88.7 broadcast van',[
 ['OV-12','High Water bodywork and livery','sound-van/coachwork','sound-van/final/hero.jpg','sound-van/final/side.jpg','sound-van/final/other.jpg'],
 ['OV-13','Front fascia and cabin','sound-van/cab','sound-van/final/nose.jpg','sound-van/final/head.jpg','sound-van/final/cab.jpg'],
 ['OV-14','Mirror and side window','sound-van/cab','sound-van/final/mirror.jpg','sound-van/final/cab.jpg','sound-van/final/glassLight_light_hit_2.jpg'],
 ['OV-15','Wheels and arch flares','sound-van/rolling','sound-van/final/frontWheel_light_hit_2.jpg','sound-van/final/quarter.jpg'],
 ['OV-16','Tail lights and exhaust','sound-van/optics','sound-van/final/port.jpg','sound-van/final/exhaust.jpg','sound-van/final/ground.jpg'],
 ['OV-17','Liftgate and illuminated tally','sound-van/hatch','sound-van/final/tally.jpg','sound-van/final/opening.jpg','sound-van/final/oblique.jpg'],
 ['OV-18','Radio rack and level meters','sound-van/rack','sound-van/final/deck.jpg','sound-van/final/deck__hit.jpg','sound-van/final/deck__off.jpg'],
 ['OV-19','Twin bass drivers','sound-van/drivers','sound-van/final/woofer__hit_2_0.035.jpg','sound-van/final/woofer__hit_2_0.115.jpg','sound-van/final/straight.jpg'],
 ['OV-20','Grille and microphone','sound-van/rack','sound-van/final/mic.jpg','sound-van/final/deck.jpg'],
 ['OV-21','Van lighting and ground spill','sound-van/ground','sound-van/final/hero_light_hit_2.jpg','sound-van/final/hero_unlit_rest.jpg','sound-van/final/rear_dark_hit_2.jpg'],
]);

section('Regulars','Harbour drivers',[
 ['RG-01','Mako','regulars/portrait','regulars/world6/side0.jpg','regulars/world6/detail0.jpg','regulars/world6/thanks0.jpg'],
 ['RG-02','Tetsu','regulars/portrait','regulars/world6/side1.jpg','regulars/world6/detail1.jpg','regulars/world6/thanks1.jpg'],
 ['RG-03','Kei','regulars/portrait','regulars/world6/side2.jpg','regulars/world6/detail2.jpg','regulars/world6/thanks2.jpg'],
 ['RG-04','Yuri','regulars/portrait','regulars/world6/side3.jpg','regulars/world6/detail3.jpg','regulars/world6/thanks3.jpg'],
 ['RG-05','Rei','regulars/helmet','regulars/world6/side4.jpg','regulars/world6/detail4.jpg','regulars/world6/thanks4.jpg'],
]);

section('Regulars','Posture and kit',[
 ['RG-06','Jackets and outerwear','regulars/jacket','regulars/world6/side3.jpg','regulars/world6/side0.jpg','regulars/world6/side1.jpg'],
 ['RG-07','Hand poses and greetings','regulars/hands','regulars/world6/thanks1.jpg','regulars/world6/thanks2.jpg','regulars/world6/thanks3.jpg','regulars/world6/thanks0.jpg'],
 ['RG-08','Headphones, cap and helmet','regulars/gear','regulars/world6/detail3.jpg','regulars/world6/detail2.jpg','regulars/world6/detail4.jpg'],
 ['RG-09','Expression and gaze','regulars/motion','regulars/world6/act.jpg','regulars/world6/detail0.jpg','regulars/world6/detail1.jpg'],
]);

export default cards;
