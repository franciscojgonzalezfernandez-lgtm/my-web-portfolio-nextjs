# Gear assets

Everything under `public/os/gear/` is generated. Nothing here runs in the build
or ships to the site; it is the recipe for the binary files.

| Asset | Made by |
| --- | --- |
| `rider.glb`, `santa.glb` | `build-models.mjs` from `skier.glb` / `christmas.glb` in [asierbayonOS](https://github.com/asierbayon/asierbayonOS) (WTFPL) |
| head texture inside `rider.glb` | `face-level.html` then `face-texture.html`, from a photo of the site owner |
| `balaclava.jpg` | `head-texture.html` (knit base) then `balaclava.html` (owner's eyes through the slot, kiss print) |
| `backpack.glb`, `beanie.glb`, `airbag.wav`, `matterhorn.webp`, `snow.webp` | copied unchanged from asierbayonOS |
| `items/*.webp`, `poster.webp`, `../doc-icons/gear.webp` | `capture.mjs` driving `shots-page.tsx` |
| snowboards and bindings | not files: built at runtime in `components/os/gear/gear-board.ts` |

## Whose face it is

The reference head texture is a photograph of its author's face. This site is
not his, so `build-models.mjs` replaces it with the site owner's own face,
unwrapped from a selfie he supplied, and recolours hair, neck and ears to
match. Do not copy `skier.glb` in unprocessed, and do not commit the source
photo: only the unwrapped texture inside `rider.glb` ships.

`face-level.html` rotates the photo until the eyes are level. `face-texture.html`
maps the well-lit half of the face onto the head UV and mirrors it; its control
points (hairline, eyes, nose, mouth, chin, jaw edge, midline) are pixel
positions in the levelled photo and must be re-picked for a different photo.

## Regenerating

Tooling is not a dependency of the site. Install it somewhere outside the repo:

```bash
npm i playwright-core @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer
```

1. Put the photo next to `face-level.html` as `selfie.jpg`, save its canvas as
   `derot.jpg`, then save the canvas of `face-texture.html?flip` as `head.jpg`.
   For the mask: save `head-texture.html` as `balaclava-old.jpg`, then
   `balaclava.html` as `public/os/gear/balaclava.jpg`.
2. `node build-models.mjs <asierbayonOS>/public/asier/gear public/os/gear head.jpg`
3. Copy `shots-page.tsx` to `app/gear-lab/shots/page.tsx`, run `npm run dev`, then
   `CHROME=<chromium binary> ORIGIN=http://localhost:3000 node capture.mjs public <tmp dir>`
   (needs `cwebp` on the PATH). Delete `app/gear-lab` afterwards.

Re-run step 3 whenever `gear-catalog.ts` gains an item or a colourway changes:
the inventory thumbnails are renders of the real model, so they cannot drift
from it unless this step is skipped.
