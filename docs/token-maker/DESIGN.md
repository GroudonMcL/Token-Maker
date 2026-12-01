# Token Maker — Design Document

> **Working title:** Token Maker (final name and logo to be decided).
> **Purpose of this file:** the single source of truth for the project. Any AI or person building the site should read this whole file before writing code, follow it, and update it when a decision changes. It lives at `docs/token-maker/DESIGN.md` (Frame Maker has its own, `docs/frame-maker/DESIGN.md`).
> **Paths:** `src/` paths in this file are relative to `src/token-maker/` unless they start with `src/shell/` or `src/frame-maker/`; short paths such as `render/…`, `config/…` or `state/…` are in `src/token-maker/` too. Other paths (`scripts/`, `server/`, `public/`, `e2e/` …) start at the repository root.

---

## 1. What we are building

A free website where anyone can quickly make a great-looking token for D&D and other tabletop RPGs (TTRPGs): import a picture, frame it, style it, and download it ready for a virtual tabletop (VTT) such as Owlbear Rodeo, Foundry VTT or Roll20.

**Goals**

- **Fast for beginners:** a good-looking token in under a minute with defaults and presets.
- **Deep for enthusiasts:** every look can be fine-tuned. Advanced controls live in collapsible "Advanced" sections so the simple view stays simple.
- **Desktop and phone equally:** every feature must work with mouse, touch and pen. Not desktop-first.
- **Runs in the browser:** images are processed on the visitor's device. The only server code is a small, safe image-fetching proxy (and the Worker that serves the pages). The optional AI cut-out runs in the browser too; only its model is downloaded, once. No accounts, no database (for now).
- **Free to host:** Cloudflare Workers with static assets (free tier).

**Non-goals for version 1** (see §15 Future features): AI features other than the in-browser AI cut-out (§6.2), animation, accounts, adverts switched on, Pinterest board browsing, direct sending to VTTs.

---

## 2. Starting point: the existing extension

The owner built an Owlbear Rodeo extension with a token editor:
<https://github.com/GroudonMcL/LK-to-Owlbear-Combined>

Reuse its proven parts, but **do not** copy anything about LegendKeeper, Owlbear, the Worker's API keys or access passwords — this site is standalone.

**Worth reusing (read the code in `extension/` before building the renderer):**

- The canvas token renderer: 5 shapes (Circle, Rounded, Square, Hexagon, Flat hex) and 26 code-drawn frames (Stamped, Gilded, Engraved, Arcane, Infernal, Double line, Polished, No frame; Oak, Cobblestone, Magma, Harlequin, Knotwork, Starfield; and the class-themed frames from Barbarian to Artificer, Cleric having been removed in the frame review). The frame picker files them, with the built-in Frame Maker designs, under nine broad categories (`frameMaker/project/frameCategories.ts`: Essentials, Metal & Gems, Stone & Earth, Wood & Nature, Elements, Magic, Sky & Stars, Dark & Grim, and Hide, Cloth & Rope). It lists 312 frames: 14 drawn frames and 298 built-in designs. The picker opens on **All frames**, every frame in the owner's order, and lists each group in that order too (`config/frameOrder.json`, which also holds each frame's tags). *(Owner's pick, after the frame cull: the order goes category by category, and within each category every frame sits next to the ones it looks most like. Glowing ice and Glowing lava moved from Essentials to Elements, and Marble and Gold and red marble to Stone & Earth.)* The tags (material, effects, details, style; `config/frameTags.ts`) filter the frames and are found by the search. All are built like Stamped: a band lit from the top left, a pressed-in inner step, a drop shadow and a shadow cast onto the art. Every frame takes any colour, thickness, spacing and backing. *(Owner's rule, version 13: every built-in design's band is 7% of a square thick, Token Maker's default, so picking a frame always gives that thickness. The frame review replaced the drawn Cobblestone, Druid, Paladin, Warlock, Fighter and Artificer with Frame Maker designs, and the look-alike review (Nov 2026) took out Engraved, Ranger, Magma, Sorcerer, Monk and Barbarian (`REPLACED` in `sections/frameTiles.ts`). These 12 are no longer in the picker, so 14 of the 26 drawn frames are offered, but tokens made with any of them still draw them.)*
- "The export comes from the same renderer as the preview" — keep this rule.
- Crop geometry (drag, pinch zoom, rotate, flip, fit/fill/reset, dimmed art outside the frame).
- Brightness/contrast/saturation and flat-background removal.
- Creature sizes: Tiny ½, Small 1, Medium 1, Large 2, Huge 3, Gargantuan 4 grid squares.
- The SSRF-safe image fetching rules from `server/` (https only, refuse private IPs and local names, size caps, content sniffing).
- `extension/scripts/frame-sheet.ts` (renders every frame on one sheet) — keep an equivalent for visual checks. *(Here: `scripts/token-maker/frame-sheet.ts`, run with `npm run tm:frame-sheet`.)*
- Testing habits: Vitest unit tests and pixel-level renderer checks.

---

## 3. Tech stack

| Area | Choice | Why |
|---|---|---|
| Language | TypeScript | Same as the extension; catches mistakes early. |
| UI | React + Vite | Same as the extension. |
| Rendering | HTML Canvas 2D (OffscreenCanvas + Web Worker where helpful) | One renderer for preview and export; reuses the extension. |
| State | A single versioned `TokenDocument` (JSON) + a small store (e.g. Zustand) | Makes undo/redo, presets, autosave and batch mode simple. |
| Storage | IndexedDB (via `idb-keyval` or similar) for presets, uploaded fonts/frames, autosave; `localStorage` only for small UI preferences | No accounts yet. |
| ZIP | fflate (in a Web Worker) | Batch export. |
| Server | A Cloudflare Worker (`worker/index.ts`; Pages Functions in `/functions/api/...` also work) | Image proxy for web addresses only. |
| Hosting | Cloudflare Workers (static assets), deployed from GitHub | Free; owner already uses Cloudflare. |
| Tests | Vitest (unit + renderer pixel checks), Playwright (end-to-end, desktop and phone viewports) | |

The owner is **new to coding and uses Windows.** Every build step should come with plain-English instructions and Windows-friendly commands (PowerShell), and `README.md` must explain how to run, test and deploy.

### 3.1 The site: two apps on one site

Token Maker shares the site with **Frame Maker** (§6.12). Vite builds three pages (`vite.config.ts`):

- `/` — the main page (`index.html`, `src/shell/Shell.tsx`): both apps, each in its own frame so their styles and keyboard shortcuts stay apart. The app title at the left of each app's top bar (`src/shell/AppSwitch.tsx`) switches between them; both stay open, so nothing is lost. A design Frame Maker sends (**Send to Token Maker**) is passed on to Token Maker, which uses it as the token's frame. The page remembers which app was showing.
- `/token-maker/` — Token Maker on its own (`token-maker/index.html` → `src/token-maker/`), with `/token-maker/about`, `/token-maker/privacy` and the dev-only `/token-maker/kit`. On Cloudflare Pages, `functions/token-maker/[[path]].ts` serves Token Maker's page for these addresses; a Workers deploy does the same in `worker/index.ts`.
- `/frame-maker/` — Frame Maker on its own (`frame-maker/index.html` → `src/frame-maker/`).

Shared by both apps: `src/shell/` (the app switch, the messages between the apps, and the Themes palettes, `palettes.ts`/`palettes.css`). The site was called Token Studio and Frame Maker was Frame Studio; some storage keys and file-format names still say so on purpose, so existing files and settings keep working (see `README.md`). Tests: `e2e/shell` (main page and sending a frame), `e2e/token-maker`, `e2e/frame-maker`.

---

## 4. Core concepts

### 4.1 The TokenDocument

Everything about a token is stored in one plain JSON object. The renderer is a pure function: `render(doc, assets, outputSize) → canvas`. Nothing about the look lives anywhere else.

```ts
interface TokenDocument {
  schemaVersion: number;            // bump + write a migration whenever the shape changes (currently 15)
  name: string;                     // file name / label default
  size: { preset: 'tiny'|'small'|'medium'|'large'|'huge'|'gargantuan'|'custom'; squares: number };
  shape: 'circle'|'rounded'|'square'|'hexagon'|'flatHex';
  art: ArtLayer;                    // the main imported image + its edits
  background: BackgroundLayer;
  lighting: LightingSettings;
  effects: EffectLayer[];           // stackable, ordered; includes the overlays (the old `foreground` list, merged in v8)
  frame: FrameSettings;             // drawn frame, picture (PNG) frame or Frame Maker design
  decorations: Decoration[];
  shadows: ShadowSettings;          // outer drop shadow, pop-out shadow, inner shadow
  label: LabelSettings | null;
}
```

*(Phase 1: the real type is in `src/document/types.ts`, defaults in `src/document/defaults.ts`. Later-phase layers have placeholder types. `art` holds the asset id plus its transform (zoom, offset, rotation, flipX, flipY, lockFill); `frame` holds the selected preset id, style, colour, highlights colour (`highlightColor`, null = the frame's own default), thickness, outer/inner spacing, backing colour and backing opacity (there is no frame opacity: frames are always solid); `shadows` holds outer, inner and pop-out settings. Saved documents go through `migrateDocument()` in `src/document/migrate.ts`, which runs version-by-version migrations and then checks every field, falling back to defaults. Phase 3 (schema version 2) added `art.adjust`, `art.removal` and `art.strokes`. Phase 5 (schema version 4) added `art.popOut` (`enabled` and its own `strokes`, which add or erase). Phase 6 (schema version 5) filled in `effects` (§6.8). Phase 7 (schema version 6) added `frame.kind` ('code' or 'image') with `frame.image` (a picture frame), filled in `decorations`, and added `lighting.rim.softness` (old documents get 0, the crisp rim they had). Phase 8 (schema version 7) filled in `label` (§6.10); old placeholder labels are dropped. Later versions, all owner feedback: v8 merged the Foreground overlays into `effects` and added picture effects and decorations, the AI cut-out and "enclosed gaps" removal; v9 Frame Maker designs (§6.12); v10 the drop shadow's size; v11 background picture colour changes, with the old built-in picture frames becoming designs; v12 moved the frame's backing colour into the background (`backingColor`/`backingOpacity` stay in the type at opacity 0 only so old files read) and turned the code-drawn effects into pictures; v13 recolours as a list, effect rotation/scale/flip and Keep inside; v14 several Keep inside choices at once and the light's blend mode; v15 effect Styles. The current version is 15 (`SCHEMA_VERSION` in `src/document/types.ts`).)*

Images themselves are **not** stored inside the document — the document holds asset ids (e.g. `asset:abc123`) that point to images held in memory/IndexedDB. This keeps presets small and shareable.

### 4.2 Units: "per grid square"

Sizes that should look the same on the map no matter how big the creature is are stored **per grid square**, not as a percentage of the whole token:

- frame thickness, outer spacing, inner spacing
- decoration size
- label text size and label shape size
- shadow distance and blur
- effect size (e.g. how far flames reach) *(Phase 6: shown as "% of a square", 0–50 %)*

**Unit (Phase 1):** per-square values are stored in *half grid squares* (1 = half a square, so the extension's 0.14 border means the same thing on a Medium token). The UI shows them as "% of a square" (value × 50). The maths lives in `src/document/sizing.ts`.

So a Large (2×2) token's border is exactly as thick on the map as a Medium (1×1) token's — it is not doubled. Image (PNG) frames are the exception: they scale with the token (the Picture frame panel says so in a short hint).

Output resolution is chosen as **pixels per square** (e.g. 512 px, the default). Final size = squares × pixels per square (a Tiny token is half a square).

### 4.3 Undo / redo

Every change to the TokenDocument goes through the store, which keeps a history. Ctrl+Z / Ctrl+Y (Cmd on Mac) and on-screen buttons. Slider drags count as one step.

### 4.4 Autosave

The current document (and its images) autosave to IndexedDB, so a refresh or closed tab doesn't lose work. "Start new token" clears it.

---

## 5. Render pipeline (layer order, bottom to top)

The same pipeline draws the preview and the export.

1. **Outer drop shadow** — of the whole token's silhouette (shape + frame + decorations + pop-out parts), falling away from the light (§9).
2. **Backing** — was a solid fill inside the shape (from the extension). Retired in v12: the Background layer now fills the opening and the inner spacing, so this step draws nothing for new tokens.
3. **Background layer** — none, colour, gradient or image, clipped to the inner shape.
4. **Effects placed "behind art."**
5. **Processed art** — clipped to the inner shape. "Processed" means: transform (move/scale/rotate/flip) → adjustments → background removal mask → lighting. This bitmap is computed once and reused in step 12.
6. **Foreground overlays** — gradient, vignette, foliage, mist, lighting overlays, clipped to the inner shape. *(Since v8 there is no separate overlay layer: overlays are effects, normally placed over the art in step 7; §6.4.)*
7. **Effects placed "over art."**
8. **Inner shadow** — the shadow the frame casts onto the art (on/off, strength, softness).
9. **Frame** — code-drawn or image frame.
10. **Effects placed "on border."**
11. **Decorations.**
12. **Pop-out shadow** — the shadow that pop-out parts cast onto the border.
13. **Pop-out art** — the *same processed art bitmap* from step 5, drawn through the pop-out mask, clipped only to the square output image.
14. **Label.**

*(Phase 8: layer 14, the label, is drawn by `src/render/label.ts`.)*

*(Phase 1: `renderToken(ctx, doc, assets, size)` in `src/render/render.ts` draws layers 1, 2, 5, 8 and 9; the other layers have marked empty slots. The extension drew the drop shadow and the shadow onto the art as part of each frame; here they are separate layers 1 and 8, so they can be switched off, follow the light, and include pop-out parts later. The outer shadow is drawn shadow-only and then cleared under the token, so it never shows through transparent parts.)*

*(Phase 5: the whole render is clipped to the square, so nothing can land outside it even when drawn into a bigger canvas. The pop-out parts are drawn once per render onto a square layer (the processed art with the pop-out mask applied to its alpha, at the processed bitmap's own pixel size, then drawn with the art's transform). That one layer is used three times: in the outer drop shadow's silhouette (layer 1, which is also cleared under it), for the pop-out shadow (layer 12, clipped to the frame band, between its outer and inner edges, because the drop shadow already covers the space around the token), and as the pop-out art itself (layer 13). Decorations will join the same silhouette in Phase 7 — done: they are drawn onto one layer used for layer 11 and in the silhouette.)*

*(Phase 10: drawn frames (layer 9) are drawn onto a layer of their own and the last six are kept (up to 2048 px), so a slider that doesn't change the frame doesn't redraw its texture; larger ones (exports) are drawn and let go. Frames only paint over themselves, so this gives the same picture.)*

Rules:

*(Phase 3: "processed art" is computed in the picture's own pixels, in this order: colour adjustments → background-removal mask → brush strokes on the mask → blur/sharpen → (lighting, Phase 4). The move/zoom/rotate transform is applied when the bitmap is drawn, which gives the same pixels but means dragging the art never recomputes anything. The code is plain pixel maths in `src/image/` (no canvas filters, which Safari lacks), so it runs the same in a Web Worker and in tests. Each stage is cached, so changing Brightness doesn't redo the background flood-fill. While a slider or brush is being dragged, the preview uses a quick 512 px copy; when the drag ends, the Web Worker makes the full-size bitmap (the picture's working size, up to 2048 px), and the export waits for it, so the export always comes from the full-size art.)*

- Pop-out art must be pixel-identical to the inside art where they meet — no seams. That is why both come from one processed bitmap.
- The pop-out mask is stored in the **art image's own coordinates**, so moving, zooming, rotating or flipping the art moves the mask with it.
- Nothing is ever drawn outside the square output image. Pop-out parts may cover the border and the outer spacing, but never leave the square, so the token always lines up 1:1 with grid squares in a VTT.

---

## 6. Features


### 6.1 Importing an image

Ways in (all lead to the same "image loaded" state):

1. **Upload** — file picker (PNG, JPG, WebP, GIF first frame, AVIF, BMP; SVG rasterised).
2. **Drag and drop** — anywhere on the page. Files load directly. Images dragged from another browser tab arrive as a URL/HTML and go through the web-address route.
3. **Paste** — Ctrl+V / long-press paste. Image data loads directly; pasted text that is a URL goes through the web-address route.
4. **Web address** — a text box.
   - A **direct image link** loads straight away.
   - A **normal web page** link: the server fetches the page and returns the images found on it (`<img>`, `srcset` largest, `og:image`, `twitter:image`, CSS backgrounds where easy). The user picks one from an image strip (like the extension's Image section). Tiny images (icons, under ~64 px) are hidden.
   - Each picture is first fetched straight from its site in the browser (works when the site allows it, CORS), then through the server. Either way it arrives as a Blob, so the canvas is never tainted and exporting always works.
   - If a site blocks fetching, show a friendly message: "That site blocks direct loading. Right-click the image, choose “Copy image”, then press Ctrl+V here."
5. *(Removed before the public release: Pinterest pin links had their own handling. Pinterest's terms forbid scraping, so a Pinterest link is now treated like any other web address.)*

**Find art online** — a search box with a button per site (Google Images, Pinterest, ArtStation, DeviantArt, Reddit, Bing Images; listed in `src/config/artSearchSites.ts`). Each opens that site's own search results in a new tab; nothing is fetched by the app. "Add “fantasy art”" (on by default) adds those words so results lean towards illustrations. "Leave out AI art" (on by default) adds words that exclude AI art where the site understands them (Google, Bing, Reddit); for Pinterest, ArtStation and DeviantArt, which a link can't filter, a hint says which site setting to use. Enter searches the first site. The user brings a picture back with any of the ways in above.

The import file's name (without extension, tidied) becomes the token name; the user can edit it. *(Phase 1: separators become spaces, all-lowercase names get capital letters, and generic names such as "image.png" from a paste keep the current name. Phase 2: web images are named from the picture's file name (size suffixes like "-1024x768" and meaningless names such as hashes or "IMG_2041" are dropped), else its alt text, else the page title.)*

*(Phase 2: the web-address box is in the Import section. Addresses without `https://` get it added, and `http://` is upgraded. An address that ends like an image file is tried as an image first; if it turns out to be a page, the page route is used. A page with only one picture loads it straight away. Thumbnails in the picture strip load straight from the site (no referrer), falling back to the proxy, and any that fail or turn out smaller than 64 px are hidden. Pasting or dropping a link opens the Import section (the Import tab on phones). When an image is dragged from another tab, its `<img src>` is used rather than the link around it; `data:` images load directly.)*

*(Phase 10: first-time experience — the empty token shows a small card in its middle with **Upload image**, **Try a sample** and three steps (Add a picture · Style it · Download for your VTT). The sample is the owner's own True Goblin picture (`public/sample/true-goblin.png`, `editor/SampleButton.tsx`), imported exactly like an upload and named "True Goblin". `scripts/token-maker/make-fixture.ts` only makes the end-to-end test pictures.)*

**Batch mode** (optional switch): import several images at once (multi-select upload, multi-file drop, or several links). One shared style applies to all; each image keeps its own position/zoom/rotation and name. A thumbnail strip switches between them. Export all as a ZIP (§6.11).

*(Phase 9, as built: `src/batch/batch.ts`. The editor still edits one TokenDocument — the token on screen — and the batch keeps, for every picture, only what belongs to it (`BatchItem`): the picture (asset id), its transform (move, zoom, rotation, flips), the eyedropper's picked colour, its erase/restore strokes and pop-out strokes, its name and the label's own words (`label.text`). Everything else is the shared style read from the one document, so any token is `docForItem(doc, item)`; adjustments and the removal/pop-out settings are shared, the brush work is not. Switching pictures keeps the undo history for the style: past and future steps get the new picture's own parts, and steps that only changed the previous picture's own parts are dropped, so Undo after switching undoes the last style change, never the switch. Turning Batch on makes the token on screen the first picture; while on, every import (upload with several files, a drop of several files, paste, one or several links separated by spaces or lines — a page with several pictures stays open to pick from, and each pick joins the batch) adds a picture, which starts with the usual initial crop for the current frame. The first is shown; the rest wait in the strip. Turning Batch off (after a confirmation) keeps only the token on screen; New clears the whole batch. Up to 50 pictures. The batch is autosaved with its pictures. The strip — thumbnails drawn by the renderer with a small copy of each picture, a few per frame, plus Add and Remove — sits along the bottom of the canvas area on desktop and tablet, and under the floating toolbar on phones, so the bottom sheet never covers it.)*

### 6.2 Basic image editing

- **Always visible:** Brightness, Contrast, Saturation.
- **Advanced dropdown:**
  - Colour: Hue, Temperature, Tint
  - Light: Exposure, Highlights, Shadows
  - Detail: Sharpness, Blur
  - Style: Vibrance, Grayscale, Sepia, Invert
- **Recolour** (below Advanced, v13): any number of colour changes (`art.adjust.recolors`, up to 8, applied in order). Each has a colour to change and the colour it becomes (picker, swatches or the eyedropper) and a Breadth. The maths is in CIE Lab (`image/adjust.ts`): pixels near the first colour (lightness counted half) take on the second's colour, and their lightness is remapped so the first colour's lightness lands on the second's while black and white stay put, so white can become red (its shadows a darker red) and black can become gold. v12's single hue-turning recolour becomes the first one, turned to the colour it made.
- **Background removal (flat colour):** the extension's method — pick the background colour automatically (from the edges) or with an eyedropper (tap, or hold and drag: a bubble beside the pointer, above a finger, shows the colour under it, and letting go picks it); **Intensity** slider (how similar a colour must be to be removed) and **Edge softness** slider. **Remove enclosed gaps too** (`removal.enclosed`, v8) also takes patches of the same colour that don't touch the edge (between an arm and a staff, say).
- **AI cut-out** (owner request after Phase 10, v8): the Cut-out tab's **How** switch offers Colour or **AI** (`removal.method`). AI works on any background: the browser downloads the BiRefNet-lite model (MIT licence, about 100 MB, from Hugging Face, the first time only, then kept in the browser's cache) and cuts the picture out in a Web Worker (`image/ai.worker.ts`); the picture never leaves the device. The mask belongs to the picture, not the document (`image/aiRemoval.ts`), so each batch picture has its own; masks are kept in the `token-maker-ai-masks` IndexedDB database so a reload doesn't redo them. Edge softness and the erase/restore brush work on it as on a flat-colour removal; **Cut out again** reruns it.
- **Erase / restore brush** to fix mistakes: brush size, softness, and a simple mode where the user just drags one slider. Works with touch and pen. The removal result is stored as a mask (not by destroying pixels), so it can be changed later. **While the brush is active, the frame (and anything else over the art's edge) is drawn at 50% opacity** so the user can see what they are painting underneath it; the export is unaffected.
*(Phase 3, as built:*
- *Slider ranges: -100…100, except Hue (-180…180°) and Sharpness, Blur, Grayscale, Sepia (0…100). Invert is an on/off switch. Brightness, Contrast and Saturation use the extension's formulas. Exposure works in stops (±2), Highlights/Shadows change only bright/dark tones, Vibrance boosts dull colours most. Blur is measured on the picture (100 = 2 % of its longer side), so preview and export match at any resolution. A **Reset adjustments** button clears them.*
- *Background removal: the colour is the most common colour around the picture's edges (or one picked with the eyedropper, which then switches back to moving the art). Flood-fill from the edges, as in the extension, so same-coloured areas inside the character are kept; Intensity uses the extension's tolerance scale; Edge softness blurs the mask edge (up to about 1 % of the picture). Adjustments and removal settings carry over when a new picture is imported; brush strokes and a picked colour don't.*
- *Brush: strokes are stored in the document as points in the picture's own 0–1 coordinates (with pen pressure), so they follow the art, redraw at any resolution, autosave, and undo like everything else (one stroke = one step). The simple control is one **Brush size** slider (in screen pixels); Advanced adds Softness, Pen pressure and "Show removed parts in red". While the brush is on, removed parts are tinted red inside the frame's opening (editor only, never exported), the move/scale handles are hidden, two fingers still pan/zoom, and a small bar on the canvas offers Erase/Restore and Done. On phones the bottom sheet lowers while the brush or eyedropper is on and comes back up on Done. Brush settings are remembered in localStorage.)*

- **Transform:** drag to move, **on-canvas handles** for scale and rotate (pinch and two-finger rotate on touch), the toolbar's zoom slider, flip horizontal/vertical, fit, fill, reset. *(Phase 1: four corner handles resize the art around its centre and a round handle above it rotates it (hold Shift to snap to 15°). Handles stay on screen even when the art's corners are off the canvas. A whole drag or pinch is one undo step.)*
- **View zoom (changed after Phase 1):** the **mouse wheel over the token or the art zooms the view**, not the art: the whole token gets bigger on screen (up to 800%, around the pointer) for close-up work such as brushing. Hold Space or the middle mouse button and drag to look around; a "View n% · Reset" button brings the whole token back. Handles that end up off screen are hidden while zoomed. The view isn't saved and resets for a new image. The **wheel anywhere else over the canvas scrolls the side panel**. *(Later, owner's bug reports: zoomed in, the view may move until only a strip of the token (64 px) is left on screen, so the token's edge can be brought to the middle and zoomed in on; it used to keep the token's centre on screen, which pulled the zoom towards the middle and stopped middle-drag short. The preview is no bigger than 2560 px across (1536 px while dragging or painting) and is redrawn for a new view size only once zooming pauses; moving the view never redraws it. The frame (drawn or a Frame Maker design) is always drawn 2048 px across in the view and scaled to the token (`renderToken`'s `frameSize`), so zooming never changes how it looks or redraws it: Frame Maker's bevels and blurs work in whole pixels, so a frame drawn at another size differed a little. While a drag changes the frame itself (Thickness), it is drawn at the preview's own size until the drag ends. Pre-release bug fix: a Frame Maker design is drawn at that 2048 px size in a Web Worker (`src/render/frame.worker.ts`, `renderToken`'s `frameWorker`), because a heavy design's blurs and bevels took seconds there and froze zooming just after a frame was picked; a quick copy at most 384 px across is shown until it arrives. The worker waits for the design's photo textures and fonts, so it is drawn once, with them, rather than with stand-in colours and again when they arrive.)* The extension's "Keep the frame filled" option was dropped: the art moves freely by default and Fill covers the frame on demand.

### 6.3 Background

Options (one at a time):

- **None** — nothing behind the art.
- **Colour** — swatches + colour picker, opacity.
- **Gradient** — simple: two colours, linear or radial, angle. Advanced: full editor with any number of stops, positions and opacity.
- **Image** — from the built-in library (landscape and interior paintings, space photos, textures and paper), the user's own image (same import methods as §6.1), or **the token's own art** (an enlarged copy).
- **Blur** slider for any background image (gives the "blurred copy of the art" look when used with the token's own art).

The background is affected by its own position/zoom, independent of the art.

*(Phase 4, as built: `background` in the document keeps every kind's settings (colour, gradient, picture), so switching kinds never loses work, plus an opacity for all kinds. Gradients have a type (linear/radial), an angle and 2–16 stops, each with position, colour and opacity; the same editor is used by the Gradient overlay. A picture is `{type: 'library', id}`, `{type: 'asset', assetId}` (the user's own, autosaved like the art) or `{type: 'art'}` (the art's original picture, defaulting to 130% zoom and some blur). It covers the frame's opening at zoom 100%; zoom (50–400%) and offset move it, using a "Move on the canvas" tool. Blur 100 = 5% of the picture's longer side, worked on a 640 px copy and cached. The built-in library is open-licence pictures (`public/backgrounds/*.webp`, credited in `render/backgroundLibrary.ts`; loaded when first used and never autosaved). Since v11 the picture also has Move left/right and up/down sliders and colour changes (`background.adjust`: brightness, contrast, saturation, hue, temperature), drawn with the art's colour maths. Your own background picture can come from upload or a pasted link (the Phase 2 web importer, with a target); drag-and-drop and Ctrl+V on the page still always set the art.)*

*(Owner feedback, asset review: the built-in library is 40 open-licence pictures in three groups (`render/backgroundLibrary.ts`): **Paintings** (25 CC0 / public-domain landscape and interior paintings, from the Met, the Cleveland Museum of Art, the Smithsonian and others), **Space** (3 NASA pictures: Webb's Cosmic Cliffs, a Hubble star field and the Milky Way at night) and **Textures & paper** (12: Poly Haven and ambientCG CC0 textures, a blank medieval vellum leaf, an aged Mughal paper page and more). The original code-drawn pictures are gone. Each open-licence picture was cropped once to a 1024 px square (crops chosen to leave out people and text); the chosen one's title, artist and source link show under the grid. `ASSETS-CREDITS.md` lists them all.)*

### 6.4 Foreground overlays (merged into Effects after Phase 10, document v8)

Stackable list, drawn over the art and inside the frame:

- **Gradient** (same editor as §6.3)
- **Vignette** (colour, size, softness)
- **Foliage / smoke / mist / cobwebs** — from free-to-use (CC0) art packs where possible, otherwise drawn by code *(now: ivy, vines and webs are pictures; mist and smoke are Atmosphere effects)*
- **Shadow** (darken one side/edge)
- **Lighting** — see §6.5

Each overlay: opacity, blend mode (normal, multiply, screen, overlay, soft light), position/scale where it makes sense.

*(Phase 4, as built: overlays are a list in the document, drawn bottom first; the panel shows the top first with up/down, hide and remove buttons, up to 12. Kinds: Gradient, Vignette (colour, size, softness), Edge shadow (colour, side, reach, softness), Mist (colour, side, reach, softness, scale), Smoke (colour, amount, softness, scale), Foliage (colour, side it grows from, reach, leaf scale) and Cobwebs (colour, corner, size, scale). All are drawn by code with a seeded random layout ("Shuffle" picks another), so a token looks the same every time and at every size; each is drawn once into its own canvas and reused. Lighting is its own section (§6.5) rather than an overlay.)*

*(Now, since v8 and v12: there is no separate Foreground list. The overlays are the **Overlays** group of Effects (§6.8), with the same placement, opacity, blend mode, Keep inside and limit as any effect: **Vignette**, **Gradient**, **Edge shadow**, and since v15 its opposites **Edge light** and **Spotlight**, all drawn by code; plus 7 overlay pictures (Ivy, Creeping vine and five cobwebs and spider webs). Mist and Smoke are in the Atmosphere group. The code-drawn Foliage and Cobwebs became pictures in v12.)*

### 6.5 Lighting

- **Directional light:** a direction dial, colour, strength; optional **rim light** (a thin bright edge on the subject, best with a removed background).
- **Presets** that set the directional light, then remain editable: Torchlight (warm, from below), Moonlight (cold, from above), Holy glow, Fel green, Firelight flicker look, Underdark (dim purple).
- Lighting is part of "processed art" (§5), so pop-out parts are lit identically.
- The light direction drives shadow direction (§6.7).

*(Phase 4, as built: `lighting` holds direction (degrees the light comes from: 0 right, 90 below, 225 top left), on/off, the preset last picked, colour, strength, "darkness away from the light" (falloff), rim light (on, strength, width) and "light the background too". Presets switch the light on and set direction, colour, strength, falloff and rim; any change by hand keeps the light but clears the preset's name. On the art, lighting is the last processed-art step (`src/image/lighting.ts`): the side away from the light darkens, the colour is tinted towards the light's hue (normalised, so a dark colour still tints), and the near side brightens and glows; the rim lights pixels whose neighbour towards the light is see-through (so it follows a removed background's edge). *(Phase 7: rim softness 0–100 — at 0 the rim is a crisp band; higher values fade it with the distance from the edge and let it reach a little further.)* The direction is turned into the picture's own coordinates, so rotated or flipped art is lit from the right side. The background gets the same kind of light with canvas gradients. The dial is always shown because shadows already follow it; the shadow controls are Phase 5.)*

*(v14, owner feedback: a **Blend mode** under Strength (`lighting.blend`: Normal, Multiply, Screen, Overlay, Soft light) mixes the lit result over the unlit one: per pixel on the art (`image/lighting.ts`, the W3C formulas), and on a lit copy drawn back with that canvas blend for the background and the frame. Normal is the light as before. The presets' rim is 50 % wide and 100 % soft.)*

*(Owner feedback, Nov 2026: three **Light the…** switches choose what is lit: **Art** (`lighting.enabled`), **Frame** (`lighting.frame`, works with the art unlit too) and **Background** (`lighting.background`). Clicking the preset in use turns the light off.)*

### 6.6 Pop-out (art over the border)

- The user paints a **pop-out mask** with a brush (add/erase, size, softness) over parts that should be drawn on top of the border — a head, horns, a sword.
- Pop-out parts get exactly the same adjustments, background removal, lighting and effects as the art inside (no seam).
- Moving/zooming/rotating the art keeps the mask aligned.
- Pop-out parts may extend over the border and outer spacing but are clipped to the square output.
- Show the mask as a coloured overlay while painting; a toggle hides it.

*(Phase 5, as built: the Pop-out section has a **Paint pop-out** button (a canvas tool like the erase/restore brush, with Add / Erase / Done on the canvas), Add/Erase, brush size, "Show the pop-out mask", **Pop-out on** (off keeps the painting but draws nothing over the border) and **Clear pop-out**; Advanced holds softness and pen pressure. Size, softness and pen pressure are shared with the erase/restore brush; the mode and the mask toggle are remembered in localStorage. The mask is tinted teal over the whole art (not only inside the frame, since pop-out parts reach past it), and while painting the frame is drawn at 50 % like the other brush. Strokes are stored like the erase/restore strokes, in the picture's 0–1 coordinates, and drawn into a mask at the picture's working size (up to 2048 px), only redrawing the newest stroke while painting. A new picture starts with an empty pop-out mask. Changing the pop-out never recomputes the processed art.)*

### 6.7 Shadows

- **Outer drop shadow** (outside the token).
- **Pop-out shadow** (cast by pop-out parts onto the border).
- **Inner shadow** (the frame's shadow onto the art): on/off, strength, softness.
- Outer and pop-out shadows **follow the light direction by default**; an "unlink" toggle reveals angle, distance, blur, colour and opacity.

*(Phase 5, as built: the shadow controls are in the Lighting & shadows section, under the light: Drop shadow, Pop-out shadow and Inner shadow, each with an on/off switch. Drop and pop-out shadows have "follow the light"; switching it off shows a direction dial (the way the shadow falls, starting from where it was, so nothing jumps), distance, blur, colour and opacity. Distance, blur and inner-shadow softness are per square and shown as "% of a square". The inner shadow has strength and softness and falls the same way as the drop shadow.)*

*(Owner feedback, document v10: "follow the light" now only sets the direction, so distance, blur, colour and opacity can always be changed. The drop shadow also gets **Quick styles** (Subtle, Standard, Lifted, Floating, Hard edge, Glow), a **Size** slider (100–150%: the shadow grows round the token's centre, so it looks raised higher) and distance and blur up to 50% of a square. Glow colours joined the shadow swatches.)*

### 6.8 Styles & effects

Stackable, reorderable list. Each effect chooses its placement: **behind art**, **over art** or **on border**. Each has an **Intensity** slider up front; the Advanced dropdown adds colour, size, spread and **Shuffle** (random variation, stored as a seed so it's repeatable).

- **Glows:** inner glow, outer glow (any colour — arcane blue, radiance gold, etc.).
- **Elemental:** fire, frost, poison, lightning, necrotic, radiant.
- **Condition looks** (one-click variants useful in VTTs): bloodied, petrified (stone), ethereal/invisible (faded), frightened, poisoned, charmed, unconscious.
- **Atmosphere:** mist, embers, sparkles, smoke.

*(Now: glows, mist, smoke and the overlays are drawn by code; the elemental effects, condition looks and most atmosphere are open-licence pictures (v12, see below).)*

All version-1 effects are static images (animation is a future feature, but design effects with a time parameter so animation can be added later).

*(Phase 6, as built: `effects` in the document is a list (schema version 5), drawn bottom first within each placement — behind the art is layer 4, over the art layer 7, on the border layer 10 — and shown top first in the panel with up/down, hide and remove, up to 12 (now 20, `MAX_EFFECTS`). Each effect stores its kind, placement, Intensity (0–100), colour, size (per square, shown as "% of a square"), spread (0–100) and a Shuffle seed; every kind starts with its own placement and settings (glows and elements on the border; conditions and atmosphere over the art). Everything was drawn by code in Phase 6; since v12 the elemental effects and conditions are pictures (below). Rules that apply to all of them:*
- *Behind and over the art, an effect lives inside the frame's opening and grows in from its visible edge (the art runs under the inner half of the frame, so not from there); there is more room inside, so things reach 1.6× further in than they stick out of a border. On the border it grows from the middle of the frame band out (and over the band), and fades out just before the square's edge so nothing stops dead there; without a frame a thin band at the art's edge stands in. Tints (petrified, ethereal, frightened, poisoned, unconscious, the glows' inside parts) stay inside the opening or on the band.*
- *Spread: how much of the token it covers. Rising things (fire, mist, smoke, frost, necrotic) start at the bottom and creep further round as it grows; for glows it is how solid the glow stays before fading (like Photoshop's "spread"); for particles it is how many.*
- *Outer glow behind or over the art follows the art's own outline (a halo round a cut-out creature); on the border it glows round the token. Inner glow shines in from the frame's edge (or lights the band on the border).*
- *(Phase 6 to v11; replaced by pictures in v12.) Condition looks changed what is under them with blend modes: petrified uses the "colour" blend with a stone colour plus a stone texture and cracks; ethereal erases part of what is under it (more at the bottom), so the exported token is really see-through; frightened and poisoned tint with the "colour" blend; unconscious desaturates and dims, with a "Zzz". Bloodied is splatters with drips.*
- *Each effect is a function of (settings, size, seed, time) — `src/render/effectPainters.ts` — returning one or more passes, each with a blend mode. A pass is drawn once into its own canvas and cached (about 100 MB at most; very large exports are drawn fresh), then composited at the Intensity, so dragging Intensity redraws nothing. Time is in seconds and always 0 for now; fire flickers, embers and bubbles rise, sparkles twinkle and lightning re-strikes as it changes, ready for animation (§15).*
- *The picker shows a live thumbnail of every effect, drawn by the renderer on the token's own shape and frame with a stand-in cut-out figure,.)*

*(v13, owner feedback: each effect's Intensity is shown as **Opacity**. Effects also have **Rotation**, **Scale** and **Flip** (the whole effect turned, scaled or mirrored round the token's centre, inside its cached layer, so the area it is clipped to stays put), **Size** out of Advanced, and a **Seed** slider beside Shuffle for the random ones (glows have no seed). Glows can be coloured with a gradient (`useGradient`, the same gradient editor as Background → Gradient): a linear one runs across the token, a radial one out from the glow's edge. Effects and decorations have **Keep inside** (`clip`): Nothing, Token (its outline), Frame (the frame's drawn pixels), Background (the opening) or Art (the art's visible pixels, pop-out parts included); a clipped one is drawn on its own layer, cut to that mask, then mixed in with its blend mode.)*

*(v14, owner feedback: **Keep inside** takes several choices at once (`clip` is a list; empty = Nothing, it can reach anywhere), and the masks of the ones chosen are added together. Two more: **Pop-out** (the parts of the art popping out over the frame) and **Outside** (everything in the square outside the token's outline). Background and Art now stop at the frame's inner edge (the opening, with the frame's own pixels cut out), so nothing kept inside them spills onto the frame; Art no longer includes the pop-out parts, so v13's Art becomes Art + Pop-out.)*

*(Pre-release bug fixes: **Background** also leaves out the art's solid pixels, so it only shows where the background does (round a cut-out figure, or through see-through parts). Effects and decorations kept inside **Pop-out** are drawn after the pop-out art (step 13½), on top of it; drawn in their usual place, the pop-out art covered them, so nothing kept inside it ever showed.)*

*(Picture effects, v8 and v12, as built now: the picker's groups are **Glows**, **Elemental**, **Conditions**, **Atmosphere**, **Overlays** and **Pictures** (`EFFECT_GROUPS` in `src/document/defaults.ts`). Besides the code-drawn kinds (outer and inner glow, mist, smoke, vignette, gradient, edge shadow, edge light, spotlight), an effect can be a **picture**: one of 79 built-in open-licence pictures (Elemental 28, Conditions 24, Atmosphere 13, Overlays 7, Pictures 7; `render/pictureLibrary.ts`, files in `public/pictures/`) or the user's own upload (kept in the `token-maker-pictures` IndexedDB database). A picture effect is scattered copies or one copy filling the area (`layout`), keeps its own colours or is tinted (`tint`), and has Picture size, Amount and Seed. Since v12 the old code-drawn fire, frost, conditions and so on are these pictures; saved tokens are moved to them by the migration.)*

*(v15, owner feedback: some effects have several looks, picked with **Style** (`effect.style`, `render/effectStyles.ts`; the first is the classic look): Outer glow — Soft, Radiant, Rays, Aura; Inner glow — Soft, Bright rim, Aura, Wisps; Mist — Haze, Strata, Veil; Smoke — Puffs, Thick; Edge shadow — Flat, Depth. Edge light and Spotlight joined the Overlays group. Up to 20 effects (`MAX_EFFECTS`).)*


### 6.9 Borders, decorations, presets and size

**Frames**

- **Code-drawn frames:** all 5 shapes and the extension's 26 frames (14 still offered in the picker, §2), with colour, thickness and inner spacing in the Frame tab and outer spacing in the Export tab (with the creature size). The backing colour and opacity were removed in v12: the Background fills the opening and inner spacing instead. Frames are always fully opaque. Frames with details in a fixed colour of their own (of those still offered: Rogue's stitching, Bard's notes, Starfield's stars; also Monk, Warlock, Paladin and Ranger on older tokens) also get a **Frame highlights colour** control; it shows only for those frames and resets to the frame's default when another frame is picked.
- **Built-in designs:** most of the picker is Frame Maker designs (§6.12) that come with the site. A built-in design with colour slots (its band, its highlights…) gets a colour picker per slot (`frame.design.colours`).
- **Image (PNG) frames:** a built-in set (9 pictures drawn from the Essentials designs, `render/libraryFrames.ts`, files in `public/frames/`, made by `npm run tm:raster-frames`) plus user uploads. On upload, the site finds the frame's hole automatically (the transparent area connected to the centre) and uses it as the art's clipping shape; the user can nudge it if needed. Uploaded frames are kept in IndexedDB. Image frames scale with the token.

**Decorations** (gems, crowns, skulls, horns, wings, ribbons, laurels, stars, chains, ornaments, etc. — all open-licence pictures now)

- Snap points (top, bottom, left, right, diagonals) with optional **mirroring** (a matching left/right pair), or free drag anywhere.
- On-canvas handles to resize and rotate; colour tint and opacity.
- Sizes are per grid square (§4.2).

**Creature size**

Tiny, Small, Medium, Large, Huge, Gargantuan, Custom (any number of squares). Changing size keeps per-square things (frame thickness, label size…) the same on the map.

**Presets**

- **Built-in presets** combining frame, colours, effects, lighting and label style (e.g. Boss, Undead, Party member, Minion, Fey, Fiend, Celestial, Construct).
- **Save your own** (in the browser, IndexedDB).
- **Share:** export a preset as a small `.tokenpreset.json` file (or copyable text code) and import someone else's.
- Presets never contain the user's art. Preset files carry `schemaVersion` and are migrated on import.

*(Phase 7, as built:*
- *Picture frames: `frame.image` holds the source (an `upload` id in the `token-maker-frames` IndexedDB database; built-in `library` pictures until v11), the hole as a polygon in token units, how far the picture's solid parts reach (`outer`, for effects on the border and snap points) and the user's nudge (move x/y, scale around the hole's middle). The hole is found when a frame is picked: flood-fill of the see-through area joined to the middle (stepping past a gem covering the very middle), then 120 rays from its middle to where it ends, ignoring single thin spikes, grown by 1.2 % so the art runs under the soft inner edge. A frame open to its edge is flagged and the rays stop at the first solid pixel; one with no hole gets a stand-in circle. The picture fills the token's square (fitted), less the outer spacing (since v13, `imageFrameScale()` in `render/imageFrames.ts`: the picture, its hole and `outer` all shrink by it, so Outer spacing and the red square's handles work as they do for every other frame; v12 documents with a picture frame in use get no spacing so they look the same), so it scales with the token. The hole is the art's clipping shape everywhere (art, background, overlays, crop maths, backing); the inner shadow falls from everything outside it; the pop-out shadow lands only where the picture is solid; the drop shadow follows the picture's outline. Switching between Drawn and Picture keeps both kinds' settings. In v11 the 8 built-in picture frames that were drawn by code became Frame Maker designs (`render/builtInDesigns.ts`), listed with the drawn frames in the frame picker's categories; a document using one of the old pictures gets its design. Since Nov 2026 Frame → Picture again offers built-in pictures: the 9 Essentials designs drawn once as round pictures with a see-through middle (`render/libraryFrames.ts`), used just like an upload.*
- *Decorations (Phase 7): 18 kinds drawn by code (still drawn for old tokens, no longer offered; see below), each upright as at the top of the token, facing outwards, with its own anchor point. A decoration is snapped (`top`, `topRight` … `topLeft`: on the middle of the frame band, or a picture frame's band, turned to face outwards, with `rotation` on top) or `free` (x, y in token units). Mirroring draws the reflection across the up-down middle line (x → −x, rotation → −rotation, flipped), skipped when it would land on itself. Size is the picture's height per square. Up to 16. They are drawn onto one layer that also joins the drop shadow's silhouette. On the canvas a tap picks the top-most one (mirrored copies too) and drags it; within 0.14 of a snap point it snaps there (Alt places it freely); the picked one gets a resize and a rotate handle, and `Delete` removes it.*
- *Owner feedback, asset review and decoration review: every decoration offered is now a picture (`DECORATION_PICTURES` in `render/pictureLibrary.ts`, files in `public/pictures/`). The Add-a-decoration grid starts with **Ornaments** (28 CC0 Openclipart pieces: filigree, flourishes, laurels, heraldic beasts, crowns, fleurs-de-lis, a dragon head…), then **Treasure** (11), **Creatures** (11), **Trims** (9) and **Pictures** (5), and the user's own uploaded pictures. Single-colour ones are saved light grey and tinted by the decoration's colour (gold to start). The six with their own colours keep them. An **Effect pictures** group offers every picture effect as a decoration too, tinted with the effect's starting colour.*
- *Presets: a look = shape, background (minus the user's own picture), overlays, lighting, effects, frame, decorations, shadows and label (its text stays the token's). Applying one is one undo step and keeps the art, its edits, the name and size. Files are `.tokenpreset.json` (`schemaVersion` = preset format, `docVersion` = the document version the look came from; the look goes through the document migrations). Text codes are `TKP1.` + URL-safe base 64 of the deflate-compressed preset (`TKP0.` uncompressed where a browser can't compress). Shared files and codes carry the picture of an uploaded frame they use as a `data:` URL, saved into the importing browser's frames. Saved presets live in the `token-maker-presets` IndexedDB database. Built-ins (Boss, Undead, Party member, Minion, Fey, Fiend, Celestial, Construct) are changes to the starting token in `src/presets/builtins.ts`.)*

### 6.10 Label

- Shapes: **banner/ribbon**, **plaque**, **pill**, **box** (rounded or sharp corners), **plain text** (no backing shape), and **curved text on the ring** (no backing shape).
- **Free position:** drag anywhere; snaps to bottom/top by default. A free label also has an anchor point (which of its 9 points sits on its position) and a rotation (v8).
- Shape colour, opacity, outline. Text: content (defaults to the token name), font, size, colour, outline, shadow, letter spacing, bold/italic, alignment.
- Fonts: a curated set of 18 free fantasy-suitable fonts with open licences: 15 SIL OFL fonts (e.g. Cinzel, Cinzel Decorative, IM Fell English, MedievalSharp, Pirata One, UnifrakturMaguntia, Uncial Antiqua, Almendra, Metamorphous, Grenze Gotisch, Macondo, Alegreya SC, Spectral, Germania One, Eagle Lake) and three fictional-alphabet fonts (Outer Rim AF, Sith AF, Yugurian; CC0, CC BY 3.0 US and public domain, in `public/fonts/` with its `LICENSES.md`), all **bundled with the site** (not loaded from Google at runtime) so exports never use a fallback font. Users can upload their own `.ttf/.otf/.woff/.woff2`, kept in IndexedDB.

*(Phase 8, as built:*
- *(v14: a new label has its text shadow on: 60 % opacity, 0.6 %-of-a-square blur. Labels saved without a shadow keep it off.)*
- *(v13: a new label is ring text in Spectral, 7 % of a square, bold, `#fff4dc` with a 0.6 %-of-a-square `#040839` outline round the letters; Ring text is first in the shape list and Spectral first in the fonts. Picking a banner, plaque, pill or box switches untouched light outlined text to dark text with no outline, and back. Letter spacing and the text shadow are in the label's Advanced drop-down again.)*
- *`label` (schema version 7) holds the shape (`banner`, `plaque`, `pill`, `box`, `ring`; `plain` since v8), `text` (null = the token's name, so it follows renames), `place` (`top`, `bottom` or `free` with x, y in token units; ring text uses `angle` round the ring and `arc`, the most of the ring it may cover), width, banner `curve` (−100…100, positive bends the ends up), box `corners`, shape fill/opacity/outline, font, size, colour, bold, italic, letter spacing (share of the text size), alignment, text outline, text shadow and `shrinkToFit`. Text size, shape width and outline widths are per square.*
- *Drawn last (layer 14) by `src/render/label.ts`. Text is laid out letter by letter along a path (kerning kept by measuring prefixes), so straight, bent-banner and ring text share one code path; straight text with no extra spacing is drawn in one go to keep the font's joined letters. Ring text follows the middle of the frame band — the token's shape or a picture frame's hole — and runs the other way round along the bottom so it reads upright. Snapped shapes sit on the band's middle at the top or bottom and are nudged to stay inside the square. Shrink-to-fit scales the text to the room on the shape (or `arc` of the ring); switched off, the shape grows to fit (never wider than the token). The shape is shaded lighter at the top, drawn on its own layer for even opacity, and casts a small version of the token's drop shadow; the text shadow falls away from the light.*
- *Fonts (`fonts/catalog.ts`): 15 OFL fonts from `@fontsource` plus, since then, the three fictional-alphabet fonts from `public/fonts/` (latin letters; real bold and italic files where the font has them, otherwise the browser thickens or slants it), registered with the FontFace API under our own family names (`tm-<id>`) so a copy installed on the computer is never used. They load when the Label section or a label needs them; the export waits for the label's font. Uploaded fonts live in the `token-maker-fonts` IndexedDB database and are `upload:<id>` in the document; a preset that uses one carries the file (as a `data:` URL with its name) when shared. A preset carries the label's style but not its words.*
- *Editor: tap or drag the label on the canvas (it is picked before decorations); it snaps to the top or bottom within 0.15 of the snap point (ring text within 12°), Alt places it freely. Moving a banner between top and bottom flips its bend.)*

### 6.11 Export

- **Formats:** PNG (transparent) and WebP (transparent, smaller). JPG was offered until the owner removed it after Phase 10 (tokens need to be see-through). GIF reserved for animated tokens later.
- **Resolution:** pixels per square — 400, 512 (default), 768, 1024, or custom; show the final pixel size; cap the long side at 4096 px.
- **File name:** from the token name, editable; safe characters only.
- **Download** and **Copy to clipboard** (PNG; if the browser can't copy images, say so and offer download).
- **Batch:** a ZIP of every token in the batch, each with its own name.
- The export is produced by the same renderer as the preview.

*(Phase 9, as built:*
- *The Export section (as it is now): at the top the creature size and **Outer spacing** (the Size section joined Export in Nov 2026; handles on the red export square drag the room round the token, and the cut-off warning points there), then Format (PNG / WebP), Pixels per square (400, 512, 768, 1024 — 128 and 256 gave way to 768 and 1024 in Nov 2026 — or Custom 32–4096 with a slider and typed number) with the final size shown ("capped" when the 4096 px limit applies), File name (starts as the token's name; only letters, numbers, spaces, `-` and `_` can be typed, accents are dropped, spaces become `-`; a typed name applies to that token name only, so a new picture or a rename goes back to following the name), Download, Copy to clipboard and, in batch mode, Export all as ZIP. Advanced: Quality (WebP, default 92 %). These choices are about the file, not the look, so they live outside the document (`src/export/exportSettings.ts`, remembered in localStorage; never in presets or undo). The bottom bar's Export button and the size shown under the token use the same choices; in batch mode with more than one picture it becomes "Export all (n)".*
- *`renderForExport` draws `render(doc, assets, side)`; `encodeCanvas` asks the browser for the format and quality and reports when the browser quietly writes PNG instead (Safari can't write WebP), suggesting PNG. Copy is always PNG (the one picture type clipboards take everywhere) and the clipboard item is made during the click with the picture still on its way, as Safari requires; browsers that can't copy pictures get a message pointing to Download.*
- *Phones: the full-size processed art is made by the art Web Worker before rendering (as before), the browser encodes the file off the main thread, and a ZIP is packed by its own Web Worker (`src/export/zip.worker.ts`, fflate, files stored without recompressing since PNG and WebP are compressed already; on the main thread where workers aren't available). Rendering the token itself stays on the main thread (it needs the page's fonts, pictures and caches), one token at a time with a pause between tokens, and each canvas is emptied as soon as it is encoded; pictures not on screen drop their full-size processed art after their turn. A progress card shows "Token 3 of 6" with a bar and a Stop button.*
- *ZIP files are named after each token (`uniqueFileNames`: "-2", "-3"… for clashes, ignoring case) and the ZIP is `tokens.zip`.*
- *GIF and other animated formats: not built. `src/export/animated.ts` explains where they plug in (a time in `RenderOptions`, `frameTimes()`, an encoder in a Web Worker, a new entry in `FORMATS`).)*

### 6.12 Frame Maker designs as frames (document v9)

Frame Maker is the owner's visual editor for code-drawn frames. It was a separate repository (Frame Studio) and now lives in this one, at `src/frame-maker/` (its own design document is `docs/frame-maker/DESIGN.md`). Its designs open here as a third **Frame type**, beside Drawn and Picture, and the built-in designs that fill most of the frame picker are Frame Maker designs too.

- **Shared code, one renderer.** `src/frameMaker/` is a copy of Frame Maker's project reader and renderer (`project/`, `render/`, `share/` in `src/frame-maker/`), made by `npm run fm:share-copy` (`scripts/frame-maker/share-copy.ts`), which records each file's SHA-256 in `src/frameMaker/SOURCE.json`. The only change made while copying: imports of Frame Maker's copy of this site's frame engine (`src/frame-maker/engine/legacy/`) point at `src/render/` here, the code it was copied from. **Never edit these files here**; `src/frameMaker/frameMaker.test.ts` fails if one was edited, is missing or is extra. Change Frame Maker and run `npm run fm:share-copy` again (name any new file it needs as an argument). They follow Frame Maker's lint rules (`eslint.config.js`).
- **Sending a design from Frame Maker:** in Frame Maker, **Export → Send to Token Maker** (on the main page, where both apps run) switches to Token Maker, which uses the design as the token's frame and keeps it in its list of Frame Maker designs. Nothing is downloaded (§3.1).
- **In the document:** `frame.kind: 'design'` and `frame.design: { id, name, project }`. The whole design (a few kilobytes of JSON) is kept in the document, so the renderer stays a pure function of the document, and undo, autosave, batch mode and presets need nothing new. Reading a document checks the design with Frame Maker's own reader (`readFrameDesign`: any version Frame Maker has saved, every field checked, nothing in it ever run); a design that isn't one is dropped. **v8 → v9** adds `design: null`, so old tokens are unchanged.
- **Drawing:** layer 9 draws the design with `drawFrameDesign(ctx, project, geometry)` on the same `FrameGeometry` as a drawn frame (token shape, `frameOuter`/`frameInner` from `computeInsets`), on the cached frame layer. So the band follows **Thickness**, **Outer spacing** and **Inner spacing** per square, like a drawn frame, and the inner shadow, effects on the border, pop-out shadow and decorations treat it as a drawn frame. The design is lit from the light it was made with (Frame Maker's light dial). Frame type set to Frame Maker with no design opened draws no frame. `computeInsets` always gives a design a band (a drawn frame's "No frame" style doesn't apply).
- **In the panel (Frame & shape → Frame type → Frame Maker):** Shape; the designs opened in this browser as tiles (drawn by the real renderer on the token's shape); **Open a Frame Maker design** (a `.framemaker.json` file, up to 5 MB; refused with Frame Maker's reason if it isn't one; warnings shown); **Remove from this browser**; Thickness and Inner spacing (Outer spacing is in the Export tab).
- **Photo textures** (Frame Maker format 10): a design can use Frame Maker's photo textures, which its renderer draws as their average colour until loaded. `ensurePictures` (`src/state/pictureLibrary.ts`) loads a design's photos with the token's other pictures (`loadFrameDesignPictures`), when the frame changes and before every export; when one arrives the asset map is renewed so the stage and thumbnails draw again, and the frame layer's cache key includes Frame Maker's `pictureEpoch()`.
- **Kept in this browser:** the `token-maker-designs` IndexedDB database (`src/state/designLibrary.ts`) holds each opened file's text, read again (and so migrated) by Frame Maker's reader. "New token" never deletes it. A token keeps working without it, since the design is in the document.
- **Presets:** a look with a design carries it (it is part of `frame`). Installing a shared preset also adds its design to that browser's designs, as uploaded frame pictures are.
- **Tests:** `src/render/designFrames.test.ts` draws designs saved by Frame Maker (versions 2 and 3, Paladin as editable layers lit from the bottom right, every themed border, and a design with photo textures, game-icons ornaments and paint fills once its photos have loaded) through `renderToken` and through Frame Maker's own `renderProject` on a band of the same shape, thickness and spacing, and checks they are the **same picture, pixel for pixel**, on every shape and at other thicknesses, spacings and token sizes. Also the migration and checks, the panel, presets and the library, and end-to-end on desktop, tablet and phone (open two designs, pick one, thicken the band, reload, export).

### 6.13 Token Maker inside another site (the Owlbear Rodeo extension)

The owner's Owlbear Rodeo extension (LK-to-Owlbear-Combined) uses Token Maker as its token editor: it shows **`/token-maker/embed`** in a frame inside Owlbear, sends the picture from a LegendKeeper page, and turns the PNG Token Maker hands back into an Owlbear token linked to that page.

- **The address.** `/token-maker/embed` is the ordinary editor (`App.tsx` routes it to `AppShell`). `isEmbedded()` (`src/shell/messages.ts`) is true there when the page is in a frame; `inSite()` is then false, so the main page's app switch and messages stay out of it.
- **Who may frame it.** Only this address may be framed by other sites: `frame-ancestors 'self' https:` and no `X-Frame-Options` (`EMBED_HEADERS` in `server/securityHeaders.ts`, given by the Worker and the Pages Function; every other page keeps `frame-ancestors 'self'`). Any https site, because each GM hosts the extension at their own address. It is safe to allow: nothing there acts for an account, the browser keeps a framed site's storage apart for each site that frames it (so a framing site never sees the visitor's own Token Maker), and a token is only ever handed back to the site that framed the page.
- **Messages** (`src/token-maker/embed/embedBridge.ts`): READY (to any origin, empty) once the autosaved token is back; the host sends **LOAD** (a picture `Blob`, file name, the token's name, a size preset or squares, and its own name for the button), answered by LOADED; **EXPORT** (pixels per square and the largest side it takes, 2048 for Owlbear), answered by EXPORTED (the PNG, its side, the name, squares and preset, and any missing-parts warning) or ERROR; Token Maker sends **SUBMIT** when its main button is clicked and **STATE** (name, squares, preset, has a picture) whenever they change. Only messages from the parent window are taken; the first fixes the host's origin, later ones must match it, and every answer goes only to it.
- **What changes in the editor:** the main Export button reads **Add to Owlbear** (the host's name) and sends SUBMIT; Batch is hidden and turned off when a picture arrives, as one token at a time goes to the host; a new picture keeps the token's name unless the host sends one; the About and Privacy links open a new tab. Download and Copy in the Export tab still work.
- **Storage.** Autosave, presets and frame libraries work as usual, but in the storage the browser keeps for Token Maker inside that site, separate from tokenmaker.uk itself.
- **Tests:** `src/token-maker/embed/embedBridge.test.ts` (messages, origins, sizes, export size limits), `e2e/token-maker/embed.spec.ts` (a page frames the embed address, sends the sample goblin, gets a 2048 px PNG back, and the Add button asks for it) and `server/securityHeaders.test.ts` (only the embed address may be framed, and it keeps every other header). The extension's own end-to-end test drives a stand-in that speaks the same messages.

---

## 7. Server: the image proxy (Cloudflare Worker)

Two working endpoints, plus a health check. No storage, no logging of image content.

- `GET /api/fetch-image?url=…` → returns the image bytes (with correct content type).
- `GET /api/page-images?url=…` → returns JSON: a list of image URLs found on the page (with width/height hints).
- `/api/health` → `{"ok":true}`, to check the deployed Worker or Functions are running (`worker/index.ts`, `functions/api/health.ts`).

Security rules (port from the extension's `server/`):

- `https:` only (also for every redirect hop); max ~5 redirects.
- Refuse private/loopback/link-local IPs and local hostnames.
- Size cap (e.g. 20 MB images, 3 MB HTML), timeout (~10 s).
- Sniff content: images must really be images.
- Rate-limit per IP (simple, e.g. Cloudflare's built-in rules or a small in-memory limiter).
- Not an open proxy for arbitrary content: only images and HTML for image discovery.

*(Phase 2: the code lives in `server/`, shared by the Worker (`worker/index.ts`), `functions/api/*` and the Vite dev server. Rules as built: https only on the default port, no user names or passwords in addresses, at most 5 redirects with every hop checked, IP literals in private/reserved ranges and local names (`localhost`, no dot, `.local`, `.internal`, `.lan`, `.home.arpa` …) refused, 10 s for the whole request, 20 MB images and 3 MB HTML, images sniffed by their bytes (PNG, JPEG, GIF, WebP, AVIF, BMP, SVG) and sent with the sniffed type plus `Content-Security-Policy: sandbox` and `nosniff`, nothing cached by shared caches. Only requests from the site's own pages are answered: browsers send `Sec-Fetch-Site: same-origin` (or `same-site`), and older browsers without it a `Referer` or `Origin` on the same host; anything else, including a request with none of these (curl, scripts), gets 403. Those headers can be faked, so this keeps other websites and casual reuse out, and the rate limit deals with the rest. Rate limit: 20 page look-ups and 90 images a minute per IP (`LIMITS_PER_MINUTE` in `server/api.ts`). Deployed as a Worker, it uses Cloudflare's rate-limiting binding (`ratelimits` in `wrangler.jsonc`), shared by every copy of the Worker in a Cloudflare location; Pages Functions and the dev server count in each copy's memory instead. The dev server also looks up every hostname in DNS and refuses private addresses, because a home computer, unlike Cloudflare, can reach a private network; it connects with its own fetch (`server/pinnedFetch.ts`) whose DNS lookup refuses private addresses too, so a name can't pass the check and then point somewhere else (DNS rebinding). It counts the rate limit by the address that really connected, not `X-Forwarded-For`. The page scanner (`server/extractImages.ts`) is a single pass over the HTML rather than regular expressions, so broken or hostile markup can't make it slow. Image discovery skips scripts, styles, comments, SVGs, favicons, sprites and trackers, puts og:image first, and lists at most 60 images. The Pinterest handling (full-size pin pictures, messages for board links) was removed before the public release (§6.1); a Pinterest link is treated like any other page.)*

---

## 8. Layout and responsiveness

Desktop and phone are **equally important**.

**Desktop (≥ 1024 px):** top bar (logo and app switch, Batch toggle, Undo/Redo, New, Themes) · the tool rail down the left (see below) · large canvas in the centre with a floating toolbar (zoom slider, rotate, flip sideways, flip upside down, fit, fill, reset) · right-hand panel showing the chosen tab · bottom bar with token thumbnail, name, size, final pixel size, **Export** button, and the site links (the owner's Linktree, About, Privacy).

**Phone (< 768 px):** canvas fills the top part of the screen; a **bottom sheet** with the same tabs as the desktop rail in a scrolling row (see below) that can be dragged up/down; big touch targets (≥ 44 px); pinch to zoom, two-finger rotate; brushes work with finger and pen.

*(Phase 10, phone pass: every control is at least 44 px to touch on touch screens — slider and hex number boxes, swatches, segmented buttons, small buttons, list cards and the logo; segmented rows wrap rather than squeeze; the floating toolbar scrolls sideways rather than shrinking its buttons (on narrow phones its zoom readout is hidden); the sheet's grab handle reaches 24 px up over the canvas. When the bottom sheet is half or fully open the token moves up into the space above a half-open sheet instead of hiding behind it.)*

**Tablet:** desktop layout with a narrower panel, or phone layout in portrait. *(Phase 0: from 768 px wide the desktop layout is used with a 290 px panel; below 768 px the phone layout is used.)*

**Phone tabs → sections** (Phase 0, superseded by the tool rail below): the ten phone tabs hold the thirteen sections like this: Image = Image + Pop-out; Frame = Frame & shape + Size + Presets; every other tab holds the one section of the same name. On phones, the token summary and the Export button sit at the top of the bottom sheet instead of in a separate bottom bar.

**Panel sections** (history: the order after Phase 10, before the tool rail below): Import · Image (adjust, brush) · Background (background removal, then what's behind the art) · Frame & shape · Pop-out · Lighting & shadows · Effects (including the overlays that were the Foreground section) · Decorations · Size · Label · Presets · Export. A Simple / Advanced / Expert menu-style switch above Import hides, folds or shows the Advanced settings.

*(Owner's choice after the asset review, layout A — tool rail + focused panel: a **tool rail** runs down the left of the canvas with the panel's twelve tabs in three groups, in the order a token is made: **Art** — Picture (Import + Image), Cut-out (background removal and the erase/restore brush, + Pop-out); **Look** — Frame, Background, Light, Shadow, Effects, Decor, Label; **Finish** — Size, Presets, Export. The right-hand panel shows only the chosen tab; a tab with two sections opens them one at a time, and a tab with one shows it under a plain heading. Lighting & shadows became two sections, Lighting and Shadows, and Shadows shows one shadow at a time (Drop, Pop-out, Inner, each with a dot when it's on). Background removal moved from Background to Cut-out. The Simple / Advanced / Expert switch moved into the top bar's **Panel settings** button. *(Later, owner's request: the Panel settings button and the switch were removed; every section's Advanced settings are always in a closed **Advanced** drop-down.)* Phones use the same tabs in the bottom sheet's row; the rail's Up/Down/Home/End keys move between tabs. The two paragraphs above describe the layout before this.)*

**The tabs now** (Nov 2026, `layout/sections.tsx`): **13 tabs, one section each**, in three groups — **Picture:** Import, Colour (the adjustments that were "Image"), Cut-out (background removal, flat colour or AI, and the erase/restore brush), Background, Pop-out · **Style:** Frame, Light, Shadow, Effects, Decor, Label · **Finish:** Presets, Export. There is no Size tab: creature size and outer spacing are at the top of Export. The Picture and Style tabs and Export have a **Revert to default** button at the right of their heading that resets that tab's settings (`components/Section.tsx`). The same 13 tabs are the phone's bottom-sheet row.

**One tab at a time:** the panel shows only the chosen tab, to cut clutter and scrolling. Import is open to begin with.

**Panel width:** the side panel is 360 px (290 px on tablets) to start with, and can be dragged wider or narrower (280–760 px, never more than 60 % of the window); the width is remembered in this browser (`layout/panelWidth.ts`, `layout/PanelResizer.tsx`).

**Ad slot:** reserved space **below the editor** (the user scrolls down to see it), never covering the tool, behind a feature flag that is **off** for version 1. When on, a small notice explains ads keep the site free. *(The flag is `VITE_FEATURE_ADS=true`, read in `src/config/features.ts`.)*

**Themes button:** the top bar also has a **Themes** button (a painter's palette icon, `src/shell/PalettePicker.tsx`) that picks the theme for both apps (§9). It replaced Phase 0's System → Dark → Light theme button.

---

## 9. Visual design

**Direction: "Lamplit Workbench" with a moonlit sky** (chosen in Phase 0). A tinkerer's bench at night: warm charcoal surfaces, one brass/gold accent, and a deep navy tint that fades down from the top of the screen. The token is always the brightest, most saturated thing on screen. *(Owner feedback: one **Themes** button in the top bar (a palette icon) picks Dark, Light, Rustic, Night, Day, Sunset or Ocean for both apps (`src/shell/palettes.ts`); Light and Day are the light themes. It replaced the separate light/dark switch. The default is **Dark** (`midnight`: graphite panels on a navy page). The "Lamplit Workbench" look described here is now the **Rustic** theme (`lamplit`).)*

The values below are the base set in `src/styles/tokens.css` (the Lamplit/Rustic dark colours and the Light colours). Each theme then overrides the colours in `src/shell/palettes.css`. Change values there, not in components. `src/styles/contrast.test.ts` fails if a theme drops below WCAG AA contrast.

**Fonts** (bundled through `@fontsource`, never loaded from Google at runtime)

| Role | Font | Use |
|---|---|---|
| Display | Grenze 500/600 (SIL OFL) | Logo, section titles, page headings |
| UI | Atkinson Hyperlegible 400/700 (SIL OFL) | Every control, label and body text. Chosen because it is very easy to read. |

Type scale: 12 / 13 / 15 (body) / 18 (section titles) / 22 / 28 px.

**Colours**

| Token | Dark | Light | Use |
|---|---|---|---|
| `--bg-top` | `#0f1a2e` | `#dbe3ef` | Navy tint at the top (top bar, start of the page gradient) |
| `--bg` | `#16130f` | `#efe9df` | Page background (end of the gradient) |
| `--bg-gradient` | navy → `#141721` → charcoal | pale blue → warm parchment | Page background, top to bottom |
| `--surface` | `#211d18` | `#f8f4ee` | Panels, bars, bottom sheet |
| `--surface-raised` | `#2a251f` | `#ffffff` | Buttons, pop-up menus, hovered rows |
| `--surface-sunken` | `#110f0c` | `#e3dbcd` | Canvas edges, input boxes |
| `--border` / `--border-strong` | `#3a332a` / `#574c3e` | `#d3c8b6` / `#b3a58e` | Dividers / control outlines |
| `--text` | `#f1e9dc` | `#2a221a` | Main text |
| `--text-muted` | `#b3a794` | `#5f5242` | Secondary text (AA on all surfaces) |
| `--text-faint` | `#8a7f6f` | `#7d6f5c` | Large text / decorative only (3:1) |
| `--accent` | `#d6a24e` | `#8f5d12` | Brass/gold: primary button, selection, active tab |
| `--accent-hover` | `#e3b469` | `#7a4f0e` | Hover on accent |
| `--accent-soft` | gold 18% | gold 14% | Selected-tile and badge fills |
| `--on-accent` | `#1a1206` | `#fffaf2` | Text on the accent |
| `--focus` | `#f0c470` | `#8f5d12` | Keyboard focus ring |
| `--danger` / `--success` | `#e07a6a` / `#8cc58a` | `#a8402f` / `#3d7a3b` | Errors / confirmations |

**Spacing** (4 px grid): 4, 8, 12, 16, 24, 32, 48 px (`--space-1` … `--space-7`).

**Radii:** 6 px (small controls, swatches), 10 px (buttons, cards), 14 px (bottom sheet, large panels), pill (floating toolbar, badges).

**Shadows:** `--shadow-sm` (buttons), `--shadow-md` (floating toolbar), `--shadow-lg` (pop-up menus, bottom sheet). Darker and stronger in dark theme, warm brown and soft in light theme.

**Sizes:** controls are at least 32 px tall with a mouse and **44 px on touch screens** (`--hit`). Top bar 52 px, bottom bar 56 px, side panel 360 px to start with (290 px on tablets), and can be dragged from 280 to 760 px (§8).

**Components** (in `src/components/`, demonstrated at `/token-maker/kit`, linked only in development): `ControlLabel`, `DirectionDial` (the light and shadow direction dials), `Link` (in-app links), collapsible `Section` with an `Advanced` sub-drop-down, `Slider` (shows its value, accepts typed numbers, one undo step per drag, and a small notch under the track marking the default value), `ColorSwatches` (swatches + picker + hex box), `SegmentedButtons`, `TileGrid` (grouped picture tiles, like the frame picker), `ImageStrip`, `Toggle`, `GradientEditor` (a bar showing the gradient with one marker per colour: drag to move, click to set colour and opacity, click the bar to add).

**Motion:** 120 ms for hovers, 220 ms for opening and closing, all switched off for `prefers-reduced-motion`.

**Logo:** a placeholder gold ring with a star (`src/layout/BrandMark.tsx`, `public/favicon.svg`) until the final name and logo are decided.

---

## 10. Accessibility

- Every control reachable and usable by keyboard; visible focus.
- Sliders show values, accept typed numbers and mark their default value with a notch.
- Icon-only buttons have a short plain name for screen readers (and as a tooltip); nothing relies on hover alone.
- Respect `prefers-reduced-motion` (hover and open/close transitions switched off, §9).

*(Phase 10, as checked: axe (WCAG 2.1 A and AA) finds nothing in the editor with every section and its Advanced parts open, nor on the About, Privacy and UI kit pages, in the dark and light themes, on desktop, tablet and phone; every stop along the Tab order shows a focus ring; a token can be styled with the keyboard alone (sections open with Enter, choices move with the arrow keys, Ctrl+Z undoes). (The help pictures and their `HelpMedia` component were removed with the help tips in Nov 2026, §11.))*

*(Phase 10, performance: only the Import section comes with the first load; the other sections load lazily in the background once the editor is up, and the About, Privacy and UI kit pages only when visited (first-load JavaScript about 162 KB gzipped). While a slider or the art is dragged the preview canvas is drawn at a pixel density of at most 1.25 and comes back sharp when the drag ends. A test drags sliders on a phone with the CPU slowed four times.)*

*(Before launch, performance: the built-in frames are no longer part of the first load. A new token's frame, the Simple design, is its own small file (`config/defaultDesign.json`, written by `npm run tm:default-design` and checked against the catalogue by `render/defaultDesign.test.ts`); the catalogue (`render/builtInDesigns.ts` and the picker's list, `sections/frameTiles.ts`) is fetched through `render/frameCatalogue.ts` when the frame gallery opens, when the token's frame is another built-in design (for its colour pickers), or before a token from before version 11 that used an old built-in picture frame is upgraded (`readyToMigrate`). Each design's project is made when first used rather than all at load. The bottom bar's thumbnail draws the art from a copy already worked out, or a 192 px one, never the full-size art. Imported pictures are dropped from memory once the token, the batch and the undo history no longer use them (`state/assetCleanup.ts`), and their AI cut-out masks with them; saved AI masks are deleted with their saved pictures (`tidySavedAiMasks`). Switching batch pictures compares undo steps part by part (`sameValue`) instead of turning each into text.)*

---

## 11. Help tips ("?")

*(Removed after owner feedback: the app is self-explanatory, so there are no `?` buttons, no hover or long-press help cards, no help text file and no before/after help pictures. Icon-only buttons keep a short plain name for screen readers and as a tooltip.)*

---

## 12. Assets and licences

- Built-in backgrounds, overlays, decorations and PNG frames must be **CC0 / public domain** or made for the project. If something under another free licence (e.g. CC BY) is used, it must be credited.
- Keep `ASSETS-CREDITS.md` listing every asset, its source and licence. Show credits on an "About" page.
- Fonts: open licences only (SIL OFL; the three fictional-alphabet label fonts are CC0, CC BY and public domain, credited in `public/fonts/LICENSES.md`).

---

## 13. Privacy

- Images are processed in the visitor's browser. The proxy only passes images through; it stores nothing.
- No analytics or cookies in version 1 (if added later: privacy-friendly, with a notice).
- Short "Privacy" and "About" pages.

*(Phase 10, as built: the Privacy page says pictures stay on the device; what the web-address proxy does (fetches, passes back, keeps nothing; a one-minute in-memory count per internet address against misuse); that previews load straight from the other site; that the AI cut-out downloads its model once (about 100 MB) from Hugging Face and its program from the jsDelivr CDN, then runs on the device without uploading the picture; what is kept in browser storage (the current token and its pictures; saved presets; uploaded frames, fonts and effect or decoration pictures; the AI cut-outs and the cached AI model; small settings such as the theme, panel width, brush size and export choices) and how to clear it; that Cloudflare hosts the site as a Worker; and that any change (e.g. adverts) will be announced there first. The About page explains the three steps and shows `ASSETS-CREDITS.md`'s table, read at build time by `src/pages/credits.ts`.)*

---

## 14. Quality rules for the AI building this

- Read this file first. Follow it. If something here is unclear or seems wrong, ask the owner before changing direction, then update this file.
- Keep the renderer pure and tested; add pixel tests for each new layer type.
- Test on desktop and phone viewports (Playwright) for every phase.
- Keep components small; one stylesheet / design-token file for the look.
- Explain what you did in plain English at the end of each phase, with Windows (PowerShell) commands to run and see it.
- Update `README.md` and this file when something changes.

---

## 15. Future features (not in version 1)

Mark **(paid?)** = candidates for a paid version of the tool. *(AI background removal was on this list; it is now built, in the browser and free: §6.2.)*

| Feature | Notes |
|---|---|
| AI auto pop-out **(paid?)** | Detect the subject and suggest a pop-out mask. |
| AI relighting **(paid?)** | "Relight"-style relighting of the imported image. |
| Animated borders and overlays **(paid?)** | Effects already take a time parameter; export GIF / APNG / WebM. |
| Pinterest board browsing | Requires a registered, approved Pinterest developer app and user login (OAuth). |
| Send to VTT | Owlbear Rodeo companion extension (or the owner's existing one), Foundry VTT module, per-VTT export presets (ideal sizes, names). |
| Condition-variant pack | Export a token plus its bloodied/petrified/etc. versions in one ZIP. |
| Accounts + cloud saving **(paid?)** | Presets and tokens across devices. Presets already carry ids and `schemaVersion` to make this easy. |
| Premium asset packs **(paid?)** | Extra frames, decorations, backgrounds. |
| Adverts | Slot already reserved below the editor (§8). |
