# Contributing

Bug reports, fixes and new themes are welcome. There is nothing to install: you need Node 20 or newer.

```bash
npm test                      # run the tests
python3 -m http.server 8000   # then open http://localhost:8000
```

## Add a theme

1. Copy a block in [`src/themes.js`](src/themes.js), rename it, and change the colours. Every key is required.
2. In [`index.html`](index.html), add a button with `data-theme="your-theme"` and a `:root[data-t=your-theme]` rule for the page colours.
3. Look at it in the browser, then run `npm test`. The tests draw every theme automatically.
4. Open a pull request with a screenshot.

Good themes keep the four rice stages easy to tell apart and the text readable against the sky.

## Everything else

Keep the project free of dependencies and build steps. For a larger change, please open an issue first.
