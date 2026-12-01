# Token Maker

### ▶ Use it now: **<https://tokenmaker.uk>**

Make tokens for D&D and other tabletop RPGs, and design the frames that go round them. Two apps on one free website:

- **Token Maker** turns any picture into a framed, round, square or hex token, ready to download for your virtual tabletop (Foundry, Roll20, Owlbear Rodeo and others).
- **Frame Maker** lets you design your own frames, layer by layer, and send them straight to Token Maker.

Everything runs in your browser, on your own device: no sign-up, no accounts, no analytics, no cookies. Your work is saved in the browser as you go.

![A finished token in Token Maker: the True Goblin in the Stamped frame, wearing a gold crown, with its name round the ring](docs/images/tm-4-label.jpg)

## Making a token

The tabs down the left take you through it from top to bottom (**Picture**, then **Style**, then **Finish**). The **Next** button at the bottom of each tab opens the next one, so you can simply follow it. You can skip any tab.

### 1. Add a picture

Click **Upload image**, drag a picture onto the page or paste one (Ctrl+V). You can also paste a link to a picture or a web page. **Try a sample** loads a ready-made goblin so you can play first. **Find art online** searches the big art sites for you and can leave out AI-made art.

![Token Maker when it first opens: an empty frame with Upload image and Try a sample buttons](docs/images/tm-1-start.jpg)

Then, if you need them:

- Drag the picture on the token to move it, use the toolbar above it to zoom, rotate, flip, fit or fill, and the corner handles to resize.
- **Colour**: brightness, contrast, saturation and other colour fixes.
- **Cut-out**: remove the picture's own background, either by colour or with the AI cut-out. The AI cut-out runs on your device and downloads a model of about 100 MB the first time.
- **Background**: a colour, gradient or picture (paintings, space photos, textures) behind the figure.
- **Pop-out**: paint over the parts of the figure (a head, a weapon) that should stand out in front of the frame.

### 2. Choose a frame

Open **Frame** and click **Change frame** to browse more than 300 frames by category (Metal & Gems, Stone & Earth, Magic…) or by tag, or search them. Pick the token's shape (circle, rounded, square, hexagon or flat hex), the frame's colour and its thickness. **Picture** uses a frame picture (a built-in one, or upload your own with a see-through hole), and **Frame Maker** uses a design you made in Frame Maker.

![The frame gallery: frames sorted into categories, with tags to filter by and a search box](docs/images/tm-2-frames.jpg)

### 3. Style it

- **Light** and **Shadow**: the direction and colour of the light, and drop, pop-out and inner shadows.
- **Effects**: glows, fire, frost, poison, mist and smoke, blood, cobwebs and more, for conditions or atmosphere.
- **Decor**: gems, crowns, horns, wings, laurels, ornaments and corner pieces to place on the frame. Drag a decoration to move it, and use its handles to turn or resize it.

![The Decor tab, with a gold crown placed on the goblin's head and its size, rotation and position settings](docs/images/tm-3-decorations.jpg)

- **Label**: the token's name round the ring, or on a banner, plaque, pill or box, in one of 18 fantasy fonts (or upload your own).

### 4. Save the look and download

- **Presets**: start from a built-in look (Boss, Undead, Party member…), or save your own and reuse it on other tokens. Saved looks can be shared as a file or a code.
- **Export**: pick the creature's size (Tiny to Gargantuan, which sets how many map squares it covers), PNG or WebP, and how many pixels per square. Then **Download** it, or **Copy to clipboard** to paste it straight into your VTT. The **Export PNG** button at the bottom right works from any tab.

![The Export tab: creature size, outer spacing, file format, pixels per square and file name](docs/images/tm-5-export.jpg)

### More handy things

- **Batch** (top bar): add several pictures that all share one style, then **Export all as ZIP**. Good for a whole party or a horde of goblins.
- **Undo / Redo** (Ctrl+Z / Ctrl+Y), and **New** to start a fresh token.
- **Revert to default** at the top of each tab undoes everything in that tab.
- The palette button at the top right picks a colour theme for both apps.
- Works on phones and tablets too. On a phone the tabs sit in a sheet at the bottom of the screen.

## Designing a frame in Frame Maker

Click **Frame Maker** at the top left to switch apps. Token Maker stays open, so you lose nothing.

1. **New** opens the gallery. Start from any of Token Maker's frames, from a design under **Editable layers**, or from a **Blank project**.

   ![Frame Maker's gallery for starting a new frame](docs/images/fm-1-gallery.jpg)

2. A frame is a stack of **Layers** (on the left): bands, lines, textures, repeated shapes such as runes or gems, pictures and text. Click a layer to change it in **Properties** (on the right). **Add layer** adds more. Everything follows the frame's band, so one design fits every token shape: try the shapes under the canvas. The **Lighting** dial lights every layer at once.
3. **Basic** / **Advanced** in the top bar shows fewer or more settings. Point at any **?** for a tip. **Variations** shows other patterns, colours and sizes of the design, and **Theme** recolours the whole design from one colour.
4. When you're happy, click **Export → Frame for Token Maker → Send to Token Maker**. The page switches back to Token Maker with your design as the token's frame. It is also kept under **Frame → Frame Maker** for later.

   ![Frame Maker's layers and properties, with the Export menu open on Send to Token Maker](docs/images/fm-2-send.jpg)

**Save** downloads the design as a `.framemaker.json` file you can open again later, and **Export** can also make PNG pictures, a sheet of every shape, or a token pack.

## Inside Owlbear Rodeo

Token Maker is also the token editor of the LegendKeeper to Owlbear Rodeo extension: it opens inside Owlbear with a LegendKeeper page's picture already in it, and **Add to Owlbear** puts the finished token on the map. That copy keeps its own saved looks and presets, separate from this site's.

## Bug reports and contact

For bug reports, privacy questions or takedown requests, message [u/CrystalFrogMaps](https://www.reddit.com/user/CrystalFrogMaps/) on Reddit, or [open an issue](https://github.com/GroudonMcL/Token-Maker/issues) on this repository. Please say what you were doing, which browser and device you used, and include a screenshot if you can.

## Licence

The code is under the [MIT licence](LICENSE). The bundled fonts, pictures and other assets keep their own licences, listed in [`ASSETS-CREDITS.md`](ASSETS-CREDITS.md). If you use the site, you must have the rights to the pictures you upload or link to; see the Terms of use on Token Maker's [Privacy page](https://tokenmaker.uk/token-maker/privacy).

## Running it

You need Node 22 or newer (`winget install OpenJS.NodeJS.LTS` on Windows).

```powershell
npm install
npx playwright install chromium   # only needed for the end-to-end tests
npm run dev
```

Open the address it prints (usually <http://localhost:5173>).

| Address | What it is |
|---|---|
| `/` | The main page: both apps, switched by the titles in their top bars |
| `/token-maker/` | Token Maker on its own (also `/token-maker/about`, `/token-maker/privacy`, `/token-maker/kit`) |
| `/frame-maker/` | Frame Maker on its own |

Testing, deploying, how the code fits together and the design documents are described in [`docs/DEVELOPING.md`](docs/DEVELOPING.md).

## Documents

- [`docs/DEVELOPING.md`](docs/DEVELOPING.md): tests, deploying to Cloudflare, and how the code fits together
- [`docs/token-maker/DESIGN.md`](docs/token-maker/DESIGN.md): Token Maker's design
- [`docs/frame-maker/DESIGN.md`](docs/frame-maker/DESIGN.md): Frame Maker's design
- [`ASSETS-CREDITS.md`](ASSETS-CREDITS.md): fonts, pictures and textures and their licences, for both apps

---

**About AI use:** AI tools were used in the creation of this app. All assets (images, frames, etc.) were either made by the author or are open-source images, credited in [`ASSETS-CREDITS.md`](ASSETS-CREDITS.md).
