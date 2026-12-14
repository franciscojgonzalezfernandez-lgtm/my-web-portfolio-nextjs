# Gear assets

Everything under `public/os/gear/` is generated. Nothing here runs in the build
or ships to the site; it is the recipe for the binary files.

| Asset | Made by |
| --- | --- |
| `rider.glb`, `santa.glb` | `build-models.mjs` from `skier.glb` / `christmas.glb` in [asierbayonOS](https://github.com/asierbayon/asierbayonOS) (WTFPL) |
| head texture inside `rider.glb` | `head-texture.html` (canvas, saved as JPEG) |
| `backpack.glb`, `beanie.glb`, `airbag.wav`, `matterhorn.webp`, `snow.webp` | copied unchanged from asierbayonOS |
| `items/*.webp`, `poster.webp`, `../doc-icons/gear.png` | `capture.mjs` driving `shots-page.tsx` |
| snowboards and bindings | not files: built at runtime in `components/os/gear/gear-board.ts` |

## Why the head is repainted

The reference head texture is a photograph of its author's face. This site is
not his, so `build-models.mjs` replaces it with a painted balaclava and removes
the hair mesh. Do not copy `skier.glb` in unprocessed.

## Regenerating

Tooling is not a dependency of the site. Install it somewhere outside the repo:

```bash
npm i playwright-core @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer
```

1. Open `head-texture.html` in a browser and save the canvas as `head.jpg`
   (`canvas.toDataURL("image/jpeg", 0.9)`).
2. `node build-models.mjs <asierbayonOS>/public/asier/gear public/os/gear head.jpg`
3. Copy `shots-page.tsx` to `app/gear-lab/shots/page.tsx`, run `npm run dev`, then
   `CHROME=<chromium binary> ORIGIN=http://localhost:3000 node capture.mjs public <tmp dir>`
   (needs `cwebp` on the PATH). Delete `app/gear-lab` afterwards.

Re-run step 3 whenever `gear-catalog.ts` gains an item or a colourway changes:
the inventory thumbnails are renders of the real model, so they cannot drift
from it unless this step is skipped.
