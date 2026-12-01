# AI-made art to replace

This is a working list of the art in Token Maker and Frame Maker that is drawn by code the AI wrote (or saved from that code), so the owner can swap each piece for their own. Open-licence art is **not** on this list: the Kenney sprites and icons, the Openclipart ornaments, the museum paintings, NASA pictures, Poly Haven and ambientCG photos, the open-licence effect and decoration pictures, and the Lucide interface icons. All of it is credited in [`ASSETS-CREDITS.md`](../ASSETS-CREDITS.md).

*Last checked against the code on 1 December 2026.*

A replacement pack (`token-maker-ai-art.zip`) was made on 27 October 2026. It has:

- **`A-replace-these-files/`**: the AI-made files in `public/`. Make your own version with the **same name, size and format** and send it back. Each one is a straight swap.
- **`B-code-drawn-reference/`**: a 512 px picture of each piece of art that has no file because code draws it as the page runs. Send back a picture (PNG with a see-through background, at least 1024 px) or a Frame Maker design (`.framemaker.json`). The code then changes so the app uses yours.

Some of the pack is out of date now: several groups below have since been replaced or removed.

How much each group matters:

- **Artwork** is what people see and pick: frames, decorations, backgrounds, the logo. Replace all of it.
- **Patterns** are procedural looks such as textures and smoke. They are art too, so replace them if you want everything to be yours.
- **Tools** are geometric primitives and image filters such as a circle shape, a glow or a vignette. They are not really artwork, so keeping them is reasonable. It's your call.

## Token Maker

### Files in `public/`

| ✓ | What | Files | Status |
|---|---|---|---|
| [x] | 10 drawn backgrounds ("Drawn" group) | `backgrounds/` | **Done:** replaced by open-licence paintings, NASA photos and ambientCG textures. The "Drawn" group is gone |
| [x] | 8 picture frames (gilded-laurel, iron-rivets, runestone…) | were `frames/<name>.webp` | **Removed.** Frame → Picture now offers 9 picture frames saved from the Essentials designs (`public/frames/essentials-*.webp`, made by `npm run tm:raster-frames`) |
| [x] | "Try a sample" goblin | `sample/true-goblin.png` | **Done:** the owner's True Goblin |
| [x] | Favicon and top-bar logo | `favicon.svg`, `apple-touch-icon.png` | **Done:** the owner's TM ring |
| [x] | Help pictures | were `help/*.webp` | **Removed** with the help tips (4 November 2026) |

### Drawn by code

| ✓ | Group | Items | Code | Kind |
|---|---|---|---|---|
| [ ] | 26 code-drawn frames (14 still offered) | Offered: Stamped, Gilded, Arcane, Infernal, Double line, Polished, Oak, Knotwork, Harlequin, Starfield, Bard, Rogue, Wizard and the "No frame" option. Hidden after the frame review (still drawn for saved tokens): Engraved, Cobblestone, Magma, Barbarian, Druid, Fighter, Monk, Paladin, Ranger, Sorcerer, Warlock, Artificer | `src/token-maker/render/catalog.ts`, `finishes.ts`, `frames.ts`, `frameKit.ts` (copied in `src/frame-maker/engine/legacy/`); hidden list in `src/token-maker/sections/frameTiles.ts` | Artwork. Best replaced by your Frame Maker designs |
| [ ] | Built-in frame designs (about 300, shared with Frame Maker) | Essentials and the frames kept in the frame reviews, built from Frame Maker layers, library pictures and textures | `src/frame-maker/project/builtInFrames.ts`, `essentialsData.ts`, `reviewFramesData.ts`, `libraryFrames.ts`, `pictureFrameTemplates.ts` | Artwork. Check which are your own picks or designs and which are AI-built |
| [x] | 18 code-drawn decorations | Gem, crown, star, skull, horn, wing, ribbon, laurel, chain, leaf, class icons… | `src/token-maker/render/decorationPainters.ts` | **Done:** every decoration offered is now an open-licence picture (6–7 November 2026). The old ones are only drawn for saved tokens that use them |
| [x] | 19 code-drawn effects | Fire, Frost, Poison, Lightning, Necrotic, Radiant, Bloodied, Petrified, Ethereal…, Embers, Sparkles, Foliage, Cobwebs | was `src/token-maker/render/effectPainters.ts` | **Done:** replaced by open-licence pictures (4 November 2026) |
| [ ] | Code-drawn effects that are left | Mist and Smoke (with their Style looks) | `src/token-maker/render/effectPainters.ts`, `effectStyles.ts` | Patterns |
| [ ] | Filter effects | Outer glow, Inner glow, Vignette, Gradient, Edge shadow, Edge light, Spotlight | `effectPainters.ts`, `overlays.ts`, `effectStyles.ts` | Tools (fine to keep) |
| [ ] | 6 label shapes | Ring text, Banner, Plaque, Pill, Box, Plain text | `src/token-maker/render/label.ts` | Artwork (the banner especially) |
| [ ] | 8 built-in presets | Boss, Undead, Party member, Minion, Fey, Fiend, Celestial, Construct | `src/token-maker/presets/builtins.ts` | Made from the frames, effects and decorations above. Check them when those change |
| [ ] | Stand-in portrait | The sky, hills and figure in frame tiles, thumbnails and sheets (Frame Maker uses it too) | `src/token-maker/render/sampleArt.ts` | Artwork |
| [ ] | 5 token shapes | Circle, Rounded, Square, Hexagon, Flat hex | `src/token-maker/render/shapes.ts` | Tools (fine to keep) |

### Interface

| ✓ | What | Code |
|---|---|---|
| [x] | Logo in the top bar (the owner's TM ring, same as the favicon) | `src/token-maker/layout/BrandMark.tsx` |
| [ ] | 6 label-shape picker icons | `src/token-maker/sections/LabelSection.tsx` (`ShapeIcon`) |

Every other interface icon is from Lucide (ISC licence).

## Frame Maker

| ✓ | Group | Items | Code | Kind |
|---|---|---|---|---|
| [ ] | 2 layered templates | Glowing runes, Night sky (the other 15 were removed in the frame review and survive only as test samples) | `src/frame-maker/project/defaults.ts` (`LAYERED_TEMPLATES`) | Artwork |
| [ ] | 9 themed borders | Fey glade, Gothic thorns, Tidal ring, Archmage's sigil ring, Hellfire ring, Stormcaller, Clockwork brass, Celtic knot, Celestial halo | `src/frame-maker/project/themedTemplates.ts` | Artwork |
| [ ] | 4 crafted borders | Gilded filigree, Guild ring (gold), Emberforged, Storm wisps | `src/frame-maker/project/craftedTemplates.ts` | Artwork |
| [ ] | 26 Token Maker frames as templates | The same frames as in Token Maker, opened as starting points | `src/frame-maker/engine/legacy/` and `project/convert.ts` | Artwork. Replaced along with Token Maker's |
| [ ] | 43 drawn ornaments | Arrow, bead, Celtic knot, crown, skull, fleur-de-lis, eye, rune, star, sun… and plain circle, square, triangle, diamond | `src/frame-maker/render/elements.ts` | Artwork (crown, skull, fleur, eye and the like) or tools (circle, square, triangle, diamond) |
| [ ] | 35 procedural textures | Marble, Hammered metal, Wood grain, Stone blocks, Dragon scales, Chainmail, Frost, Nebula, Arcane circuitry… | `src/frame-maker/render/textures.ts`, `naturalTextures.ts` | Patterns. Can be swapped for the photo textures |
| [ ] | Generators | Vine, roots, thorns, tendrils, antlers; cracks, lightning; contours; cells | `src/frame-maker/render/generators.ts` | Patterns or tools |
| [ ] | Shapes and styles | Shape layer shapes (ring, crescent, teardrop…); style library (Gold, Bronze, Ruby, Hellfire…) | `render/shapeOutlines.ts`, `project/styles.ts` | Tools (fine to keep) |

Frame Maker's 141 library pictures (roses, ornaments, effects) and 32 photo textures are open-licence and credited.

## Made from the art above (redone automatically, not by hand)

These are drawn by scripts from the art above, so they update once the art is replaced:

- `public/frames/essentials-*.webp` and the frame thumbnails: run `npm run tm:raster-frames` and `npm run tm:frame-thumbs`.
- `docs/frame-maker/screenshots/`: Frame Maker's documentation screenshots. Run `npm run fm:screenshots`. They aren't on the site.
- `docs/images/`: the README's walkthrough pictures. Run `npm run readme-images`.
- `e2e/token-maker/fixtures/` and `scripts/token-maker/make-fixture.ts`: pictures for the tests only. They are never shown to visitors.
- Frame, decoration, effect and preset tiles in the panels: drawn as the page runs.
