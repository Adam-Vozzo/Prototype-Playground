#!/usr/bin/env node
/**
 * Private, offline comparison desk. Run with node tools/three-nights/library/build.mjs.
 * The generator only indexes media. It never copies it into the site or a game.
 * All paths in the generated document are relative to that document.
 */
import { existsSync, lstatSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, dirname, extname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = fileURLToPath(import.meta.url)
const local = resolve(dirname(here), '../../../three-nights.local')
const archive = join(local, 'reference')
const projects = {
  chimefall: {
    name: 'Chimefall', icon: 'bell', accent: '#ffc371',
    example: 'first-strike.png', exampleClip: 'late-cascade.webm',
    cue: 'Follow one load from the bell to the furnace. Where does it get stuck?',
    pair: 's08',
  },
  moltwood: {
    name: 'Moltwood', icon: 'leaf', accent: '#b5e493',
    example: 'quiet-meal.png', exampleClip: 'mixed-chase.webm',
    cue: 'Find the sprout, then the food and the nearest danger. What changed after the last molt?',
    pair: 's04',
  },
  lowbeam: {
    name: 'Lowbeam', icon: 'car', accent: '#98cdff',
    example: 'parked-coupe.png', exampleClip: 'tunnel-exit.webm',
    cue: 'Find a safe gap ahead of the coupe. Can you read the road as the light changes?',
    pair: 's03',
  },
}

// Ordered as a contact sheet. Each row names the shot, describes visible evidence,
// then asks a question specific to the new game. A clip also specifies a 1–6
// poster frame on the existing 3×2 sheet, and the start that was actually reviewed.
const notes = {
  chimefall: {
    s05: ['Crossing currents', 'A white flock bends across the sky while a second stream of colour falls to the right.', 'At full production, can you trace a single sack through the shower?'],
    s08: ['First impact', 'A white spray breaks away from the rock. Most of the sky is still empty.', 'Does the first strike connect the hammer, the bell lip and the falling gold?'],
    v01: ['The first few steps', 'Small walkers pass the trees, reach the rock and scatter the first loose pieces.', 'Slow the clip down. Does a sootling change pose at the exact moment it takes a load?', 3, 6],
    s01: ['Into the stash', 'Bright pieces hang over several tiny carriers. The bin has a wide, open mouth.', 'Can you see the instant a load becomes furnace fuel without looking at a counter?'],
    s10: ['The haul home', 'Tall white loads stand out above the line of workers between the pile and the bin.', 'Would you recognise a loaded porter next to one on the way back?'],
    v02: ['Work in stages', 'A steep pile gives way to a queue and then to a second burst of fragments.', 'Follow one unattended delivery. Does each machine react only when the gold arrives?', 2, 21],
    s03: ['A wall of fragments', 'The edge of the pile runs out of frame. A ribbon of colour separates it from the rock.', 'Can a player tell which end of the bridge needs help before opening the shop?'],
    s04: ['Peak and valley', 'A high white ridge gives way to a deep gap above two much smaller buildings.', 'Do the cliffs frame the bridge and leave enough air for a second route?'],
    s09: ['A vertical workshop', 'Two stacks of cutaway rooms rise above a tiny figure on the ground.', 'Can you tell what each new floor does from its moving parts?'],
    s06: ['Buying in place', 'A dark purchase panel sits in clear sky. The production line stays visible below it.', 'Can you buy an upgrade and still see the machine it changes?'],
    s07: ['The busy frame', 'Meters occupy the edges. A low, colourful heap spreads across the ground beside the rock.', 'At a small size, do the bell and a growing backlog still draw the eye first?'],
    s02: ['Overflow', 'A dense rainbow column fills one side. Individual figures still cross the dark half.', 'When the bridge fills up, is there a quiet strip where the next action is clear?'],
    v03: ['A sudden cascade', 'Small buildings flash past before a white torrent shoots beyond the top of the frame.', 'Compare the first and last second of a sweep. Is the change in the valley unmistakable?', 5, 36],
  },
  moltwood: {
    s01: ['A crowded meadow', 'Several species share the grass. Hearts, a web and a large pale animal compete for attention.', 'Can you find the sprout, a meal and a threat in that order at thumbnail size?'],
    v02: ['Chase through grass', 'A tight pack spills across the sand line. The next shots cut from open grass to darkness and snow.', 'Can you tell which animals are hunting, fleeing or simply crossing the path?', 1, 21],
    s04: ['Tracks in snow', 'Small dark feet and scattered scraps of green break up a broad white clearing.', 'Does the pale nose stay distinct on the brightest patch of ground?'],
    s09: ['Across the shallows', 'Deep blue patches interrupt flat turquoise water. Small white marks surround the swimmer.', 'Do ripples and the cut bank tell you where the creature can cross?'],
    v01: ['Changing habitats', 'A blue body passes from yellow sand to open water, snow and grass as other animals change around it.', 'When the habitat changes, can you keep following the same pair of leaves?', 2, 48],
    s02: ['The charge lane', 'A long red strip cuts diagonally across the yellow ground between two cacti.', 'Can you predict where the predator will pass and pounce across its path?'],
    s07: ['Bodies in contact', 'Red numbers and dark overlapping bodies form a tight knot in the middle of the grass.', 'At the point of impact, can you still see which way the hero faces?'],
    s08: ['Blast at the border', 'Large rings of light cover the edge where grass meets snow and water.', 'Does a flash leave a visible escape route when several attacks overlap?'],
    s11: ['After dark', 'A violet pool picks out the centre while the edges of the clearing fall nearly black.', 'In the deepest shade, do amber fruit and coral warnings stay distinct?'],
    s12: ['A fenced encounter', 'A low fence crosses the bottom of the field below a large animal and a smaller figure.', 'Can the guardian close off a route without trapping the player against scenery?'],
    v03: ['A new silhouette', 'Different animal shapes flash by before rows of illustrated upgrades take over the screen.', 'After a molt, can you name the new part from the first moving pose?', 3, 36],
    s06: ['Three evolutions', 'Three illustrated choices occupy the centre. Smaller panels describe affinities and other effects.', 'Can you choose a new ability from its icon and first line while the chase is fresh?'],
    s05: ['Anatomy catalogue', 'A grid of body parts faces an enlarged illustration and a description on the opposite page.', 'Would the new tail, shell or wing look as distinct on the animal as in the menu?'],
    s13: ['A branch in the run', 'Three red cards form a single column against a dim blue field.', 'Can you distinguish a movement change from a feeding change at a glance?'],
    s10: ['Reading a build', 'Two bright choices sit between a list of affinities and a long column of statistics.', 'Which numbers can the creature’s behaviour explain on its own?'],
    s03: ['Paths to a challenge', 'Small illustrated stops are linked by dashed tracks. The chosen stop has a description below.', 'After a run, is there one clear reason to try a different adaptation?'],
  },
  lowbeam: {
    s01: ['A gap beside the truck', 'A pale coupe sits between a dark wall and a box truck. A yellow band leads towards the bend.', 'From the chase camera, can you judge the gap before the truck fills the frame?'],
    v03: ['Under the overpass', 'The road drops into darkness. Strips of ceiling light race back over the car and tunnel walls.', 'Does a line of lamps travel cleanly across the roof as the road bends?', 2, 36],
    s04: ['Sodium at speed', 'Amber walls streak past a dark rear wing. The signs ahead are still bright enough to separate.', 'At speed, do the rail and tail lamps stay legible through the bloom?'],
    s03: ['Cold tunnel light', 'Pale concrete columns repeat ahead of an almost black dashboard and dim instruments.', 'Can you read both the road edge and the opening ahead in greyscale?'],
    v01: ['Passing light', 'The view cuts from amber rails to a cool tunnel, a roadside pass and a bright sweep of headlights.', 'Follow the car through each light pool. Does paint respond differently from the asphalt?', 3, 48],
    s09: ['The car ahead', 'A rival disappears round a bend while the lit fence keeps drawing the route into the distance.', 'Once the other car is gone, can the road still tell you where to turn?'],
    s20: ['A distant beacon', 'A single violet line rises behind the concrete barrier at the end of a dark straight.', 'Can you recognise the harbour approach without losing sight of the next lane?'],
    s07: ['At the start line', 'Two rear corners and a standing figure share the tunnel entrance under a large event title.', 'When a wager starts, do the cars and the lane you need remain visible?'],
    s11: ['Waiting for the signal', 'Three figures and a streetlamp are framed by the dark edges of a windscreen.', 'Can a small human gesture tell you when to pull away?'],
    v02: ['From road to garage', 'Chase and cockpit shots cut to a raised bonnet and a car under bright workshop lights.', 'Can you recognise your own coupe in a garage after seeing it on a black road?', 5, 21],
    s02: ['Paint under strip lights', 'Long pale highlights bend over the bonnet and windscreen of a parked white car.', 'Do the highlights describe the wheel arches and the break between paint and glass?'],
    s08: ['Low rear profile', 'A vending machine outlines a rear wing, flared wheel arch and deep exhaust in pale violet.', 'Read the silhouette in greyscale. Does the stance survive without the paint colour?'],
    s05: ['Meeting a rival', 'One car faces the camera in a pool of green light. A single orange lamp breaks the skyline.', 'Can you distinguish a challenger by the car before the wager appears?'],
    s10: ['Bumper fit', 'At close range, the unfinished nose exposes a dark recess below the headlamp.', 'Does a fitted part meet the body cleanly at the seam and cast a contact shadow?'],
    s13: ['Choosing a wing', 'A wide spoiler divides a pale rear window from the bright ceiling of the shop.', 'Does the upgrade make a visible difference from the usual chase height?'],
    s15: ['Under the bonnet', 'A red engine component sits in a recess between pale wings and a raised bonnet.', 'Does the light identify the part affected by a tuning choice?'],
    s14: ['Cabin spill', 'Blue strips illuminate the footwells while the wheel and dash remain in shadow.', 'How far does the colour of an added lamp travel onto nearby surfaces?'],
    s06: ['Behind glass', 'Round speaker cones and a small blue display sit behind a broad sweep of reflected light.', 'Can you see through a tinted pane and still read the reflection on top of it?'],
    s12: ['A route at night', 'A thin network of coloured roads floats over a dark street, with one junction picked out.', 'Can you pick the next wager and predict which stretch of motorway it uses?'],
    s19: ['Terms of the wager', 'A phone, a high-contrast figure and a line of dialogue sit in front of the parked view.', 'Can you tell what is at stake without losing the scene behind the offer?'],
    s16: ['An unmarked door', 'Two white lamps pool above a metal door. A figure at the edge gives the wall its scale.', 'Does a small pool of light make the next stop recognisable from the road?'],
    s17: ['Auction paper', 'A paper specification sheet and a grainy monitor share the desk under a fluorescent strip.', 'Which detail tells you how battered a new car is before you buy it?'],
    s18: ['A first inspection', 'The camera looks down at a parked red car. A small paper listing is still in view.', 'Can you inspect body wear from the rear corner without opening another panel?'],
    s21: ['Garage lineup', 'Two cars stand at different angles under the same rows of white lighting.', 'Park two builds under one light. Can you recognise the changes from across the garage?'],
    s22: ['Light on the landing', 'Separated ceiling lights pick out a workbench, a rail and a patch of open floor.', 'Does the garage feel occupied beyond the brightest patch around the car?'],
  },
  afterlight: {
    'bounce-off': ['Bounce light off', 'The window wall falls into deep shadow below a row of bright panes.', 'Hold the camera still. Which parts of the wall disappear without reflected light?', 'bounce-on'],
    'bounce-on': ['Bounce light on', 'Green tiles and roof ribs are visible in the shadow while the windows stay bright.', 'Does the extra light reveal a surface while preserving the darkest contacts?', 'bounce-off'],
    'floor-before': ['Floor before repair', 'Dark rectangles interrupt the blue reflection in front of the radiator.', 'Zoom in. Do any changes in brightness follow a grid instead of a surface?', 'floor-after'],
    'floor-after': ['Floor after repair', 'The window reflection now crosses the mottled floor without the block pattern.', 'Wipe between the two views. Has the repair kept the smaller variations in roughness?', 'floor-before'],
    'cover': ['Sun across the basin', 'A diagonal beam cuts past tall windows and lights the edge of an empty pool.', 'Squint at the frame. Which edge leads you from shadow into light?'],
    'pool-study': ['The long hall', 'A bent handrail breaks the repeated arches. A band of sun crosses the debris at floor level.', 'Which nearby shape tells you how large the far wall is?'],
    'underfoot': ['Debris and wet tile', 'Window shapes stretch over the floor, then break around scattered fragments and dark seams.', 'Check where two materials meet. Do reflections stop at the right edge?'],
    'passage': ['Through the doorway', 'A turquoise sign and a cool, bright passage stand out against two deeply shaded walls.', 'Does the opening read as a route before the lettering comes into focus?'],
    'teaching-pool': ['Floating colour', 'A bright slide and scattered floats sit above long rippled reflections of the windows.', 'Can you pick out the floating objects separately from their reflections?'],
    'iris': ['The glass ceiling', 'A many-coloured ceiling repeats in the pool below a pale central statue.', 'What holds the centre of the frame when the brightest pattern appears twice?', 'reflection'],
    'reflection': ['The broken reflection', 'Bands of green cross a rippling patch of reflected stained glass over the tiled floor.', 'Does the reflected pattern bend independently of the detail beneath it?', 'iris'],
  },
}

const afterlight = {
  title: 'Building Afterlight with Astra',
  source: 'https://developers.openai.com/blog/building-afterlight-with-astra',
  images: 'https://developers.openai.com/images/blog/building-afterlight-with-astra/',
}
const order = new Intl.Collator('en', { numeric: true, sensitivity: 'base' })

// Only regular capture files are indexed. Ignore junctions, symlinks and hidden entries.
function* files(root) {
  if (!existsSync(root) || !lstatSync(root).isDirectory()) return
  const entries = readdirSync(root, { withFileTypes: true })
  entries.sort((a,b) => order.compare(a.name, b.name) || a.name.localeCompare(b.name))
  for (const entry of entries) {
    if (entry.name.startsWith('.') || entry.isSymbolicLink()) continue
    const path = join(root, entry.name)
    if (entry.isDirectory()) yield* files(path)
    else if (entry.isFile() && /\.(jpe?g|png|webp|mp4|webm)$/i.test(entry.name)) yield path
  }
}

function webLink(url) {
  if (new URL(url).protocol !== 'https:') throw new Error('Expected an HTTPS source')
  return url
}

// Field studies keep the photographer or publisher's own source page.
function fieldStudies(slug, urlFor) {
  const root = join(archive,'studies',slug)
  const index = join(root,'sources.json')
  if (!existsSync(index)) return []
  const rows = JSON.parse(readFileSync(index,'utf8').replace(/^\uFEFF/, ''))
  const ids = new Set()
  return rows.map((entry,i) => {
    const {file,label,seen,ask,topic,publisher} = entry
    if (!file || file !== basename(file) || !/\.(?:jpg|jpeg|webp|png|gif)$/i.test(file) ||
        !label || !seen || !ask?.endsWith('?') || !topic || !publisher || ids.has(file)) {
      throw new Error('Check field study at ' + index + ' row ' + (i+1))
    }
    ids.add(file)
    return {
      id:'f'+String(i+1).padStart(2,'0'), label, seen, ask, file, topic,
      group:'refs', source:webLink(entry.source), src:urlFor(join(root,file)),
      credit:{title:publisher,source:webLink(entry.page)},
    }
  })
}

function collection(slug, urlFor) {
  const folder = join(archive, slug)
  const meta = JSON.parse(readFileSync(join(folder, 'sources.json'), 'utf8').replace(/^\uFEFF/, ''))
  const records = new Map()
  for (const entry of [...meta.stills, ...meta.clips]) {
    const match = /^(still|motion)-(\d+)\.(jpg|mp4)$/i.exec(entry.file)
    if (!match) throw new Error(`Unexpected asset name ${entry.file}`)
    const video = match[1] === 'motion'
    const id = (video ? 'v' : 's') + match[2]
    const text = notes[slug][id]
    if (!text || records.has(id)) throw new Error(`Check label for ${slug}/${entry.file}`)
    const [label, seen, ask, frame, start] = text
    if (video && (entry.start !== start || !Number.isFinite(entry.duration) || entry.duration <= 0)) {
      throw new Error(`Check new clip timing and label for ${slug}/${entry.file}`)
    }
    const thumbPath = join(folder, (video ? 'moments-' : 'thumb-') + match[2] + '.jpg')
    records.set(id, {
      id, label, seen, ask, file: entry.file, src: urlFor(join(folder, entry.file)),
      thumb: existsSync(thumbPath) ? urlFor(thumbPath) : undefined,
      video, frame, start, duration: entry.duration, movie: entry.video,
      source: webLink(entry.source), group: 'refs',
    })
  }
  return {
    source: webLink(meta.source), title: meta.title,
    refs: Object.keys(notes[slug]).map(id => {
      if (!records.has(id)) throw new Error(`Missing ${slug} reference ${id}`)
      return records.get(id)
    }).concat(fieldStudies(slug, urlFor)),
  }
}

// QA uses a separate captures root and document. The normal invocation never
// considers test fixtures, regardless of which directory Node was launched in.
export function build({ fixtures = false } = {}) {
  const out = fixtures ? join(local, 'library-qa') : local
  const urlFor = file => {
    if (!lstatSync(file).isFile()) throw new Error(`Missing local file ${file}`)
    return relative(out, file).split(sep).map(encodeURIComponent).join('/')
  }
  const cars = join(local,'..','lowbeam.local','cars','library.html')
  const data = {
    vehicles: out === local && existsSync(cars) ? urlFor(cars) : '',
    games: {}, studies: {
      title: afterlight.title, source: afterlight.source,
      refs: Object.entries(notes.afterlight).map(([name,[label,seen,ask,pair]]) => {
        const file = name + '.webp'
        return {
          id: name, label, seen, ask, pair, file, group: 'studies',
          src: urlFor(join(archive, 'afterlight', file)), source: afterlight.images + file,
        }
      }),
    },
  }
  for (const [slug,settings] of Object.entries(projects)) {
    const root = join(out, 'captures', slug)
    const captures = Array.from(files(root), path => {
      const file = relative(root, path).split(sep).join('/')
      const label = basename(file, extname(file)).replace(/[-_]+/g, ' ').trim() || file
      return { id: 'c/' + file, label, file, src: urlFor(path), video: /\.(mp4|webm)$/i.test(file), group: 'captures' }
    })
    data.games[slug] = { ...settings, ...collection(slug, urlFor), captures }
  }
  const destination = join(out, 'Reference.html')
  const json = JSON.stringify(data).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029')
  const page = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src file: blob: data:; media-src file: blob:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'none'; base-uri 'none'; form-action 'none'">
<meta name="referrer" content="no-referrer">
<meta http-equiv="x-dns-prefetch-control" content="off">
<meta name="robots" content="noindex,nofollow">
<title>Three Nights · Reference library</title>
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 36 36'%3E%3Crect width='36' height='36' rx='8' fill='%231c1c1c'/%3E%3Cpath d='M9 26l4-16m3 16 4-16m3 16 4-16' stroke='%23ffc371' stroke-width='4'/%3E%3C/svg%3E">
<style>${styles}</style>
</head>
<body>
${markup}
<script id="archive" type="application/json">${json}</script>
<script>(${viewer.toString()})()</script>
</body>
</html>
`
  writeFileSync(destination, page, 'utf8')
  console.log(`${destination}\n${data.studies.refs.length} Afterlight studies`)
  for (const { name, refs, captures } of Object.values(data.games)) {
    const clips = refs.filter(item => item.video).length
    console.log(`${name}    ${refs.length - clips} stills    ${clips} clips    ${captures.length} captures`)
  }
  return destination
}

// The rest of this file ships inline. No module requests or file:// fetches.
const markup = `
<header class="mast">
  <div class="identity">
    <svg class="mark" viewBox="0 0 40 32" width="40" height="32" aria-hidden="true">
      <path d="M2 27 8 5h7L9 27Zm11 0 6-22h7l-6 22Zm11 0 6-22h7l-6 22Z" fill="currentColor"/>
    </svg>
    <span>Three Nights</span><span class="subtitle">Reference library</span>
  </div>
  <nav aria-label="Choose a game" id="games"></nav>
  <div class="head-actions">
    <button id="help" class="square" aria-label="Help and keyboard shortcuts" title="Help and keyboard shortcuts (?)" data-icon="keyboard"></button>
    <button id="add" class="primary" data-icon="plus" title="Add private files for this session">Add captures</button>
    <input id="files" type="file" multiple accept=".jpg,.jpeg,.png,.webp,.mp4,.webm" hidden aria-label="Choose capture files">
  </div>
</header>
<main>
  <section class="viewer" aria-label="Media viewer">
    <div class="toolbar">
      <div class="modes" role="group" aria-label="Comparison mode">
        <button data-mode="single" data-icon="single" title="Single view (1)">Single</button>
        <button data-mode="split" data-icon="split" title="Side by side (2)">Side by side</button>
        <button data-mode="wipe" data-icon="wipe" title="Drag the divider to compare (3)">Wipe</button>
      </div>
      <div class="tools">
        <button id="mono" data-icon="mono" class="square" title="Greyscale (G)" aria-label="Greyscale" aria-pressed="false"></button>
        <label class="zoom" title="Shared scale (− / +). Drag to pan when zoomed.">
          <select id="zoom" aria-label="Shared image scale">
            <option value="small">Small</option><option value="fit" selected>Fit</option><option value="fill">Fill</option>
            <option value="1">100%</option><option value="2">200%</option><option value="4">400%</option>
          </select>
          <span data-icon="down"></span>
        </label>
        <button id="focus" class="square" data-icon="expand" aria-label="Expand viewer" title="Expand viewer (F)"></button>
      </div>
    </div>
    <div class="slot-bar" role="group" aria-label="Choose a side to change" hidden>
      <button data-slot="0" title="Choose A (A)"><b>A</b><span></span><small></small></button>
      <button id="swap" class="square" data-icon="swap" aria-label="Swap sides" title="Swap sides (X)"></button>
      <button data-slot="1" title="Choose B (B)"><b>B</b><span></span><small></small></button>
    </div>
    <div class="canvas" id="canvas">
      <div id="left" class="frame"></div>
      <div id="right" class="frame" hidden></div>
      <div id="seam" role="slider" tabindex="0" aria-label="Wipe position" aria-valuemin="0" aria-valuemax="100" aria-valuenow="50" hidden>
        <span data-icon="handle"></span>
      </div>
    </div>
    <div id="transport" hidden>
      <button id="play" class="square" data-icon="play" aria-label="Play" title="Play or pause (Space)"></button>
      <output id="elapsed" for="seek">0:00.0</output>
      <input id="seek" type="range" aria-label="Clip position in seconds" min="0" max="6" step="0.01" value="0">
      <output id="duration" for="seek"></output>
      <button id="align" hidden aria-pressed="false"></button>
      <button id="reset-starts" hidden class="square" data-icon="restart" aria-label="Reset clip starts" title="Play both clips from the beginning"></button>
      <select id="speed" aria-label="Playback speed" title="Playback speed">
        <option value="0.25">0.25×</option><option value="0.5">0.5×</option><option value="1" selected>1×</option>
      </select>
      <span class="silent" data-icon="mute" title="Silent playback" aria-label="Silent playback"></span>
    </div>
    <section class="caption" aria-labelledby="subject">
      <div class="credit">
        <div class="meta">
          <span id="kind"></span>
          <span id="dimensions"></span>
          <a id="credit" target="_blank" rel="noopener noreferrer"></a>
          <button class="square" id="info" data-icon="info" title="Source and file details (I)" aria-label="Source and file details"></button>
        </div>
        <div class="step">
          <span id="position"></span>
          <button class="square" id="prev" data-icon="prev" aria-label="Previous item" title="Previous item (←)"></button>
          <button class="square" id="next" data-icon="next" aria-label="Next item" title="Next item (→)"></button>
        </div>
      </div>
      <h1 id="subject"></h1>
      <p id="seen"></p>
      <p class="check"><strong id="target"></strong><span id="question"></span></p>
    </section>
  </section>
  <aside aria-label="Media library">
    <div class="groups" role="group" aria-label="Choose a collection">
      <button data-group="refs">References<span></span></button>
      <button data-group="captures">Captures<span></span></button>
      <button data-group="studies" title="Shared lighting studies from Afterlight">Afterlight<span></span></button>
    </div>
    <div class="filters">
      <div class="kinds" role="group" aria-label="Filter media">
        <button data-kind="all">All</button>
        <button data-kind="stills" data-icon="still">Stills</button>
        <button data-kind="clips" data-icon="film">Clips</button>
      </div>
      <button id="find" class="square" data-icon="search" aria-label="Search collection" title="Search collection (/)"></button>
      <label id="search-row" hidden><span data-icon="search"></span>
        <input id="search" type="search" placeholder="Search this collection" autocomplete="off" aria-label="Search this collection">
        <button class="square" data-icon="close" id="cancel" aria-label="Close search" title="Close search (Esc)"></button>
      </label>
    </div>
    <div id="shelf">
      <div id="shelf-note" hidden></div>
      <div id="grid"></div>
      <div id="empty" hidden></div>
    </div>
    <div class="shelf-foot">
      <span id="count"></span>
      <button id="guide" data-icon="help">How to compare</button>
    </div>
  </aside>
</main>
<div id="drop" hidden><span data-icon="plus"></span><strong></strong><span>Private to this tab</span></div>
<div id="toast" role="status" hidden></div>
<div class="sr" id="announcement" aria-live="polite" aria-atomic="true"></div>
<dialog id="details" aria-labelledby="dialog-heading">
  <div class="dialog-head"><h2 id="dialog-heading"></h2>
    <button id="close-dialog" class="square" data-icon="close" aria-label="Close dialog" title="Close (Esc)"></button>
  </div>
  <div id="detail-body"></div>
</dialog>
<noscript>Enable JavaScript to browse this local library.</noscript>`

const styles = `
:root {
  color-scheme: dark;
  --base: #151619; --surface: #1b1c1f; --raised: #2a2b2e;
  --ink: #f3f2ee; --soft: #c4c4c6; --quiet: #a5a6ab; --line: #35363a;
  --accent: #ffc371; --tint: color-mix(in srgb, var(--accent) 11%, transparent);
  --gutter: clamp(18px, 1.8vw, 36px);
  --mono: 'Cascadia Mono', Consolas, ui-monospace, monospace;
  font-family: 'Segoe UI Variable Text', 'Segoe UI', system-ui, sans-serif;
  font-size: 15px; background: var(--base); color: var(--ink);
  font-synthesis: none; -webkit-font-smoothing: antialiased;
}
* { box-sizing: border-box }
body { margin: 0; height: 100vh; height: 100dvh; display: grid; grid-template-rows: auto minmax(0,1fr) }
[hidden] { display: none !important }
h1,h2,h3,p,dl,dd { margin: 0 }
button,input,select { font: inherit; color: inherit; border: 0; background: none }
button,select { cursor: pointer; touch-action: manipulation; font-size: 14px; font-weight: 560 }
button { display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 0 12px; min-height: 36px; color: var(--soft); border-radius: 6px; line-height: 1.25 }
button:hover:not(:disabled),select:hover { color: var(--ink); background: var(--raised) }
button:disabled { opacity: .39; cursor: default }
button:active:not(:disabled) { background: #393a3e }
button:focus-visible,select:focus-visible,input:focus-visible,a:focus-visible,[tabindex]:focus-visible {
  outline: 2px solid var(--accent); outline-offset: 3px
}
a { color: inherit; text-underline-offset: 3px }
a:hover { color: var(--accent) }
svg { flex: none; display: block; pointer-events: none }
svg.ico { width: 18px; height: 18px; stroke: currentColor; stroke-width: 1.75; stroke-linecap: round; stroke-linejoin: round; fill: none }
.square { width: 36px; height: 36px; flex: none; padding: 0 }
.primary,.primary:hover:not(:disabled) { background: var(--accent); color: #1c1c1c; font-weight: 650; padding: 0 15px }
.primary:hover:not(:disabled) { filter: brightness(1.1) }
.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap }
.mast,.identity,nav,.head-actions,.toolbar,.modes,.tools,.zoom,.credit,.meta,.step,.groups,.filters,.kinds,.shelf-foot,.dialog-head,#transport,#search-row,.slot-bar { display: flex; align-items: center }
.mast { min-height: 70px; padding: 0 var(--gutter); border-bottom: 1px solid var(--line); gap: 24px; justify-content: space-between }
.identity { font-size: 20px; font-weight: 690; letter-spacing: -.7px; gap: 9px; white-space: nowrap }
.mark { color: var(--accent); width: 32px }
.subtitle { color: var(--quiet); font-size: 14px; font-weight: 450; letter-spacing: 0; border-left: 1px solid #424348; padding-left: 16px; margin-left: 7px }
nav { align-self: stretch; gap: clamp(8px,1.4vw,30px) }
nav button,.groups button { position: relative; height: 100%; border-radius: 0; color: var(--quiet); font-size: 15px; white-space: nowrap }
nav button { padding: 0 10px; gap: 9px }
nav button .ico { width: 21px; height: 21px }
nav button:hover:not(:disabled),.groups button:hover:not(:disabled) { background: transparent }
nav button[aria-pressed=true],.groups button[aria-pressed=true] { color: var(--ink) }
nav button[aria-pressed=true] svg { color: var(--accent) }
nav button[aria-pressed=true]::after,.groups button[aria-pressed=true]::after {
  content: ''; position: absolute; bottom: -1px; width: 100%; height: 2px; background: var(--accent)
}
.head-actions { gap: 14px }
.head-actions .primary { min-height: 38px }
#help .ico { width: 21px; height: 21px }
main { min-height: 0; display: grid; grid-template-columns: minmax(0,1fr) clamp(354px,28.3vw,478px) }
.viewer { min-width: 0; min-height: 0; display: flex; flex-flow: column }
.toolbar { justify-content: space-between; gap: 10px; padding: 0 var(--gutter); min-height: 64px; border-bottom: 1px solid var(--line) }
.modes { background: #0e0f11; padding: 3px; border-radius: 8px; gap: 2px }
.modes button { font-size: 13px; min-height: 32px; font-weight: 580; color: #acadad }
.modes button[aria-pressed=true] { background: #333438; color: var(--ink); box-shadow: 0 1px 3px #0004 }
.tools { gap: 6px }
#mono[aria-pressed=true] { color: var(--accent); background: var(--tint) }
.zoom { position: relative }
.zoom select { padding: 7px 26px 7px 8px; width: 78px; text-align: center; appearance: none; color: var(--soft); border-radius: 5px; font-variant-numeric: tabular-nums }
select option { background: var(--raised); color: var(--ink) }
.zoom span { position: absolute; right: 6px; color: var(--quiet); pointer-events: none }
.zoom .ico { width: 14px }
.slot-bar { padding: 7px var(--gutter); justify-content: space-between; gap: 9px; background: var(--surface); border-bottom: 1px solid var(--line) }
[data-slot] { flex: 1; min-width: 0; justify-content: flex-start; padding: 5px 9px; border: 1px solid transparent; gap: 10px; font-size: 13px }
[data-slot] span,#subject,#credit,.tile-label,.step span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis }
[data-slot] small { margin-left: auto; color: var(--quiet); white-space: nowrap; font: 12px var(--mono) }
[data-slot] b,.badge { border-radius: 4px; font: 700 13px/22px var(--mono); min-width: 22px; text-align: center; color: var(--base); background: #dedde1 }
[data-slot][aria-pressed=true] { background: var(--tint); border-color: color-mix(in srgb,var(--accent) 32%,transparent); color: var(--ink) }
[data-slot][aria-pressed=true] b,.chosen .badge { background: var(--accent) }
.canvas { flex: 1 1 0; min-height: 0; position: relative; background: #090a0c; user-select: none; overflow: hidden; --cut: 50% }
.frame { position: absolute; inset: 0; display: grid; place-items: center; overflow: hidden; background: #090a0c }
.frame > img,.frame > video {
  display: block; width: 100%; height: 100%; position: absolute; inset: 0;
  object-fit: contain; pointer-events: none; max-width: none; max-height: none;
}
.frame .error { position: relative; color: var(--soft); text-align: center; line-height: 1.6; padding: 20px; font-size: 14px; max-width: 420px }
.mono .frame > :is(img,video) { filter: grayscale(1) }
[data-mode=split] #left { right: calc(50% + 1px) }
[data-mode=split] #right { left: calc(50% + 1px) }
[data-mode=split] .canvas { background: var(--line) }
[data-mode=wipe] #right { clip-path: inset(0 0 0 var(--cut)) }
[data-mode=wipe] .canvas { cursor: ew-resize; touch-action: pan-y }
.canvas.zoomed { cursor: grab; touch-action: none }
.canvas.zoomed:active { cursor: grabbing }
#seam { position: absolute; touch-action: none; height: 100%; width: 44px; top: 0; left: var(--cut); transform: translateX(-50%); display: grid; place-items: center; cursor: ew-resize }
#seam::before { content: ''; position: absolute; width: 2px; background: #fff; box-shadow: 0 0 5px #000c; height: 100% }
#seam span { z-index: 1; display: grid; place-items: center; width: 36px; height: 36px; background: #fff; border-radius: 50%; box-shadow: 0 2px 10px #0007; color: #141618 }
#seam:hover span,#seam:focus-visible span { background: var(--accent) }
#seam .ico { width: 22px; height: 22px }
#transport { min-height: 48px; padding: 2px var(--gutter); gap: 10px; background: #101113; border-top: 1px solid var(--line) }
#transport output,#position,#kind,#dimensions { font: 13px/1.4 var(--mono); font-variant-numeric: tabular-nums }
#transport output { min-width: 43px; color: var(--soft); white-space: nowrap }
#seek { flex: 1; min-width: 45px; accent-color: var(--accent); height: 22px; cursor: pointer }
#speed { color: var(--soft); padding: 5px; border-radius: 4px; font-size: 13px }
#align { font-size: 13px; padding: 0 8px; gap: 6px; white-space: nowrap }
#align[aria-pressed=true] { color: var(--accent); background: var(--tint) }
#reset-starts { width: 28px }
.silent { color: var(--quiet) }
.caption { padding: 15px var(--gutter) 22px; line-height: 1.45; border-top: 1px solid var(--line) }
.credit { gap: 16px; justify-content: space-between; margin-bottom: 4px }
.meta { min-width: 0; gap: 12px; color: var(--quiet); font-size: 13px; white-space: nowrap }
#kind { color: var(--soft); text-transform: uppercase; letter-spacing: .4px }
#dimensions { color: var(--quiet) }
#dimensions:not(:empty)::before { content: '·'; margin-right: 12px }
#credit { text-decoration: none; padding-left: 12px; border-left: 1px solid #424347; line-height: 1.25 }
#credit:not([href]) { cursor: default; color: var(--quiet) }
#credit[href]::after { content: ' ↗'; font-family: 'Segoe UI Symbol', sans-serif }
#info { width: 28px; height: 28px; min-height: 28px; margin-left: -6px; color: var(--quiet) }
#info .ico,.shelf-foot .ico { width: 16px; height: 16px }
.step { gap: 5px; flex: none }
.step .square { border: 1px solid #424347; width: 32px; height: 32px; min-height: 32px }
#position { margin-right: 10px; color: var(--soft) }
#subject { font-size: clamp(23px, 1.75vw, 34px); line-height: 1.22; font-weight: 640; letter-spacing: -.6px }
#seen { margin-top: 7px; color: var(--soft); overflow-wrap: anywhere; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical }
.check { display: flex; align-items: baseline; gap: 10px; margin-top: 6px }
.check strong { color: var(--accent); font-weight: 600; flex: none }
.check span { color: var(--ink) }

aside { min-width: 0; min-height: 0; display: flex; flex-direction: column; border-left: 1px solid var(--line); background: var(--surface) }
.groups { justify-content: space-between; min-height: 64px; border-bottom: 1px solid var(--line); padding: 0 18px; gap: 8px }
.groups button { gap: 6px; min-height: 63px; padding: 0; font-size: 14px }
.groups span { font: 12px var(--mono); color: var(--quiet) }
.groups button[aria-pressed=true] span { color: var(--accent) }
.filters { justify-content: space-between; min-height: 58px; padding: 8px 16px; gap: 8px }
.kinds { gap: 4px }
.kinds button,.filters .square { min-height: 32px; height: 32px; color: var(--quiet); font-size: 13px; padding: 0 11px; gap: 6px }
.kinds button .ico { width: 16px; height: 16px }
.kinds button[aria-pressed=true] { background: #333438; color: var(--ink) }
#search-row { flex: 1; min-width: 0; padding: 0 0 0 10px; gap: 8px; color: var(--soft); background: #101113; border: 1px solid var(--line); border-radius: 6px }
#search-row:focus-within { border-color: var(--accent) }
#search { flex: 1; min-width: 0; font-size: 14px; padding: 7px 0; outline: 0 }
#shelf { flex: 1; overflow: auto; scrollbar-color: #505156 transparent; scrollbar-width: thin; padding: 4px 17px 14px; scroll-padding: 6px 0 }
#shelf-note { margin-bottom: 14px; line-height: 1.45; color: var(--soft); font-size: 13px }
#shelf-note a { color: var(--accent); text-underline-offset: 3px }
#shelf-note button { color: var(--accent); padding: 0; min-height: 24px; font-size: inherit }
#grid { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 18px 12px }
.tile { display: block; padding: 0; text-align: left; min-width: 0; font-size: 13px; font-weight: 500; color: var(--soft); border-radius: 4px }
.tile:hover:not(:disabled) { background: transparent }
.preview { position: relative; display: block; aspect-ratio: 16/9; border-radius: 4px; background: #0d0e10; overflow: hidden; outline: 1px solid #ffffff14; outline-offset: -1px }
.tile:hover .preview { outline: 1px solid var(--quiet) }
.preview :is(img,video) { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; pointer-events: none }
.preview img.tile-crop { width: 303.75%; height: 205%; object-fit: fill; inset: auto }
.tile.chosen .preview { outline: 2px solid var(--accent); outline-offset: 2px }
.tile.chosen { color: var(--accent) }
.tile-label { display: block; line-height: 1.4; padding-top: 7px }
.tile-folder { display: block; color: var(--quiet); font: 12px/1.5 var(--mono); white-space: nowrap; overflow: hidden; text-overflow: ellipsis }
#grid { align-items: start }
.badge { position: absolute; left: 6px; top: 6px; box-shadow: 0 1px 4px #0008 }
.movie { display: inline-flex; align-items: center; gap: 4px; position: absolute; bottom: 5px; right: 5px; padding: 2px 5px; color: white; font: 12px/16px var(--mono); background: #08090bd9; border-radius: 4px }
.movie .ico { height: 12px; width: 12px }
#empty { display: flex; flex-direction: column; gap: 12px; align-items: flex-start; border: 1px dashed #515257; padding: 24px 18px; border-radius: 7px; line-height: 1.5 }
#empty h2 { font-size: 18px; letter-spacing: -.35px; font-weight: 600 }
#empty p,.fine { font-size: 14px; color: var(--soft) }
#empty button { padding-left: 0; color: var(--accent); font-size: 14px }
#empty button:hover { background: none; text-decoration: underline }
.shelf-foot { min-height: 47px; padding: 0 18px; justify-content: space-between; border-top: 1px solid var(--line); font-size: 13px; color: var(--quiet) }
.shelf-foot button { font-size: 13px; padding: 0; gap: 6px; color: var(--soft) }
.shelf-foot button:hover:not(:disabled) { background: none; color: var(--accent) }
#drop { display: flex; flex-direction: column; justify-content: center; align-items: center; gap: 8px; position: fixed; inset: 12px; background: #101114ed; color: var(--soft); border: 2px dashed var(--accent); border-radius: 8px; z-index: 5; pointer-events: none }
#drop strong { color: var(--ink); font-size: 24px; letter-spacing: -.5px }
#drop .ico { width: 32px; height: 32px; color: var(--accent) }
#toast { position: fixed; z-index: 4; bottom: 24px; left: 50%; transform: translateX(-50%); max-width: calc(100vw - 32px); width: max-content; line-height: 1.45; padding: 11px 16px; border-radius: 7px; border: 1px solid #56575a; background: #2c2d31; box-shadow: 0 5px 28px #0007; font-size: 14px; pointer-events: none }
dialog { width: min(580px,calc(100vw - 32px)); max-height: 88dvh; padding: 0; background: var(--surface); color: var(--ink); border: 1px solid #414248; border-radius: 12px; box-shadow: 0 20px 80px #0008; scrollbar-width: thin }
dialog::backdrop { background: #060709b8 }
.dialog-head { justify-content: space-between; gap: 8px; padding: 16px 20px 12px 24px; border-bottom: 1px solid var(--line); background: var(--surface); position: sticky; top: 0 }
h2 { font-size: 21px; font-weight: 640; letter-spacing: -.4px }
#detail-body { padding: 22px 24px 24px; line-height: 1.55; overflow-wrap: anywhere; color: var(--soft) }
#detail-body h3 { font-size: 15px; margin-bottom: 4px; font-weight: 650; color: var(--ink) }
#detail-body :is(p,dl,code) + h3 { margin-top: 19px }
#detail-body p + p { margin-top: 8px }
#detail-body dl + p { margin-top: 20px }
#detail-body a { color: var(--accent) }
#detail-body dl { display: grid; grid-template-columns: auto minmax(0,1fr); font-size: 14px; align-items: baseline; gap: 9px 18px }
#detail-body dt { color: var(--quiet) }
#detail-body dd { color: var(--ink) }
code { display: block; background: #101114; color: #e7e7eb; padding: 9px 11px; border-radius: 5px; font: 13px/1.55 var(--mono); margin: 9px 0; user-select: all; overflow-wrap: anywhere; white-space: pre-wrap }
kbd { font: 13px/1.5 var(--mono); color: var(--ink); display: inline-block; background: #323337; border: 1px solid #47484e; border-radius: 4px; padding: 1px 6px; min-width: 25px; text-align: center; margin-right: 4px }
body.expanded { grid-template-rows: 100%; overflow: hidden; height: 100dvh }
body.expanded :is(.mast,aside,.caption) { display: none }
body.expanded main { grid-template-columns: 100%; grid-template-rows: 100% }
body.expanded .viewer { height: 100%; min-height: 0 }
body.expanded .canvas { aspect-ratio: auto; flex: 1 }
@media (min-width: 1700px) {
  .groups { padding: 0 22px }
  .groups button,.tile { font-size: 15px }
  #shelf { padding-inline: 22px }
  .filters { padding-inline: 21px }
  #grid { gap: 22px 16px }
  .caption { padding-block: 20px 28px; font-size: 17px }
}
@media (max-width: 1130px) {
  .subtitle { display: none }
  .mast { gap: 12px }
  nav { gap: 6px }
  .head-actions { gap: 8px }
  .meta { gap: 8px }
  .modes button { padding: 0 9px; gap: 5px }
  .tools { gap: 1px }
  :root { --gutter: 15px }
  [data-slot] small { display: none }
}
@media (min-width: 901px) and (max-height: 800px) {
  .mast { min-height: 58px }
  .toolbar,.groups { min-height: 55px }
  .groups button { min-height: 54px }
  .caption { padding-block: 10px 13px; font-size: 14px }
  .credit { margin-bottom: 0 }
  #seen,.check { margin-top: 4px }
  #transport { min-height: 42px }
}
@media (min-width: 901px) and (max-height: 610px) {
  body:not(.expanded) { min-height: 610px }
}
@media (max-width: 900px) {
  body { display: block; height: auto }
  .mast { display: grid; grid-template-columns: 1fr auto; grid-template-areas: 'id act' 'nav nav'; gap: 0; padding-block: 10px 0 }
  .identity { grid-area: id }
  .head-actions { grid-area: act }
  nav { grid-area: nav; margin-top: 4px; justify-content: space-evenly; gap: 5px }
  nav button { min-height: 45px; flex: 1; gap: 6px; font-size: 14px }
  main { grid-template-columns: 100% }
  .toolbar { min-height: 56px }
  .canvas { flex: none; aspect-ratio: 16/9 }
  .caption { padding-block: 10px 17px }
  .groups { justify-content: space-evenly; min-height: 50px; padding: 0 12px }
  .groups button { min-height: 50px }
  aside { border-left: 0; border-top: 1px solid var(--line) }
  #grid { grid-template-columns: repeat(auto-fill,minmax(min(152px,46%),1fr)); gap: 16px 12px }
  #shelf { overflow: visible; padding-inline: 15px }
  body.expanded main { height: 100dvh }
  .shelf-foot { min-height: 56px }
}
@media (max-width: 570px) {
  :root { --gutter: 12px; font-size: 14px }
  .identity { font-size: 17px; gap: 6px }
  .mark { width: 25px }
  .head-actions .primary { padding: 0 10px; font-size: 13px; gap: 4px }
  nav button { padding: 0 4px; font-size: 13px }
  nav button .ico { width: 17px; height: 17px }
  .modes button { min-height: 34px; padding-inline: 8px }
  .modes button .ico,.silent,#dimensions { display: none }
  .toolbar { gap: 3px }
  .zoom select { width: 61px; padding: 7px 16px 7px 0; font-size: 13px }
  .zoom span { right: 2px }
  .tools button { width: 32px }
  .credit { align-items: flex-start; gap: 6px; margin-bottom: 6px }
  .meta { flex-wrap: wrap; gap: 0 8px; flex: 1; font-size: 12px; max-width: calc(100% - 130px) }
  #kind { font-size: 12px; width: 100%; line-height: 1.45 }
  #credit { border-left: none; padding: 0; max-width: calc(100% - 34px) }
  #position { margin-right: 4px; font-size: 12px }
  .step { gap: 4px; align-self: center }
  #subject { font-size: 21px }
  .check { display: block }
  .check strong { margin-right: 7px }
  [data-mode=split] .canvas { aspect-ratio: 8/9 }
  [data-mode=split] #left { inset: 0 0 calc(50% + 1px) 0 }
  [data-mode=split] #right { inset: calc(50% + 1px) 0 0 }
  #transport { gap: 5px; padding: 0 8px }
  #transport output { font-size: 12px }
  #align { padding: 0 5px }
  #align .ico { display: none }
  #reset-starts { width: 24px }
  .groups button { font-size: 13px; gap: 4px }
  .groups { gap: 5px; justify-content: space-between }
  .slot-bar { gap: 4px }
  [data-slot] { gap: 6px; padding: 4px 6px }
  #detail-body { padding: 18px }
  .dialog-head { padding: 12px 12px 12px 18px }
}
@media (max-width: 380px) {
  #help { display: none }
  .modes button { padding: 0 6px; font-size: 12px }
  .groups button span { display: none }
  .modes { gap: 0 }
  .tools button { width: 28px }
  .toolbar { padding-inline: 6px }
  #transport { padding-inline: 2px; gap: 3px }
  #transport #play { width: 26px }
  #speed { padding: 2px }
}
`

function viewer() {
  'use strict'
  const $ = selector => document.querySelector(selector)
  const all = selector => Array.from(document.querySelectorAll(selector))
  const make = (tag, text, cls) => {
    const node = document.createElement(tag)
    if (text !== undefined) node.textContent = text
    if (cls) node.className = cls
    return node
  }
  const data = JSON.parse($('#archive').textContent)
  const { games, studies } = data
  const icons = {
    bell: '<path d="M5 10a7 7 0 1 1 14 0c0 4 2 5 2 7H3c0-2 2-3 2-7ZM9 20q3 3 6 0M12 3V1"/>',
    leaf: '<path d="M12 21v-7C7 14 3 11 3 6q9-1 9 8c0-7 3-11 10-11q0 10-10 11M6 21q6-4 12 0"/>',
    car: '<path d="m4 9 2-5h12l2 5M4 9h16l2 3v6H2v-6l2-3Zm-1 9v2h3v-2m12 0v2h3v-2M5 13h3m8 0h3m-9 2h4"/>',
    keyboard: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M6 9h.1M10 9h.1M14 9h.1M18 9h.1M6 12h.1M10 12h.1M14 12h.1M18 12h.1M8 15h8"/>',
    plus: '<path d="M5 12h14M12 5v14"/>',
    single: '<rect x="2.5" y="4.5" width="19" height="15" rx="2"/>',
    split: '<rect x="2" y="4.5" width="8" height="15" rx="1.5"/><rect x="14" y="4.5" width="8" height="15" rx="1.5"/>',
    wipe: '<path d="M9 5H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h5m6 0h5a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-5M12 2v20"/>',
    mono: '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 0 0 18Z" fill="currentColor" stroke="none"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    expand: '<path d="M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6"/>',
    shrink: '<path d="M9 3v6H3m18 0h-6V3M3 15h6v6m6 0v-6h6"/>',
    swap: '<path d="M3 8h18l-4-4m4 12H3l4 4"/>',
    handle: '<path d="m8 8-4 4 4 4m8-8 4 4-4 4"/>',
    play: '<path d="M6 3 21 12 6 21Z" fill="currentColor" stroke="none"/>',
    pause: '<path d="M6 4h4v16H6zm8 0h4v16h-4z" fill="currentColor" stroke="none"/>',
    link: '<path d="m10 13 4-4m-3-2 2-2a4.3 4.3 0 1 1 6 6l-3 3a4.3 4.3 0 0 1-6 0m4-4a4.3 4.3 0 0 0-6 0l-3 3a4.3 4.3 0 0 0 6 6l2-2"/>',
    restart: '<path d="M4 10a8 8 0 1 1 2 8M4 4v6h6"/>',
    mute: '<path d="M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6"/>',
    prev: '<path d="m15 6-6 6 6 6"/>', next: '<path d="m9 6 6 6-6 6"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.2v.2"/>',
    still: '<rect x="2" y="4" width="20" height="16" rx="2"/><circle cx="8" cy="9" r="1.5"/><path d="m3 18 5-5 3 3 5-6 6 7"/>',
    film: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m10 9 5 3-5 3Z" fill="currentColor"/>',
    search: '<circle cx="10.5" cy="10.5" r="6.8"/><path d="m16 16 5 5"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 4 3q-1 .4-1 2M12 17v.1"/>',
  }
  function icon(name) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    svg.setAttribute('viewBox', '0 0 24 24')
    svg.setAttribute('class', 'ico')
    svg.setAttribute('aria-hidden', 'true')
    svg.innerHTML = icons[name] // Only fixed vector paths above, never filenames or metadata.
    return svg
  }
  for (const item of all('[data-icon]')) item.prepend(icon(item.dataset.icon))

  const frames = [$('#left'), $('#right')]
  const canvas = $('#canvas')
  const seam = $('#seam')
  const grid = $('#grid')
  const shelf = $('#shelf')
  const dialog = $('#details')
  const slots = all('[data-slot]')
  const stateByGame = new Map()
  let game, slug, state
  let results = []
  let expanded = false
  let toastTimer
  let blobCount = 0

  const current = () => state.slots[state.side]
  const paired = () => state.mode !== 'single'
  const displayed = () => paired() ? state.slots : [current()]
  const captures = () => [...state.temporary, ...game.captures]
  const list = group => group === 'refs' ? game.refs : group === 'captures' ? captures() : studies.refs
  const groupName = group => ({ refs: 'Reference', captures: 'Capture', studies: 'Afterlight' })[group]
  const origin = item => item.credit || (item.group === 'studies' ? studies : item.group === 'refs' ? game : null)
  const pressed = (button, value) => button.setAttribute('aria-pressed', String(value))
  const pad = n => String(n).padStart(2, '0')
  const clamp = (v,min,max) => Math.min(max, Math.max(min, v))
  function stamp(seconds, precision = 0) {
    const t = Math.max(0, Math.round(seconds * 10 ** precision) / 10 ** precision)
    return Math.floor(t / 60) + ':' + (t % 60).toFixed(precision).padStart(precision ? 3 + precision : 2, '0')
  }
  const interval = item => stamp(item.start) + '–' + stamp(item.start + item.duration)
  const mediaType = item => item.video ? 'Clip' : 'Still'
  function kind(item) {
    if (item.topic) return 'Study · ' + item.topic
    if (item.group === 'refs') return item.video ? 'Clip · ' + interval(item) : 'Still ' + item.id.slice(1)
    if (item.group === 'studies') return 'Afterlight'
    return item.temporary ? 'Temporary ' + mediaType(item).toLowerCase() : 'Capture · ' + mediaType(item)
  }
  function notify(message) {
    const toast = $('#toast')
    toast.textContent = message
    toast.hidden = false
    clearTimeout(toastTimer)
    toastTimer = setTimeout(() => { toast.hidden = true }, 3600)
  }
  function button(label, action, glyph) {
    const b = make('button', label)
    if (glyph) b.prepend(icon(glyph))
    b.onclick = action
    return b
  }
  function link(text, href) {
    const a = make('a', text + ' ↗')
    a.href = href
    a.target = '_blank'
    a.rel = 'noopener noreferrer'
    return a
  }
  function chooseGame(key) {
    if (!Object.hasOwn(games, key)) key = 'chimefall'
    if (slug === key) return
    if (state) state.scroll = shelf.scrollTop
    slug = key
    game = games[slug]
    if (!stateByGame.has(slug)) stateByGame.set(slug, {
      slots: [game.refs[0], null], side: 0, mode: 'single', group: 'refs',
      filter: 'all', query: '', temporary: [], wipe: 50, scroll: 0,
    })
    state = stateByGame.get(slug)
    document.documentElement.style.setProperty('--accent', game.accent)
    document.title = game.name + ' · Three Nights · Reference library'
    for (const b of all('[data-game]')) pressed(b, b.dataset.game === slug)
    $('#drop strong').textContent = 'Compare with ' + game.name
    $('#zoom').value = 'fit'
    $('#mono').setAttribute('aria-pressed', 'false')
    canvas.classList.remove('mono')
    resetPan()
    drawGallery()
    shelf.scrollTop = state.scroll
    render()
  }
  for (const [key,g] of Object.entries(games)) {
    const b = button(g.name, () => {
      if (slug !== key) location.hash = key
    }, g.icon)
    b.dataset.game = key
    $('#games').append(b)
  }
  window.addEventListener('hashchange', () => chooseGame(location.hash.slice(1)))

  // Editing the active side leaves the other side pinned. The gallery can be
  // browsed independently, so changing a filter alone never loses a comparison.
  function browse(group, filter = 'all', query = '') {
    state.group = group
    state.filter = filter
    state.query = query
    drawGallery()
    shelf.scrollTop = 0
  }
  function followSelection() {
    if (!results.includes(current())) browse(current().group)
    updateSelection(true)
  }
  function setSide(side) {
    if (!paired()) return
    if (aligning) pause()
    state.side = side
    followSelection()
    updateCaption()
    if (aligning) { syncDuration(); showTime(players[state.side].currentTime) }
  }
  function setMode(mode) {
    if (mode === state.mode) return
    if (!paired() && mode !== 'single') {
      const first = current()
      const partner = studies.refs.find(item => item.id === first.pair)
      if (partner) {
        const reverse = /^(bounce-on|floor-after|reflection)$/.test(first.id)
        state.slots = reverse ? [partner, first] : [first, partner]
      } else if (!state.slots[1 - state.side]) {
        if (first.group === 'captures') state.slots = [game.refs[0], first]
        else {
          const fallback = game.refs.find(item => item.id === game.pair && item !== first) || game.refs[0]
          const candidates = captures()
          state.slots = [first, candidates.find(item => !!item.video === !!first.video) || candidates[0] || fallback]
        }
      }
      state.side = 1
    }
    state.mode = mode
    followSelection()
    render()
  }
  function swap() {
    if (!paired()) return
    state.slots.reverse()
    state.side = 1 - state.side
    render()
  }
  function select(item, otherSide = false, scroll = false) {
    if (!item) return
    if (otherSide && !paired() && item !== current()) {
      state.slots = [current(), item]
      state.mode = 'split'
      state.side = 1
    } else {
      if (otherSide && paired()) state.side = 1 - state.side
      if (paired() && state.slots[1 - state.side] === item) {
        setSide(1 - state.side)
        return
      }
      if (!paired() && state.slots[1 - state.side] === item) state.slots[1 - state.side] = null
      state.slots[state.side] = item
    }
    if (state.group !== item.group) browse(item.group)
    render()
    if (scroll) {
      if (document.activeElement?.classList.contains('tile')) grid.querySelector('.chosen')?.focus({preventScroll:true})
      revealCurrent()
    }
    if (!scroll && matchMedia('(max-width: 900px)').matches && !expanded) {
      $('.viewer').scrollIntoView({block:'start'})
    }
  }
  function step(direction) {
    if (!results.length) return
    const index = results.indexOf(current())
    const first = index === -1 ? (direction > 0 ? 0 : results.length - 1) : (index + direction + results.length) % results.length
    for (let offset = 0; offset < results.length; offset++) {
      const item = results[(first + offset * direction + results.length) % results.length]
      if (item !== current() && (!paired() || item !== state.slots[1 - state.side])) {
        select(item, false, true)
        return
      }
    }
  }
  function render() {
    $('.viewer').dataset.mode = state.mode
    for (const b of all('button[data-mode]')) pressed(b, b.dataset.mode === state.mode)
    $('.slot-bar').hidden = !paired()
    frames[1].hidden = !paired()
    seam.hidden = state.mode !== 'wipe'
    setWipe(state.wipe)
    updateSelection()
    mountMedia()
    updateCaption()
    if (expanded) notify((paired() ? 'AB'[state.side] + ' · ' : '') + current().label)
  }
  function updateCaption() {
    const item = current()
    const source = origin(item)
    const credit = $('#credit')
    $('#kind').textContent = kind(item)
    credit.textContent = source?.title || game.name
    if (source) {
      credit.href = source.source
      credit.title = 'Open source page · ' + source.title
    } else {
      credit.removeAttribute('href')
      credit.title = item.file
    }
    $('#subject').textContent = item.label
    $('#subject').title = item.label
    $('#seen').textContent = item.seen || item.file
    $('#seen').title = item.seen ? '' : item.file
    const ref = paired() && !source ? state.slots[1-state.side] : item
    $('#target').textContent = ref.group === 'studies' ? 'Light study' : game.name
    $('#question').textContent = ref.ask || game.cue
    $('#announcement').textContent = (paired() ? 'Side ' + 'AB'[state.side] + '. ' : '') + item.label + '. ' + kind(item)
    dimensions()
  }
  function dimensions() {
    const media = frames[paired() ? state.side : 0].firstElementChild
    const [w,h] = intrinsic(media)
    $('#dimensions').textContent = w && h ? w + ' × ' + h : ''
  }
  for (const b of all('button[data-mode]')) b.onclick = () => setMode(b.dataset.mode)
  for (const b of slots) b.onclick = () => setSide(Number(b.dataset.slot))
  $('#swap').onclick = swap
  $('#prev').onclick = () => step(-1)
  $('#next').onclick = () => step(1)

  // Reference clips use existing contact sheets. Captured videos only load a
  // poster frame when their tile approaches the viewport.
  const lazy = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue
      const video = entry.target
      lazy.unobserve(video)
      if (video.isConnected) video.src = video.dataset.source
    }
  }, {rootMargin:'160px'})
  function silentVideo() {
    const video = make('video')
    video.playsInline = true
    video.defaultMuted = video.muted = true
    video.disablePictureInPicture = true
    video.disableRemotePlayback = true
    video.preload = 'metadata'
    video.onvolumechange = () => { if (!video.muted) video.muted = true }
    return video
  }
  function release(video) {
    video.onloadedmetadata = video.ondurationchange = video.onerror = video.onended = null
    video.pause()
    video.removeAttribute('src')
    video.load()
  }
  function drawTile(item) {
    const tile = button('', e => select(item, e.shiftKey))
    tile.className = 'tile'
    tile.dataset.id = item.id
    const description = item.label + ' · ' + kind(item) + ' · ' + item.file
    tile.title = description + '\nShift + click to compare'
    tile.setAttribute('aria-label', description)
    const preview = make('span', undefined, 'preview')
    preview.setAttribute('aria-hidden','true')
    if (!item.video || item.thumb) {
      const img = make('img')
      img.draggable = false
      img.loading = 'lazy'
      img.decoding = 'async'
      img.alt = ''
      if (item.video) {
        const i = item.frame - 1
        // The 972×369 sheet has 3 px margins around six 320×180 frames.
        img.className = 'tile-crop'
        img.style.left = -(3 + (i % 3) * 323) / 320 * 100 + '%'
        img.style.top = -(3 + Math.floor(i / 3) * 183) / 180 * 100 + '%'
      }
      img.onerror = () => {
        if (!item.video && item.thumb && img.getAttribute('src') !== item.src) img.src = item.src
        else img.replaceWith(icon(item.video ? 'film' : 'still'))
      }
      img.src = item.thumb || item.src
      preview.append(img)
    } else {
      const video = silentVideo()
      video.dataset.source = item.src + '#t=0.06'
      video.onloadedmetadata = video.ondurationchange = () => {
        if (Number.isFinite(video.duration)) preview.querySelector('.movie').replaceChildren(icon('play'), stamp(video.duration))
      }
      video.onerror = () => video.replaceWith(icon('film'))
      preview.append(video)
      lazy.observe(video)
    }
    if (item.video) {
      const time = make('span', item.duration ? stamp(item.duration) : '', 'movie')
      time.prepend(icon('play'))
      preview.append(time)
    }
    const badge = make('span', '', 'badge')
    badge.hidden = true
    preview.append(badge)
    tile.append(preview, make('span', item.label, 'tile-label'))
    if (item.topic) tile.append(make('span',item.topic,'tile-folder'))
    if (item.group === 'captures' && item.file.includes('/')) {
      tile.append(make('span',item.file.slice(0,item.file.lastIndexOf('/')),'tile-folder'))
    }
    return tile
  }
  function drawGallery() {
    const items = list(state.group)
    const query = state.query.toLocaleLowerCase().trim()
    results = items.filter(item => {
      if (state.filter === 'clips' && !item.video || state.filter === 'stills' && item.video) return false
      const text = [item.label,item.file,item.seen,item.ask,origin(item)?.title,kind(item)].join(' ').toLocaleLowerCase()
      return !query || text.includes(query)
    })
    for (const b of all('button[data-group]')) {
      pressed(b, state.group === b.dataset.group)
      b.querySelector('span').textContent = list(b.dataset.group).length
    }
    for (const b of all('[data-kind]')) {
      pressed(b, state.filter === b.dataset.kind)
      b.disabled = b.dataset.kind === 'clips' && !items.some(i => i.video)
        || b.dataset.kind === 'stills' && !items.some(i => !i.video)
    }
    $('#search').value = state.query
    searchMode(Boolean(state.query) || $('#search') === document.activeElement)
    const note = $('#shelf-note')
    note.replaceChildren()
    note.hidden = false
    if (state.group === 'captures' && state.temporary.length) {
      note.append(state.temporary.length + ' temporary in this tab. ',button('Clear temporary files', clearTemporary))
    } else if (state.group === 'studies') {
      note.append('Shared lighting studies. ', button('Wipe bounce light', () => studyPair('bounce-off')), ' · ',
        button('Wipe floor repair', () => studyPair('floor-before')))
    } else note.hidden = true
    lazy.disconnect()
    for (const v of grid.querySelectorAll('video')) release(v)
    grid.replaceChildren(...results.map(drawTile))
    const empty = $('#empty')
    empty.hidden = results.length > 0
    empty.replaceChildren()
    if (!items.length && state.group === 'captures') {
      empty.append(make('h2','Compare a ' + game.name + ' capture'), make('p','Drop a still or clip anywhere, or choose one from your computer. It stays in this tab.'),
        button('Choose files', () => $('#files').click(), 'plus'),
        make('p','For repeat reviews, save files here and run the generator again.'),
        make('code','three-nights.local/captures/' + slug + '/'), button('Show setup', showHelp))
    } else if (!results.length) {
      empty.append(make('h2','No matching frames'),make('p','Try another title, filename or detail from the study.'),
        button('Show all', () => browse(state.group)))
    }
    updateSelection()
  }
  function studyPair(name) {
    const a = studies.refs.find(item => item.id === name)
    const b = studies.refs.find(item => item.id === a.pair)
    state.slots = [a,b]
    state.mode = 'wipe'
    state.side = 1
    state.wipe = 50
    $('#zoom').value = 'fit'
    resetPan()
    browse('studies')
    render()
    if (matchMedia('(max-width:900px)').matches) $('.viewer').scrollIntoView()
  }
  function updateSelection(reveal = false) {
    const index = results.indexOf(current())
    const length = results.length
    const available = results.some(item => item !== current() && (!paired() || item !== state.slots[1 - state.side]))
    $('#prev').disabled = $('#next').disabled = !available
    $('#position').textContent = (index < 0 ? '–' : pad(index + 1)) + ' / ' + pad(length)
    const total = list(state.group).length
    $('#count').textContent = length + (total !== length ? ' of ' + total : '') + (total === 1 ? ' item' : ' items')
    if (state.group !== 'studies' && !(state.group === 'captures' && state.temporary.length)) {
      const note = $('#shelf-note')
      const cars = slug === 'lowbeam' && state.group === 'refs' && data.vehicles && !paired() && !state.query
      note.hidden = !cars && (!paired() || !total)
      if (cars) note.replaceChildren(carLibrary(), ' · bodywork, cabins and paint')
      else note.textContent = 'Choose a frame for ' + 'AB'[state.side] + '. Shift + click changes ' + 'BA'[state.side] + '.'
    }
    if (paired()) {
      slots.forEach((b,i) => {
        const item = state.slots[i]
        const folder = item.group === 'captures' ? item.file.split('/').at(-2) : null
        b.querySelector('span').textContent = folder ? folder + ' / ' + item.label : item.label
        b.querySelector('small').textContent = item.group === 'captures' ? 'Capture' : kind(item)
        b.title = 'Choose ' + 'AB'[i] + ' · ' + groupName(item.group) + ' · ' + item.file
        pressed(b, state.side === i)
      })
    }
    for (let i = 0; i < length; i++) {
      const b = grid.children[i]
      const item = results[i]
      const position = state.slots.indexOf(item)
      const badge = b.querySelector('.badge')
      badge.hidden = !paired() || position === -1
      if (!badge.hidden) badge.textContent = 'AB'[position]
      b.classList.toggle('chosen',current() === item)
      pressed(b,current() === item)
    }
    if (reveal) revealCurrent()
  }
  function revealCurrent() {
    const tile = grid.querySelector('.chosen')
    if (!tile || expanded || matchMedia('(max-width:900px)').matches) return
    const box = tile.getBoundingClientRect()
    const view = shelf.getBoundingClientRect()
    if (box.top < view.top + 4) shelf.scrollTop += box.top - view.top - 7
    else if (box.bottom > view.bottom - 6) shelf.scrollTop += box.bottom - view.bottom + 10
  }
  function searchMode(enabled) {
    $('#search-row').hidden = !enabled
    $('.kinds').hidden = $('#find').hidden = enabled
  }
  function openSearch() {
    if (expanded) expand(false)
    state.filter = 'all'
    drawGallery()
    searchMode(true)
    $('#search').focus()
    $('#search').select()
  }
  function closeSearch() {
    $('#search').blur()
    browse(state.group)
    $('#find').focus({preventScroll:true})
  }
  $('#search').oninput = e => {
    state.query = e.target.value
    drawGallery()
    shelf.scrollTop = 0
  }
  $('#search').onkeydown = e => {
    if (e.key === 'Enter' && results[0]) {
      select(results[0],e.shiftKey)
      $('#search').blur()
    }
  }
  $('#find').onclick = openSearch
  $('#cancel').onclick = closeSearch
  for (const b of all('[data-group]')) b.onclick = () => browse(b.dataset.group)
  for (const b of all('[data-kind]')) b.onclick = () => browse(state.group, b.dataset.kind)

  // Stills and clips share a centred frame. Fit preserves each aspect ratio.
  // At an explicit percentage, one image pixel always has the same CSS size on A and B.
  let panX = 0, panY = 0, drag
  const zoomed = () => $('#zoom').value === 'fill' || Number($('#zoom').value) >= 1
  const intrinsic = media => [media?.naturalWidth || media?.videoWidth, media?.naturalHeight || media?.videoHeight]
  function resetPan() { panX = panY = 0 }
  function sizeMedia() {
    const scale = $('#zoom').value
    canvas.classList.toggle('zoomed',zoomed())
    const sizes = []
    for (const frame of frames) {
      const media = frame.querySelector('img,video')
      if (!media || frame.hidden) continue
      const [w,h] = intrinsic(media)
      if (!w || !h) continue
      const {width:cw, height:ch} = frame.getBoundingClientRect()
      const ratio = scale === 'fill' ? Math.max(cw / w, ch / h)
        : scale === 'fit' || scale === 'small' ? Math.min(cw / w, ch / h, scale === 'small' ? 320 / w : Infinity)
        : Number(scale)
      const width = w * ratio, height = h * ratio
      sizes.push({ media, width, height, dx: (cw - width)/2, dy: (ch - height)/2 })
    }
    const limitX = Math.max(0,...sizes.map(s => -s.dx))
    const limitY = Math.max(0,...sizes.map(s => -s.dy))
    panX = clamp(panX, -limitX, limitX)
    panY = clamp(panY, -limitY, limitY)
    for (const {media,width,height,dx,dy} of sizes) {
      const x = dx + (dx < 0 ? clamp(panX,dx,-dx) : 0)
      const y = dy + (dy < 0 ? clamp(panY,dy,-dy) : 0)
      Object.assign(media.style, {
        width: width + 'px', height: height + 'px', left: x + 'px', top: y + 'px',
        imageRendering: Number(scale) >= 1 && slug !== 'lowbeam' && media.dataset.group !== 'studies' ? 'pixelated' : 'auto',
      })
    }
  }
  function zoom(value) {
    $('#zoom').value = value
    resetPan()
    sizeMedia()
  }
  function changeScale(delta) {
    const options = $('#zoom').options
    let next = clamp($('#zoom').selectedIndex + delta,0,options.length - 1)
    // Fill is a framing choice, separate from the small / fit / pixel-scale shortcut.
    if (options[next].value === 'fill') next += delta
    zoom(options[next].value)
  }
  $('#zoom').onchange = e => zoom(e.target.value)
  const observer = new ResizeObserver(sizeMedia)
  frames.forEach(f => observer.observe(f))
  function setWipe(percent) {
    state.wipe = clamp(percent,0,100)
    canvas.style.setProperty('--cut', state.wipe + '%')
    seam.setAttribute('aria-valuenow',Math.round(state.wipe))
    seam.setAttribute('aria-valuetext','A ' + Math.round(state.wipe) + '%, B ' + Math.round(100-state.wipe) + '%')
  }
  function movePointer(e) {
    if (!drag || e.pointerId !== drag.pointer) return
    if (drag.wipe) {
      const bounds = canvas.getBoundingClientRect()
      setWipe(100 * (e.clientX - bounds.left) / bounds.width)
    } else {
      panX = drag.x + e.clientX
      panY = drag.y + e.clientY
      sizeMedia()
    }
  }
  canvas.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0) return
    const wipe = state.mode === 'wipe' && (seam.contains(e.target) || !zoomed())
    if (!wipe && !zoomed()) {
      if (state.mode === 'split') setSide(frames[0].contains(e.target) ? 0 : 1)
      return
    }
    drag = { pointer:e.pointerId, x:panX-e.clientX, y:panY-e.clientY, wipe }
    canvas.setPointerCapture(e.pointerId)
    movePointer(e)
  }
  canvas.onpointermove = movePointer
  canvas.onlostpointercapture = () => { drag = null }
  canvas.ondblclick = () => {
    if (zoomed()) zoom('fit')
    else if (state.mode === 'wipe') setWipe(50)
    else expand(!expanded)
  }
  seam.onkeydown = e => {
    const delta = e.shiftKey ? 10 : 1
    const next = { ArrowLeft:state.wipe-delta, ArrowRight:state.wipe+delta,
      ArrowUp:state.wipe+delta, ArrowDown:state.wipe-delta, Home:0, End:100 }[e.key]
    if (next === undefined) return
    e.preventDefault()
    e.stopPropagation()
    setWipe(next)
  }
  $('#mono').onclick = () => pressed($('#mono'), canvas.classList.toggle('mono'))
  function expand(value) {
    expanded = value
    document.body.classList.toggle('expanded', expanded)
    $('#focus').replaceChildren(icon(expanded ? 'shrink' : 'expand'))
    $('#focus').setAttribute('aria-label', expanded ? 'Exit expanded view' : 'Expand viewer')
    $('#focus').title = expanded ? 'Exit expanded view (Esc)' : 'Expand viewer (F)'
    if (!expanded) requestAnimationFrame(revealCurrent)
    else window.scrollTo(0,0)
  }
  $('#focus').onclick = () => expand(!expanded)

  // One silent transport. In alignment mode, scrub each side independently.
  // Link at those positions and loop to the end of the shorter remaining shot.
  let players = []
  let playing = false
  let playFrame = 0
  let playRequest = 0
  let endTime = 0
  let aligning = false
  const starts = new Map()
  const controlled = () => aligning ? [players[state.side]] : players
  const startAt = video => aligning ? 0 : starts.get(video) || 0
  const clock = () => {
    const first = controlled()[0]
    return first ? Math.max(0,first.currentTime - startAt(first)) : 0
  }
  function showTime(time) {
    $('#elapsed').textContent = (aligning ? 'AB'[state.side] + ' ' : '') + stamp(time,1)
    $('#seek').value = time
  }
  function syncDuration() {
    const selected = controlled()
    const durations = selected.map(v => v.duration - startAt(v)).filter(t => Number.isFinite(t) && t > 0)
    endTime = durations.length === selected.length && selected.length ? Math.min(...durations) : 0
    $('#transport').hidden = !players.length
    $('#play').disabled = !players.length
    $('#seek').disabled = !endTime
    $('#seek').max = endTime || 1
    $('#duration').textContent = endTime ? stamp(endTime,1) : '–:––'
    $('#duration').title = selected.length === 2 ? 'Both clips loop to the shorter duration' : 'Local clip duration'
    const align = $('#align')
    align.hidden = players.length !== 2
    align.disabled = !players.every(v => Number.isFinite(v.duration) && v.duration > 0)
    pressed(align, aligning)
    align.replaceChildren(icon('link'), aligning ? 'Link here' : 'Align')
    align.title = aligning ? 'Link the two selected start frames (L)' : 'Choose start frames independently (L)'
    $('#reset-starts').hidden = aligning || !starts.size
    showTime(clock())
  }
  function seek(time) {
    const t = clamp(time,0,endTime)
    for (const v of controlled()) if (v.readyState >= 1) v.currentTime = startAt(v) + t
    showTime(t)
  }
  function toggleAlignment() {
    if (players.length !== 2 || $('#align').disabled) return
    pause()
    if (!aligning) {
      aligning = true
      syncDuration()
      notify('Select A or B and scrub each clip. Choose Link here to loop from those frames.')
      return
    }
    if (players.some(v => v.duration - v.currentTime < 0.1)) {
      notify('Leave at least 0.1 seconds after each start frame.')
      return
    }
    starts.clear()
    for (const v of players) if (v.currentTime > 0) starts.set(v,v.currentTime)
    aligning = false
    syncDuration()
    seek(0)
    notify('Linked from A ' + stamp(startAt(players[0]),2) + ' and B ' + stamp(startAt(players[1]),2))
  }
  function resetStarts() {
    pause()
    aligning = false
    starts.clear()
    syncDuration()
    seek(0)
  }
  function setPlaying(value) {
    playing = value
    $('#play').setAttribute('aria-label', value ? 'Pause' : 'Play')
    $('#play').replaceChildren(icon(value ? 'pause' : 'play'))
  }
  function pause() {
    playRequest++
    cancelAnimationFrame(playFrame)
    for (const v of players) v.pause()
    setPlaying(false)
  }
  function tick() {
    if (!playing || !players.length) return
    const t = clock()
    const second = controlled()[1]
    if (endTime && t >= endTime) return replay()
    if (second && !second.seeking && Math.abs(second.currentTime - startAt(second) - t) > 0.10) {
      second.currentTime = startAt(second) + t
    }
    showTime(t)
    playFrame = requestAnimationFrame(tick)
  }
  function replay() {
    if (!playing) return
    pause()
    seek(0)
    play()
  }
  async function play() {
    if (!players.length || playing) return
    if (endTime && endTime - clock() <= 0.01) seek(0)
    const request = ++playRequest
    setPlaying(true)
    try {
      await Promise.all(controlled().map(video => video.play()))
      if (request === playRequest) tick()
    } catch {
      if (request === playRequest) {
        pause()
        notify('Playback unavailable. Check the file and its video codec.')
      }
    }
  }
  function mountMedia() {
    const items = displayed()
    const mounted = frames.map(f => f.firstElementChild?.dataset.src)
    if (items[0].src === mounted[0] && items[1]?.src === mounted[1]) {
      if (aligning) syncDuration()
      sizeMedia()
      return
    }
    if (paired() && items[0].src === mounted[1] && items[1].src === mounted[0]) {
      const resume = playing
      pause()
      const [left, right] = frames.map(frame => frame.firstElementChild)
      frames[0].replaceChildren(right)
      frames[1].append(left)
      players.reverse()
      syncDuration()
      sizeMedia()
      if (resume) play()
      return
    }
    pause()
    aligning = false
    starts.clear()
    for (const v of players) release(v)
    players = []
    for (const frame of frames) frame.replaceChildren()
    items.forEach((item,i) => {
      const media = item.video ? silentVideo() : make('img')
      media.dataset.src = item.src
      media.dataset.group = item.group
      media.draggable = false
      if (item.video) {
        players.push(media)
        media.setAttribute('aria-label',item.label)
        media.playbackRate = Number($('#speed').value)
        media.preload = 'auto'
        media.onloadedmetadata = () => {
          if (media.isConnected) { syncDuration(); sizeMedia(); dimensions() }
        }
        media.ondurationchange = () => { if (media.isConnected) syncDuration() }
        media.onended = replay
      } else {
        media.alt = item.label
        media.onload = () => {
          if (media.isConnected) { sizeMedia(); dimensions() }
        }
      }
      media.onerror = () => {
        if (!media.isConnected) return
        if (item.video) {
          pause()
          aligning = false
          starts.clear()
          players = players.filter(v => v !== media)
          syncDuration()
        }
        media.replaceWith(make('p',item.video
          ? 'This clip could not be decoded. Check the file or try a browser with support for its codec.'
          : 'This image could not be opened. Check the local file and regenerate the library.', 'error'))
        dimensions()
      }
      frames[i].append(media)
      media.src = item.src
    })
    syncDuration()
    showTime(0)
    sizeMedia()
  }
  $('#play').onclick = () => playing ? pause() : play()
  $('#align').onclick = toggleAlignment
  $('#reset-starts').onclick = resetStarts
  $('#seek').oninput = e => { pause(); seek(Number(e.target.value)) }
  $('#speed').onchange = e => { for (const v of players) v.playbackRate = Number(e.target.value) }
  document.addEventListener('visibilitychange', () => { if (document.hidden && playing) pause() })

  // Dropped files live only as blob URLs. The generator never sees them.
  function addFiles(files) {
    const additions = []
    for (const file of files) {
      if (!/\.(jpe?g|png|webp|mp4|webm)$/i.test(file.name) || !file.size) continue
      const label = file.name.replace(/\.[^.]+$/,'').replace(/[-_]+/g,' ').trim() || file.name
      additions.push({
        id: 'temp-' + ++blobCount, temporary:true, file:file.name, label, group:'captures',
        src:URL.createObjectURL(file), video:/\.(mp4|webm)$/i.test(file.name),
      })
    }
    if (!additions.length) return notify('Choose a JPG, PNG, WebP, MP4 or WebM file.')
    state.temporary.unshift(...additions)
    const pinned = paired() ? state.slots[0] : current()
    state.slots = [pinned,additions[0]]
    state.side = 1
    if (!paired()) state.mode = 'split'
    if (expanded) expand(false)
    browse('captures')
    render()
    if (matchMedia('(max-width:900px)').matches) $('.viewer').scrollIntoView()
    const skipped = files.length - additions.length
    notify(additions.length + ' added to ' + game.name + ' in this tab' + (skipped ? ' · ' + skipped + ' skipped' : ''))
  }
  function clearTemporary() {
    const removed = state.temporary
    state.temporary = []
    if (state.slots.some(item => item?.temporary)) {
      const keep = state.slots.find(item => item && !item.temporary)
      state.slots = [keep || game.refs[0],null]
      state.side = 0
      state.mode = 'single'
    }
    browse(current().group)
    render()
    for (const item of removed) URL.revokeObjectURL(item.src)
    notify('Temporary files cleared for ' + game.name + '.')
  }
  $('#add').onclick = () => $('#files').click()
  $('#files').onchange = e => {
    if (e.target.files.length) addFiles([...e.target.files])
    e.target.value = ''
  }
  function fileDrag(e) { return e.dataTransfer?.types?.includes('Files') }
  window.addEventListener('dragover', e => {
    e.preventDefault()
    if (fileDrag(e)) {
      e.dataTransfer.dropEffect = 'copy'
      $('#drop').hidden = false
    }
  })
  window.addEventListener('dragleave', e => {
    if (!e.relatedTarget) $('#drop').hidden = true
  })
  window.addEventListener('drop', e => {
    e.preventDefault()
    $('#drop').hidden = true
    if (!fileDrag(e)) return
    if (dialog.open) dialog.close()
    addFiles([...e.dataTransfer.files])
  })
  window.addEventListener('blur', () => { $('#drop').hidden = true })
  window.addEventListener('pagehide', e => {
    pause()
    if (!e.persisted) {
      for (const s of stateByGame.values()) {
        for (const item of s.temporary) URL.revokeObjectURL(item.src)
      }
    }
  })

  function carLibrary() {
    const a = make('a','Open vehicle studies')
    a.setAttribute('href',data.vehicles)
    a.target = '_blank'
    a.rel = 'noopener'
    return a
  }
  function showDialog(title, ...children) {
    pause()
    $('#dialog-heading').textContent = title
    $('#detail-body').replaceChildren(...children)
    dialog.showModal()
    dialog.scrollTop = 0
  }
  function showInfo() {
    const parts = []
    displayed().forEach((item,i) => {
      const section = make('dl')
      const row = (key,value) => {
        const dd = make('dd')
        dd.append(value)
        section.append(make('dt',key),dd)
      }
      const source = origin(item)
      if (source) row('Source', link(source.title, source.source))
      if (item.movie) {
        row('Trailer',item.movie)
        row('Excerpt',interval(item) + ' · ' + item.duration + ' seconds · silent')
      }
      if (source) row('Original',link(item.video ? 'Trailer manifest' : 'Source image', item.source))
      row('File',item.temporary ? item.file + ' · this tab only' : decodeURIComponent(item.src))
      const [width,height] = intrinsic(frames[i].firstElementChild)
      if (width && height) row('Dimensions',width + ' × ' + height)
      const video = frames[i].querySelector('video')
      if (video && Number.isFinite(video.duration)) {
        row('Playback',stamp(video.currentTime,2) + ' of ' + stamp(video.duration,2))
        if (starts.size && !aligning) row('Loop start',stamp(startAt(video),2) + ' into this clip')
      }
      if (item.seen) row('In frame',item.seen)
      row('Check',item.ask || game.cue)
      parts.push(make('h3',(paired() ? 'AB'[i] + ' · ' : '') + item.label),section)
    })
    if (slug === 'lowbeam' && data.vehicles) parts.push(carLibrary())
    parts.push(make('p','Source links open online. All media in this viewer is local.','fine'))
    showDialog('Source and file details',...parts)
  }
  function showHelp() {
    const dl = make('dl')
    for (const [keys, action] of [
      [['←','→'],'Previous or next item in the filtered gallery'],
      [['1','2','3'],'Single, side by side or wipe'],
      [['A','B','X'],'Select A, select B or swap sides'],
      [['Space'],'Play or pause the visible clips'],
      [['L'],'Adjust or link the two clip start frames'],
      [[',','.'],'Step a paused clip by 1/30 second'],
      [['−','+','0'],'Decrease scale, increase scale or fit'],
      [['G','F'],'Toggle greyscale or expand the viewer'],
      [['/','I','?'],'Search, inspect sources or open this guide'],
      [['Esc'],'Close the guide, exit search or leave expanded view'],
    ]) {
      const dt = make('dt')
      dt.append(...keys.map(k => make('kbd',k)))
      dl.append(dt,make('dd',action))
    }
    const folder = 'three-nights.local/captures/' + slug + '/'
    showDialog('Compare frames',
      make('h3','Choose a pair'),
      make('p','Select a frame, then Shift + click another thumbnail. In a comparison, click A or B above the viewer to choose which side the next thumbnail replaces.'),
      make('p','Drag the wipe divider or focus it and use the arrow keys. Fit shows the whole frame. Fill crops to the viewer. At 100%, each source pixel occupies one CSS pixel. Drag a zoomed frame to pan both sides.'),
      make('p','Clips start paused and stay muted. To match two moments, choose Align, select A and B in turn and scrub to each start. Link here loops from those frames until the shorter clip ends.'),
      make('h3','Bring in a ' + game.name + ' capture'),
      make('p','Drop files anywhere or use Add captures. Temporary files stay private to this tab and disappear on reload. JPG, JPEG, PNG, WebP, MP4 and WebM are supported where the browser can decode them.'),
      make('p','To keep files in the gallery, save them in the game’s capture folder. Subfolders work too. For example,'),
      make('code',folder + game.example + '\n' + folder + 'build-02/' + game.exampleClip),
      make('p','From the project root, run the following command and reopen this file.'),
      make('code','node tools/three-nights/library/build.mjs'),
      make('h3','Keyboard shortcuts'),dl,
      make('h3','Private visual study'),
      make('p','The reference files stay outside the games. Use the information button to see the original source, filename and trailer timing. Only source links open online.'))
  }
  $('#info').onclick = showInfo
  $('#guide').onclick = $('#help').onclick = showHelp
  $('#close-dialog').onclick = () => dialog.close()
  dialog.onclick = e => {
    if (e.target !== dialog) return
    const rect = dialog.getBoundingClientRect()
    if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) dialog.close()
  }
  document.addEventListener('keydown',e => {
    if (dialog.open || e.altKey || e.metaKey || e.ctrlKey || e.defaultPrevented) return
    const key = e.key.toLowerCase()
    if (key === 'escape') {
      if (expanded) expand(false)
      else if (!$('#search-row').hidden) closeSearch()
      else return
      e.preventDefault()
      return
    }
    if (e.target.matches('input:not([type=range]),select,textarea,[contenteditable]')) return
    if (e.target.matches('input[type=range]') && key.startsWith('arrow')) return
    if (key === ' ' && e.target.closest('button,a') && !e.target.closest('.tile')) return
    const actions = {
      arrowleft: () => step(-1), arrowright: () => step(1),
      '1': () => setMode('single'), '2': () => setMode('split'), '3': () => setMode('wipe'),
      a: () => setSide(0), b: () => setSide(1), x: swap, f: () => expand(!expanded),
      l: toggleAlignment,
      g: () => $('#mono').click(), i: showInfo, '?': showHelp, '/': openSearch,
      '+': () => changeScale(1), '=': () => changeScale(1), '-': () => changeScale(-1), '0': () => zoom('fit'),
    }
    if (players.length) {
      actions[' '] = () => $('#play').click()
      actions[','] = () => { pause(); seek(clock() - 1/30) }
      actions['.'] = () => { pause(); seek(clock() + 1/30) }
    }
    if (Object.hasOwn(actions,key)) {
      e.preventDefault()
      if (!e.repeat || ['arrowleft','arrowright',',','.'].includes(key)) actions[key]()
    }
  })
  chooseGame(location.hash.slice(1))
}

if (process.argv[1] && resolve(process.argv[1]) === here) build()
