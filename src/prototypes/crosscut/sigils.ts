import type { Key } from './fight';

// Original, small-scale illustrations. Keep the lower left free for the keycap.
const art: Record<Key, { light: string, dark: string, paths: string }> = {
  q: {
    light: '#c1751d', dark: '#351828',
    paths: `
      <path fill="#ffd76d" opacity=".3" d="M0 34 31 23 12 0l19 15L37 0l2 18L63 1 46 23l18 1v5L40 37 57 64 29 40 0 52Z"/>
      <path fill="#4c2230" stroke="#ffe592" stroke-width="2" d="M34 6Q25 13 12 14C13 34 17 45 34 55 51 45 55 34 56 14 43 13 34 6 34 6Z"/>
      <path fill="#ffbd3d" d="M34 8Q25 15 14 16 16 40 34 52 51 41 54 16 42 15 34 8Z"/>
      <path fill="#fff8bf" d="M34 8Q25 15 14 16l6 5 14-6 14 6 6-5Q43 15 34 8Z"/>
      <path fill="#9b401d" d="M34 14Q28 18 20 20 22 37 34 45 46 37 48 20Z"/>
      <path fill="#56243a" d="M34 14V45Q46 37 48 20Z"/>
      <path fill="#ffe47c" d="m34 16 4 10 8 2-8 4-4 10-4-10-8-4 8-2Z"/>
      <path fill="#fffde3" d="m34 20 3 7 6 1-6 3-3 6-2-6-6-3 6-1ZM12 9l1.7 5.3L19 16l-5.3 1.4L12 23l-1.6-5.6L5 16l5.4-1.7Z"/>
      <path fill="#ffbc51" d="m55 35 2 4 4 1-4 2-2 4-1-4-4-2 4-1Z"/>`,
  },
  w: {
    light: '#476df0', dark: '#190f46',
    paths: `
      <path fill="#829bff" opacity=".62" d="M0 9 32 25 0 22Zm0 17 34 2L0 36Zm0 15 32-6L0 51Zm11 23 30-31-16 31Z"/>
      <path fill="#8ba4ff" d="M24 15 5 14l22 9Zm2 10L0 27l31 4Zm4 9L7 41l19-2Z"/>
      <path fill="#463bc3" stroke="#aacfff" stroke-width="2" d="M30 7 59 28 32 55 42 30Z"/>
      <path fill="#fff" d="M29 5 60 28 32 55 46 29Z"/>
      <path fill="#65ddff" d="M31 54 43 30 29 6 50 29Z"/>
      <path fill="#b9f7ff" d="M16 13 38 29 19 47 26 31 5 30 26 27Z"/>
      <path fill="#fff" d="m24 23 11 6-11 8 5-8Zm25-18 1.8 5.4L56 12l-5.2 1.7L49 19l-1.6-5.3L42 12l5.4-1.6Z"/>
      <path fill="#7cafff" d="m11 18 4 1-2 2Zm37 32 9-10-4 11Z"/>`,
  },
  e: {
    light: '#028e94', dark: '#06203d',
    paths: `
      <path fill="#02b19a" d="M0 44Q12 45 23 25C33 6 57 5 61 29 55 20 41 21 41 32 41 43 58 44 64 36v14l-24 8L0 56Z"/>
      <path fill="#0b5469" d="M1 48C36 43 23 15 54 18 29 21 37 49 63 39L47 54Z"/>
      <path fill="#64fdef" d="M0 45Q13 42 21 26C32 4 55 7 61 24L55 20 54 25Q39 18 38 35L35 31Q34 42 48 46C25 45 23 58 0 49Z"/>
      <path fill="#e2fff6" d="M4 45C23 39 21 11 44 11Q56 12 61 24L54 19 54 24 49 18 48 21Q41 18 35 25L37 20C26 25 24 46 4 45Z"/>
      <path fill="#007e86" d="M16 48Q26 45 32 33L31 40 39 44Q29 43 16 48Z"/>
      <path fill="#97fff1" d="M14 54Q31 44 44 47T64 40C59 62 35 43 14 54ZM12 30l-6-9q10 1 6 9Zm6-9-1-11q8 6 1 11Z"/>
      <path fill="#f2fff1" d="m10 35 4-2-1 5Zm32-3 6-4-1 5Zm9 4 6-5-2 6ZM30 8l4-4v5Z"/>`,
  },
  d: {
    light: '#6887a2', dark: '#19283e',
    paths: `
      <path fill="#a9d0e2" opacity=".5" d="M4 16 26 27 13 0l16 19L44 0l-5 18L64 9 48 27 64 44l-18-6 3 26-14-22L9 57l9-23Z"/>
      <path fill="#0a1b33" stroke="#adcee5" stroke-width="1.5" d="m12 31 9-17L39 7l14 12 5 19-11 13-24 3Z"/>
      <path fill="#ddeef7" d="m15 30 8-14 16-7 12 11-8 15-16 2Z"/>
      <path fill="#91accb" d="m15 30 12-6 12-15-4 16 16-5 4 17-15 3-16 11Z"/>
      <path fill="#faffff" d="M15 30 28 16l11-7-16 7Z"/>
      <path fill="#537193" d="m15 30 18 10 6-5-4-10 16-5-7 14 11 3-9 12-22 2Z"/>
      <path fill="#354967" d="m24 51 21-13 10-1-9 12Z"/>
      <path fill="#0b1d32" d="m19 27 30-3-7 10-11 3Z"/>
      <path fill="#73fff1" d="m26 29 16-2-7 5Z"/>
      <path fill="#c1dfef" d="m4 29 5-3-1 9-4-2Zm5-15 6-6 2 5-5 5Zm41 40 8-8 2 6-6 4Z"/>`,
  },
  f: {
    light: '#c5433d', dark: '#381327',
    paths: `
      <path fill="#ff6d41" opacity=".46" d="M0 44 55 5 19 43l45-21-37 29 37-11-29 24H0Z"/>
      <path fill="#ff9f62" d="M3 36 37 9 20 28Zm28 16L61 29 49 43Zm7 5 18-11-6 8Z"/>
      <path fill="#381125" stroke="#ff9066" stroke-width="1.8" d="m8 48 16-16-6-9 6 2L57 5 42 35l1 9-10-5-16 16Z"/>
      <path fill="#fff5ce" d="m24 28 32-21-16 31Z"/>
      <path fill="#ff9879" d="m32 32 24-25-16 31Z"/>
      <path fill="#e24235" d="M35 35 50 17l-9 15Z"/>
      <path fill="#ffc05e" d="m15 23 12 2 14 11 4 12-8-7-15-11Z"/>
      <path fill="#fff6d2" d="m15 23 12 2 14 11 4 12-7-10Z"/>
      <path fill="#ff8d4a" d="m26 35 4 3-9 9-4-3Z"/>
      <path fill="#fff6d2" d="m27 26 6 6-5 3-4-5ZM47 5l2 5 6 1-6 2-2 5-1-5-6-2 6-1Z"/>`,
  },
};

export function abilityIcon(key: Key): SVGSVGElement {
  const { light, dark, paths } = art[key];
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 64 64');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.innerHTML = `<defs>
    <radialGradient id="cc-glow-${key}" cx="53%" cy="43%" r="68%">
      <stop stop-color="${light}"/><stop offset="1" stop-color="${dark}"/>
    </radialGradient>
  </defs>
  <path fill="url(#cc-glow-${key})" d="M0 0h64v64H0z"/>
  ${paths}
  <path fill="none" stroke="#fff" opacity=".19" d="M1 60V1h62v59"/> `;
  return svg;
}
