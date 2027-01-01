/**
 * Run after build.mjs with the repository's existing Playwright and FFmpeg.
 * One muted browser, one page, test data under three-nights.local/library-qa.
 */
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { chromium } from 'playwright'
import { build } from './build.mjs'

const local = fileURLToPath(new URL('../../../three-nights.local/', import.meta.url))
const qa = join(local,'library-qa')
const live = join(local,'Reference.html')
const url = path => pathToFileURL(path).href
const liveText = readFileSync(live,'utf8')
assert(!liveText.includes('library-qa') && !liveText.includes(local))
assert(!/<(?:link|script|img|video)\b[^>]*(?:href|src)=["']https?:/i.test(liveText))
mkdirSync(qa, { recursive:true })
const problems = []
const browser = await chromium.launch({
  headless:true,
  channel:process.env.REFERENCE_BROWSER || 'chrome',
  args:['--mute-audio','--disable-background-networking','--disable-sync','--disable-extensions',
    '--no-first-run','--disable-component-update','--disable-gpu'],
})
try {
  const page = await browser.newPage({viewport:{width:1440,height:900},colorScheme:'dark',reducedMotion:'reduce'})
  page.setDefaultTimeout(12000)
  page.on('pageerror', e => problems.push(e.message))
  page.on('console', m => { if (m.type() === 'error') problems.push(m.text()) })
  page.on('requestfailed', r => {
    if (r.failure()?.errorText !== 'net::ERR_ABORTED') problems.push(r.url() + ' ' + r.failure()?.errorText)
  })
  await page.route(/^https?:/i, r => { problems.push('Unexpected network request ' + r.request().url()); return r.abort() })
  const loc = selector => page.locator(selector)
  const text = selector => loc(selector).textContent()
  const click = (selector,opts) => loc(selector).click(opts)
  const key = name => page.keyboard.press(name)
  const tile = id => `#grid [data-id="${id}"]`
  const group = type => click(`.groups [data-group="${type}"]`)
  const filter = type => click(`[data-kind="${type}"]`)
  const mode = type => click(`button[data-mode="${type}"]`)
  const active = async () => loc('.tile.chosen').getAttribute('data-id')
  const view = async (width,height) => page.setViewportSize({width,height})
  const ready = async () => page.waitForFunction(() => {
    const nodes = [...document.querySelectorAll('.frame:not([hidden])')]
    return nodes.length && nodes.every(f => {
      const img = f.querySelector('img')
      const video = f.querySelector('video')
      return img ? img.complete && img.naturalWidth : video && video.readyState >= 2 && video.videoWidth
    })
  })
  const changeGame = async slug => {
    await click(`[data-game="${slug}"]`)
    await loc(`[data-game="${slug}"][aria-pressed="true"]`).waitFor()
    await ready()
  }
  const screenshot = async name => {
    await ready()
    await page.waitForFunction(() => Array.from(document.querySelectorAll('#grid img')).every(el => {
      const r = el.getBoundingClientRect()
      return r.bottom <= 0 || r.top >= innerHeight || el.complete && el.naturalWidth
    }))
    await page.mouse.move(1,1)
    await page.evaluate(() => new Promise(complete => requestAnimationFrame(() => requestAnimationFrame(complete))))
    await page.screenshot({path:join(qa,name+'.png'),animations:'disabled'})
  }
  const drag = async (selector,from,to) => {
    const r = await loc(selector).boundingBox()
    await page.mouse.move(r.x + r.width*from, r.y + r.height/2)
    await page.mouse.down()
    await page.mouse.move(r.x + r.width*to, r.y + r.height/2,{steps:5})
    await page.mouse.up()
  }
  const paused = () => page.waitForFunction(() =>
    [...document.querySelectorAll('.frame video')].every(v => v.paused && !v.seeking))
  const play = async () => {
    await click('#play')
    await page.waitForFunction(() =>
      [...document.querySelectorAll('.frame video')].every(v => v.muted && !v.paused && v.currentTime > .08))
    await click('#play')
    await paused()
  }
  // Actual media and original source records, loaded from file:// with no local server.
  await page.goto(url(live))
  await ready()
  await screenshot('desktop')
  const manifest = await page.evaluate(() => JSON.parse(document.querySelector('#archive').textContent))
  assert.equal(Object.keys(manifest.games).length,3)
  let stills = 0, clips = 0, field = 0
  for (const [slug,g] of Object.entries(manifest.games)) {
    await changeGame(slug)
    await group('refs')
    const original = JSON.parse(readFileSync(join(local,'reference',slug,'sources.json'),'utf8').replace(/^\uFEFF/,''))
    const index = join(local,'reference','studies',slug,'sources.json')
    const sources = existsSync(index) ? JSON.parse(readFileSync(index,'utf8').replace(/^\uFEFF/,'')) : []
    assert.equal(g.title, original.title)
    assert.equal(g.source, original.source)
    assert.equal(await loc('#grid .tile').count(),original.stills.length+original.clips.length+sources.length)
    for (const item of g.refs) {
      const expected = [...original.stills,...original.clips,...sources].find(e => e.file === item.file)
      assert.equal(item.source,expected.source)
      assert.equal(item.start,expected.start)
      assert.equal(item.movie,expected.video)
      assert.equal(item.duration,expected.duration)
      assert.equal(item.src,'reference/' + (item.topic?'studies/':'') + slug + '/' + item.file)
      if(item.topic)assert.deepEqual(item.credit,{title:expected.publisher,source:expected.page})
      assert(item.label && item.seen && item.ask.endsWith('?'))
      await click(tile(item.id))
      await ready()
      assert.equal(await active(),item.id)
      assert.equal(await text('#subject'),item.label)
      assert.equal(await text('#seen'),item.seen)
      assert.equal(await text('#question'),item.ask)
      assert.equal(await loc('#credit').getAttribute('href'),expected.page||g.source)
      assert.equal(await loc('#left > :first-child').getAttribute('src'),item.src)
      if (item.video) {
        await play()
        assert.equal(await loc('#left video').evaluate(v=>v.defaultMuted && v.muted),true)
        assert(Math.abs(await loc('#left video').evaluate(v=>v.duration)-expected.duration) < 0.25)
        await click('#info')
        assert((await text('#detail-body')).includes(item.movie))
        assert.equal(await loc('#detail-body a').last().getAttribute('href'),item.source)
        await key('Escape')
        clips++
      } else {
        if(item.topic)field++
        else stills++
        assert.match(await text('#dimensions'),/^\d+ × \d+$/)
      }
    }
    console.log('Decoded all media for',g.name)
    await filter('clips')
    assert.equal(await loc('.tile').count(),original.clips.length)
    await filter('stills')
    assert.equal(await loc('.tile').count(),original.stills.length+sources.length)
    await filter('all')
  }
  console.log(field,'additional field studies decoded')
  assert.equal(stills,45)
  assert.equal(clips,9)
  await group('studies')
  assert.equal(await loc('.tile').count(),11)
  for (const item of manifest.studies.refs) {
    await click(tile(item.id))
    await ready()
    assert.equal(await active(),item.id)
    assert.equal(await loc('#credit').getAttribute('href'),manifest.studies.source)
    assert.equal(item.source,'https://developers.openai.com/images/blog/building-afterlight-with-astra/'+item.file)
    assert.equal(item.src,'reference/afterlight/' + item.file)
    assert(item.seen && item.ask.endsWith('?'))
  }
  console.log('Decoded 11 Afterlight studies')
  await page.getByText('Wipe bounce light',{exact:true}).click()
  await screenshot('wipe')
  assert.equal(await loc('#left img').getAttribute('src'),'reference/afterlight/bounce-off.webp')
  assert.equal(await loc('#right img').getAttribute('src'),'reference/afterlight/bounce-on.webp')
  await drag('#canvas',.5,.73)
  assert.equal(await loc('#seam').getAttribute('aria-valuenow'),'73')
  await loc('#seam').focus()
  await key('Shift+ArrowLeft')
  assert.equal(await loc('#seam').getAttribute('aria-valuenow'),'63')
  await key('Home')
  assert.equal(await loc('#seam').getAttribute('aria-valuenow'),'0')
  await page.getByText('Wipe floor repair',{exact:true}).click()
  await ready()
  assert.equal(await active(),'floor-after')
  await key('a')
  assert.equal(await active(),'floor-before')
  await key('x')
  await ready()
  assert.equal(await loc('#right img').getAttribute('src'),'reference/afterlight/floor-before.webp')
  await key('2')
  await key('g')
  assert.equal(await loc('#right img').evaluate(el => getComputedStyle(el).filter),'grayscale(1)')
  await key('g')
  await key('1')
  await ready()
  assert.equal(await loc('#left img').getAttribute('src'),'reference/afterlight/floor-before.webp')
  await key('3')
  await ready()
  assert.equal(await active(),'floor-after')
  await key('f')
  assert(await loc('aside').isHidden())
  await key('Escape')
  assert(await loc('aside').isVisible())
  await key('?')
  assert(await loc('#details').isVisible())
  await screenshot('help')
  await key('Escape')
  await mode('single')
  await group('refs')
  await key('/')
  await loc('#search').fill('sodium')
  assert.equal(await loc('.tile').count(),1)
  await key('Enter')
  assert.equal(await active(),'s04')
  await key('Escape')
  await key('/')
  await loc('#search').fill('no such asset')
  assert(await loc('#empty').isVisible())
  await page.getByText('Show all',{exact:true}).click()
  assert.equal(await loc('.tile').count(),manifest.games.lowbeam.refs.length)
  await click(tile('v03'))
  await ready()
  await view(1366,768)
  await screenshot('motion')
  await key('Space')
  await page.waitForFunction(() => document.querySelector('#left video').currentTime > .12)
  await key('Space')
  await paused()
  await drag('#seek',.15,.5)
  await paused()
  const at = await loc('#left video').evaluate(v=>v.currentTime)
  assert(at>2.75 && at<3.25)
  await loc('#seek').blur()
  await key('.')
  await paused()
  assert(Math.abs((await loc('#left video').evaluate(v=>v.currentTime))-at-1/30)<.005)
  await key(',')
  await paused()
  await loc('#speed').selectOption('0.25')
  assert.equal(await loc('#left video').evaluate(v=>v.playbackRate),.25)
  await loc('#speed').selectOption('1')
  await view(390,844)
  await screenshot('mobile')
  await view(1440,900)
  assert.deepEqual(problems,[])
  console.log('Source metadata, clip playback, scrubbing, filters, zoom and wipe controls verified')

  // Original geometric fixtures. These are isolated from the live captures tree.
  const root = join(qa,'captures')
  const fixture = (slug,name) => {
    const path = resolve(root,slug,name)
    mkdirSync(resolve(path,'..'),{recursive:true})
    return path
  }
  const samples = [
    ['chimefall','Pass 2 #haze/first-strike.png','image/png',960,540],
    ['chimefall','Pass 10/first-strike.JPG','image/jpeg',1280,720],
    ['chimefall','Pass 10/tall crop (α) + 35%.webp','image/webp',400,620],
    ['moltwood','tests/under & over/quiet-meal.jpeg','image/jpeg',900,620],
    ['lowbeam','scene/parked-coupe.webp','image/webp',1280,720],
  ]
  for (const [index,[slug,name,mime,w,h]] of samples.entries()) {
    const png = await page.evaluate(({mime,w,h,index}) => {
      const c = document.createElement('canvas')
      c.width=w
      c.height=h
      const ctx=c.getContext('2d')
      ctx.scale(w/960,h/540)
      ctx.fillStyle=['#31303a','#30373f','#252628','#26382d','#253143'][index]
      ctx.fillRect(0,0,960,540)
      ctx.strokeStyle='#ffffff20'
      ctx.lineWidth=1
      for (let x=0;x<960;x+=48) {ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,540);ctx.stroke()}
      for (let y=0;y<540;y+=48) {ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(960,y);ctx.stroke()}
      ctx.lineWidth=4
      ctx.strokeStyle='#edecdf'
      ctx.strokeRect(32,32,896,476)
      for(let i=0;i<8;i++) {
        ctx.beginPath()
        ctx.arc(480,270,30+i*22,0,Math.PI*2)
        ctx.strokeStyle=i%2 ? '#ffc371' : '#edecdf'
        ctx.stroke()
      }
      ctx.fillStyle='#161821'
      ctx.fillRect(200,231,560,78)
      ctx.fillStyle='#edecdf'
      ctx.font='600 28px monospace'
      ctx.textAlign='center'
      ctx.fillText('TEST FRAME '+(index+1)+'   /   '+w+' × '+h,480,280)
      return c.toDataURL(mime,.9).split(',')[1]
    },{mime,w,h,index})
    writeFileSync(fixture(slug,name),Buffer.from(png,'base64'))
  }
  const first = fixture('chimefall',samples[0][1])
  writeFileSync(fixture('chimefall','notes.txt'),'Deliberately excluded')
  writeFileSync(fixture('chimefall','.hidden/fake.png'),'Deliberately excluded')
  const videoFiles = [fixture('chimefall','Pass 2 #haze/late-cascade.webm'),fixture('chimefall','Pass 10/sky-bell.mp4')]
  for (const [index,path] of videoFiles.entries()) {
    if (process.env.REUSE_QA_VIDEOS) {
      assert(readFileSync(path).length > 500)
      continue
    }
    const codec = index === 0 ? ['-c:v','libvpx-vp9','-deadline','realtime','-cpu-used','8'] : ['-c:v','libx264','-preset','ultrafast','-movflags','+faststart']
    execFileSync('ffmpeg',[
      '-nostdin','-loglevel','error','-y','-filter_threads','1','-filter_complex_threads','1',
      '-threads','1','-f','lavfi','-i','testsrc2=size=480x270:rate=20:duration=2','-an',
      ...codec,'-threads','1','-pix_fmt','yuv420p',path,
    ],{windowsHide:true})
  }
  const testFile = build({fixtures:true})
  assert.equal(testFile,join(qa,'Reference.html'))
  await page.goto(url(testFile))
  await ready()
  assert.equal(await text('[data-group=captures] span'),'5')
  await group('captures')
  assert.equal(await loc('#grid .tile').count(),5)
  assert.equal(await loc('#grid .tile-folder').first().textContent(),'Pass 2 #haze')
  assert.equal(await loc('.tile-folder').last().textContent(),'Pass 10')
  await filter('stills')
  assert.equal(await loc('#grid .tile').count(),3)
  await click(tile('c/Pass 2 #haze/first-strike.png'))
  await ready()
  assert.equal(await loc('#left img').getAttribute('src'),'captures/chimefall/Pass%202%20%23haze/first-strike.png')
  await key('ArrowRight')
  await ready()
  assert.equal(await text('#dimensions'),'1280 × 720')
  await key('ArrowRight')
  await ready()
  assert.equal(await text('#dimensions'),'400 × 620')
  const aspect = await loc('#left img').boundingBox()
  assert(Math.abs(aspect.width/aspect.height-400/620)<.001)
  await key('ArrowLeft')
  await key('ArrowLeft')
  await ready()
  await group('refs')
  await click(tile('s05'))
  await mode('split')
  await ready()
  assert.match(await text('[data-slot="1"] span'),/Pass 2 #haze/)
  assert.equal(await active(),'c/Pass 2 #haze/first-strike.png')
  assert.equal(await text('#question'),manifest.games.chimefall.refs[0].ask)
  await screenshot('captures')
  await key('a')
  assert.equal(await active(),'s05')
  assert.match(await text('#shelf-note'),/for A/)
  await key('ArrowRight')
  await ready()
  assert.equal(await active(),'s08')
  await key('b')
  assert.equal(await active(),'c/Pass 2 #haze/first-strike.png')
  assert.match(await text('#shelf-note'),/for B/)
  await key('3')
  await ready()
  const sameFit = await page.evaluate(()=>Array.from(document.querySelectorAll('.frame img'),i=>i.getBoundingClientRect().width))
  assert(Math.abs(sameFit[0]-sameFit[1])<.02)
  await key('+')
  assert.equal(await loc('#zoom').inputValue(),'1')
  assert.equal((await loc('#left img').boundingBox()).width,1920)
  assert.equal((await loc('#right img').boundingBox()).width,960)
  await key('+')
  const before = await loc('#left img').boundingBox()
  await drag('#canvas',.15,.3)
  const after = await loc('#left img').boundingBox()
  assert(after.x > before.x + 80)
  await key('0')
  await key('-')
  assert.equal((await loc('#left img').boundingBox()).width,320)
  await key('0')
  await loc('#zoom').selectOption('fill')
  const fill = await loc('#left img').boundingBox()
  const frame = await loc('#left').boundingBox()
  assert(fill.width >= frame.width - 0.1 && fill.height >= frame.height - 0.1, JSON.stringify({fill,frame}))
  await loc('#zoom').selectOption('fit')
  await loc('#zoom').blur()
  await key('a')
  await click(tile('v01'))
  await ready()
  await key('b')
  await filter('clips')
  assert.equal(await loc('.tile').count(),2)
  await click(tile('c/Pass 2 #haze/late-cascade.webm'))
  await ready()
  await play()
  assert.equal(await loc('.frame video').count(),2)
  assert.equal(await text('#duration'),'0:02.0')
  await drag('#seek',0.08,0.6)
  await paused()
  const times = await loc('.frame video').evaluateAll(videos => videos.map(v=>v.currentTime))
  assert(Math.abs(times[0]-times[1])<.02 && times[0]>1)
  await click('#play')
  await page.waitForFunction(() => {
    const videos = Array.from(document.querySelectorAll('.frame video'))
    return videos.every(v=>v.currentTime < .7 && !v.paused && v.muted)
  })
  await click('#play')
  await paused()
  await click(tile('c/Pass 10/sky-bell.mp4'))
  await ready()
  await play()
  assert.equal(await loc('.frame video').count(),2)
  // Align the reference well beyond the short output clip's duration.
  const playheads = () => loc('.frame video').evaluateAll(videos => videos.map(v=>v.currentTime))
  await click('#align')
  await key('a')
  await drag('#seek',.1,.62)
  await paused()
  await key('b')
  await drag('#seek',.15,.2)
  await paused()
  const individual = await playheads()
  assert(individual[0] > 3.5 && individual[1] > .2 && individual[1] < .6)
  await key('l')
  await paused()
  assert.equal(await loc('#align').getAttribute('aria-pressed'),'false')
  await drag('#seek',.1,.48)
  await paused()
  const linked = await playheads()
  assert(linked[0] > individual[0]+.5 && linked[1] > individual[1]+.5)
  assert(Math.abs(linked[0]-individual[0] - (linked[1]-individual[1])) < .02)
  await key('x')
  await paused()
  const swapped = await playheads()
  assert(Math.abs(swapped[0]-linked[1]) < .02 && Math.abs(swapped[1]-linked[0]) < .02)
  await key('x')
  await paused()
  await click('#play')
  await page.waitForFunction(([a,b]) => {
    const [left,right] = [...document.querySelectorAll('.frame video')]
    return !left.paused && !right.paused && left.currentTime < a+.4 && right.currentTime < b+.4
      && left.currentTime >= a && right.currentTime >= b
  },individual)
  await click('#play')
  await paused()
  for (const width of [320,390,901,1440]) {
    await view(width,width<500 ? 840 : 900)
    assert(await loc('#transport').evaluate(el => el.scrollWidth <= el.clientWidth + 1), 'Clip controls overflow at '+width)
  }
  await screenshot('alignment')
  await click('#reset-starts')
  await paused()
  assert((await playheads()).every(t => t < .01))
  await click('#info')
  assert((await text('#detail-body')).includes('Pass 10/sky-bell.mp4'))
  assert((await text('#detail-body')).includes('0:06–0:12'))
  await screenshot('metadata')
  await key('Escape')
  console.log('Nested captures, mixed file types, paired panning and dual clip playback verified')

  // Compare from the picker and via drag without writing to either media tree.
  await page.goto(url(testFile)+'#moltwood')
  await ready()
  await loc('#files').setInputFiles([first,videoFiles[1]])
  await ready()
  assert.equal(await text('[data-group=captures] span'),'3')
  assert.equal(await loc('.viewer').getAttribute('data-mode'),'split')
  assert.match(await loc('#right img').getAttribute('src'),/^blob:/)
  await click(tile('temp-2'))
  await ready()
  await play()
  await changeGame('lowbeam')
  assert.equal(await text('[data-group=captures] span'),'1')
  await group('captures')
  await click(tile('c/scene/parked-coupe.webp'))
  await ready()
  await page.evaluate(base64=>{
    const dt = new DataTransfer()
    const bytes = Uint8Array.from(atob(base64),s=>s.charCodeAt(0))
    dt.items.add(new File([bytes],'<Bright & dull>.png',{type:'image/png'}))
    dt.items.add(new File(['ignored'],'ignored.txt',{type:'text/plain'}))
    window.dispatchEvent(new DragEvent('dragover',{dataTransfer:dt,cancelable:true}))
    if(document.querySelector('#drop').hidden) throw new Error('Drag overlay not visible')
    window.dispatchEvent(new DragEvent('drop',{dataTransfer:dt,cancelable:true}))
  },readFileSync(first,'base64'))
  await ready()
  assert.equal(await text('#subject'),'<Bright & dull>')
  assert.equal(await loc('#subject > *').count(),0)
  assert(await loc('#drop').isHidden())
  assert.match(await text('#toast'),/1 skipped/)
  await page.getByText('Clear temporary files',{exact:true}).click()
  await ready()
  assert.equal(await text('[data-group=captures] span'),'1')
  assert.equal(await loc('.frame [src^="blob:"]').count(),0)
  await changeGame('moltwood')
  assert.equal(await text('[data-group=captures] span'),'3')
  await page.reload()
  await ready()
  assert.equal(await text('[data-group=captures] span'),'1')
  await group('captures')
  await click(tile('c/tests/under & over/quiet-meal.jpeg'))
  await ready()
  assert.equal(await text('#dimensions'),'900 × 620')
  await group('refs')
  await click(tile('s01'))
  await click(tile('s04'),{modifiers:['Shift']})
  await ready()
  assert.equal(await loc('.viewer').getAttribute('data-mode'),'split')
  await screenshot('split')
  console.log('Temporary files, drag/drop, names, per-game state and reload verified')

  for (const [width,height] of [[320,740],[360,820],[390,844],[568,840],[768,1024],[900,1050],[901,680],[1024,768],[1280,720],[1440,900],[1920,1080]]) {
    await view(width,height)
    await ready()
    const sizes = await page.evaluate(() => {
      const box = selector => document.querySelector(selector).getBoundingClientRect()
      const slots = ['#left','#right'].map(box)
      return {
        pageWidth:document.documentElement.scrollWidth,
        controls:['.mast','nav','.groups','.toolbar','.slot-bar','.filters','.credit','.caption','.shelf-foot'].filter(s=>{
          const n=document.querySelector(s)
          return n.scrollWidth > n.clientWidth + 1
        }),
        frameWidth:slots[0].width,
        frameHeight:slots[0].height,
        stacked:slots[1].top>slots[0].top,
      }
    })
    assert.equal(sizes.pageWidth,width,JSON.stringify(sizes))
    assert.deepEqual(sizes.controls,[],width + 'px control overflow ' + JSON.stringify(sizes))
    assert.equal(sizes.stacked,width<=570)
    assert(sizes.frameHeight>=130 && sizes.frameWidth>=255)
    if (width===390) await screenshot('mobile-pair')
  }
  // Chunked WebM recordings may initially report an infinite duration. Record
  // only synthetic canvas pixels, then exercise the late duration update.
  await page.evaluate(async () => {
    const c = document.createElement('canvas')
    c.width=320
    c.height=180
    const ctx=c.getContext('2d')
    const stream=c.captureStream(10)
    const recorder=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8'})
    const chunks=[]
    recorder.ondataavailable=e=>chunks.push(e.data)
    const done = new Promise(resolve=>{recorder.onstop=resolve})
    recorder.start(100)
    for (let n=0;n<11;n++) {
      ctx.fillStyle='#333'
      ctx.fillRect(0,0,320,180)
      ctx.fillStyle='#ffc371'
      ctx.fillRect(20+n*12,40,80,90)
      await new Promise(resolve=>setTimeout(resolve,100))
    }
    recorder.stop()
    await done
    stream.getTracks().forEach(t=>t.stop())
    const dt=new DataTransfer()
    dt.items.add(new File(chunks,'browser-recording.webm',{type:'video/webm'}))
    window.dispatchEvent(new DragEvent('drop',{dataTransfer:dt,cancelable:true}))
  })
  await ready()
  await page.waitForFunction(() => {
    const v = document.querySelector('#right video')
    return Number.isFinite(v.duration) && v.duration>.5 && !document.querySelector('#seek').disabled
      && document.querySelector('.tile.chosen .movie').textContent.includes(':')
  })
  await play()
  await page.getByText('Clear temporary files',{exact:true}).click()
  console.log('Chunked WebM import, duration and silent playback verified')
  assert.deepEqual(problems,[])
  assert.equal(readFileSync(live,'utf8'),liveText)
  console.log('PASS · '+(stills+clips+field+11)+' references · 7 separate captures · 11 viewport sizes · no external requests or console errors')
} catch (error) {
  const page = browser.contexts()[0]?.pages()[0]
  if (page) await page.screenshot({path:join(qa,'failure.png')}).catch(()=>{})
  console.error(problems)
  throw error
} finally {
  await browser.close()
}
