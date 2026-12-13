// Generates the animated header used by the profile README.
// Run with `node scripts/build-profile-art.mjs`. Output goes to profile/.
//
// The header is written twice, once per GitHub theme, and the README picks
// one with <picture>. The palette matches broughton.sh.

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'profile');
mkdirSync(out, { recursive: true });

const themes = {
  dark: {
    bg: '#090b10',
    line: '#242932',
    fg: '#f5f6f9',
    muted: '#a6adbc',
    faint: '#5b6475',
    blue: '#568cff',
    soft: '#91b2ff',
    deep: '#2d73ff',
    contour: '#2d73ff',
    contourPeak: '#5398ff',
    contourAlpha: [0, 0.47, 0.86, 0.66, 0],
    glow: 0.11,
  },
  light: {
    bg: '#ffffff',
    line: '#e1e5ec',
    fg: '#0d1117',
    muted: '#57606a',
    faint: '#9aa3b2',
    blue: '#2f6bf0',
    soft: '#285bba',
    deep: '#2f6bf0',
    contour: '#2f6bf0',
    contourPeak: '#2f6bf0',
    contourAlpha: [0, 0.3, 0.6, 0.42, 0],
    glow: 0.06,
  },
};

const SANS = `-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans', Helvetica, Arial, sans-serif`;
const MONO = `ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, 'Liberation Mono', monospace`;

const write = (name, svg) => writeFileSync(join(out, name), svg.replace(/\n\s*\n/g, '\n'));

// ---------------------------------------------------------------------------
// Contours: a port of the broughton.sh hero illustration, morphing between a
// few frames with SMIL so it animates inside an <img>.

function contourPath(h, t) {
  const { sin, cos, exp, tanh } = Math;
  const tc = cos(0.21);
  const ts = sin(0.21);
  const inset = (v, extent) => {
    const band = 48;
    const range = band - 6;
    if (v < band) return band + range * tanh((v - band) / range);
    if (v > extent - band) return extent - band + range * tanh((v - extent + band) / range);
    return v;
  };
  let d = '';
  for (let x = -280; x <= 280; x += 14) {
    const y =
      (h - 0.5) * 242 +
      sin(x * 0.012 + h * 4 + t * 0.32) * 52 +
      sin(x * 0.021 - h * 3.9 + t * 0.23) * 21 -
      84 * exp(-(((x - 91 + h * 87) / 94) ** 2)) +
      31;
    const px = inset(300 + x * tc + y * ts, 600).toFixed(0);
    const py = inset(258 - x * ts + y * tc, 530).toFixed(0);
    d += (d ? 'L' : 'M') + px + ' ' + py;
  }
  return d;
}

function contours(c, { lines = 34, dur = 26 } = {}) {
  const frames = [0, 1.6, 3.2, 4.8, 6.4];
  const loop = [...frames, ...frames.slice(0, -1).reverse()];
  const n = loop.length;
  const keyTimes = loop.map((_, i) => (i / (n - 1)).toFixed(3)).join(';');
  const keySplines = Array(n - 1).fill('0.45 0 0.55 1').join(';');
  const [a0, a1, a2, a3, a4] = c.contourAlpha;
  let paths = '';
  for (let i = 0; i < lines; i++) {
    const h = i / (lines - 1);
    const values = loop.map((t) => contourPath(h, t)).join(';');
    const w = i % 6 === 0 ? 1.6 : 0.9;
    paths += `<path d="${contourPath(h, loop[0])}" stroke-width="${w}"><animate attributeName="d" dur="${dur}s" repeatCount="indefinite" calcMode="spline" keyTimes="${keyTimes}" keySplines="${keySplines}" values="${values}"/></path>`;
  }
  const tc = Math.cos(0.21) * 281;
  const ts = Math.sin(0.21) * 281;
  return `
  <defs>
    <linearGradient id="cg" gradientUnits="userSpaceOnUse" x1="${(300 - tc).toFixed(1)}" y1="${(258 + ts).toFixed(1)}" x2="${(300 + tc).toFixed(1)}" y2="${(258 - ts).toFixed(1)}">
      <stop offset="0" stop-color="${c.contour}" stop-opacity="${a0}"/>
      <stop offset="0.23" stop-color="${c.contour}" stop-opacity="${a1}"/>
      <stop offset="0.55" stop-color="${c.contourPeak}" stop-opacity="${a2}"/>
      <stop offset="0.82" stop-color="${c.contour}" stop-opacity="${a3}"/>
      <stop offset="1" stop-color="${c.contour}" stop-opacity="${a4}"/>
    </linearGradient>
    <radialGradient id="glow" cx="300" cy="265" r="265" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="${c.deep}" stop-opacity="${c.glow}"/>
      <stop offset="1" stop-color="${c.deep}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="600" height="530" fill="url(#glow)"/>
  <g fill="none" stroke="url(#cg)" stroke-linecap="round" stroke-linejoin="round">${paths}</g>`;
}

// ---------------------------------------------------------------------------
// Header

function header(c) {
  const W = 1280;
  const H = 440;
  const prompt = 'ctrlnate@github:~$ ';
  const cmd = 'whoami';
  const cw = 10.8; // forced mono advance via textLength
  const px = 72;
  const cmdX = px + prompt.length * cw;
  const cmdW = cmd.length * cw;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-labelledby="t d">
  <title id="t">Nate Broughton</title>
  <desc id="d">Operator, technologist, and occasional student.</desc>
  <style>
    .in { animation: in 0.9s cubic-bezier(.2,.7,.2,1) both; }
    .d1 { animation-delay: 0.9s; } .d2 { animation-delay: 1.05s; } .d3 { animation-delay: 1.3s; } .d4 { animation-delay: 1.45s; }
    @keyframes in { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
    @media (prefers-reduced-motion: reduce) { .in { animation: none; } }
  </style>
  <defs>
    <clipPath id="frame"><rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="18"/></clipPath>
    <clipPath id="type"><rect x="${cmdX}" y="60" height="40" width="0">
      <animate attributeName="width" from="0" to="${cmdW + 2}" begin="0.35s" dur="0.6s" calcMode="discrete" values="0;${cw};${cw * 2};${cw * 3};${cw * 4};${cw * 5};${cmdW + 2}" fill="freeze"/>
    </rect></clipPath>
  </defs>
  <g clip-path="url(#frame)">
    <rect width="${W}" height="${H}" fill="${c.bg}"/>
    <g transform="translate(756 -30) scale(0.96)">${contours(c)}</g>
  </g>
  <rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="18" fill="none" stroke="${c.line}"/>

  <g font-family="${MONO}" font-size="18">
    <text x="${px}" y="86" fill="${c.faint}" textLength="${prompt.length * cw}" lengthAdjust="spacingAndGlyphs" xml:space="preserve">${prompt}</text>
    <text x="${cmdX}" y="86" fill="${c.soft}" textLength="${cmdW}" lengthAdjust="spacingAndGlyphs" clip-path="url(#type)">${cmd}</text>
    <rect y="70" width="10" height="21" fill="${c.blue}" x="${cmdX}">
      <animate attributeName="x" begin="0.35s" dur="0.6s" calcMode="discrete" values="${[0, 1, 2, 3, 4, 5, 6].map((i) => cmdX + i * cw + (i === 6 ? 4 : 0)).join(';')}" fill="freeze"/>
      <animate attributeName="opacity" values="1;1;0;0" keyTimes="0;0.5;0.5;1" dur="1.1s" repeatCount="indefinite"/>
    </rect>
  </g>

  <g font-family="${SANS}" font-weight="800" fill="${c.fg}" letter-spacing="-4">
    <text class="in d1" x="${px - 4}" y="204" font-size="108">Nate</text>
    <text class="in d2" x="${px - 4}" y="306" font-size="108">Broughton<tspan fill="${c.blue}">.</tspan></text>
  </g>
  <g font-family="${SANS}" font-size="27" fill="${c.muted}">
    <text class="in d3" x="${px}" y="372">Operator, technologist, and occasional student.</text>
  </g>
</svg>
`;
}

for (const [mode, c] of Object.entries(themes)) {
  write(`header-${mode}.svg`, header(c));
}

console.log('Wrote profile art to', out);
