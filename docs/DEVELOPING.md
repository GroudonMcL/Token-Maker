# Developing Token Maker

How to test, deploy and find your way round the code. To set up and run the site locally, see **Running it** in the [README](../README.md#running-it).

## Checking it works

| Command | What it does |
|---|---|
| `npm test` | Unit tests for both apps (Vitest; one project per app, each with its own set-up). |
| `npm run e2e` | End-to-end tests (Playwright): `e2e/shell` tests the main page and sending a frame; `e2e/token-maker` and `e2e/frame-maker` are each app's own tests, on each app's page. Add `--project=shell` (or `tm-desktop`, `fm-desktop`…) to run only some. |
| `npm run typecheck` | Checks the TypeScript. |
| `npm run lint` | ESLint. |
| `npm run build` | Builds the site into `dist/`, with three pages: `index.html`, `token-maker/index.html` and `frame-maker/index.html`. |
| `npm run preview` | Serves the built `dist/` folder (usually at <http://localhost:4173>). |
| `npm run pages:dev` | Builds, then serves `dist/` with Cloudflare's Pages runtime (`wrangler pages dev`, port 8788), so the image proxy in `functions/` runs too. |
| `npm run share-image` | Retakes `public/share.png`, the picture shown when a link to the site is shared. Needs `npm run preview` running. |
| `npm run readme-images` | Retakes the walkthrough pictures in the README (`docs/images/`). Needs `npm run preview` running. If a button the script clicks is renamed, update `scripts/shell/readme-images.ts`. |
| `npm run tm:…` / `npm run fm:…` | Each app's drawing and sheet scripts (`tm:frame-sheet`, `tm:picture-thumbs`, `fm:frame-sheet`, `fm:screenshots`, `fm:share-copy`…). They are described in each app's design document. |

The scripts that take pictures use Playwright's Chromium. Set `CHROMIUM_PATH` to use a browser that is already installed instead.

## Deploying

Cloudflare now builds new sites as **Workers** (Pages is the older option). In the Cloudflare dashboard:

1. **Workers & Pages → Create application → Import a repository** (or **GitHub**), and pick `Token-Maker`.
2. **Project name:** `token-maker`. It must match `name` in `wrangler.jsonc`.
3. **Build command:** `npm run build`. **Deploy command:** `npx wrangler deploy` (the default). Leave the root directory empty.
4. **Save and Deploy**, then open `https://token-maker.<your-account>.workers.dev`. Check `/api/health` shows `{"ok":true}`.
5. **Custom domain:** in the Worker's **Settings → Domains & Routes → Add → Custom domain**, add `tokenmaker.uk` (and `www.tokenmaker.uk` if wanted). The domain's DNS must be on Cloudflare.

Every push to `main` deploys again; other branches get a preview link. Node 22 comes from `.node-version`.

How it is set up: `wrangler.jsonc` serves `dist/`, declares the image proxy's rate limiters (`ratelimits`: 90 picture and 20 page requests a minute per visitor), and runs `worker/index.ts` first for `/api/*` (Token Maker's image proxy for web imports) and `/token-maker/*` (so `/token-maker/about` gets Token Maker's own page, not the main page). `public/_headers` sets the security headers (Content-Security-Policy, HSTS, COOP) and lets the site show its own pages in frames (`SAMEORIGIN`) and no other site can. Workers reads `_headers` too. What the Content-Security-Policy allows, and why, is in `server/securityHeaders.ts`; **if you add adverts, analytics or another outside script, add its hosts to the policy**, or the browser blocks it.

A Cloudflare **Pages** project still works: build command `npm run build`, output folder `dist`. `functions/` runs the image proxy there, and `functions/token-maker/` sends Token Maker's pages to Token Maker's own page. A Pages deploy has only the in-memory rate limiter. `public/_redirects` sends the old `/frame-studio/` addresses to `/frame-maker/`.

### The rename from Token Studio

The site was called Token Studio, and Frame Maker was Frame Studio. Frame Maker now saves `.framemaker.json` files; the old `.framestudio.json` files open as before. Some names inside saved files and the browser's storage still say `frame-studio` (the `frame-studio-project` file format, the `frame-studio:…` and `token-studio:app` storage keys), so files and settings people already have keep working. Don't rename those.

## How it fits together

```
index.html, src/shell/        The main page: each app in its own frame, the app switch and the themes both apps use.
                              Frames keep the apps' styles and keyboard shortcuts (Ctrl+Z…) apart.
token-maker/index.html        Token Maker's page   → src/token-maker/
frame-maker/index.html        Frame Maker's page   → src/frame-maker/
server/, functions/, worker/  Token Maker's image proxy for web imports (server/ is the shared code,
                              functions/ is for Cloudflare Pages, worker/ for Cloudflare Workers)
public/                       Fonts, backgrounds, frames, pictures, photo textures, the sample goblin,
                              the favicon and share picture, and the _headers and _redirects files
scripts/token-maker/, scripts/frame-maker/, scripts/shell/   Each app's scripts, and the site's
e2e/shell, e2e/token-maker, e2e/frame-maker                  End-to-end tests
docs/token-maker/, docs/frame-maker/                         Each app's design documents
docs/images/                  The README's walkthrough pictures
```

The theme (palette) both apps use is in `src/shell/palettes.ts` and `palettes.css`. Dark is the default; Light and Day are the light ones.

Sending a frame: Frame Maker (`src/frame-maker/io/sendToTokenMaker.ts`) posts the project file's text, with its preview, to the main page. The page switches to Token Maker and passes it on as soon as Token Maker says it is ready (`src/token-maker/editor/shellBridge.ts`). Token Maker then opens it exactly like a `.framemaker.json` file. Messages are only accepted from the same site.

Loading: the built-in frame gallery (more than 300 designs) is not part of either app's first load. Token Maker fetches it when the frame gallery opens, and Frame Maker when **New** or **Add frame** opens. The 32 photo textures are separate files in `public/textures/`, fetched when a design uses them. The AI cut-out's model (about 100 MB) downloads only when someone uses it.

### Token Maker inside other sites

`/token-maker/embed` is Token Maker for the Owlbear Rodeo extension to show in a frame: the only page other (https) sites may frame, with a small message bridge for a picture in and a PNG out. See [`token-maker/DESIGN.md`](token-maker/DESIGN.md) §6.13 before changing `src/token-maker/embed/`, the embed headers in `server/securityHeaders.ts`, or the routes in `worker/index.ts` and `functions/token-maker/`: the extension relies on the message names and fields staying as they are.

### The shared code copies

Each app still has its own copy of some of the other's code, carried over unchanged:

- `src/frame-maker/engine/legacy/` is a copy of Token Maker's frame renderer (`src/token-maker/render/`).
- `src/token-maker/frameMaker/` is a copy of Frame Maker's project reader and renderer.

Each copy has a `SOURCE.json`, and a test fails if a copied file is edited. To update Token Maker's copy of Frame Maker after changing Frame Maker, run `npm run fm:share-copy` (add the paths of any new files the copied ones import, such as `render/newFile.ts`); it rewrites the engine's import path and the hashes in `SOURCE.json`. The engine copy is still updated by hand: copy the changed file from `src/token-maker/render/` into `src/frame-maker/engine/legacy/` and update its hash in that folder's `SOURCE.json`.

## Other documents

- [`token-maker/DESIGN.md`](token-maker/DESIGN.md): Token Maker's design
- [`frame-maker/DESIGN.md`](frame-maker/DESIGN.md): Frame Maker's design
- [`AI-ART-REPLACEMENT.md`](AI-ART-REPLACEMENT.md): art drawn by code, and what has been replaced
- [`RELEASE-CHECKLIST.md`](RELEASE-CHECKLIST.md): the checks made before going public
- [`../ASSETS-CREDITS.md`](../ASSETS-CREDITS.md): fonts, pictures and textures and their licences
