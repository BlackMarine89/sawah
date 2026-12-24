#!/usr/bin/env node
import { writeFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { fetchDays, checkUser } from './data.js';
import { render, themes } from './render.js';

const help = `Usage: sawah <github-username> [--theme ${Object.keys(themes).join('|')}] [--out file.svg] [--no-motion]

Set GITHUB_TOKEN to read from GitHub directly instead of the public contributions API.`;

try {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { theme: { type: 'string', default: 'day' }, out: { type: 'string' }, 'no-motion': { type: 'boolean' }, help: { type: 'boolean', short: 'h' } },
  });
  if (values.help || !positionals.length) {
    console.log(help);
    process.exitCode = values.help ? 0 : 1;
  } else {
    const user = checkUser(positionals[0]);
    const svg = render(await fetchDays(user, process.env.GITHUB_TOKEN), { user, theme: values.theme, animate: !values['no-motion'] });
    const out = values.out ?? `sawah-${values.theme}.svg`;
    await writeFile(out, svg);
    console.log(`Planted ${out}`);
  }
} catch (e) {
  console.error(`sawah: ${e.message}`);
  process.exitCode = 1;
}
