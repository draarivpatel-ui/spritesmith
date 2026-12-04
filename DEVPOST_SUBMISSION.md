# SpriteSmith - Devpost Submission

## Elevator pitch

SpriteSmith is an offline pixel-art sprite animator and sprite sheet forge that turns constraints into a creative interface. It combines a fixed 16-slot indexed palette, exact pixel grids, animation playback, live constraint checks, and byte-correct indexed PNG plus JSON atlas export in one static browser app.

## Links

- Live Demo: https://draarivpatel-ui.github.io/spritesmith/
- Repository: https://github.com/draarivpatel-ui/spritesmith

## 60-second judge demo script

- **0:00-0:12** Open the live demo and click **Run 30s Judge Demo**. The above-fold proof card loads the deterministic four-frame walk cycle, audits the indexed-16 palette, packs the atlas, verifies PNG CRCs and the zlib round trip, and reports an export-ready verdict.
- **0:12-0:20** Point out the **16 indexed slots** badge, the **16 x 16** grid badge, the fixed palette, and the frame timeline. Select the **Pencil** tool and palette slot 7, then paint on an empty canvas pixel.
- **0:20-0:29** Click **Duplicate** in the timeline actions. A copy appears after the selected frame, and the frame metadata updates to five total frames.
- **0:29-0:39** Click **Play**. The canvas animates through the timeline, the play button becomes **Pause**, and the time readout advances. Adjust **Timeline fps** to show frame durations update.
- **0:39-0:52** In **Forge sheet**, keep **Horizontal strip**, max width `128`, and padding `0`, then click **Forge sheet**. With five frames, the sheet statistics read `80 x 16px | 5 x 1 cells | 5 frames | padding 0px`, the sheet preview updates, the atlas preview refreshes, and both download buttons enable.
- **0:52-1:00** Click **Download PNG** and **Download JSON**. Close on the honesty constraint: the exported PNG is a real indexed-color file generated locally, and the app makes no network calls.

## Inspiration

Pixel art is at its best when constraints are visible. SpriteSmith was built as a small offline forge for the kind of sprite work that usually gets scattered across a paint program, a text editor, and hand-written atlas math.

The goal was to make the constraint system itself feel creative: a fixed palette, exact pixels, visible frames, and export math that can be inspected instead of trusted blindly.

## What it does

SpriteSmith draws and animates sprites on 8 x 8, 16 x 16, or 32 x 32 grids. It uses a fixed 16-slot indexed palette where slot 0 is transparent. The editor includes pencil, eraser, fill, and picker tools, onion skin for previous and next frames, frame add, duplicate, and delete controls, playback from 1 to 16 frames per second, and undo and redo.

The forge packs frames into a horizontal strip or grid. It shows exact dimensions, rows, columns, frame count, and padding before export. The app downloads a real indexed-color PNG and a deterministic JSON atlas containing frame rectangles, durations, and pivot metadata.

A live constraint checker reports palette violations, fractional off-grid origin metadata, empty frames, and sheet overflow over the chosen maximum width. Every violation includes a recovery hint.

## How we built it

The app is plain HTML, CSS, JavaScript, and Canvas. It has no runtime dependencies, accounts, keys, network service, tracking, or build step. The model code is split into small ES modules for the palette, frames, timeline, packing, atlas generation, and PNG encoding.

The PNG writer is implemented in the repository. It emits a color type 3 indexed PNG with a 16-entry PLTE chunk and a 16-entry tRNS chunk. Scanlines use filter zero, then a valid zlib stream made from stored deflate blocks. This favors deterministic simplicity over small file size.

Sheet packing uses exact integer formulas. Horizontal output is `n*w + (n-1)*p` pixels wide. Grid output derives columns from the maximum width, then derives rows and exact dimensions. Frame rectangles never overlap because padding is outside each frame rectangle.

## Challenges

The main technical challenge was making the export honest instead of merely visual. Drawing colored squares in Canvas is easy. Producing a valid indexed PNG with correct chunk CRCs, alpha transparency, exact frame rectangles, and deterministic bytes is stricter. The tests therefore check the generated file as a file format, not just as pixels on a canvas.

The second challenge was making constraints useful. A warning that only says something is wrong does not help a beginner. The checker names the exact problem and gives the next repair, such as snapping an origin to a whole pixel, painting or deleting an empty frame, or changing layout when the sheet is too wide.

The interface also had to stay compact without hiding important state. The final layout keeps the fixed palette, editor canvas, timeline, constraint panel, sheet preview, export buttons, and atlas preview visible in one working surface.

## Accomplishments

- Built a complete offline draw, animate, validate, pack, preview, and export loop.
- Added a one-click judge proof that verifies palette constraints, atlas packing, PNG CRCs, zlib structure, and exact pixel round trips above the fold.
- Implemented a real indexed-color PNG writer in the repository rather than relying on a screenshot trick.
- Generated deterministic JSON atlas output with frame rectangles, durations, pivots, and explicit export metadata.
- Kept the app free of accounts, keys, network calls, runtime dependencies, and build requirements.
- Added unit and browser-level verification for editing, packing, PNG bytes, CRCs, constraints, playback, and console hygiene.
- Included real 1440 by 900 browser screenshots and a narrated demonstration video.

## What we learned

Constraints are easier to understand when they are part of the interface rather than hidden export rules. Putting palette slots, sheet dimensions, overflow limits, empty-frame warnings, and the atlas preview beside the canvas makes the format teachable.

The work also showed how much correctness lives below the visual layer. A valid PNG is more than width, height, and pixels. Chunk order, filter bytes, zlib framing, Adler-32, and CRC-32 all have to agree before the export is trustworthy.

## What's next

Useful next steps are JSON project import, per-frame duration editing, transparent PNG visual diffing in the browser, sprite flipping and rotation helpers, additional packed-layout modes, optional compressed deflate output, and a tiny example game that consumes the exported atlas. A future version could also validate imported atlases against the same constraint checker.

## AI-assistance disclosure

AI coding assistance was used during implementation, debugging, test design, documentation, and video-production scripting. The pixel format, sheet math, PNG bytes, tests, screenshots, and final claims were checked against deterministic automated tests and real browser captures. Local voice synthesis was used for narration in the demo video.

## Local verification

Requires Node.js 22 or newer. The exact local test command is:

```bash
npm test
```

The `package.json` script runs `node --test tests/*.test.js`. A separate browser-level harness is available as `npm run test:browser`.
