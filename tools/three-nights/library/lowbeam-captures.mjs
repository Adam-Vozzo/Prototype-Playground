// Copy selected, visually reviewed frames and silent clips. These are engine
// comparisons, including both controlled placements and live driving with
// only the game's inputs. The labels below identify the capture method.
import { mkdirSync, copyFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
const repo=fileURLToPath(new URL('../../../',import.meta.url))
const folder=join(repo,'three-nights.local','captures','lowbeam')
const gallery=[
  ['11-cool-tiles.jpg','dusk1/tiled.jpg','Narrows / controlled camera'],
  ['12-sodium-vault.jpg','dusk1/amber.jpg','Cutting / controlled camera'],
  ['13-foundry-shift.jpg','quays/yard2/1001l.jpg','Foundry Row / match for the first blind drive'],
  ['14-commuter.jpg','quays/line1/5610.jpg','Salt Market / train and car at the same marker'],
  ['15-ibis-bridge.jpg','cockpit2/g-bridge.jpg','Ibis M36 / rear mirror and wing mirror in one view'],
  ['16-ibis-narrows.jpg','cockpit2/g-tiles.jpg','Ibis M36 / moving from open sky to fluorescent light'],
  ['17-rain.jpg','weather/proof/rain.png','Chase / two wakes of spray'],
  ['18-rail.jpg','weather/proof/spark.png','Chase / rail contact and reflected tail lamps'],
  ['19-rear-glass.jpg','cars/switch04/rain-1.57.jpg','Aster 26R / rear wiper and the tunnel approach'],
  ['20-ibis-drive.mp4','cockpit2/g-drive.mp4','Keyboard drive / three safe passes and a gear change in 440 m'],
  ['21-service-lane.mp4','quays/foundry-run.mp4','Moving camera / side road traffic'],
  ['22-last-train.mp4','quays/rail-motion.mp4','Moving camera / train passing at Salt Market'],
  ['23-weather.mp4','weather/proof/lowbeam-weather.mp4','Controlled rain and contact study'],
]
const photos=[
  ['24-glass.png','photo2/tail.png','Tail / export with the lens on the Aster'],
  ['25-road.png','photo2/nose.png','Approach / headlight throw and an open iris'],
  ['26-axle.png','photo2/wheel.png','Rim / sharp at three metres'],
  ['27-rack-focus.png','photo2/far.png','Rim / same composition with the lens past the car'],
  ['28-coachwork.png','photo2/bay.png','Bay 06 / workshop bounce and floor reflection'],
  ['29-brake.png','photo2/bay-wheel.png','Rim / stationary under the cold workshop tubes'],
  ['30-vertical.png','photo2/mobile.png','Portrait / native export at a phone aspect'],
  ['31-atelier.mp4','cars/atelier02/atelier.mp4','Workshop / Aster and Ibis before and after the Works fit'],
  ['32-race.jpg','pursuit-live/07-stays.jpg','Mako / full controls approaching the first cable stays'],
]
const relay=[
 ['33-radio.jpg','relay-live/01-radio.jpg','Soundcheck / start a free radio run from North Quay'],
 ['34-lit-lane.jpg','relay-live/03-signal-1.jpg','Keyboard drive / first signal at the tunnel mouth'],
 ['35-last.jpg','relay-live/06-signal-4.jpg','Keyboard drive / fourth incoming signal on the radio'],
 ['36-keys.jpg','relay-live/11-result.jpg','Soundcheck / 41.37 s with all four signals received'],
 ['37-hatch.jpg','relay-live/12-prize.jpg','Reward / the Tobi on the service pad'],
 ['38-warm-dials.jpg','cockpit3/b-game-tobi.jpg','Tobi 16T / instruments on the road in second'],
 ['39-lantern.jpg','cockpit3/f-rainBridge.jpg','Tobi 16T / two blades and the moving reflections at Lantern Bridge'],
 ['40-narrow-rain.jpg','cockpit3/f-wet-speed-ui.jpg','Tobi 16T / narrow cabin and rain'],
 ['41-wet-drive.mp4','windscreen/proof/windscreen.mp4','Cabin / drain under cover and re-wet on the way out'],
 ['42-three-bodies.mp4','cars/atelier02/atelier-three.mp4','Atelier / three stock and Works pairs at matched viewing angles'],
 ['43-tobi-drive.mp4','cockpit3/d-drive.mp4','Tobi 16T / two passes and the last shift at speed'],
]
function copy(name,gallery){
const out=join(folder,name)
mkdirSync(out,{recursive:true})
for(const [name,file] of gallery)copyFileSync(join(repo,'lowbeam.local',file),join(out,name))
writeFileSync(join(out,'sources.json'),JSON.stringify(gallery.map(([file,source,study])=>({file,source,study})),null,2)+'\n')
console.log(gallery.length,'Lowbeam frames and clips indexed')
}
copy('pass-02',gallery)
copy('pass-03',photos)
copy('pass-04',relay)

copy('pass-05',[
 ['44-drum.jpg','delivery-d/12-destination.jpg','Ferry berth / blue drum on approach using only the sign and keys'],
 ['45-placed.jpg','delivery-d/13-arrived.jpg','Ferry berth / citrus soda has landed and unlocks the paint'],
 ['46-order.jpg','walk-f/machine.jpg','Bay 06 / the start of the three deliveries'],
 ['47-hand.jpg','walk-g/hand-320.jpg','Portrait / aperture for the finger stick and the order'],
 ['48-quay.jpg','delivery-b/12-destination.jpg','Before / the berth prompt used to work with its target out of sight'],
 ['49-saved.jpg','round-i/41-saved.jpg','Reloaded / all three earned paints after a keyboard run'],
 ['50-aster.jpg','boarding-c/04-open.jpg','Separate sill and swinging door on the Aster'],
 ['51-aster-eye.jpg','boarding-c/10-cabin.jpg','Aster / parked camera and instruments'],
 ['52-ibis.jpg','boarding-d/05-sill.jpg','Entering the Ibis at the lower sill'],
 ['53-ibis-eye.jpg','boarding-d/09-parked.jpg','Ibis / parked at the pad'],
 ['54-tobi.jpg','boarding-e/04-open.jpg','Tobi / hatchback with open driver door'],
 ['55-tobi-phone.jpg','boarding-e/16-phone.jpg','Tobi / parked 390 × 844 portrait'],
 ['56-heat.mp4','cars/thermal02/hard-stop.mp4','Brakes / a complete high-speed stop and fading heat'],
 ['57-waterfront.mp4','quays/waterfront-pairs.mp4','Synchronized comparison / trains, vans and yards on the right'],
 ['58-orders.webm','delivery-d/delivery.webm','Citrus soda / walk to the blue drum and listen for heel taps over the radio'],
])

copy('pass-06',[
 ['59-entry.jpg','meet/live-c/01-entry.jpg','Overlook 07 / first view on foot with the compass active'],
 ['60-mako.jpg','meet/live-c/03-hello.jpg','Driver / Mako offers a late run and a food errand'],
 ['61-hatch.jpg','meet/live-c/07-ready.jpg','Night Udon / serving hatch from the approach'],
 ['62-bowl.png','kiosk/walk-final/desktop-ready.png','Night Udon / standing at the moving tray'],
 ['63-code.jpg','meet/live-c/09-dinner.jpg','Driver / Mako hands over the paint code'],
 ['64-radio.jpg','meet/live-c/12-show.jpg','High Water / working van and stereo at the listening position'],
 ['65-car.jpg','meet/live-c/14-ride.jpg','Overlook 07 / the new paint in photo mode'],
 ['66-pair.jpg','meet/drive-k/02-at-11.85.jpg','First pair / spacing and lead changes with Mako'],
 ['67-award.jpg','meet/drive-k/03-won.jpg','First pair / High Water unlock and time'],
 ['68-visit.webm','meet/live-c/udon.webm','Captured game sound / on foot to Mako, the hatch and the sound van'],
 ['69-first.webm','meet/drive-k/pair.webm','Captured game sound / chase and release during a pair run'],
 ['70-aster.jpg','service/a/0-view.jpg','Bay 06 / the open Aster in first person'],
 ['71-price.jpg','service/a/0-desk.jpg','Service / measured acceleration before the turbo upgrade'],
 ['72-phone.jpg','service/a/0-phone-desk.jpg','Portrait / visible new inlet and shorter sprint time after fitting'],
 ['73-ibis.jpg','service/a/1-view.jpg','Ibis / the louvered cover opens at the rear'],
 ['74-tobi.jpg','service/a/2-view.jpg','Tobi / vent, struts and top-mounted intercooler'],
 ['75-bonnet.webm','service/a/bonnet.webm','Aster / release spring, struts, part fit and closing latch'],
 ['76-radial.png','shutter/second/tile-old.png','Narrows / outgoing radial film pass at 256 km/h'],
 ['77-shutter.png','shutter/second/tile-new.png','Narrows / same frame with camera and vehicle reprojection'],
 ['78-taxi.png','shutter/second/pace-new.png','Crosswinds / matched taxi speed at 234 km/h'],
])

copy('pass-07',[
 ['79-speed.mp4','shutter/motion-01/speed.mp4','Motion / old radial pass on left, projected road and cars on right, four matched scenes'],
 ['80-arrivals.jpg','meet/v3/entry.jpg','Overlook 07 / approach from the access ramp'],
 ['81-hello.jpg','meet/v3/mako.jpg','Meet / Mako and the upper traffic deck'],
 ['82-udon.jpg','meet/v3/diner.jpg','Meet / light from the service windows on the wet apron'],
 ['83-east.jpg','meet/v3/east.jpg','Meet / parked drivers and working highway beyond'],
 ['84-van.jpg','meet/v3/van.jpg','High Water / speaker array and sound van detail'],
 ['85-yuri.jpg','meet/v3/yuri.jpg','Meet / Yuri under the eastern lights'],
 ['86-eyes.jpg','regulars/world5/act.jpg','Gesture study / the five drivers at three distances'],
 ['87-bridge.png','rear/d/bridge.png','Looking back / two warm headlamps and tyre grooves on Lantern Bridge'],
 ['88-reply.png','rear/d/reply.png','Looking back / first signal pulse after the lift at the same station'],
 ['89-dry.png','rear/d/dry.png','Looking back / headlamp streaks disappear on a dry bridge'],
 ['90-narrows.png','rear/d/inside.png','Looking back / a truck and two warm headlamps in the wet Narrows'],
 ['91-touch.jpg','rear/b/0-held.jpg','Portrait / hold the rear view without changing the chosen camera'],
])

copy('pass-08',[
 ['92-breakwater.jpg','ridge/gloss1/grid.jpg','Pass / starting at the ice works before dawn'],
 ['93-warning.jpg','ridge/print1/board.jpg','Hairpin 6 / first warning at driver height'],
 ['94-bend.jpg','ridge/print1/apex.jpg','Cedar Steps / approaching a right hairpin'],
 ['95-return.jpg','ridge/print1/inward.jpg','Cedar Steps / same bend, downhill under morning light'],
 ['96-village-before.jpg','ridge/gloss1/brake-before.jpg','Mill Village / road with only sky glints'],
 ['97-village-after.jpg','ridge/gloss1/brake.jpg','Mill Village / matched frame with local wet reflections'],
 ['98-girder.jpg','ridge/gloss1/gate.jpg','Kite Bridge / through truss reflecting in the road and glass'],
 ['99-bridge.jpg','ridge/bridge1/look.jpg','Kite Bridge / first open-span island reveal'],
 ['100-cabin.jpg','ridge/gloss1/truss.jpg','Kite Bridge / wet Aster cockpit at the second split'],
 ['101-glade.jpg','ridge/gloss1/woods.jpg','Last hairpin / amber sign with cedar and maple'],
 ['102-arrival.jpg','ridge/gloss1/last.jpg','Finish / sunrise through the timing gate'],
 ['103-summit.jpg','ridge/verge1/point.jpg','Sunrise Point / opposing cable light and bay horizon'],
 ['104-oncoming.jpg','ridge/resultA/result.jpg','Silver finish / radio award after keyboard input over the full uphill route'],
 ['105-look-back.mp4','cars/glance02/look-back.mp4','Port / five actual pair handovers and their answering headlamps']
])
