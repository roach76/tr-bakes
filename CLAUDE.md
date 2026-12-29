# TR Bakes: rules for changes

- Recipes follow their linked source on ingredients, amounts, step order, tin, temperature and time. No own tweaks.
- Write method text in short wording of your own; never copy recipe text word for word.
- Keep each full source link visible. Only state a rating you have actually seen, and update the "seen on" date.
- Choose top-rated sources (weigh score and number of ratings). Cakes must be moist. Butter and sponge cake stay separate.
- No duplicate recipes and no contradictions between tips, add-ons and method.
- Add-ons stay labelled as not from the source. So do scaled amounts and cup-to-gram weights.
- Trending: only current bakes, avoid ratings under 4.5. Each `trending` entry has its own `cat`.
- Each bake is one entry in `bakes` (`js/data.js`); its presets must match its source oven. The fields are described at the top of that file.
- Keep each `id` unchanged once published: shared links and saved ticks use it.
- If a file is added to or removed from the site, update `FILES` in `sw.js` and the copy step in `.github/workflows/pages.yml`.
- Recipes stay at the top, converter below; opening a recipe shows its oven setting.
- Run `npm test` after every change.
