# Puzzle Quest — Setup Guide

A lightweight, framework-free image jigsaw puzzle PWA. No backend required.

## 1. Folder structure

```
puzzle-game/
├── index.html
├── manifest.json
├── service-worker.js
├── css/style.css
├── js/ (config, storage, levels, puzzle, ui, app)
├── data/categories.json   ← you edit this
├── images/<CategoryName>/01.webp, 02.webp, ...
└── icons/icon-192.png, icon-512.png
```

## 2. Adding your own images

- Put images inside `images/<CategoryName>/`.
- Name them with a number, e.g. `01.webp`, `02.webp`, `03.webp` ...
  `.jpg`, `.jpeg`, and `.png` also work — `.webp` is recommended for
  smaller file sizes.
- **The number in the filename is what matters, not where you list it in
  `categories.json`.** The game reads the number out of each filename,
  sorts the images by that number, and unlocks them in that order.
- **You don't need every number 1–10 to exist.** A category can use
  `01`, `04`, `06` — the game unlocks them in that order (01 first, then
  04, then 06) without requiring the missing numbers in between.
- **The number also sets difficulty.** Grid size scales with the number
  in the filename (roughly 3×3 at low numbers up to 12×12 at higher
  ones) — so a category with only one image named `06.jpg` still gets
  the harder difficulty implied by "6", even though it's the only (and
  therefore first-unlocked) puzzle in that category.
- A category with 5 images has exactly 5 levels — you never need
  placeholder images for missing levels.
- Any aspect ratio is fine (square, landscape, portrait). The puzzle board
  always matches your image's original shape — nothing is cropped, stretched,
  or forced into a square.

## 3. Editing `data/categories.json`

This file is the single source of truth for every category — the game code
never hard-codes category names.

```json
{
  "categories": [
    {
      "id": "nature",
      "name": "Nature",
      "thumbnail": "images/Nature/01.webp",
      "images": [
        "images/Nature/01.webp",
        "images/Nature/02.webp",
        "images/Nature/03.webp"
      ]
    }
  ]
}
```

- **Add a category**: copy the block above, give it a new unique `id`,
  a `name`, a `thumbnail`, and its `images` array.
- **Rename a category**: change `"name"` only — `id` should stay the same
  (it's used internally to track progress, so changing it resets progress
  for that category).
- **Add/remove images**: add or remove entries in the `images` array
  (and place/delete the actual files in `images/<CategoryName>/`).
- **Reorder levels**: reorder the entries inside `images` — order in the
  array is the level order.
- **Reorder categories**: reorder the objects inside the top-level
  `categories` array.

## 4. Difficulty & scoring

Open `js/config.js` to tune:

- `DIFFICULTY_GRID` — the NxN grid size for levels 1–10 (defaults to 3×3
  up to 12×12).
- `SCORING` — base score and penalties for time, moves, and hints.
- `HINT_DURATION_MS` — how long the hint overlay is shown.

## 5. Running it locally

Any static file server works — the app can't be opened via `file://`
because browsers block `fetch()` for local files. From inside the
`puzzle-game` folder, run one of:

```bash
python3 -m http.server 8000
# or
npx serve .
```

Then open `http://localhost:8000` in your browser.

## 6. Uploading to GitHub

1. Create a new repository on GitHub (e.g. `puzzle-game`).
2. Push the contents of this folder to the repository's root.
3. Commit and push.

## 7. Enabling GitHub Pages

1. In your repo, go to **Settings → Pages**.
2. Under "Build and deployment", choose **Deploy from a branch**.
3. Pick your main branch and the `/ (root)` folder, then save.
4. GitHub will give you a URL like
   `https://yourusername.github.io/puzzle-game/`.

All paths in this project are relative, so it works correctly whether it's
hosted at a domain root or under a subpath like the one above.

## 8. Verifying the PWA works

1. Open your GitHub Pages URL on a phone or in Chrome DevTools' mobile view.
2. You should see an "Install app" / "Add to Home Screen" prompt.
3. Turn on airplane mode after visiting once — the app should still open
   (offline support via the service worker).
4. In Chrome DevTools → Application tab, confirm the manifest and service
   worker both show no errors.

## 9. Packaging for Android with PWABuilder

1. Go to [pwabuilder.com](https://www.pwabuilder.com).
2. Enter your GitHub Pages URL and let it analyze the site.
3. Fix any manifest/service-worker warnings it flags (this project ships
   with a valid manifest and service worker already).
4. Choose the Android package option and download the generated APK/AAB.
5. You can update the web app anytime afterward without rebuilding the
   Android package, since it loads your hosted site.

## Notes

- The 5 sample images included (`images/Nature`, `images/Travel`) are
  simple placeholder graphics with different aspect ratios so you can see
  the puzzle working immediately. Replace them with your own photos.
- Progress is stored per-device in the browser's `localStorage` — there's
  no account system or server, by design.
