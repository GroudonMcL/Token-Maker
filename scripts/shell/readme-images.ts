// Takes the walkthrough pictures in the README (docs/images/*.jpg): Token Maker
// with the True Goblin sample from import to export, then Frame Maker's
// gallery and its Send to Token Maker menu. The token uses the Stamped frame,
// with a crown on the goblin's head. 1400 × 860, Dark theme.
// Taken from the built site, so links that only show while developing (UI kit) are left out.
//   npm run build && npm run preview    (in one window)
//   npm run readme-images               (in another; or pass a base address)
// If the app's buttons are renamed, update the names below.
import { chromium, type Page } from '@playwright/test';

const base = process.argv[2] ?? 'http://localhost:4173';
const out = 'docs/images';

// CHROMIUM_PATH lets a pre-installed browser be used instead of Playwright's own.
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const page = await browser.newPage({ viewport: { width: 1400, height: 860 } });
const shot = (p: Page, name: string) => p.screenshot({ path: `${out}/${name}.jpg`, type: 'jpeg', quality: 85 });
const wait = (ms: number) => page.waitForTimeout(ms);

await page.goto(base);
await wait(3000);
const tm = page.frameLocator('iframe[src*="token-maker"]');
await shot(page, 'tm-1-start');

// A picture, then a frame from the gallery.
await tm.getByRole('button', { name: 'Try a sample' }).click();
await wait(4000);
await tm.getByRole('tab', { name: 'Frame' }).click();
await tm.getByRole('button', { name: 'Change frame' }).click();
await wait(3500);
await shot(page, 'tm-2-frames');
await tm.getByPlaceholder('Search frames').fill('Stamped');
await wait(1500);
await tm.getByText('Stamped', { exact: true }).first().click();
await wait(2500);

// A crown, moved onto the goblin's head and straightened, then a label.
await tm.getByRole('tab', { name: 'Decor' }).click();
await wait(1500);
await tm.getByText('Pale gold imperial crown', { exact: true }).click();
await wait(2500);
// The crown starts at the frame's top right (735, 290 on the page at this window size).
// Alt-drag places it freely, on top of the head.
await page.keyboard.down('Alt');
await page.mouse.move(735, 290);
await page.mouse.down();
for (let i = 1; i <= 20; i++) await page.mouse.move(735 - (175 * i) / 20, 290 - (8 * i) / 20);
await page.mouse.up();
await page.keyboard.up('Alt');
await wait(1500);
// Size, Rotation, Opacity: straighten it.
await tm.locator('.side-panel').getByRole('slider').nth(1).fill('0');
await wait(2000);
await shot(page, 'tm-3-decorations');
await tm.getByRole('tab', { name: 'Label' }).click();
await tm.getByRole('button', { name: 'Add a label' }).click();
await wait(2500);
await shot(page, 'tm-4-label');
await tm.getByRole('tab', { name: 'Export' }).click();
await wait(2000);
await shot(page, 'tm-5-export');

// Frame Maker: the gallery, then an editable design and its Send to Token Maker menu.
await tm.getByRole('button', { name: /Frame Maker/ }).first().click();
await wait(3000);
const fm = page.frameLocator('iframe[src*="frame-maker"]');
const templates = fm.getByRole('button', { name: 'Show me the templates' });
if (await templates.count()) await templates.click();
else await fm.getByRole('button', { name: 'New' }).click();
await wait(3500);
await shot(page, 'fm-1-gallery');
await fm.getByRole('tab', { name: /Editable layers/ }).click();
await wait(2500);
await fm.locator('.frame-gallery__panel button').nth(6).click();
// Let the "Started from…" message go away.
await wait(7000);
await fm.getByRole('button', { name: 'Export' }).click();
await wait(2000);
await shot(page, 'fm-2-send');

await browser.close();
