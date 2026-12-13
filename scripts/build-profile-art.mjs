// Generates the hand-drawn SVGs used by the profile README.
// Run with `node scripts/build-profile-art.mjs`. Output goes to profile/.
//
// Every image is written twice, once per GitHub theme, and the README picks
// one with <picture>. The palette matches broughton.sh.

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'profile');
mkdirSync(out, { recursive: true });

const themes = {
  dark: {
    bg: '#090b10',
    panel: '#0e121a',
    line: '#242932',
    fg: '#f5f6f9',
    muted: '#a6adbc',
    faint: '#5b6475',
    blue: '#568cff',
    soft: '#91b2ff',
    deep: '#2d73ff',
    warn: '#ff7b72',
    contour: '#2d73ff',
    contourPeak: '#5398ff',
    contourAlpha: [0, 0.47, 0.86, 0.66, 0],
    glow: 0.11,
  },
  light: {
    bg: '#ffffff',
    panel: '#f6f8fb',
    line: '#e1e5ec',
    fg: '#0d1117',
    muted: '#57606a',
    faint: '#9aa3b2',
    blue: '#2f6bf0',
    soft: '#285bba',
    deep: '#2f6bf0',
    warn: '#cf222e',
    contour: '#2f6bf0',
    contourPeak: '#2f6bf0',
    contourAlpha: [0, 0.3, 0.6, 0.42, 0],
    glow: 0.06,
  },
};

const SANS = `-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans', Helvetica, Arial, sans-serif`;
const MONO = `ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, 'Liberation Mono', monospace`;

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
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
  <desc id="d">Computing and cybersecurity at the University of Guelph. Building tools for elections, finance and online communities.</desc>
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
  <g font-family="${SANS}" font-size="23" fill="${c.muted}">
    <text class="in d3" x="${px}" y="360">Computing &amp; cybersecurity · University of Guelph</text>
    <text class="in d4" x="${px}" y="394">Building tools for elections, finance and online communities.</text>
  </g>
</svg>
`;
}

// ---------------------------------------------------------------------------
// Project cards

const CARD_W = 640;
const CARD_H = 380;

function card(c, { label, title, lines, tags, art, alt }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${CARD_W} ${CARD_H}" width="${CARD_W}" height="${CARD_H}" role="img" aria-labelledby="t">
  <title id="t">${esc(alt)}</title>
  <defs><clipPath id="frame"><rect x="0.5" y="0.5" width="${CARD_W - 1}" height="${CARD_H - 1}" rx="16"/></clipPath></defs>
  <g clip-path="url(#frame)">
    <rect width="${CARD_W}" height="${CARD_H}" fill="${c.bg}"/>
    <rect width="${CARD_W}" height="176" fill="${c.panel}"/>
    <line x1="0" y1="176.5" x2="${CARD_W}" y2="176.5" stroke="${c.line}"/>
    ${art(c)}
  </g>
  <rect x="0.5" y="0.5" width="${CARD_W - 1}" height="${CARD_H - 1}" rx="16" fill="none" stroke="${c.line}"/>
  <text x="36" y="220" font-family="${MONO}" font-size="15" letter-spacing="1.5" fill="${c.blue}">${esc(label)}</text>
  <text x="36" y="262" font-family="${SANS}" font-size="34" font-weight="700" letter-spacing="-0.8" fill="${c.fg}">${esc(title)} <tspan fill="${c.faint}" font-weight="400">↗</tspan></text>
  <g font-family="${SANS}" font-size="20" fill="${c.muted}">
    ${lines.map((l, i) => `<text x="36" y="${298 + i * 28}">${esc(l)}</text>`).join('\n    ')}
  </g>
  <text x="36" y="${CARD_H - 22}" font-family="${MONO}" font-size="14" fill="${c.faint}">${esc(tags.join('  /  '))}</text>
</svg>
`;
}

// Merkle tree: a receipt hash climbing to the published root.
function votingArt(c) {
  const levels = [8, 4, 2, 1];
  const top = 26;
  const gap = 38;
  const left = 300;
  const right = 610;
  const pos = levels.map((n, li) =>
    Array.from({ length: n }, (_, i) => ({
      x: left + ((i + 0.5) * (right - left)) / n,
      y: top + (levels.length - 1 - li) * gap,
    })),
  );
  const pathIdx = [5, 2, 1, 0];
  let edges = '';
  let nodes = '';
  for (let li = 0; li < levels.length - 1; li++) {
    pos[li].forEach((p, i) => {
      const parent = pos[li + 1][Math.floor(i / 2)];
      const hot = pathIdx[li] === i;
      edges += `<line x1="${p.x}" y1="${p.y}" x2="${parent.x}" y2="${parent.y}" stroke="${hot ? c.blue : c.line}" stroke-width="${hot ? 2 : 1.2}"/>`;
    });
  }
  pos.forEach((row, li) =>
    row.forEach((p, i) => {
      const hot = pathIdx[li] === i;
      const w = li === 0 ? 26 : 30;
      nodes += `<rect x="${p.x - w / 2}" y="${p.y - 9}" width="${w}" height="18" rx="5" fill="${hot ? c.blue : c.bg}" stroke="${hot ? c.blue : c.faint}" stroke-width="1.2">${
        hot
          ? `<animate attributeName="opacity" values="1;0.35;1" dur="2.4s" begin="${(li * 0.3).toFixed(1)}s" repeatCount="indefinite"/>`
          : ''
      }</rect>`;
    }),
  );
  return `
    <g font-family="${MONO}" font-size="14">
      <text x="36" y="58" fill="${c.faint}">receipt</text>
      <text x="36" y="84" fill="${c.fg}">7f3a·9e21·c91e</text>
      <text x="36" y="122" fill="${c.faint}">root</text>
      <text x="36" y="148" fill="${c.soft}">✓ included</text>
    </g>
    ${edges}${nodes}`;
}

// 13-week cash forecast with one short week flagged.
function ledgerArt(c) {
  const vals = [62, 70, 66, 78, 74, 58, 49, 34, 22, 41, 57, 68, 80];
  const base = 150;
  const x0 = 300;
  const bw = 16;
  const step = 23.5;
  const threshold = base - 38;
  let bars = '';
  vals.forEach((v, i) => {
    const low = v < 38;
    const x = x0 + i * step;
    bars += `<rect x="${x}" y="${base - v * 1.25}" width="${bw}" height="${v * 1.25}" rx="3" fill="${low ? c.warn : c.blue}" fill-opacity="${low ? 0.9 : 0.35 + i * 0.04}">
      <animate attributeName="height" from="0" to="${v * 1.25}" dur="0.7s" begin="${(0.08 * i).toFixed(2)}s" fill="freeze" calcMode="spline" keyTimes="0;1" keySplines="0.2 0.7 0.2 1"/>
      <animate attributeName="y" from="${base}" to="${base - v * 1.25}" dur="0.7s" begin="${(0.08 * i).toFixed(2)}s" fill="freeze" calcMode="spline" keyTimes="0;1" keySplines="0.2 0.7 0.2 1"/>
    </rect>`;
  });
  return `
    <g font-family="${MONO}" font-size="14">
      <text x="36" y="58" fill="${c.faint}">debits</text>
      <text x="214" y="58" fill="${c.fg}" text-anchor="end">4,180.00</text>
      <text x="36" y="84" fill="${c.faint}">credits</text>
      <text x="214" y="84" fill="${c.fg}" text-anchor="end">4,180.00</text>
      <line x1="36" y1="98" x2="214" y2="98" stroke="${c.line}"/>
      <text x="36" y="122" fill="${c.soft}">✓ balanced</text>
      <text x="36" y="148" fill="${c.faint}">wk 9: cash short</text>
    </g>
    <line x1="${x0 - 8}" y1="${base + 0.5}" x2="612" y2="${base + 0.5}" stroke="${c.line}"/>
    ${bars}
    <line x1="${x0 - 8}" y1="${threshold}" x2="612" y2="${threshold}" stroke="${c.warn}" stroke-dasharray="4 5" stroke-opacity="0.7"/>`;
}

// A git graph of feature branches merging back into main.
function alveusArt(c) {
  const y = 112;
  const branches = [
    [300, 360],
    [380, 450],
    [430, 520],
    [530, 600],
  ];
  let g = `<line x1="290" y1="${y}" x2="620" y2="${y}" stroke="${c.faint}" stroke-width="2"/>`;
  branches.forEach(([a, b], i) => {
    const by = i % 2 ? 46 : 62;
    g += `<path d="M${a} ${y} C${a + 18} ${y} ${a + 8} ${by} ${a + 30} ${by} L${b - 30} ${by} C${b - 8} ${by} ${b - 18} ${y} ${b} ${y}" fill="none" stroke="${c.blue}" stroke-width="2" stroke-opacity="${0.55 + i * 0.12}"/>`;
    g += `<circle cx="${(a + b) / 2}" cy="${by}" r="5" fill="${c.panel}" stroke="${c.blue}" stroke-width="2"/>`;
    g += `<circle cx="${b}" cy="${y}" r="7" fill="${c.blue}"/>`;
  });
  [290, 330, 410, 480, 560, 620].forEach((x) => {
    g += `<circle cx="${x}" cy="${y}" r="4.5" fill="${c.panel}" stroke="${c.faint}" stroke-width="2"/>`;
  });
  g += `<circle r="4" fill="${c.soft}"><animate attributeName="cx" from="290" to="620" dur="5s" repeatCount="indefinite"/><animate attributeName="cy" values="${y};${y}" dur="5s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.1;0.9;1" dur="5s" repeatCount="indefinite"/></circle>`;
  return `
    <g font-family="${MONO}" font-size="14">
      <text x="36" y="58" fill="${c.faint}">alveusgg/alveusgg</text>
      <text x="36" y="84" fill="${c.faint}">alveusgg/extension</text>
      <text x="36" y="122" fill="${c.soft}">12 merged PRs</text>
      <text x="36" y="148" fill="${c.faint}">open source</text>
    </g>
    ${g}`;
}

// Three stacked windows: ClubMail, CSA Jobs and csaonline.ca.
function csaArt(c) {
  const win = (x, y, name, delay) => `
    <g>
      <animateTransform attributeName="transform" type="translate" values="0 0;0 -4;0 0" dur="6s" begin="${delay}s" repeatCount="indefinite" calcMode="spline" keyTimes="0;0.5;1" keySplines="0.45 0 0.55 1;0.45 0 0.55 1"/>
      <rect x="${x}" y="${y}" width="150" height="112" rx="9" fill="${c.bg}" stroke="${c.line}"/>
      <line x1="${x}" y1="${y + 24.5}" x2="${x + 150}" y2="${y + 24.5}" stroke="${c.line}"/>
      <circle cx="${x + 13}" cy="${y + 12}" r="3.5" fill="${c.faint}"/>
      <circle cx="${x + 25}" cy="${y + 12}" r="3.5" fill="${c.faint}"/>
      <text x="${x + 38}" y="${y + 17}" font-family="${MONO}" font-size="11.5" fill="${c.muted}">${name}</text>
      <rect x="${x + 14}" y="${y + 38}" width="72" height="9" rx="4.5" fill="${c.blue}" fill-opacity="0.75"/>
      <rect x="${x + 14}" y="${y + 56}" width="118" height="7" rx="3.5" fill="${c.faint}" fill-opacity="0.45"/>
      <rect x="${x + 14}" y="${y + 70}" width="96" height="7" rx="3.5" fill="${c.faint}" fill-opacity="0.45"/>
      <rect x="${x + 14}" y="${y + 84}" width="108" height="7" rx="3.5" fill="${c.faint}" fill-opacity="0.45"/>
    </g>`;
  return `
    <g font-family="${MONO}" font-size="14">
      <text x="36" y="58" fill="${c.faint}">University of</text>
      <text x="36" y="84" fill="${c.faint}">Guelph CSA</text>
      <text x="36" y="122" fill="${c.soft}">3 platforms</text>
      <text x="36" y="148" fill="${c.faint}">built end to end</text>
    </g>
    ${win(296, 52, 'clubmail', 0)}${win(380, 30, 'jobs', 0.8)}${win(464, 46, 'csaonline.ca', 1.6)}`;
}

const cards = {
  voting: {
    label: '01 · ELECTIONS',
    title: 'CSA Voting',
    lines: ['The student union’s election platform,', 'down to verifiable voting receipts.'],
    tags: ['TypeScript', 'Elections', 'Cryptography'],
    art: votingArt,
    alt: 'CSA Voting: the student union’s election platform, down to verifiable voting receipts.',
  },
  ledger: {
    label: '02 · ACCOUNTING',
    title: 'Ledger',
    lines: ['Self-hosted accounting for Canadian', 'businesses and nonprofits.'],
    tags: ['TypeScript', 'PostgreSQL', 'Next.js'],
    art: ledgerArt,
    alt: 'Ledger: self-hosted accounting for Canadian businesses and nonprofits.',
  },
  alveus: {
    label: '03 · OPEN SOURCE',
    title: 'Alveus Sanctuary',
    lines: ['Merged work across the sanctuary’s', 'website and Twitch extension.'],
    tags: ['React', 'TypeScript', 'Open source'],
    art: alveusArt,
    alt: 'Alveus Sanctuary: merged work across the sanctuary’s website and Twitch extension.',
  },
  csa: {
    label: '04 · STUDENT UNION',
    title: 'CSA Guelph',
    lines: ['ClubMail, CSA Jobs and csaonline.ca,', 'built from the ground up.'],
    tags: ['WordPress', 'PHP', 'TypeScript'],
    art: csaArt,
    alt: 'CSA Guelph: ClubMail, CSA Jobs and csaonline.ca, built from the ground up.',
  },
};

for (const [mode, c] of Object.entries(themes)) {
  write(`header-${mode}.svg`, header(c));
  for (const [name, def] of Object.entries(cards)) write(`card-${name}-${mode}.svg`, card(c, def));
}

console.log('Wrote profile art to', out);
