// Generates profile/toolbox-{dark,light}.svg: every tool as an icon tile with
// its name underneath, grouped and laid out in the broughton.sh palette.
//
// Run with `node scripts/build-toolbox.mjs` (needs network access). Icons come
// from skillicons.dev where it has them. Tools it lacks get a matching tile
// with the mark from Simple Icons (or Devicon for Playwright).

import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'profile');

const SIMPLE_ICONS = 'https://cdn.jsdelivr.net/npm/simple-icons@16.41.0/icons';
const DEVICON = 'https://cdn.jsdelivr.net/gh/devicons/devicon@v2.17.0/icons';

// skill: a skillicons.dev id. si: a Simple Icons slug, with its colour per
// theme (some brand colours vanish on a dark tile). dev: a Devicon path.
const groups = [
  {
    title: 'Languages',
    tools: [
      ['TypeScript', { skill: 'ts' }],
      ['JavaScript', { skill: 'js' }],
      ['Python', { skill: 'python' }],
      ['PHP', { skill: 'php' }],
      ['Java', { skill: 'java' }],
      ['Kotlin', { skill: 'kotlin' }],
      ['Swift', { skill: 'swift' }],
      ['Go', { skill: 'go' }],
      ['Bash', { skill: 'bash' }],
      ['PowerShell', { skill: 'powershell' }],
    ],
  },
  {
    title: 'Web',
    tools: [
      ['React', { skill: 'react' }],
      ['Next.js', { skill: 'nextjs' }],
      ['Tailwind', { skill: 'tailwind' }],
      ['Astro', { skill: 'astro' }],
      ['HTML', { skill: 'html' }],
      ['CSS', { skill: 'css' }],
      ['Sass', { skill: 'sass' }],
      ['WordPress', { skill: 'wordpress' }],
    ],
  },
  {
    title: 'Backend & data',
    tools: [
      ['Node.js', { skill: 'nodejs' }],
      ['Prisma', { skill: 'prisma' }],
      ['PostgreSQL', { skill: 'postgres' }],
      ['Redis', { skill: 'redis' }],
      ['discord.js', { skill: 'discordjs' }],
    ],
  },
  {
    title: 'Testing & product',
    tools: [
      ['Playwright', { dev: 'playwright/playwright-original.svg', box: 128 }],
      ['Vitest', { skill: 'vitest' }],
      ['Stripe', { si: 'stripe', dark: '#7a73ff', light: '#635bff' }],
      ['PostHog', { si: 'posthog', dark: '#f9bd2b', light: '#1d4aff' }],
    ],
  },
  {
    title: 'Infra & ops',
    tools: [
      ['Docker', { skill: 'docker' }],
      ['Linux', { skill: 'linux' }],
      ['Windows', { skill: 'windows' }],
      ['Cloudflare', { skill: 'cloudflare' }],
      ['Vercel', { skill: 'vercel' }],
      ['AWS', { skill: 'aws' }],
      ['GitHub Actions', { skill: 'githubactions' }],
      ['Nix', { skill: 'nix' }],
    ],
  },
  {
    title: 'Homelab',
    tools: [
      ['Proxmox', { si: 'proxmox', dark: '#e57000', light: '#e57000' }],
      ['Unraid', { si: 'unraid', dark: '#f15a2c', light: '#f15a2c', scale: 8.5 }],
      ['Nginx', { skill: 'nginx' }],
      ['Tailscale', { si: 'tailscale', dark: '#ffffff', light: '#242424' }],
      ['WireGuard', { si: 'wireguard', dark: '#e8474f', light: '#88171a' }],
      ['Home Assistant', { si: 'homeassistant', dark: '#18bcf2', light: '#18bcf2' }],
      ['n8n', { si: 'n8n', dark: '#ff6d8f', light: '#ea4b71' }],
      ['Pterodactyl', { si: 'pterodactyl', dark: '#5b9be6', light: '#10539f' }],
      ['Raspberry Pi', { skill: 'raspberrypi' }],
    ],
  },
];

const themes = {
  dark: { bg: '#090b10', line: '#242932', fg: '#e5e8ef', muted: '#a6adbc', blue: '#568cff', tile: '#242938' },
  light: { bg: '#ffffff', line: '#e1e5ec', fg: '#24292f', muted: '#57606a', blue: '#2f6bf0', tile: '#F4F2ED' },
};

const SANS = `-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans', Helvetica, Arial, sans-serif`;
const MONO = `ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, 'Liberation Mono', monospace`;

const cache = new Map();
async function get(url) {
  if (!cache.has(url)) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`${res.status} fetching ${url}`);
    cache.set(url, await res.text());
  }
  return cache.get(url);
}

// Give each icon's ids a unique prefix so gradients don't collide.
let uid = 0;
function scope(svg) {
  const p = `i${uid++}-`;
  return svg
    .replace(/\bid="([^"]+)"/g, (_, id) => `id="${p}${id}"`)
    .replace(/url\(#([^)]+)\)/g, (_, id) => `url(#${p}${id})`)
    .replace(/href="#([^"]+)"/g, (_, id) => `href="#${p}${id}"`);
}

const inner = (svg) => svg.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');

async function icon(spec, mode, c) {
  if (spec.skill) {
    const svg = await get(`https://skillicons.dev/icons?i=${spec.skill}&theme=${mode}`);
    // The response wraps the icon's own 256x256 <svg> in a translate(0, 0) group.
    const g = inner(svg).trim();
    if (!g.startsWith('<g transform="translate(0, 0)">')) throw new Error(`Unexpected skillicons response for ${spec.skill}`);
    return scope(g);
  }
  const tile = `<rect width="256" height="256" rx="60" fill="${c.tile}"/>`;
  if (spec.si) {
    const svg = await get(`${SIMPLE_ICONS}/${spec.si}.svg`);
    const d = svg.match(/<path d="([^"]+)"/)[1];
    // Marks are drawn on a 24-unit grid; scale up wide, short ones.
    const k = spec.scale ?? 6;
    const o = 128 - 12 * k;
    return `${tile}<g transform="translate(${o} ${o}) scale(${k})"><path fill="${spec[mode]}" d="${d}"/></g>`;
  }
  const svg = await get(`${DEVICON}/${spec.dev}`);
  const s = 184 / spec.box;
  return `${tile}<g transform="translate(36 36) scale(${s})">${scope(inner(svg))}</g>`;
}

// Layout, in viewBox units. GitHub shows this at roughly 830px wide.
const W = 1000;
const PAD = 40;
const TILE = 58;
const COL = 92;
const GROUP_GAP = 36;
const ROW_H = 150;

function layout() {
  const placed = [];
  let x = PAD;
  let y = PAD;
  for (const g of groups) {
    const width = g.tools.length * COL;
    if (x > PAD && x + width > W - PAD + (COL - TILE)) {
      x = PAD;
      y += ROW_H;
    }
    placed.push({ ...g, x, y });
    x += width + GROUP_GAP;
  }
  return { placed, height: y + ROW_H - 10 + PAD - 20 };
}

function label(name, cx, y, c) {
  const words = name.split(' ');
  const lines = name.length > 12 && words.length > 1 ? [words.slice(0, -1).join(' '), words.at(-1)] : [name];
  return lines
    .map((l, i) => `<text x="${cx}" y="${y + i * 16}" text-anchor="middle" font-family="${SANS}" font-size="13.5" fill="${c.muted}">${l.replace(/&/g, '&amp;')}</text>`)
    .join('');
}

async function build(mode) {
  const c = themes[mode];
  const { placed, height } = layout();
  let body = '';
  for (const g of placed) {
    body += `<text x="${g.x + (COL - TILE) / 2}" y="${g.y + 6}" font-family="${MONO}" font-size="13" letter-spacing="1.5" fill="${c.blue}">${g.title.toUpperCase().replace(/&/g, '&amp;')}</text>`;
    for (const [i, [name, spec]] of g.tools.entries()) {
      const x = g.x + i * COL + (COL - TILE) / 2;
      const y = g.y + 24;
      body += `<svg x="${x}" y="${y}" width="${TILE}" height="${TILE}" viewBox="0 0 256 256" role="img" aria-label="${name}">${await icon(spec, mode, c)}</svg>`;
      body += label(name, x + TILE / 2, y + TILE + 22, c);
    }
  }
  const alt = groups.map((g) => `${g.title}: ${g.tools.map(([n]) => n).join(', ')}`).join('. ');
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${W} ${height}" width="${W}" height="${height}" role="img" aria-labelledby="t">
  <title id="t">${alt.replace(/&/g, '&amp;')}</title>
  <rect x="0.5" y="0.5" width="${W - 1}" height="${height - 1}" rx="18" fill="${c.bg}" stroke="${c.line}"/>
  ${body}
</svg>
`;
}

for (const mode of Object.keys(themes)) {
  writeFileSync(join(out, `toolbox-${mode}.svg`), await build(mode));
}
console.log('Wrote toolbox art to', out);
