# TR Bakes

Baking recipes with an oven setting for each one, plus a top/bottom heat to fan oven converter.
Plain HTML, CSS and JavaScript. No build step and no dependencies.

## Run it

1. In VS Code, choose **File > Open Folder** and pick `tr-bakes`.
2. Install the recommended **Live Server** extension when VS Code offers it.
3. Right-click `index.html` and choose **Open with Live Server**.

Double-clicking `index.html` also works.

To run the tests (needs Node 18 or later): `npm test`, or **Terminal > Run Task > Run tests**.

## Files

| File | What it holds |
|---|---|
| `index.html` | Page layout |
| `css/styles.css` | Colours and layout, light and dark |
| `js/data.js` | All content: one entry per bake |
| `js/app.js` | Conversion, search, links, ticks, scaling |
| `sw.js`, `manifest.webmanifest`, `icons/` | Offline use and add-to-home-screen |
| `.github/workflows/pages.yml` | Tests, then publishes to GitHub Pages |
| `tests/smoke.test.js` | Checks the main calculations and recipe cards |
| `CLAUDE.md` | Content rules, read automatically by Claude Code |

## Conversion rule

Average the top and bottom heat (bottom counts for 65% for pizza, egg tarts, focaccia, ciabatta and baguette).
Subtract 10°C (15°F) for a dark, non-stick, glass or ceramic pan, and the same again for a large or deep bake.
Subtract 20°C (25°F) for fan, then round to the nearest 5. Where a source states its own fan figure that differs, that figure is used (`sourceFan` in `js/data.js`).
This is a rule of thumb and has not been oven-tested.

## Website and phone

The site is at https://roach76.github.io/tr-bakes/ and the repository is public.
Each push to `main` runs the tests and publishes only if they pass.

On a phone, open the site and choose **Add to Home screen** from the browser menu.
Once it has loaded, it also opens without a signal.

## Kitchen extras

Search, a link to each recipe, ticks for ingredients and steps (saved on that device), keep screen on,
scaling, and grams for cup measures. Scaled amounts and grams are extras, not from the recipe sources;
cup weights come from King Arthur Baking's ingredient weight chart.

## Backups

- **GitHub** holds everything that has been committed and pushed.
- **OneDrive** `Backups\TR Bakes` gets a dated zip of the whole folder, history included, from `tools/backup.js`.
  The Windows scheduled task "TR Bakes backup" runs it every hour while you are signed in; it saves only when something changed and keeps the newest 60.
- To restore, unzip a copy into a new empty folder. If you move the project, or use another computer, create the task again.

## Monthly recipe refresh

This copy does not refresh itself. Once a month, edit `js/data.js` following the rules in `CLAUDE.md`, then run the tests.
