<div align="center">
  <h1>paintscript</h1>
  <p><b>Paint by code: JavaScript lays simulated brush strokes, from thick oil paint to ink and watercolor-like washes, saved as a PNG and a timelapse GIF of the painting being made.</b></p>
</div>

<div align="center">

[![Version](https://img.shields.io/badge/version-0.5.0-blue.svg?style=flat-square)](./CHANGELOG.md) [![License](https://img.shields.io/badge/license-Apache%202.0-orange.svg?style=flat-square)](./LICENSE) [![npm](https://img.shields.io/npm/v/paintscript?style=flat-square&logo=npm&logoColor=white)](https://www.npmjs.com/package/paintscript) [![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6.svg?style=flat-square)](https://www.typescriptlang.org/) [![Bun](https://img.shields.io/badge/Bun-1.5-f9f1e1.svg?style=flat-square)](https://bun.sh/)

</div>

---

A painting is one simulated canvas. You paint it in passages: each passage is a short JavaScript script that mixes paint, loads brushes, and lays strokes, and it runs in a WebAssembly sandbox where it either lands whole or leaves no trace. The scripts are the record. Replaying them on a fresh canvas with the same seed reproduces its pixels, so every painting can also be filmed as a timelapse GIF. Bun and Node can compress the same pixels into different PNG bytes.

The paint behaves like real paint. Colors mix the way pigments do, so blue and yellow make green; opaque paint covers what is under it, and a glaze only tints it. The same paint goes on thick and textured like oil, or thinned and transparent like ink or a watercolor wash. Each brush is a bundle of bristles, so streaks, dry-brush breaks, and ridges come from the stroke itself. Wet paint blends into the next stroke, dry paint takes it cleanly, and thick paint catches the light. There are no shapes, fills, or gradients to call: every form in a painting is a stroke the script placed. The API is written for AI models to paint with, and works the same for a person writing JavaScript.

<p align="center">
  <img src="examples/low-tide/painting.png" alt="Low tide: a beach at sunset, posts leading out across wet sand to the sea, a beached boat, gulls in a gold and rose sky" width="49%">
  <img src="examples/low-tide/timelapse.gif" alt="Timelapse of the same painting being made, stroke by stroke" width="49%">
</p>
<p align="center"><i>Low tide</i>: six passages, about 5,400 strokes. <a href="examples/">The scripts</a> and their journal replay it exactly.</p>

<p align="center">
  <a href="examples/#city-rain"><img src="examples/city-rain/painting.png" alt="City rain: a Manhattan avenue in the rain at dusk, cabs and umbrellas on a road that mirrors the lights" height="220"></a>
  <a href="examples/#bamboo"><img src="examples/bamboo/painting.png" alt="Bamboo: a grove in ink after rain, one dark culm in front of paler groves fading into mist" height="220"></a>
  <a href="examples/#poppies"><img src="examples/still-life/painting.png" alt="Poppies: red, orange, and coral poppies and white anemones in a cobalt jug, painted with a palette knife" height="220"></a>
  <a href="examples/#mist"><img src="examples/mist/painting.png" alt="Mist: a millpond at sunrise in fog, elms on a spit, a heron at the point of a mud bar" height="220"></a>
  <a href="examples/#kingfisher"><img src="examples/kingfisher/painting.png" alt="Kingfisher on a willow branch over green water" height="220"></a>
</p>
<p align="center"><i>City rain</i> in watercolor, <i>Bamboo</i> in ink, <i>Poppies</i> with the palette knife, <i>Mist</i> in soft, close values, and <i>Kingfisher</i> with a dry brush catching the ridges of the feathers.</p>

> **This fork** builds on [cyanheads/paintscript](https://github.com/cyanheads/paintscript) 0.5.0, under the same Apache 2.0 license. It adds the [`wash()`](#float-a-wash) medium, the [scene kit](#build-a-scene-in-perspective), and the [Khuê Văn Các](examples/#khuê-văn-các) example. Paintings that use none of them repaint the same pixels. The `paintscript` package on npm is the original and has neither, so run this one from a clone.

## Quick start

Write a passage:

```js
// sky.js
palette('sky', mix(['#2b4f8c', 1], ['#f2efe6', 3]));   // 1 part blue to 3 white
palette('haze', mix(['#f2efe6', 4], ['#c98f5a', 1]));
brush('big', { type: 'flat', width: 48 });

for (let y = 30; y < 300; y += 34)
  stroke({ path: [[-30, y], [600, y + rand(-8, 8)], [1230, y + rand(-5, 5)]], brush: 'big', color: 'sky' });
for (let y = 300; y < 450; y += 30)
  stroke({ path: [[1230, y], [600, y + rand(-6, 6)], [-30, y]], brush: 'big', color: 'haze', load: 0.5 });
dry();
```

and another on top of it:

```js
// field.js
const grass = mix(['#3f6b2a', 3], ['#c9a227', 1]);
for (let i = 0; i < 400; i++) {
  const x = rand(0, 1200), y = rand(470, 900);
  stroke({ path: [[x, y], [x + rand(-6, 6), y - rand(20, 50)]], brush: { type: 'round', width: rand(3, 7) }, color: grass, end: 'flick' });
}
```

Run them in order onto one canvas:

```sh
npx paintscript run sky.js field.js --out painting.png --journal painting.jsonl --timelapse painting.gif --seed 7
```

```
canvas 1200×900, seed 7
sky.js: 13 strokes, 1 dries, 527 ms, 0% wet
field.js: 400 strokes, 0 dries, 104 ms, 6% wet
  · stroke directions across 400 strokes spread 6.0°
wrote painting.png
wrote painting.jsonl
wrote painting.gif (600×450, 151 frames, 10.8 s)
```

The line under `field.js` comes from the run review: the 400 grass strokes have a direction spread (circular standard deviation) of 6°, which is what a mechanical fill looks like. The review states counts and measurements and leaves the fix to the author. `paintscript vocabulary` prints the full script API as TypeScript declarations, written to go in a model's prompt.

## The script vocabulary

Every passage is plain JavaScript (ES2023) with these globals. No imports, timers, I/O, clock, or `Math.random`.

| Global | What it does |
|:---|:---|
| `brush(name, spec)` | Define a named brush: `flat`, `round`, `filbert`, `fan`, `splayed`, `soft`, or `knife`, with width, stiffness, splay, streak, and reservoir |
| `stroke(options)` | Lay one stroke along a path of points (with optional pressure); returns what it covered, missed, mixed, and picked up |
| `wash(options)` | Float one transparent wash, or clear water, inside outlines you draw: it pools at its rim, settles in the weave, runs where the canvas is wet, and leaves bare what `keep` holds back |
| `mix(...parts)` | Mix paints by parts on the palette: `mix(['#1c3f94', 2], '#f2efe6')` |
| `palette(name, color)` | Name a color for this and later passages |
| `helper(name, fn)` · `helper(name)` · `helper()` | Save a standalone function, recall it, or list saved names |
| `dry(region?)` | Dry the wet paint: its color fixes and its relief stays |
| `at(x, y)` · `lit(x, y)` | Read the unlit paint as a `Color` or the finished pixel as `#rrggbb` |
| `wet(x, y)` · `height(x, y)` | Measure wet volume or surface height |
| `canvas` | `{ width, height, pxPerMm }` |
| `ref.at(x, y)` · `ref.edge(x, y)` | Sample the reference image: color, and which way its edges run |
| `diff(region?, { cell })` | How far the painting is from the reference, overall and in the worst cells |
| `show(region?, { mode })` | Return a view of the canvas as it is at that line: `color`, `squint`, `value`, `relief`, `wet`, `reference`, or `difference` |
| `log(...values)` | Add text to the run's result (`console.log` works too) |
| `rand()` · `noise(x, y)` | Seeded randomness and gradient noise that replay exactly |

Arguments are validated with messages that name the function and field (`stroke(): load must be a number from 0 to 1 (got 1.5)`), and errors point to the line of the script that caused them.

### Carry brushwork between passages

Save a function in one passage and call it in another. The journal records the function's source. Pass local values as arguments because each passage starts in a fresh sandbox.

```js
// First passage, after painting the base
helper('skim', (path, color) => stroke({
  brush: { type: 'flat', width: 18 }, path, color, contact: 0.25, relief: 1
}));
dry();
```

```js
// Next passage
const skim = helper('skim');
skim([[100, 140], [190, 116], [215, 90]], '#eec979');
log(lit(190, 116));
```

Lower `contact` to break a stroke over the weave. Raise `relief` from 0 to 1 to let a light brush catch the ridges of dried paint too. [Kingfisher](examples/#kingfisher) uses both on the breast and wing.

### Float a wash

`wash()` lays thin transparent paint the way a loaded mop does. You draw the outlines; the paint decides the rest.

```js
const roof = [[300, 200], [700, 210], [760, 330], [240, 320]];
wash({ area: [[0, 0], [1200, 0], [1200, 500], [0, 500]] });                      // clear water
wash({ area: [[80, 60], [900, 90], [820, 240], [120, 200]], keep: roof, color: '#7fa3bd', bleed: 40 });  // runs in it, spares the roof
dry();
wash({ area: roof, color: '#a4553a', charge: ['#5b4a6a', 0.4], pool: 0.8 });     // crisp rim, two colors drifting
```

It joins the same wet film as strokes, so a brush drags it, `dry()` sets it, and over dried body color it glazes. It only filters what is under it: work light to dark.

### Build a scene in perspective

[`kits/scene.js`](kits/scene.js) is a passage that saves one helper, `scene`: a camera, blocks, arches, discs, tiled roofs with turned-up corners, and rows that hatch any outline. It returns points on the canvas and lays no paint. Run it first:

```js
const sc = helper('scene')({ x: 600, y: 500, scale: 70, distance: 24, eye: 2, turn: 0.4 });
const hall = sc.box({ w: 5, d: 4, y1: 3 });
wash({ area: hall.face('front'), color: '#e2bd84' });
wash({ area: sc.inWater(-0.5).box({ w: 5, d: 4, y1: 3 }).face('front'), color: '#8a7a58' });  // its reflection
```

[Khuê Văn Các](examples/#khuê-văn-các) uses both.

### Build a head and paint toward it

[`kits/head.js`](kits/head.js) saves `head`: a head as a surface in centimeters, turned and lit, that says what is at any canvas point, how much light it gets, and which feature it belongs to. [`kits/toward.js`](kits/toward.js) saves `toward`: give it the color you want at each point and a brush width, and it lays strokes along the form where the painting is still off. Neither holds a color or a likeness.

```js
const h = helper('head')({ x: 700, y: 830, scale: 45, turn: -0.3 });
const want = (x, y) => {
  const p = h.at(x, y);                    // { part, x, y, nx, ny, nz, key, air } or null
  return p ? [0.3 + 0.6 * p.key, 0.04, 0.05] : [0.45, 0, 0.02];  // OKLab
};
for (const width of [90, 40, 16]) {
  helper('toward')(want, { width });
  dry();
}
```

[Portrait](examples/#portrait) uses both.

To paint a particular person, add [`kits/likeness.js`](kits/likeness.js). You mark the corners of the eyes, the brows, the wings of the nose, the mouth, and the outline on several pictures; `measure()` solves how each picture was taken and the one head behind them all, and `check()` says how many millimeters each feature is off, before any paint goes down. `frame()` gives the lengths and widths of a face in distances between the eyes, so a jaw that crept in while you were tuning the features shows up as a number. The kit opens no images itself.

```js
const { measure, check } = helper('likeness')();
const views = [
  { name: 'front', marks: { 'eyeIn.l': [503, 520], 'eyeIn.r': [611, 518], chin: [560, 905] /* … */ } },
  { name: 'left', marks: { /* … */ }, edge: [[205, 830], [240, 910] /* … */] },
];
const { head } = measure(views);
const h = helper('head')({ x: 700, y: 830, scale: 45, turn: -0.3, ...head });
log(check(head, views).features.slice(0, 5));  // the worst first
```

A hairline, an ear, or a jaw at one particular turn is still drawn by hand, and can slide while every feature sits right. [`kits/trace.js`](kits/trace.js) saves `trace`: lay a picture taken from the same side over the drawing, read how far each line is off, and bend the drawing there in one smooth sheet. Lights and darks have the same trouble: one picture gives you those of its lamp. `agree` lays several pictures on the drawing, takes each one's own light and contrast out, and gives what most of them share.

```js
const { gaps, bend, agree } = helper('trace')();
const mine = { marks: { eyeL: [495, 640], eyeR: [848, 675], mouth: [675, 1080] }, lines: { jaw: [/* … */], hairline: [/* … */] } };
const [worst] = gaps(mine, [photo], { unit: h.pxPerCm });        // photo: the same names, in its own px
log(worst.line, worst.off, worst.move);                         // jaw 1.1 [0.8, -0.4]
const fixed = bend(worst.moves, { stay: Object.values(mine.marks) }).view(h);
const form = agree(mine, [photo, other]);                       // each with at(x, y) => [l, a, b]
const tone = form(700, 900);                                    // { l, a, b, sure }, off the middle tone
```

[`kits/features.js`](kits/features.js) saves `features`, for the eyes, brows, nose, and mouth one at a time. Each part is written in centimeters from the point between the pupils, so a part traced on a picture turned and scaled that way lands on the painted head whatever its pose, and can be redrawn and judged alone. It says how much of each piece lies at a point; the colors stay yours. An eye also gives the `window` and the `spark` its wet ball mirrors, on the same side in both eyes, since one lamp lights them.

```js
const f = helper('features')(h);                       // h from helper('head')
const eye = f.eye({ iris: 0.55 });
const { ball, iris, lash, fold } = eye(f.on(700, 900));  // 0 to 1 each
for (const path of f.brow().hairs(200)) stroke({ path, brush: 'rigger', color: '#2a1d18' });
```

[`kits/expression.js`](kits/expression.js) saves `expression`, which puts a look on that head: a smile that carries from the corners of the mouth to the cheeks and lower lids, lids that close on the eye, a lean of the head that the neck follows down to the collar, and pulls of your own. What it returns answers like the head it was given, so `features` and the strokes that follow need no change.

```js
const rest = helper('head')({ x: 690, y: 840, scale: 45 });
const h = helper('expression')(rest, { smile: 0.6, lids: 0.3, tilt: 0.1 });  // now use h as the head
```

[`kits/hair.js`](kits/hair.js) saves `hair`, which paints hair by the lock: strands side by side that end in points, catch the light in places, and let single hairs run on. Its `sheet` fills a whole fall of hair between guide lines, in tufts that part toward the tips, and `clumps` lays whole locks over the same ground, each with its own width, length, and wave. [`kits/compare.js`](kits/compare.js) saves `compare`: name the parts of the picture, and it says how far each is from the color you want there and which way to move it, the worst first.

```js
const { lock, strand } = helper('hair')();
lock([[640, 420, 20], [540, 480, 50], [480, 640, 30], [470, 780, 2]], { tone: [0.2, 0.28, 0.22] });  // x, y, half width
const compare = helper('compare');
log(compare(want, { eye: { x: 560, y: 700, w: 130, h: 70 }, mouth: { x: 610, y: 930, w: 170, h: 90 } }));
```

### Compare a crop

With a reference attached, use the same canvas coordinates for all three views.

```js
const { x, y, w, h } = diff().worst[0];
for (const mode of ['color', 'reference', 'difference'])
  show({ x, y, w, h }, { mode, zoom: 4 });
```

Brighter pixels in `difference` mean a larger OKLab distance between the unlit paint and the reference. Purple checks mark padding under `contain`. A crop entirely in padding raises `invalid_region` for either reference view or `diff()`.

## Library

```ts
import { readFile, writeFile } from 'node:fs/promises';
import { encodePng, formatJournal, journalOf, Painting, renderTimelapse } from 'paintscript';

const painting = await Painting.create({ width: 1200, height: 900, seed: 7 });

const sky = painting.run(await readFile('sky.js', 'utf8'), { label: 'sky' });
if (sky.status !== 'completed') throw new Error(`sky did not land: ${sky.status}`);

// measure a passage without keeping it
const trial = painting.run(await readFile('field.js', 'utf8'), { dryRun: true });
console.log(trial.stats.covered, trial.review, trial.observations);

painting.run(await readFile('field.js', 'utf8'), { label: 'field' });
painting.revert(1); // back to the sky alone

await writeFile('painting.png', encodePng(painting.image()));

const journal = journalOf(painting);
await writeFile('painting.jsonl', formatJournal(journal));
const film = await renderTimelapse(journal, { width: 600 });
await writeFile('painting.gif', film.bytes);
```

| Export | What it does |
|:---|:---|
| `Painting.create(options)` | A blank canvas: size, ground color, texture (`smooth`, `fine_weave`, `coarse_weave`, `paper`), the surface it is seen under (`matte`, `satin`, `varnish`), seed, px per mm, an optional reference image, limits |
| `painting.run(code, options)` | Run one passage; returns its status, stats, review, logs, and views |
| `painting.revert(checkpoint)` | Undo committed runs back to a checkpoint |
| `painting.brushes` · `painting.palette` · `painting.helpers` | Snapshots of named brushes, colors and saved function sources |
| `painting.at(x, y)` · `painting.lit(x, y)` | Sample the paint or the lit pixel |
| `painting.view(options)` · `painting.image(surface)` | Render a region in any view mode, or the whole lit painting; both default to the painting's surface |
| `journalOf` · `formatJournal` · `parseJournal` | The painting's record as JSON Lines |
| `openJournal` · `replayJournal` | A fresh painting from a journal's settings, or with all its runs replayed, each held to the `limits` you pass |
| `renderTimelapse(journal, options)` | Film a journal as a looping GIF |
| `encodePng` · `decodePng` | PNG files to and from `RgbImage`; decodes up to 8192 × 8192 px |
| `VOCABULARY_DTS` | The script API as TypeScript declarations, for a model's prompt |

Caller mistakes throw `PaintscriptError` with a stable `code` (`invalid_options`, `invalid_journal`, `budget_exceeded`, `reference_mismatch`, `canvas_changed`, …). Script failures never throw; they come back as a run status.

## Runs

A run is atomic. Before a stroke first touches a 64 px tile, the tile is saved; a run that fails, runs out of budget, or is a dry run is restored from those tiles, along with the brushes, palette colors and helpers it started with.

| Status | Meaning |
|:---|:---|
| `completed` | The passage landed; the checkpoint went up by one (unless it was a dry run) |
| `script_error` | The script failed to parse, threw, left an unhandled rejection or returned a promise that could not settle. `error` includes a message and, when available, a line and column |
| `budget_exceeded` | The run hit its `time`, `strokes`, or `memory` limit |
| `cancelled` | The caller's `cancelled()` returned true |

The checkpoint is the number of committed runs. Pass `expectCheckpoint` and a run refuses to start (`canvas_changed`) if the painting has moved, so a retried request can't land twice.

| Limit | Default | Per |
|:---|:---|:---|
| `timeMs` | 60,000 | run |
| `strokes` | 250,000 | run |
| `memoryBytes` | 128 MiB | run (script heap) |
| `views` | 4 | run; `show()` calls past it are dropped and counted |
| `logBytes` | 16,384 | run |
| `undoBytes` | 512 MiB | painting; past it, reverts that far back replay the kept scripts instead |

The time limit and `cancelled()` hold between vocabulary calls, inside a long stroke, and while the script computes. A single long built-in call, such as a sort of a huge array, stops the run only when it returns. Replaying a journal holds each run to the same limits and throws `budget_exceeded` naming the one to raise. A painting keeps up to 1,000 names each for brushes, colors and helpers. Saved helper sources together can take up to 524,288 UTF-16 code units.

## CLI

| Command | What it does |
|:---|:---|
| `paintscript run <script.js>... --out <png>` | Run each file as one passage, in order, on one canvas. `--from <journal.jsonl>` (replay history without time or stroke limits, then apply normal limits to new passages), `--journal`, `--timelapse`, `--views <dir>` (save `show()` views as PNG), `--width`, `--height`, `--ground`, `--texture`, `--seed`, `--reference <png>`, `--fit`, `--surface` |
| `paintscript replay <journal.jsonl> --out <png>` | Replay a journal on a fresh canvas with the size, ground, texture, surface, and seed it records, with no time or stroke limit. `--timelapse`; `--reference` for a journal painted against one. A journal from another engine version can come out differently, and the command names the version that repaints it exactly |
| `paintscript vocabulary` | Print the script API as TypeScript declarations |

Exit codes: `0` done, `1` a passage didn't complete (nothing from it was kept), `2` bad arguments or input.

## Install

```sh
npm install paintscript
# or
bun add paintscript
```

Runs on Node ≥22 and Bun. The sandbox is QuickJS compiled to WebAssembly, so there is no native addon to build.

## Project structure

| Path | Purpose |
|:---|:---|
| `src/color/` | sRGB ↔ 8-band spectra, OKLab, the `Color` values scripts receive |
| `src/paint/` | How each kind of paint absorbs and scatters light (the Kubelka–Munk model), mixing, layering |
| `src/brush/` | Brush and stroke types, path resampling, the bristle kernel, the wash kernel |
| `kits/` | Passages that save helpers to paint with: `scene.js`, `head.js`, `likeness.js`, `trace.js`, `features.js`, `expression.js`, `toward.js`, `hair.js`, `compare.js` |
| `src/canvas/` | Weave, dry base, wet film |
| `src/render/` | Lit render and the view modes |
| `src/script/` | The QuickJS sandbox, the guest prelude, the host vocabulary and its declarations |
| `src/painting/` | `Painting`: runs, tile undo, checkpoints, run review |
| `src/reference/` | Reference images: placement, sampling, edge direction, comparison |
| `src/journal/` · `src/timelapse/` | JSON Lines record and replay; the timelapse GIF |
| `src/image/` | PNG and GIF codecs |
| `src/random/` | The seeded generator every random choice comes from |
| `src/math/` | Sine, powers, logarithms, and the like that give the same bits on every engine |
| `src/cli/` | The `paintscript` command |
| `docs/design.md` | How the engine works and why it was built that way |

## Development

```sh
bun install
bun run check   # typecheck, Biome with zero warnings, tests, changelog sync
bun run lint:packaging  # rebuild dist and check the npm package
bun scripts/check-replay.mjs   # replay every example and compare its pixels and GIF
node scripts/check-replay.mjs  # the same check on Node
```

- The vocabulary lives in three files that change together: `src/script/prelude.ts`, `src/script/vocabulary.ts`, and `src/script/vocabulary-dts.ts`. A test fails if the declarations and the prelude disagree.
- Everything random is seeded. Engine code never reads the clock or `Math.random`.
- The engine and the vocabulary never gain shapes, fills, gradients, or scatter helpers.

[CLAUDE.md](./CLAUDE.md) has the full working rules; [docs/design.md](./docs/design.md) has the decisions behind the design.

## License

Apache-2.0. See [LICENSE](./LICENSE).
