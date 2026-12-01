import { expect, test } from '@playwright/test';

// Token Maker at /token-maker/embed inside another page, driven the way the
// Owlbear Rodeo extension drives it (DESIGN.md §6.13): a picture in, a PNG out.
// The host page is served from the dev server's own origin here; in use it is
// another https site, which the embed address's headers allow.

const HOST_PAGE = `<!doctype html><body style="margin:0">
<iframe id="tm" src="/token-maker/embed" style="width:100vw;height:100vh;border:0"></iframe>
<script>
  const tm = document.getElementById('tm');
  window.events = [];
  let id = 0;
  const waiting = {};
  window.ask = (m) => new Promise((resolve, reject) => {
    const i = ++id;
    waiting[i] = { resolve, reject };
    tm.contentWindow.postMessage({ ...m, id: i }, location.origin);
  });
  addEventListener('message', (e) => {
    if (e.source !== tm.contentWindow) return;
    const d = e.data;
    window.events.push(d.type);
    if (d.type === 'tokenmaker:embed-state') window.tmState = d;
    if (d.type === 'tokenmaker:embed-ready') window.ready = true;
    if (d.id && waiting[d.id]) {
      if (d.type === 'tokenmaker:embed-error') waiting[d.id].reject(new Error(d.message));
      else waiting[d.id].resolve(d);
      delete waiting[d.id];
    }
  });
</script>`;

test('another site frames Token Maker, sends a picture and gets the token back', async ({ page }) => {
  await page.route('**/embed-host.html', (route) => route.fulfill({ contentType: 'text/html', body: HOST_PAGE }));
  await page.goto('/embed-host.html');
  await page.waitForFunction(() => (window as unknown as { ready?: boolean }).ready === true, null, { timeout: 30_000 });

  await page.evaluate(async () => {
    const image = await (await fetch('/sample/true-goblin.png')).blob();
    const w = window as unknown as { ask: (m: object) => Promise<unknown> };
    await w.ask({ type: 'tokenmaker:embed-load', image, fileName: 'goblin.png', name: 'Goblin Boss', size: { preset: 'large' }, hostName: 'Owlbear' });
  });

  const tm = page.frameLocator('#tm');
  const add = tm.getByRole('button', { name: /^Add/ }).last();
  await expect(add).toBeEnabled();
  await expect.poll(() => page.evaluate(() => (window as unknown as { tmState?: { name: string; squares: number; hasArt: boolean } }).tmState)).toMatchObject({
    name: 'Goblin Boss',
    squares: 2,
    hasArt: true,
  });
  // One token at a time goes to the host: no Batch, and the app switch isn't there.
  await expect(tm.getByText('Batch', { exact: true })).toHaveCount(0);

  const result = await page.evaluate(async () => {
    const w = window as unknown as { ask: (m: object) => Promise<{ png: Blob; width: number; squares: number; name: string }> };
    const r = await w.ask({ type: 'tokenmaker:embed-export', pxPerSquare: 1024, maxSide: 2048 });
    const bitmap = await createImageBitmap(r.png);
    return { type: r.png.type, width: r.width, squares: r.squares, name: r.name, decoded: [bitmap.width, bitmap.height] };
  });
  expect(result).toEqual({ type: 'image/png', width: 2048, squares: 2, name: 'Goblin Boss', decoded: [2048, 2048] });

  await add.click();
  await expect.poll(() => page.evaluate(() => (window as unknown as { events: string[] }).events.includes('tokenmaker:embed-submit'))).toBe(true);
});

test('Token Maker on its own page has no Add button', async ({ page }) => {
  await page.goto('/token-maker/embed');
  await expect(page.getByText('Drop, paste or upload an image')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Add to/ })).toHaveCount(0);
});
