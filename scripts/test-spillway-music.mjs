// Build with node scripts/build-spillway.mjs first. Set SPILLWAY_PLAYWRIGHT
// if Playwright lives outside the repo. A running library URL
// ending in #/spillway can be supplied instead to test streaming and teardown.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const { chromium } = createRequire(import.meta.url)(process.env.SPILLWAY_PLAYWRIGHT || 'playwright');
const target = process.argv[2] || 'spillway.local/Spillway.html';
const offline = !/^https?:/.test(target);
const browser = await chromium.launch({ channel: 'chromium', args: ['--enable-gpu'] });
try {
  const page = await browser.newPage();
  const errors = [];
  const requests = new Set();
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('request', (request) => {
    const url = request.url();
    if (!/^https?:/.test(url)) return;
    if (offline) errors.push('Standalone requested ' + url);
    // Vite serves ?url imports as tiny JS modules, separately from the stream.
    if (request.resourceType() === 'media') requests.add(url);
  });

  // Tap the music gain in parallel, after volume control and before mixing in
  // footsteps and wind. Chromium decodes, plays and fires ended itself so
  // missing files and silent audio fail this test.
  await page.addInitScript(() => {
    const probe = (window.musicProbe = { sources: 0, ends: 0, files: new Set() });
    const connect = MediaElementAudioSourceNode.prototype.connect;
    MediaElementAudioSourceNode.prototype.connect = function (gain, ...ports) {
      const result = connect.call(this, gain, ...ports);
      const media = this.mediaElement;
      const analyser = gain.connect(this.context.createAnalyser());
      const buffer = new Float32Array(analyser.fftSize);
      probe.sources++;
      probe.media = media;
      probe.context = this.context;
      probe.gain = gain.gain;
      probe.playing = () => {
        if (media.paused || media.seeking || media.currentTime < 0.12 || !Number.isFinite(media.duration)) return false;
        analyser.getFloatTimeDomainData(buffer);
        return buffer.some((v) => Math.abs(v) > 0.0001);
      };
      media.addEventListener('ended', () => probe.ends++);
      return result;
    };
  });
  const track = page.locator('.sw-music select');
  const volume = page.locator('.sw-music input[type=range]');
  const button = (name) => page.getByRole('button', { name, exact: true }).click();
  const index = () => track.evaluate((el) => el.selectedIndex);
  const playing = () => page.waitForFunction(() => window.musicProbe.playing?.());
  const stopped = () => page.waitForFunction(() => window.musicProbe.media?.paused);
  const pause = async () => {
    await page.keyboard.press('p');
    await track.waitFor();
    await stopped();
  };

  await page.goto(offline ? pathToFileURL(target).href : target);
  await page.locator('.sw-launch button').waitFor();
  assert.equal(requests.size, 0, 'Music fetched before starting a run');
  await button('Start descent');
  await playing();
  const normalGain = await page.evaluate(() => window.musicProbe.gain.value);
  if (!offline) assert.equal(requests.size, 1, 'Only the playing track should load');
  await page.evaluate(() => (window.musicProbe.media.currentTime = 12));
  await playing();
  await pause();
  const titles = await track.locator('option').allTextContents();
  assert.equal(titles.length, 12);
  assert.equal(new Set(titles).size, 12);
  assert.ok(titles.every((title) => /[a-z]{2}/i.test(title)));
  assert.equal(await volume.inputValue(), '50');
  const first = await index();
  const position = () => page.evaluate(() => window.musicProbe.media.currentTime);
  const before = await position();
  assert.ok(before >= 12);
  await button('Resume');
  await page.keyboard.press('r');
  await playing();
  await pause();
  assert.ok((await position()) >= before - 0.05, 'Resume or checkpoint retry rewound the song');
  assert.equal(await index(), first);

  await page.locator('.sw-music-next').click();
  assert.equal(await index(), (first + 1) % titles.length);
  await stopped();
  await button('Resume');
  await playing();
  assert.ok((await position()) < 12, 'Next did not start a fresh track');
  await page.keyboard.press('n');
  await playing();
  assert.equal(await index(), (first + 2) % titles.length, 'N did not skip during the run');
  await pause();
  await button('Mute');
  await button('Resume');
  await stopped();
  await pause();
  await button('Unmute');
  await volume.fill('0');
  await button('Resume');
  await stopped();
  await pause();
  await volume.fill('35');
  await page.reload();
  await page.locator('.sw-edit').click();
  assert.equal(await volume.inputValue(), '35', 'Music volume lost on reload');
  assert.equal(await index(), (first + 3) % titles.length, 'New visit did not advance the album');
  await track.selectOption({ index: 0 });
  await button('Start descent');
  await playing();
  const quietGain = await page.evaluate(() => window.musicProbe.gain.value);
  assert.ok(quietGain > 0 && quietGain < normalGain, 'Saved volume did not lower the actual music level');

  for (const [i, title] of titles.entries()) {
    await playing();
    assert.equal(await index(), i, 'Unexpected album order at ' + title);
    const count = await page.evaluate(() => {
      const { files, media } = window.musicProbe;
      files.add(media.currentSrc);
      media.currentTime = media.duration - 0.25;
      return files.size;
    });
    assert.equal(count, i + 1, 'Duplicate audio source for ' + title);
    await page.waitForFunction((previous) => window.musicProbe.ends > previous, i);
  }
  await playing();
  assert.equal(await index(), 0, 'The final track did not wrap to the first');
  assert.equal(await page.evaluate(() => window.musicProbe.sources), 1, 'Created overlapping music sources');
  if (!offline) {
    assert.equal(requests.size, 12);
    await page.evaluate(() => (location.hash = '#/'));
    await stopped();
    await page.waitForFunction(() => window.musicProbe.context.state === 'closed');
  }
  assert.deepEqual(errors, []);
  console.log('Spillway music passed all 12 tracks, wraparound, skip, resume, retry, mute and saved volume.');
} finally {
  await browser.close();
}
