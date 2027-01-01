// Re-index selected on-disk photographs into the private reference desk.
// Read the original file manifests, so attribution travels with each image.
// No part of this module is imported from a game, launcher or site.
import { existsSync, mkdirSync, copyFileSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'

const repo = fileURLToPath(new URL('../../../',import.meta.url))
const library = join(repo,'three-nights.local','reference')
const output = join(library,'studies','lowbeam')
const architecture = join(library,'architecture')
const cars = join(repo,'lowbeam.local','cars','ref')
const manifest = file => JSON.parse(readFileSync(file,'utf8').replace(/^\uFEFF/,''))
const sources = new Map()
for(const s of manifest(join(architecture,'sources.json')))sources.set(s.file,{...s,root:architecture})
for(const stem of ['angles','ibis','lamps','series','touring','underground']){
  for(const {url,page,name} of manifest(join(cars,stem+'.json')))sources.set(name,{source:url,page,root:cars})
}

const parking=join(library,'parking')
const images=manifest(join(parking,'tg.json'))
for(const i of [1,2,3,20,22,28,31,35,45]){
 const asset=i<4?images[i]:manifest(join(parking,'tg'+i+'large.json'))
 sources.set(asset.file,{...asset,root:parking})
}
const tg='Top Gear · Stephen Dobie'
const shutoko='Metropolitan Expressway Company'
const light='Iwasaki Electric'
const underground='Cooled Collective'
const honda='Honda Motor Co.'
const jnc='Japanese Nostalgic Car'
const studies = [
  ['tg1.jpg',tg,'Meet','Inside the loop',
    'The warm sweep of upper road meets a much colder row of parked cars. A white apron light on a mast punctuates the bend.',
    'Can the roof, junction and clouds be told apart in one shot?'],
  ['tg2.jpg',tg,'Meet','A line of bonnets',
    'The parking lines angle into a wedge, drawing the eye to the fluorescent light behind the cars. Short warm reflections interrupt the yellow paint.',
    'Does the row read as a set of individual profiles by the time you can see the nearest wheel?'],
  ['tg3.jpg',tg,'Meet','Passing at eye height',
    'The driver sits just behind the windscreen pillar, eyes well below the roof line. The lightest area sits in the road above the car.',
    'At walking height, how does the roof compare with the seated driver or a person standing beside it?'],
  ['tg20large.jpg',tg,'Meet','The space between two rows',
    'A bright trail crosses the empty lane. Behind the nearest car, silhouettes gather against a warm ribbon of concrete.',
    'Can you find the people and still make out the line the passing car took?'],
  ['tg22large.jpg',tg,'Meet','A freight backdrop',
    'One low car is silhouetted against the long light box of an articulated lorry. A second colour of light crosses the metal.',
    'How do the trucks and the lightest paint read together?'],
  ['tg28large.jpg',tg,'Meet','Under the beams',
    'Cross-members beneath the upper road form a dense diagonal. The fronts of the beams stay bright as the recesses behind them fall to black.',
    'Check the underside of the ramp looking back from the van. Is there depth behind the girder?'],
  ['tg31large.jpg',tg,'Meet','Shoulder to shoulder',
    'The row of tall vans nearly conceals the overpass. A pair of people sit close to the wheels where a pool of pale light meets the ground.',
    'Do the roofline and speaker cabinet feel accessible to a person on the pavement?'],
  ['tg35large.jpg',tg,'Meet','At the open hatch',
    'People stand in a cluster with a clear passage around the parked cars. Chassis rails and spoilers cut clean dark lines across the pale side panels.',
    'Can a visitor approach the car from either direction and find the driver at head height?'],
  ['tg45large.jpg',tg,'Meet','Under the white flood',
    'Brake lamps lift the red in adjacent panels while bright white reflections stay close to the crown of the headlight or window.',
    'Do the wet highlights stay attached to each surface as the eye moves along the apron?'],
  ['bay_outline_img.jpg',shutoko,'Bridge','Across Yokohama Bay',
    'A double row of white pylons crosses the working port. The deck truss is deep enough to cast a second dark line over the water.',
    'Looking past the guardrail, do the deck and far supports hold their weight against the sky?'],
  ['spot_bay_index.gif',shutoko,'Bridge','Load and silhouette',
    'The long clear span shares two tapered piers with shorter anchor spans. Each set of cables fans out from a narrow crown.',
    'Does the eye follow the stay pattern along the deck before the towers pass overhead?'],
  ['img_howto_sign_4_1904.png',shutoko,'Signs','A split in the lanes',
    'Arrows take almost a whole character column. Small Latin lines sit beneath full-size destinations beside a narrow junction plate.',
    'From the lowest moving camera, how soon can you distinguish a turn from the through lane?'],
  ['img_howto_charactor_2.png',shutoko,'Signs','Lane information',
    'Two compact amber rows share road shields and a distance column on a dark panel. The green arrows live outside that field.',
    'Do the LED boards read as information at speed, even as a wet highlight crosses below?'],
  ['harbor-t32-3.jpg',light,'Tunnel','Before the portal',
    'An uncovered trench leads to transverse beams. Each lamp paints a separate fan of light down the wall and across the road.',
    'Can you still pick out one patch of light in the cutting once bloom is on?'],
  ['harbor-t32-1.jpg',light,'Tunnel','Concrete arch',
    'The stained vertical face falls away to an illuminated vault. A low service ledge and high cable trays converge around the bend.',
    'Does light wrap up the curved ceiling, or stop abruptly halfway up the wall?'],
  ['harbor-t32-2.jpg',light,'Tunnel','A fixture up close',
    'Dark brackets stand away from the lining and carry bright arrays. Formwork seams and the walkway stay visible underneath.',
    'Are the supports, lamp face and surrounding halo all distinguishable at the entrance?'],
  ['underground-8.jpg',underground,'Garage','A tail lamp on concrete',
    'A parked car paints two short red pools onto concrete. The shadow below its bumper stays dark beside them.',
    'Does a tail lamp reach the bay floor without flooding every shadow?'],
  ['underground-12.jpg',underground,'Garage','Cold overhead strip',
    'The thin reflected tube outlines a pale convertible against a dim ceiling. The wheel openings are much darker than the body.',
    'Can a single moving specular line describe a shoulder without silvering the entire side?'],
  ['underground-51.jpg',underground,'Garage','Height at the door',
    'A figure and a low white car share a small pool of light. The wall beyond the roof has little detail.',
    'Is there a human scale to the height of the entrance, door handles and overhead services?'],
  ['underground-64.jpg',underground,'Garage','Not quite black',
    'A dark coupe sits beneath a low slab, with the roof and headlamp reflections marking the edges of the body.',
    'Does the darkest paint still separate cleanly from tyres, wheel wells and glass?'],
  ['mr2-1.jpg','Toyota GB','Coachwork','Glass to metal',
    'The swept screen is darker than the metal at the base of the pillars. Small body-colour mirrors break the edge of the door.',
    'Can the roofline and beltline be followed all the way to the side intake?'],
  ['coupe-37.jpg','AustralianCar.Reviews','Coachwork','Strict profile',
    'A wedge-shaped red body is seen square to the wheels with a deep line and an intake behind the door.',
    'Do both axles sit in the arches when braking under full lock?'],
  ['nsx-4.jpg',honda,'Coachwork','The front three quarters',
    'A thin bonnet sweeps into a dark glass canopy. The side of the car falls into shade ahead of the rear wheel.',
    'Can the viewer locate the front corners and air intake without relying on outlines?'],
  ['nsx-6.jpg',honda,'Coachwork','Lamp and spoiler',
    'The upper blade sits clear of the body. A darker band of lamps sits above a deep, largely plain rear bumper.',
    'Do the brake lights still read separately from the wing and the wet paint?'],
  ['nsx-10.jpg',honda,'Cabin','Instrument island',
    'Round instruments sit in a single dark hood above the steering hub. A tall console curves forward into the dash.',
    'Can you see the speed and current gear through a full sweep of steering?'],
  ['lamp-oem1.jpg','ClearCorners','Lamps','Depth behind a lens',
    'Two unequal projector bowls sit in a dark rectangular frame, alongside a vertically fluted outer section.',
    'With power off, are the reflector, glass and seal different materials?'],
  ['lamp-led2.jpg','ClearCorners','Lamps','Bright centre, dark rim',
    'The lit centre is almost white, but the rectangular housing, nearby projector and orange marker retain a hard edge.',
    'Can a bright headlamp have a halo without erasing the shape of its housing?'],
  ['grand-1.jpg','Nissan Heritage Collection','Livery','One stripe across seams',
    'Curving red bands carry across the front arch and door. The roof and windows keep their own simple shapes.',
    'Does a painted stripe stay attached across differently angled panels and retain the clear coat?'],
  ['wave-0.jpg',jnc,'Aero','A deep front lip',
    'The chin steps forward beneath a wide radiator opening. The panels turn back sharply towards the front tyre.',
    'At full dive, does the lower edge stay clear of the road and the steering tyre?'],
  ['wave-5.jpg',jnc,'Aero','The raised rear edge',
    'The low wing and extended side trim echo the angle of the rear bumper. The tail lamps remain a distinct strip.',
    'Can you identify the new body kit in a chase view at normal race distance?'],
  ['low-23.jpg','Fatlace','Aero','Wheel and rear return',
    'A low-angle photograph shows how a bright wheel, a cutaway valance and a lower rear diffuser overlap.',
    'Can you see through the wheel to the brake hardware after the car settles on its springs?'],
]
mkdirSync(output,{recursive:true})
const index=studies.map(([file,publisher,topic,label,seen,ask])=>{
  const entry=sources.get(file)
  if(!entry)throw Error('Missing photo record '+file)
  copyFileSync(join(entry.root,file),join(output,file))
  return {file,publisher,topic,label,seen,ask,source:entry.source,page:entry.page}
})
const mountain=join(library,'ridge')
if(existsSync(join(mountain,'sources.json'))){
  for(const study of manifest(join(mountain,'sources.json'))){
    if(!/^ridge-[a-z0-9-]+\.(jpg|jpeg|webp|png)$/.test(study.file))throw Error('Invalid mountain file')
    copyFileSync(join(mountain,study.file),join(output,study.file))
    index.push(study)
  }
}
writeFileSync(join(output,'sources.json'),JSON.stringify(index,null,2)+'\n')
console.log(index.length,'Lowbeam field studies ready')
