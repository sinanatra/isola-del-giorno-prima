<p align="center">
  <img src="https://github.com/user-attachments/assets/39575230-4074-4f3b-b1bb-3378af9fa139" width="30%" alt="Literary machine" />
  <img src="https://github.com/user-attachments/assets/9abd8aa0-72f7-4984-80c2-7b611374a4c8" width="30%" alt="Island map" />
  <img src="https://github.com/user-attachments/assets/1c4ac27a-53e5-41f7-833f-0057c5a4d9cc" width="30%" alt="Book browser" />
</p>

# L'Isola del Giorno Prima

Interactive installation built around Umberto Eco's *L'isola del giorno prima* (1994).
Live at [isoladelgiornoprima.com](https://isoladelgiornoprima.com).

## Pages

| Route      | Description                                                                                   |
| ---------- | --------------------------------------------------------------------------------------------- |
| `/`        | Padre Emanuele's metaphor machine: pull the cord to open three drawers of quotes from the novel. |
| `/isole`   | Island maps where each contour line is a chapter; also exports PNGs and MP4 videos.             |
| `/sfoglia` | Flip-book of scanned pages, loaded from Are.na.                                                |
| `/menu`    | Links to the pages above.                                                                      |

The site runs both on the web and on the exhibition kiosks: it works offline through a service
worker and reloads itself on errors, stalls or at a scheduled time (see `app/src/lib/config.js`).

## Structure

```
app/          SvelteKit site (static build)
  scripts/    data helpers (Are.na images, translations, archive images)
  src/lib/    components and logic, grouped by page
  static/     data files, images, SVG artwork
notebooks/    Python data pipeline
```

## Development

```bash
cd app
npm install
npm run dev
```

`npm run build` writes the static site to `app/build`. Pushing to `main` deploys it to GitHub Pages.

Useful URL flags: `?debug=1` shows a stats overlay; see `app/src/lib/config.js` for the others.

### Data scripts

| Command                 | Output                                                            |
| ----------------------- | ----------------------------------------------------------------- |
| `npm run arena`         | `static/arena.json`, page images for `/sfoglia` (needs `ARENA_CHANNEL` in `.env`) |
| `npm run translations`  | `src/lib/macchina/translations.json`, English fallbacks           |
| `npm run macchine`      | `static/macchine/*.webp`, from `assets/macchine/`                  |

### Notebooks

- `isola.ipynb` extracts objects from the novel (GLiNER) and scores them against the six
  exhibition topics (sentence-transformers), writing `app/static/isola.json`. Needs `isola.pdf`.
- `distance_field.ipynb` turns the island images in `notebooks/media/` into nested contour
  lines, writing `app/static/data/contours*.json` and `image*.jpg`.

The text, fonts and source images are not included in the repository.
