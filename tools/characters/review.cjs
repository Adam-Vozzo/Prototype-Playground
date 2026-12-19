const compareSheets = require('./sheets.cjs');
const crops = require('./details.cjs');
const fs = require('fs');
const path = require('path');

// Crops are in source pixels, measured from the wrist to the longest fingertip.
// Each pin has one shaded and one wire view. Neither rotates with the models.
const hands = [
  { name: 'Lumi', file: 'origA.jpg', size: [1074, 1074], wire: [1001, 769, 61], shaded: [996, 267, 61] },
  { name: 'Vesper', file: 'origB.jpg', size: [900, 673], wire: [601, 311, 58], shaded: [802, 311, 90] },
];
const arcade = ['Saffron', 'Nacre', 'Kagari', 'Static'];
const newcomers = [
  { name: 'Noa', size: [736, 736], render: 'Noa-model.png' },
  { name: 'Yuki', size: [1200, 844], render: 'Yuki-sheet.png' },
  { name: 'Rin', size: [736, 1286], render: 'Rin-model.png' },
  { name: 'Lyra', size: [1080, 1346], render: 'Lyra-model.png' },
  ...arcade.map(name => ({ name, size: [1024, 1536], render: name + '-model.png' })),
];

function viewBox([center, top, height]) {
  const width = (height * 380) / 390;
  return [center - width / 2, top, width, height].join(' ');
}

function data(dir, file, type = 'png') {
  return 'data:image/' + type + ';base64,' + fs.readFileSync(path.join(dir, file)).toString('base64');
}

function controls(label, key, options) {
  return `<div role="group" aria-label="${label}">
    ${options.map(([value, title], i) => `<button data-${key}="${value}" aria-pressed="${i === 0}">${title}</button>`).join('')}
  </div>`;
}

// Keep all reference art and inspection renders in the local review file only.
module.exports = function review(folder, dest) {
  const cast = [...hands, ...newcomers];
  const rotation = fs.existsSync(path.join(dest, 'Lumi-rotation.html'))
    ? '<a class="rotation" href="./Lumi-rotation.html">Lumi rotation</a>'
    : '';
  const modes = controls('Display', 'mode', [
    ['wire', 'Wireframe'],
    ['shaded', 'Shaded'],
    ['clay', 'Clay'],
  ]);
  const angles = controls(
    'Camera angle',
    'view',
    ['¾ view', 'Front', 'Side', 'Back', 'Palm', 'Below'].map((label, i) => [i, label]),
  );
  const rows = hands
    .map(({ name, file, size, wire, shaded }, i) => {
      const tile = (label, dir, surface, cage) => `
      <figure>
        <figcaption>${label}</figcaption>
        <div class="tile">
          <img class="wire" src="${data(dir, cage)}" alt="${name} ${label} wireframe">
          <img class="surface" src="${data(dir, surface)}" alt="${name} ${label} model">
        </div>
      </figure>`;
      return `<section aria-label="${name}">
      <figure>
        <figcaption><strong>${name}</strong> Reference</figcaption>
        <div class="tile">
          <svg viewBox="${viewBox(wire)}" data-wire="${viewBox(wire)}" data-shaded="${viewBox(shaded)}"
            role="img" aria-label="${name} hand reference">
            <image width="${size[0]}" height="${size[1]}" href="${data(folder, file, 'jpeg')}"/>
          </svg>
        </div>
      </figure>
      ${tile('Before', folder, 'before' + i + '.png', 'beforeWire' + i + '.png')}
      ${tile('Rebuilt', dest, 'qa' + i + '3.png', 'qa' + i + '4.png')}
    </section>`;
    })
    .join('');
  const characters = controls(
    'Character',
    'character',
    cast.map(({ name }, i) => [i, name]),
  );
  const details = controls('Compare', 'detail', [
    ['full', 'Full sheet'],
    ['changes', 'Changes'],
    ['seams', 'Seams'],
    ['hairOrbit', 'Crown'],
    ['pair', 'T-pose hands'],
    ['handStudy', 'Hand study'],
    ['angles', 'Angles'],
    ['portrait', 'Portrait'],
    ['face', 'Face'],
    ['outfit', 'Outfit'],
    ['figure', 'Figure'],
    ['figureFace', 'Figure face'],
    ['mesh', 'Mesh'],
    ['hands', 'Hands'],
    ['hairline', 'Fringe'],
    ['leftShoulder', 'L shoulder'],
    ['rightShoulder', 'R shoulder'],
    ['leftHand', 'L hand'],
    ['rightHand', 'R hand'],
    ['footwear', 'Footwear'],
    ['wings', 'Wings'],
    ['knees', 'Knees'],
    ['fan', 'L fan'], ['raisedFan', 'R fan'], ['skate', 'R skate'],
    ['bass', 'Bass'], ['bag', 'Bag'], ['crown', 'Bell'], ['jelly', 'Jellyfish'],
  ]);
  const references = newcomers.map(({ name }) =>
    `<image href="${data(folder, name + '/reference.png')}"/>`).join('');
  // Optional two-column review stills. Omit obsolete comparisons after a rebuild.
  function still(name, i, kind, proof) {
    if (!fs.existsSync(proof) || fs.statSync(proof).mtimeMs < fs.statSync('src/prototypes/characters/' + name + '.glb').mtimeMs) return '';
    const png = fs.readFileSync(proof);
    return `<image data-revision="${i}" data-kind="${kind}" width="${png.readUInt32BE(16)}" height="${png.readUInt32BE(20)}" href="data:image/png;base64,${png.toString('base64')}"/>`;
  }
  const revisions = cast.map(({name}, i) =>
    still(name, i, 'changes', path.join(dest, 'review', name, name + '-comparison.png')) +
    still(name, i, 'seams', path.join(folder, name, name + '-seams.png')) +
    still(name, i, 'hairOrbit', path.join(folder, name, name + '-crown-orbit.png')) +
    still(name, i, 'handStudy', path.join(folder, name, 'inspection-reference.png')) +
    still(name, i, 'pair', path.join(folder, name, 'inspection-pair.png'))
  ).join('');
  const turnarounds = arcade.map(name => {
    const index = cast.findIndex(entry => entry.name === name);
    return `<image data-views="${index}" href="${data(folder, name + '/views.png')}"/>
      <image data-poses="${index}" width="1536" height="1024" href="${data(dest, name + '-angles.png')}"/>`;
  }).join('');
  const renders = cast
    .map(
      ({ size, render }, i) =>
        `<image width="${size[0]}" height="${size[1]}" href="${data(dest, render || 'sheet' + i + '.png')}"/>`,
    )
    .join('');
  return `<style>
  #hands{
    --pad:clamp(10px,1.7vw,20px);--gap:clamp(6px,1vw,14px);--rose:#ffbbd3;--paper:#191d26;
    --height:max(200px,calc(96dvh - 169px - var(--pad)));--row:calc(2 * var(--height) * var(--ratio,1) + var(--gap));
    width:min(96vw,1760px,max(920px,calc(var(--row) + 2 * var(--pad) + 2px)));
    max-width:100%;max-height:96dvh;padding:0 var(--pad) var(--pad);
    background:var(--paper);color:#f4f5fa;border:1px solid #383e49;border-radius:14px;
    overscroll-behavior:contain;color-scheme:dark
  }
  #hands.study{width:min(96vw,1160px,max(778px,calc(136dvh - 276px)))}
  #hands::backdrop{background:#090b10d9}
  #hands header,#hands .tools,#hands footer{
    display:flex;align-items:center;justify-content:space-between;gap:8px
  }
  #hands header{
    position:sticky;top:0;z-index:1;background:var(--paper);padding:14px 0;border-bottom:1px solid #383e49
  }
  #hands h2,#hands figure{margin:0}
  #hands h2{font-size:18px;letter-spacing:-.03em}
  #hands [role=group]{display:flex;gap:2px;background:#0f121a;border:1px solid #333945;border-radius:9px;padding:3px}
  #hands button{border:0;border-radius:6px;padding:0 9px;min-height:40px;font:600 13px system-ui;background:none;color:#c5c9d4;cursor:pointer}
  #hands button:hover:enabled{background:#2a303d;color:#fff}
  #hands button:disabled{opacity:.4;cursor:default}
  #hands button[aria-pressed=true]{background:var(--rose);color:#171b25}
  #hands :focus-visible{outline:2px solid #fff;outline-offset:2px}
  #hands #closeHands{border:1px solid #464d5d}
  #hands .paired,#hands .hand-rows section{display:grid;gap:var(--gap);grid-template-columns:repeat(3,minmax(0,1fr))}
  #hands .paired{grid-template-columns:repeat(2,minmax(0,1fr));max-width:var(--row);margin:auto}
  #hands figcaption{display:flex;gap:8px;align-items:baseline;margin:14px 0 7px;font:600 13px/18px system-ui;color:#c5c9d4}
  #hands .paired figcaption{color:var(--rose);font-size:14px}
  #hands .rotation{margin-left:auto;color:#96e5f4;line-height:24px;text-underline-offset:3px}
  #hands .rotation:hover{color:white}
  #hands:not(:has([data-character="0"][aria-pressed=true])) .rotation{display:none}
  #hands strong{font-size:15px;color:var(--rose)}
  #hands .tile{overflow:hidden;border-radius:6px;aspect-ratio:380/390;background:#0b0e13}
  #hands svg{display:block;width:100%;height:100%;overflow:hidden}
  #hands .paired svg{height:auto;aspect-ratio:var(--ratio);border-radius:6px;touch-action:none;user-select:none;background:#0b0e13}
  #hands footer{margin-top:12px;color:#aab2c3;font:500 13px system-ui}
  #hands footer button{min-width:40px;font-size:17px}
  #hands footer [aria-label="Reset zoom"]{min-width:64px;font-variant-numeric:tabular-nums;font-size:13px}
  #hands .tools{justify-content:center;margin-top:12px}
  #hands img{display:block;width:600%;transform:translateX(var(--x,0%))}
  #hands[data-display=wire] .surface,#hands:not([data-display=wire]) .wire{display:none}
  #hands[data-display=clay] .surface{transform:translate(var(--x,0%),-50%)}
  #hands.study .sheet-rows,#hands.study [aria-label=Character],#hands:not(.study) .hand-rows{display:none}
  @media(max-width:960px){
    #hands,#hands.study{width:98vw;--height:max(200px,calc(96dvh - 211px - var(--pad)))}
    #hands.study{width:min(98vw,max(672px,calc(136dvh - 319px)))}
    #hands header{display:grid;grid-template-columns:1fr auto auto;padding:10px 0}
    #hands #closeHands{grid-area:1/3;justify-self:end}
    #hands [aria-label=Compare]{grid-column:1/-1;grid-row:2}
    #hands button{flex:1;padding-inline:6px}
  }
  @media(max-width:670px){
    #hands [aria-label=Compare]{display:grid;grid-template-columns:repeat(4,minmax(0,1fr))}
    #hands [aria-label=Compare] button{padding-inline:2px}
    #hands .tools{flex-direction:column;align-items:stretch}
    #hands footer span{max-width:46%}
    #hands footer{font-size:12px}
    #hands .hand-rows figcaption{flex-direction:column;gap:0;justify-content:end;min-height:36px;margin:9px 0 5px;font-size:12px}
    #hands strong{font-size:13px}
    .ch-sheet .ch-bar button{padding:0 4px;font-size:12px;min-width:40px}
    .ch-bar,.ch-controls,.ch-pick{gap:3px}
  }
  @media(max-width:490px){
    #hands{--height:max(200px,calc(96dvh - 247px - var(--pad)))}
    #hands [aria-label="Camera angle"]{display:grid;grid-template-columns:repeat(3,1fr)}
    #hands footer{justify-content:center}
    #hands footer span{display:none}
    #hands button{font-size:12px}
  }
  @media(max-height:560px){#hands header{position:static}}
  #hands:not(.study) header {
    display:grid;grid-template-columns:1fr auto 1fr;padding-block:10px
  }
  #hands:not(.study) #closeHands{grid-area:1/3;justify-self:end}
  #hands:not(.study) [aria-label=Compare]{grid-area:2/1/3/4;justify-self:center;flex-wrap:wrap;justify-content:center}
  #hands:not(.study){--height:max(180px,calc(96dvh - 237px - var(--pad)))}
  @media(min-width:961px){
    #hands:not(.study).extra-row{--height:max(180px,calc(96dvh - 280px - var(--pad)))}
  }
  #hands [hidden]{display:none}
  #hands .paired figcaption {min-height:24px;align-items:center}
  #hands .paired .rotation{font-size:12px}
  #hands #overlay{border:1px solid #464d5d;font-size:13px}
  @media(max-width:880px){
    #hands:not(.study) [aria-label=Compare]{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));justify-self:stretch}
    #hands [aria-label=Compare] button{padding-inline:2px}
    #hands:not(.study){--height:max(160px,calc(96dvh - 282px - var(--pad) - var(--extra,0px)))}
    #hands.extra-row{--extra:42px}
    #hands footer span{display:none}
    #hands footer{justify-content:center}
  }
  @media(max-width:670px){
    #hands:not(.study) header{grid-template-columns:1fr auto}
    #hands:not(.study) #closeHands{grid-area:1/2}
    #hands:not(.study) [aria-label=Character]{grid-area:2/1/3/3;justify-self:stretch}
    #hands:not(.study) [aria-label=Compare]{grid-area:3/1/4/3;justify-self:stretch;grid-template-columns:repeat(4,minmax(0,1fr))}
    #hands:not(.study){--height:max(160px,calc(96dvh - 370px - var(--pad) - var(--extra,0px)))}
    #hands.extra-row [data-detail=full],#hands.extra-row [data-detail=changes],#hands.extra-row [data-detail=wings]{grid-column:span 2}
    #hands .paired figcaption{gap:4px;font-size:12px}
    #hands .paired .rotation{font-size:10px}
  }
  #hands:not(.study) [aria-label=Character]{min-width:0}
  #hands:not(.study) [aria-label=Compare] button{font-size:12px;padding-inline:7px}
  #hands:not(.study) header{grid-template-columns:minmax(70px,1fr) auto minmax(70px,1fr)}
  @media(max-width:960px){
    #hands:not(.study) header{grid-template-columns:1fr auto}
    #hands:not(.study) #closeHands{grid-area:1/2}
    #hands:not(.study) [aria-label=Character]{grid-area:2/1/3/3;justify-self:stretch}
    #hands:not(.study) [aria-label=Compare]{grid-area:3/1/4/3;justify-self:stretch}
    #hands:not(.study) [aria-label=Compare] button{padding-inline:1px}
    #hands:not(.study){--height:max(160px,calc(96dvh - 370px - var(--pad) - var(--extra,0px)))}
  }
  @media(max-width:690px){
    #hands:not(.study) [aria-label=Character]{display:grid;grid-template-columns:repeat(5,minmax(0,1fr))}
    #hands:not(.study) [aria-label=Character] button{padding-inline:0}
    #hands:not(.study) header{position:static}
    #hands:not(.study){--height:max(140px,calc(96dvh - 423px - var(--pad) - var(--extra,0px)))}
    #hands:not(.study) [data-detail]{grid-column:span 1!important}
    #hands:not(.study) [aria-label=Compare] button{font-size:11px;min-height:32px}
    #hands .paired figcaption{font-size:11px}
  }
  </style>
  <dialog id="hands" data-display="wire" aria-labelledby="handtitle">
    <header><h2 id="handtitle">Compare</h2>${characters}${details}<button id="closeHands">Close</button></header>
    <div class="sheet-rows">
      <div class="paired">
        <figure><figcaption><span>Reference</span>${rotation}</figcaption>
          <svg tabindex="0" role="img" aria-label="Original character sheet"><image id="original-art"/></svg>
        </figure>
        <figure><figcaption>Rebuilt</figcaption>
          <svg tabindex="0" role="img" aria-label="Rebuilt character sheet">${renders}<use id="triptych"/><use id="revision" href="#original-art" visibility="hidden"/><use id="blend" href="#original-art" opacity="0.5" visibility="hidden"/></svg>
        </figure>
      </div>
      <footer>
        <span>Pinch or scroll to zoom. Drag to pan both views.</span>
        <button id="overlay" aria-pressed="false">Overlay</button>
        <div role="group" aria-label="Linked zoom">
          <button aria-label="Zoom out">−</button><button aria-label="Reset zoom" title="Reset zoom">100%</button><button aria-label="Zoom in">+</button>
        </div>
      </footer>
    </div>
    <div class="hand-rows">
      <div class="tools">${modes}${angles}</div>
      ${rows}
    </div>
    <svg class="new-references" style="display:none">${references}</svg>
    <svg style="display:none">${turnarounds}${revisions}</svg>
  </dialog>
  <script>mounted.then(() => (${compareSheets.toString()})(${JSON.stringify(newcomers.map(({ name }) => crops[name]))}));</script>`;
};
