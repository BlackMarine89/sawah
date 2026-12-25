<p align="center">
  <a href="https://blackmarine89.github.io/sawah/">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="assets/night.svg">
      <img alt="A GitHub contribution graph drawn as an animated rice terrace" src="assets/day.svg">
    </picture>
  </a>
</p>

<h1 align="center">🌾 Sawah</h1>

<p align="center">Your GitHub year, as a living rice terrace.<br>
<b><a href="https://blackmarine89.github.io/sawah/">Try it with your username →</a></b></p>

*Sawah* is Indonesian for a flooded rice field. Every paddy is one day of your contribution graph:

| | |
|---|---|
| 💧 Flooded paddy | a quiet day |
| 🌱 Seedlings → 🌿 lush rice | a busier day |
| 🌾 Golden rice | your busiest days, ready to harvest |
| 👒 The farmer | stands on today |
| 🧑‍🌾 The scarecrow | guards your best day of the year |
| 🦆 The ducks | swim where you took a break |

The rice sways, the clouds drift, and at night the fireflies come out. Rest days are part of the view.

## Put it on your profile

**1.** In your profile repository (the one named after you), create `.github/workflows/sawah.yml`:

```yaml
name: Sawah
on:
  schedule: [{ cron: "17 3 * * *" }] # every day
  workflow_dispatch:
permissions:
  contents: write
jobs:
  plant:
    runs-on: ubuntu-latest
    steps:
      - uses: BlackMarine89/sawah@v1
```

**2.** Open the **Actions** tab, choose **Sawah**, and click **Run workflow**.

**3.** Add this to your README, replacing `USERNAME` everywhere:

```html
<a href="https://github.com/BlackMarine89/sawah">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/USERNAME/USERNAME/sawah/night.svg">
    <img alt="My GitHub year as a rice terrace" src="https://raw.githubusercontent.com/USERNAME/USERNAME/sawah/day.svg">
  </picture>
</a>
```

It follows each visitor's light or dark mode and replants itself every day.

## Themes

`day` and `night` are at the top of this page. This is `sunset`:

![Sunset theme](assets/sunset.svg)

## Options

| Input | Default | |
|---|---|---|
| `user` | repository owner | Whose contributions to draw |
| `themes` | `day,sunset,night` | Which files to generate |
| `branch` | `sawah` | Where the images live |
| `token` | the workflow's own token | Only needed for unusual setups |

Images go to their own single-commit branch, so your history stays clean. The action refuses to touch your default branch, or any branch it did not create.

To count private work, turn on *Include private contributions on my profile* in your GitHub settings. Only the counts are used.

## Command line

Needs Node 20 or newer.

```bash
npx github:BlackMarine89/sawah octocat --theme sunset
```

Set `GITHUB_TOKEN` to read from GitHub directly. Without it, the command line and the website use the public [github-contributions-api](https://github.com/grubersjoe/github-contributions-api).

## How it works

One pure function, [`render()`](src/render.js), turns a list of days into a single SVG of about 80 KB. There are no dependencies, no build step and no server, and the animation is plain CSS that respects *reduce motion*. The website and the action run the same code.

New themes are welcome: a theme is mostly one block of colours in [`src/themes.js`](src/themes.js). See [CONTRIBUTING.md](CONTRIBUTING.md).

<sub>The pictures on this page use made-up sample data. Not affiliated with GitHub.</sub>

## License

[MIT](LICENSE)
