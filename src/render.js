// Pure function: contribution days in, one self-contained animated SVG out.
import { toWeeks, summarise } from './data.js';
import { themes } from './themes.js';

export { themes };

const W = 1000, H = 440;
const DEPTH = [15, 17, 19, 21, 23, 26, 29]; // paddy depth per terrace, back to front
const WALL = 9;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const n = (v) => String(Math.round(v * 10) / 10);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const comma = (v) => String(v).replace(/\B(?=(\d{3})+$)/g, ',');
const plural = (v, word) => `${comma(v)} ${word}${v === 1 ? '' : 's'}`;

function random(seed) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Terrace geometry. k = terrace (0 back .. 6 front), u = position along it (0..1).
const inset = (k) => 104 - k * 13;
const px = (k, u) => inset(k) + u * (W - 2 * inset(k));
const TOP = DEPTH.map((_, k) => 176 + DEPTH.slice(0, k).reduce((a, d) => a + d + WALL, 0));
const back = (k, u) => TOP[k] + 8 * Math.sin(u * 8.2 + 0.6 + k * 0.16) + 3.4 * Math.sin(u * 19 + k * 0.3);
const front = (k, u) => back(k, u) + DEPTH[k];

function edge(fn, k, from = 0, to = 1, steps = 53) {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const u = from + ((to - from) * i) / steps;
    return `${n(px(k, u))} ${n(fn(k, u))}`;
  });
}

function tuft(level, x, y, s) {
  if (level === 1) return [`M${n(x)} ${n(y)}l${n(-1.2 * s)} ${n(-3.4 * s)}M${n(x)} ${n(y)}l${n(1.2 * s)} ${n(-3.6 * s)}`, ''];
  const h = [0, 0, 5.4, 7.6, 8][level] * s;
  const blades = `M${n(x)} ${n(y)}q${n(-0.4 * s)} ${n(-h * 0.7)} ${n(-2.2 * s)} ${n(-h * 0.85)}M${n(x)} ${n(y)}v${n(-h)}M${n(x)} ${n(y)}q${n(0.4 * s)} ${n(-h * 0.7)} ${n(2.2 * s)} ${n(-h * 0.85)}`;
  const tip = level === 4
    ? `M${n(x)} ${n(y - h)}q${n(1.8 * s)} ${n(-1.4 * s)} ${n(2.8 * s)} ${n(1.8 * s)}M${n(x - 2.2 * s)} ${n(y - h * 0.85)}q${n(-1.6 * s)} ${n(-0.6 * s)} ${n(-1.9 * s)} ${n(1.9 * s)}`
    : `M${n(x)} ${n(y - h * 0.45)}v${n(-h * 0.5)}`;
  return [blades, tip];
}

/** One symbol per terrace and level holds a whole paddy of rice, so the file stays small. */
function riceSymbols(cols, t) {
  let out = '';
  for (let k = 0; k < 7; k++) {
    const w = (W - 2 * inset(k)) / cols, d = DEPTH[k], s = 0.72 + k * 0.07;
    for (let level = 1; level <= 4; level++) {
      const rows = level === 1 ? 2 : 3, across = Math.min(level === 1 ? 2 : 3, Math.max(2, Math.round(w / 5)));
      let a = '', b = '';
      for (let r = 0; r < rows; r++) for (let c = 0; c < across; c++) {
        const [p, q] = tuft(level, (w * (c + 0.5 + (r % 2 ? 0.14 : -0.14))) / across, (d * (r + 0.85)) / rows, s);
        a += p; b += q;
      }
      const [blade, hi] = t.rice[level - 1];
      out += `<g id="r${k}${level}"><path d="${a}" stroke="${blade}"/>${b && `<path d="${b}" stroke="${hi}"${level === 4 ? ' stroke-width="1.7"' : ''}/>`}</g>`;
    }
  }
  return out;
}

const gradient = (id, stops, extra = 'x2="0" y2="1"') =>
  `<linearGradient id="${id}" ${extra}>${stops.map((c, i) => `<stop offset="${n(i / (stops.length - 1))}" stop-color="${c}"/>`).join('')}</linearGradient>`;

function ridge(base, amp, freq, phase) {
  let d = `M0 ${H}`;
  for (let x = 0; x <= W; x += 20) d += `L${x} ${n(base + amp * Math.sin(x * freq + phase) + amp * 0.4 * Math.sin(x * freq * 2.7 + phase))}`;
  return `${d}L${W} ${H}Z`;
}

function palm(x, y, s, t, flip = 1) {
  const fronds = [[-26, -4], [-20, -15], [-5, -22], [13, -19], [25, -8], [21, 7], [-19, 8]]
    .map(([a, b]) => `M8 -62q${n(a * 0.5)} ${n(b - 7)} ${a} ${b}q${n(-a * 0.55)} ${n(-b * 0.35)} ${-a} ${-b}`).join('');
  return `<g transform="translate(${x} ${y}) scale(${s * flip} ${s})"><path d="M0 0Q-2 -34 8 -62" stroke="${t.trunk}" stroke-width="4" fill="none"/><path class="sway" d="${fronds}" fill="${t.palm}"/></g>`;
}

function sky(t, rnd) {
  const [x, y, r] = t.orbAt;
  let out = `<rect width="${W}" height="${H}" fill="url(#sky)"/>`;
  if (t.stars) for (let i = 0; i < 70; i++)
    out += `<circle cx="${n(rnd() * W)}" cy="${n(rnd() * 130)}" r="${n(0.5 + rnd() * 0.9)}" fill="#fff" opacity="${n(0.4 + rnd() * 0.6)}"${i % 3 ? '' : ` class="tw" style="animation-delay:-${n(rnd() * 4)}s"`}/>`;
  out += `<circle cx="${x}" cy="${y}" r="${r * 4.4}" fill="url(#glow)"/><circle cx="${x}" cy="${y}" r="${r}" fill="${t.orb}"/>`;
  const cloud = (cx, cy, s, dur) => `<g class="cloud" style="animation-duration:${dur}s"><path transform="translate(${cx} ${cy}) scale(${s})" d="M0 0q2 -13 17 -11q8 -14 25 -7q15 -6 20 7q16 0 16 11z" fill="${t.cloud}" opacity="${t.stars ? 0.28 : 0.6}"/></g>`;
  out += cloud(612, 70, 1, 46) + cloud(865, 48, 0.8, 60) + cloud(690, 34, 0.55, 74);
  // volcanoes
  out += `<path d="M330 215Q440 150 497 84q10 7 20 2q9 6 19 -1Q596 156 720 215Z" fill="${t.far}"/><path d="M660 215Q770 166 826 118q8 5 17 0Q900 166 1000 200V215Z" fill="${t.far}" opacity=".75"/>`;
  out += `<path class="smoke" d="M512 82q-9 -12 2 -21q11 -8 3 -19q15 9 7 21q-9 10 0 19z" fill="${t.mist}" opacity=".5"/>`;
  out += `<path d="${ridge(172, 9, 0.011, 1)}" fill="${t.mid}"/><rect y="146" width="${W}" height="46" fill="url(#mist)"/><path d="${ridge(186, 6, 0.018, 3.4)}" fill="${t.near}"/>`;
  return out;
}

/**
 * @param {{date:string,count:number,level:number}[]} days
 * @param {{user?:string, theme?:'day'|'sunset'|'night', animate?:boolean}} [options]
 */
export function render(days, { user = '', theme = 'day', animate = true } = {}) {
  const t = Object.hasOwn(themes, theme) ? themes[theme] : null;
  if (!t) throw new Error(`Unknown theme "${theme}". Pick one of: ${Object.keys(themes).join(', ')}`);
  const weeks = toWeeks(days);
  if (!weeks.length) throw new Error('No contribution days to draw');
  const cols = weeks.length, stats = summarise(weeks), rnd = random(user.toLowerCase());

  let field = '', water = '';
  const marks = {}, quiet = [];
  for (let k = 0; k < 7; k++) {
    // hillside and retaining wall under this terrace
    const wall = `M${edge(front, k).join('L')}L${n(px(k, 1) + 13)} ${n(front(k, 1) + WALL + 9)}L${n(px(k, 0) - 13)} ${n(front(k, 0) + WALL + 9)}Z`;
    field += `<path d="${wall}" fill="url(#wall)"/>`;
    const base = Array(5).fill(''), plants = ['', '', ''];
    let soil = '', wet = '';
    for (let c = 0; c < cols; c++) {
      const day = weeks[c][k], a = c / cols, b = (c + 1) / cols;
      const shape = `M${n(px(k, a))} ${n(back(k, a))}L${n(px(k, b))} ${n(back(k, b))}L${n(px(k, b))} ${n(front(k, b))}L${n(px(k, a))} ${n(front(k, a))}Z`;
      if (!day) { soil += shape; continue; }
      const spot = { x: px(k, (a + b) / 2), y: front(k, (a + b) / 2), k, c };
      if (day === stats.today) marks.today = spot;
      if (day === stats.best) marks.best = spot;
      base[day.level] += shape;
      if (day.level < 2) wet += shape;
      if (day.level) plants[c % 3] += `<use href="#r${k}${day.level}" x="${n(px(k, a))}" y="${n(back(k, (a + b) / 2))}"/>`;
      else if (k > 1 && c > 1 && c < cols - 2 && [weeks[c - 1][k], weeks[c + 1][k]].every((d) => d && !d.level)) quiet.push(spot);
    }
    field += `<g stroke="${t.bund}" stroke-width="1.3" stroke-linejoin="round">`;
    if (soil) field += `<path d="${soil}" fill="${t.soil}"/>`;
    base.forEach((d, l) => { if (d) field += `<path d="${d}" fill="${l ? t.rice[l - 1][2] : 'url(#water)'}"/>`; });
    if (wet) field += `<path d="${wet}" fill="url(#glint)"/>`;
    field += `</g><path d="M${edge(front, k).join('L')}" fill="none" stroke="${t.bund}" stroke-width="3"/>`;
    field += `<g fill="none" stroke-linecap="round" stroke-width="1.1">${plants.map((p, i) => p && `<g class="wind w${i}">${p}</g>`).join('')}</g>`;
  }

  // glints on open water and one duck family on a quiet stretch
  for (const s of quiet.filter(() => rnd() < 0.16).slice(0, 26))
    water += `<path class="tw" style="animation-delay:-${n(rnd() * 4)}s" d="M${n(s.x - 4)} ${n(s.y - DEPTH[s.k] * (0.3 + rnd() * 0.4))}h${n(5 + rnd() * 4)}" stroke="${t.glint}" stroke-width="1.2" stroke-linecap="round"/>`;
  const free = quiet.filter((s) => [marks.today, marks.best].every((m) => !m || Math.abs(m.c - s.c) > 2 || Math.abs(m.k - s.k) > 1));
  if (free.length) {
    const s = free[Math.floor(rnd() * free.length)];
    const duck = (x, y, z) => `<g transform="translate(${n(x)} ${n(y)}) scale(${z})"><path d="M-5 0q-2 -3 -3 -3q1 6 5 6h5q4 -1 3 -6a2.4 2.4 0 1 0 -4.4 1.2q-1 2.6 -5.6 1.8z" fill="#fffdf4"/><path d="M5.6 -4.2l3 .9l-3 .8z" fill="#f0912b"/></g>`;
    water += `<g class="duck">${duck(s.x + 6, s.y - DEPTH[s.k] * 0.45, 0.95)}${duck(s.x - 6, s.y - DEPTH[s.k] * 0.4, 0.6)}${duck(s.x - 14, s.y - DEPTH[s.k] * 0.4, 0.6)}</g>`;
  }

  // scarecrow on the best day, farmer on today
  let people = '';
  if (marks.best && marks.best !== marks.today) {
    const { x, y, k } = marks.best;
    people += `<g transform="translate(${n(x)} ${n(y - 3)}) scale(${n(0.85 + k * 0.06)})"><path d="M0 0V-25M-10 -18H10" stroke="#6b4a2a" stroke-width="1.8"/><path d="M-9 -20H9V-16.5L4.5 -16V-8H-4.5V-16L-9 -16.5Z" fill="#c8453b"/><circle cy="-23.5" r="3.4" fill="#f0d9a4"/><path d="M-7 -25L0 -31L7 -25Z" fill="#d9ab55"/></g>`;
  }
  if (marks.today) {
    const { x, y, k } = marks.today;
    people += `<g transform="translate(${n(x)} ${n(y - 2)}) scale(${n(0.9 + k * 0.07)})"><path d="M-2 0V-8M2 0V-8" stroke="#3b3a4c" stroke-width="2.2"/><path d="M-4 -7Q-4 -16 0 -16T4 -7Z" fill="#2f6fb0"/><path d="M3 -13L9 -9" stroke="#e0b287" stroke-width="1.7"/><path d="M9.5 -19V1" stroke="#7a5630" stroke-width="1.4"/><circle cy="-18" r="2.9" fill="#e0b287"/><path d="M-8.5 -18.5Q-3 -21 0 -26Q3 -21 8.5 -18.5Z" fill="#f0cd7c" stroke="#b98a3a" stroke-width=".6"/></g>`;
  }

  // month labels along the path in the foreground
  const starts = [];
  weeks.forEach((w, c) => {
    const first = w.find(Boolean);
    if (!first) return;
    const m = +first.date.slice(5, 7) - 1;
    if (m !== starts.at(-1)?.m) starts.push({ m, c });
  });
  const labels = starts
    .filter(({ c }, i) => c < cols - 1 && (starts[i + 1]?.c ?? cols) - c > 2)
    .map(({ m, c }) => `<text x="${n(px(6, c / cols) + 2)}" y="${H - 11}">${MONTHS[m]}</text>`)
    .join('');

  let flies = '';
  if (t.stars) for (let i = 0; i < 24; i++) flies += `<circle class="fly" style="animation-delay:-${n(rnd() * 7)}s" cx="${n(40 + rnd() * 920)}" cy="${n(190 + rnd() * 210)}" r="1.7" fill="#f7ff9a"/>`;
  const bird = (x, y, s) => `<path transform="translate(${x} ${y}) scale(${s})" d="M-9 -3Q-4 -7 0 0Q4 -7 9 -3Q4 -4 0 3Q-4 -4 -9 -3Z" fill="${t.bird}"/>`;

  const title = user ? `${user}'s sawah` : 'sawah';
  const line = [plural(stats.total, 'contribution'), plural(stats.harvest, 'harvest day'), `${comma(stats.streak)}-day best streak`].join('  ·  ');
  const css = `text{font-family:ui-rounded,"SF Pro Rounded","Segoe UI",system-ui,sans-serif}` + (animate ? `
@media (prefers-reduced-motion:no-preference){
.wind{animation:wind 3.6s ease-in-out infinite alternate}.w1{animation-delay:-1.2s}.w2{animation-delay:-2.4s}
.tw{animation:tw 4s ease-in-out infinite}.cloud{animation:drift 50s ease-in-out infinite alternate}
.birds{animation:fly 34s linear infinite}.duck{animation:swim 9s ease-in-out infinite alternate}
.fly{animation:glow 7s ease-in-out infinite}.smoke{animation:tw 7s ease-in-out infinite}
.sway{animation:sway 5s ease-in-out infinite alternate;transform-origin:8px -62px}}
@keyframes wind{from{transform:translateX(-.7px)}to{transform:translateX(.9px)}}
@keyframes tw{50%{opacity:.12}}
@keyframes drift{from{transform:translateX(-45px)}to{transform:translateX(45px)}}
@keyframes fly{from{transform:translate(-160px,30px)}to{transform:translate(1160px,-34px)}}
@keyframes swim{from{transform:translateX(-4px)}to{transform:translateX(5px)}}
@keyframes glow{0%,100%{opacity:0;transform:translate(0,0)}50%{opacity:1;transform:translate(12px,-14px)}}
@keyframes sway{from{transform:rotate(-2.5deg)}to{transform:rotate(3deg)}}` : '');

  const [ox, oy, or] = t.orbAt;
  const hill = `M0 ${H}V214Q50 196 ${n(px(0, 0) - 12)} ${n(back(0, 0) - 2)}L${edge(back, 0).map((p) => { const [x, y] = p.split(' '); return `${x} ${n(y - 5)}`; }).join('L')}Q950 190 ${W} 208V${H}Z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-labelledby="t d">
<title id="t">${esc(title)}</title><desc id="d">${esc(line)}, drawn as a rice terrace. Made with github.com/BlackMarine89/sawah</desc>
<style>${css}</style>
<defs>${gradient('sky', t.sky, `gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="0" y2="190"`)}${gradient('water', t.water, `gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="170" y2="400"`)}${gradient('wall', t.wall)}${gradient('hill', t.hill)}
<linearGradient id="mist" x2="0" y2="1"><stop stop-color="${t.mist}" stop-opacity="0"/><stop offset=".6" stop-color="${t.mist}" stop-opacity=".5"/><stop offset="1" stop-color="${t.mist}" stop-opacity="0"/></linearGradient>
<radialGradient id="glow"><stop stop-color="${t.glow}" stop-opacity=".85"/><stop offset=".35" stop-color="${t.glow}" stop-opacity=".3"/><stop offset="1" stop-color="${t.glow}" stop-opacity="0"/></radialGradient>
<radialGradient id="glint" gradientUnits="userSpaceOnUse" cx="${ox}" cy="270" r="250" gradientTransform="translate(${n(ox * 0.45)}) scale(.55 1)"><stop stop-color="${t.glint}" stop-opacity=".85"/><stop offset="1" stop-color="${t.glint}" stop-opacity="0"/></radialGradient>
<clipPath id="card"><rect width="${W}" height="${H}" rx="16"/></clipPath>${riceSymbols(cols, t)}</defs>
<g clip-path="url(#card)">${sky(t, rnd)}
<path d="${hill}" fill="url(#hill)"/>${palm(48, 232, 1, t)}${palm(78, 214, 0.72, t, -1)}${palm(954, 226, 0.95, t, -1)}
${field}${water}${people}
<g fill="#fff" fill-opacity=".72" font-size="11">${labels}</g>${flies}
<g class="birds">${bird(0, 120, 1)}${bird(-24, 129, 0.8)}${bird(-46, 121, 0.72)}</g>
<text x="28" y="44" font-size="25" font-weight="700" fill="${t.text}">${esc(title)}</text><text x="28" y="66" font-size="13.5" font-weight="500" fill="${t.sub}" xml:space="preserve">${esc(line)}</text>
</g></svg>
`;
}
