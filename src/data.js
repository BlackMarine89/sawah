// Fetching and normalising contribution data. Runs in Node and in the browser.

const LEVELS = { NONE: 0, FIRST_QUARTILE: 1, SECOND_QUARTILE: 2, THIRD_QUARTILE: 3, FOURTH_QUARTILE: 4 };
const DAY = 86400000;

export function checkUser(name) {
  const user = String(name ?? '').trim().replace(/^@/, '');
  if (!/^[a-z\d](?:[a-z\d_-]{0,38})$/i.test(user)) throw new Error(`"${user}" is not a valid GitHub username`);
  return user;
}

/** Days for one user, oldest first. With a token: GitHub GraphQL. Without: a public third-party API. */
export async function fetchDays(name, token) {
  const user = checkUser(name);
  return token ? fromGitHub(user, token) : fromPublicApi(user);
}

async function fromGitHub(login, token) {
  const query = `query($login:String!){user(login:$login){contributionsCollection{contributionCalendar{
    weeks{contributionDays{date contributionCount contributionLevel}}}}}}`;
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json', 'user-agent': 'sawah' },
    body: JSON.stringify({ query, variables: { login } }),
  });
  if (!res.ok) throw new Error(`GitHub API answered ${res.status}`);
  const body = await res.json();
  if (!body.data?.user) throw new Error(body.errors?.[0]?.message ?? `GitHub user "${login}" not found`);
  return body.data.user.contributionsCollection.contributionCalendar.weeks
    .flatMap((w) => w.contributionDays)
    .map((d) => ({ date: d.date, count: d.contributionCount, level: LEVELS[d.contributionLevel] ?? 0 }));
}

async function fromPublicApi(login) {
  const res = await fetch(`https://github-contributions-api.jogruber.de/v4/${login}?y=last`);
  if (res.status === 404) throw new Error(`GitHub user "${login}" not found`);
  if (res.status === 400) throw new Error(`The contributions API did not accept "${login}"`);
  if (!res.ok) throw new Error(`The contributions API answered ${res.status}. Try again in a minute.`);
  return (await res.json()).contributions;
}

/** Arrange days into up to 53 columns (weeks) of 7 rows (Sunday first). Missing days are null. */
export function toWeeks(days) {
  const clean = days
    .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d.date))
    .map((d) => ({
      date: d.date,
      count: Math.max(0, Number(d.count) || 0),
      level: Math.min(4, Math.max(0, Math.round(Number(d.level) || 0))),
    }))
    .sort((a, b) => (a.date < b.date ? -1 : 1));
  if (!clean.length) return [];
  const time = (d) => Date.parse(`${d.date}T00:00:00Z`);
  const start = time(clean[0]) - new Date(time(clean[0])).getUTCDay() * DAY;
  const weeks = [];
  for (const d of clean) {
    const i = Math.round((time(d) - start) / DAY);
    (weeks[Math.floor(i / 7)] ??= Array(7).fill(null))[i % 7] = d;
  }
  return Array.from(weeks, (w) => w ?? Array(7).fill(null)).slice(-53);
}

export function summarise(weeks) {
  const days = weeks.flat().filter(Boolean);
  let total = 0, run = 0, streak = 0, best = null;
  for (const d of days) {
    total += d.count;
    run = d.count ? run + 1 : 0;
    streak = Math.max(streak, run);
    if (d.count && (!best || d.count > best.count)) best = d;
  }
  return { total, streak, best, harvest: days.filter((d) => d.level === 4).length, today: days.at(-1) ?? null };
}
