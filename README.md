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
| `js/data.js` | Recipes, presets, categories, add-ons, trending |
| `js/app.js` | Conversion and page behaviour |
| `tests/smoke.test.js` | Checks the main calculations and recipe cards |
| `CLAUDE.md` | Content rules, read automatically by Claude Code |

## Conversion rule

Average the top and bottom heat (bottom counts for 65% for pizza, egg tarts, focaccia, ciabatta and baguette).
Subtract 10°C (15°F) for a dark, non-stick, glass or ceramic pan, and the same again for a large or deep bake.
Subtract 20°C (25°F) for fan, then round to the nearest 5. Where a source states its own fan figure that differs, that figure is used (`sourceFan` in `js/data.js`).
This is a rule of thumb and has not been oven-tested.

## Using it on a phone

The files need to be hosted on a web server (for example GitHub Pages or Cloudflare Pages).
Check you are happy to share the recipe content before making a site public.

## Monthly recipe refresh

This copy does not refresh itself. Once a month, edit `js/data.js` following the rules in `CLAUDE.md`, then run the tests.
