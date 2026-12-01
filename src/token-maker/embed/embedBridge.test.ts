import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { getDoc, resetDoc, updateDoc } from '../state/tokenStore';
import {
  EMBED_ERROR,
  EMBED_EXPORT,
  EMBED_EXPORTED,
  EMBED_LOAD,
  EMBED_LOADED,
  EMBED_READY,
  EMBED_STATE,
  EMBED_SUBMIT,
  embedPxPerSquare,
  embedState,
  listenForHost,
  sizeFromHost,
  submitToHost,
} from './embedBridge';

// Decoding and drawing need a real browser; the bridge's own work is what's tested here.
vi.mock('../import/importImage', () => ({
  importImageFile: vi.fn(async () => {
    updateDoc((doc) => ({ ...doc, art: { ...doc.art, assetId: 'asset:test' } }));
  }),
}));
vi.mock('../export/exportToken', () => ({
  exportToken: vi.fn(async (_doc: unknown, _assets: unknown, opts: { pxPerSquare: number; format: string }) => ({ fake: 'png', ...opts })),
  missingPartsMessage: () => null,
}));

const HOST = 'https://owlbear-extension.example';
let host: Window;
let posted: { message: Record<string, unknown>; origin: string }[];

function fromHost(data: unknown, origin = HOST, source: Window | null = host) {
  window.dispatchEvent(new MessageEvent('message', { data, origin, source }));
}
const flush = () => new Promise((r) => setTimeout(r, 0));
const last = (type: string) => posted.filter((p) => p.message.type === type).at(-1);

beforeAll(() => {
  // The page is framed: its parent is another window, and it is at the embed address.
  const frame = document.createElement('iframe');
  document.body.append(frame);
  host = frame.contentWindow!;
  host.postMessage = ((message: Record<string, unknown>, origin: string) => void posted.push({ message, origin })) as Window['postMessage'];
  Object.defineProperty(window, 'parent', { configurable: true, value: host });
  window.history.replaceState(null, '', '/token-maker/embed');
  posted = [];
  listenForHost();
});

afterAll(() => {
  Object.defineProperty(window, 'parent', { configurable: true, value: window });
  window.history.replaceState(null, '', '/');
});

beforeEach(() => resetDoc());

describe('Token Maker embedded in another site', () => {
  it('says it is ready, to any origin, with nothing in it', () => {
    expect(posted[0]).toEqual({ message: { type: EMBED_READY, version: 1 }, origin: '*' });
  });

  it("ignores messages that don't come from the framing window", async () => {
    fromHost({ type: EMBED_LOAD, id: 1, image: new Blob(['x'], { type: 'image/png' }) }, HOST, null);
    await flush();
    expect(embedState.getState().connected).toBe(false);
    expect(getDoc().art.assetId).toBeNull();
  });

  it('takes a picture, name and size from the host, and answers only that origin', async () => {
    fromHost({ type: EMBED_LOAD, id: 7, image: new Blob(['x'], { type: 'image/png' }), fileName: 'goblin.png', name: 'Goblin Boss', size: { preset: 'large', squares: 2 }, hostName: 'Owlbear' });
    await flush();
    expect(last(EMBED_LOADED)).toEqual({ message: { type: EMBED_LOADED, id: 7 }, origin: HOST });
    expect(getDoc()).toMatchObject({ name: 'Goblin Boss', size: { preset: 'large', squares: 2 }, art: { assetId: 'asset:test' } });
    expect(embedState.getState()).toEqual({ connected: true, hostName: 'Owlbear' });
    expect(last(EMBED_STATE)?.message).toMatchObject({ name: 'Goblin Boss', squares: 2, hasArt: true });
  });

  it('exports a PNG for the host, no bigger than it takes', async () => {
    fromHost({ type: EMBED_LOAD, id: 1, image: new Blob(['x'], { type: 'image/png' }), name: 'Dragon', size: { preset: 'gargantuan', squares: 4 } });
    await flush();
    fromHost({ type: EMBED_EXPORT, id: 2, pxPerSquare: 1024, maxSide: 2048 });
    await flush();
    const reply = last(EMBED_EXPORTED)!;
    expect(reply.origin).toBe(HOST);
    expect(reply.message).toMatchObject({ id: 2, name: 'Dragon', squares: 4, preset: 'gargantuan', width: 2048, height: 2048, warning: null });
    expect(reply.message.png).toMatchObject({ fake: 'png', format: 'png', pxPerSquare: 512 });
  });

  it('a new picture keeps the name unless the host sends one', async () => {
    fromHost({ type: EMBED_LOAD, id: 5, image: new Blob(['x'], { type: 'image/png' }), name: 'Mordrith' });
    await flush();
    fromHost({ type: EMBED_LOAD, id: 6, image: new Blob(['y'], { type: 'image/png' }), fileName: 'portrait.png' });
    await flush();
    expect(getDoc().name).toBe('Mordrith');
  });

  it('then refuses another origin, and reports errors to the host', async () => {
    fromHost({ type: EMBED_EXPORT, id: 3 }, 'https://elsewhere.example');
    await flush();
    expect(posted.some((p) => p.message.id === 3)).toBe(false);
    fromHost({ type: EMBED_EXPORT, id: 4 });
    await flush();
    expect(last(EMBED_ERROR)?.message).toEqual({ type: EMBED_ERROR, id: 4, message: 'Add a picture first.' });
  });

  it("the main button asks the host to take the token", () => {
    submitToHost();
    expect(last(EMBED_SUBMIT)).toEqual({ message: { type: EMBED_SUBMIT }, origin: HOST });
  });
});

describe('embed sizes', () => {
  it('maps the host size to a preset, or a custom size', () => {
    expect(sizeFromHost({ preset: 'huge', squares: 3 })).toEqual({ preset: 'huge', squares: 3 });
    expect(sizeFromHost({ preset: 'gargantuan', squares: 5 })).toEqual({ preset: 'custom', squares: 5 });
    expect(sizeFromHost({ preset: 'custom', squares: 1.5 })).toEqual({ preset: 'custom', squares: 1.5 });
    expect(sizeFromHost({ preset: 'custom', squares: -1 })).toBeNull();
    expect(sizeFromHost(undefined)).toBeNull();
  });

  it('keeps the export within the largest side the host takes', () => {
    expect(embedPxPerSquare(1, undefined, undefined, 512)).toBe(512);
    expect(embedPxPerSquare(1, 1024, 2048, 512)).toBe(1024);
    expect(embedPxPerSquare(3, 1024, 2048, 512)).toBe(682);
    expect(embedPxPerSquare(20, 1024, 100, 512)).toBe(32);
  });
});
