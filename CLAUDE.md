# TR Bakes: rules for changes

- Recipes follow their linked source on ingredients, amounts, step order, tin, temperature and time. No own tweaks.
- Write method text in short wording of your own; never copy recipe text word for word.
- Keep each full source link visible. Only state a rating you have actually seen, and update the "seen on" date.
- Choose top-rated sources (weigh score and number of ratings). Cakes must be moist. Butter and sponge cake stay separate.
- No duplicate recipes and no contradictions between tips, add-ons and method.
- Add-ons stay labelled as not from the source.
- Trending: only current bakes, avoid ratings under 4.5. Keep `trendCat` in the same order as `trending`.
- Presets in `items` must match each recipe's source oven. A new recipe needs an entry in `items`, `recipes` and `cats`.
- `app.js` refers to items by index (heat weighting, two-temperature notes, foil tip), so do not reorder `items`.
- Recipes stay at the top, converter below; opening a recipe shows its oven setting.
- Run `npm test` after every change.
