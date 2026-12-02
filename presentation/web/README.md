# ACRDL presentation deck

Next.js slide deck for the CS 4212 final project **Automated Code Review and Program Repair System Using Deep Learning** (Abdoullah Ndao, December 2026).

## Run

```bash
npm install
npm run dev
```

Open http://localhost:3000.

```bash
npm run build   # production build
npm start       # serve the production build
```

## Navigation

| Key | Action |
|---|---|
| `→`, `↓`, `Space`, `PageDown` | next slide |
| `←`, `↑`, `PageUp` | previous slide |
| `Home` / `End` | first / last slide |
| `O` (or `G`) | toggle slide overview; `Esc` closes it |

On-screen previous/next buttons, a slide counter and a progress bar are also available. The deck scales to fit the browser window.

## Editing content

All slide text and every reported number live in [`src/content.ts`](src/content.ts). Nothing in the components is slide-specific. Edit a table row there to update a result; add or reorder a `Slide` object to add or move a slide. The `slides` array is in talk order: idea, problem, research questions, approach, system, evidence/model, data/labels, experiments, results, limitations, conclusion and reproducibility.

Results provenance is documented at the top of that file:

- Main comparison, per-subset, ablation and bootstrap tables: `results/underspec_entropy_check/summary.md` — **interim** results, labelled as such in the deck. `results/final/` was empty when the deck was built.
- Wording intervention (RQ5): `results/wording_full/summary.json` — **final** results.
- Dataset and system figures: `report/report.md` and the repository README.

## Structure

```
src/content.ts                  all slide text and numbers
src/app/layout.tsx              metadata and root layout
src/app/page.tsx                page entry point
src/app/globals.css             theme and slide styles
src/components/Deck.tsx         navigation, scaling, overview grid
src/components/SlideRenderer.tsx  layout renderers
```
