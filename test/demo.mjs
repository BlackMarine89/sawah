// Deterministic made-up year, used by the tests and the README images.
export function demoDays(end = '2026-12-24') {
  const last = Date.parse(`${end}T00:00:00Z`);
  let s = 7;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: 368 }, (_, i) => {
    const t = new Date(last - (367 - i) * 86400000), wd = t.getUTCDay();
    const season = 0.5 + 0.5 * Math.sin(i / 27 + 4);
    const lazy = (wd === 0 || wd === 6 ? 0.55 : 0.12) + (1 - season) * 0.42;
    const v = r() < lazy ? 0 : r() * 0.45 + season * 0.62;
    const level = v === 0 ? 0 : v < 0.38 ? 1 : v < 0.62 ? 2 : v < 0.82 ? 3 : 4;
    return { date: t.toISOString().slice(0, 10), count: level ? Math.round(v * 14) + 1 : 0, level };
  });
}
