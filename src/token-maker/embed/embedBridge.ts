// Token Maker inside another site (DESIGN.md §6.13): the Owlbear Rodeo
// extension shows /token-maker/embed in a frame, sends it a picture, and asks
// for the finished token back as a PNG, which it turns into an Owlbear token.
//
// The messages (all plain objects with a `type`):
//
//   Token Maker → host  READY      Token Maker is ready for a picture (no data, so posted to any origin)
//   host → Token Maker  LOAD       a picture to use as the art, with the token's name and size
//   Token Maker → host  LOADED     that picture is in (or ERROR)
//   host → Token Maker  EXPORT     make the token: a PNG at the asked pixels per square, no bigger than maxSide
//   Token Maker → host  EXPORTED   the PNG, with the token's name and size in grid squares (or ERROR)
//   Token Maker → host  SUBMIT     the user clicked the "Add to …" button: the host should ask for EXPORT
//   Token Maker → host  STATE      the token's name, size and whether it has a picture, when they change
//
// Only messages from the window that framed this page are taken, and the
// first one fixes the host's origin: later messages must come from it, and
// every answer goes only to it. Nothing the host sends is run or shown as
// markup; a picture is decoded like any upload.

import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';
import { batchStore, setBatchMode } from '../batch/batch';
import { SIZE_PRESETS } from '../document/defaults';
import { outputSize } from '../document/sizing';
import type { SizePreset, TokenDocument } from '../document/types';
import { updateFrameAndArt } from '../editor/artActions';
import { exportToken, missingPartsMessage, type MissingParts } from '../export/exportToken';
import { getExportSettings } from '../export/exportSettings';
import { MAX_CUSTOM_PX, MIN_CUSTOM_PX } from '../export/formats';
import { importImageFile } from '../import/importImage';
import { getAssets } from '../state/assets';
import { docHistory, getDoc } from '../state/tokenStore';
import { isEmbedded } from '../../shell/messages';

export const EMBED_VERSION = 1;
export const EMBED_READY = 'tokenmaker:embed-ready';
export const EMBED_LOAD = 'tokenmaker:embed-load';
export const EMBED_LOADED = 'tokenmaker:embed-loaded';
export const EMBED_EXPORT = 'tokenmaker:embed-export';
export const EMBED_EXPORTED = 'tokenmaker:embed-exported';
export const EMBED_ERROR = 'tokenmaker:embed-error';
export const EMBED_SUBMIT = 'tokenmaker:embed-submit';
export const EMBED_STATE = 'tokenmaker:embed-state';

export interface EmbedLoad {
  type: typeof EMBED_LOAD;
  id: number;
  image: Blob;
  fileName?: string;
  /** The token's name, e.g. the page it came from. */
  name?: string;
  /** Creature size: a preset, or squares across for "custom". */
  size?: { preset: SizePreset; squares: number };
  /** Names the host on the main button: "Add to Owlbear". */
  hostName?: string;
}

export interface EmbedExport {
  type: typeof EMBED_EXPORT;
  id: number;
  /** Pixels per grid square; Token Maker's own Export setting if left out. */
  pxPerSquare?: number;
  /** Largest side the host takes, in pixels. */
  maxSide?: number;
}

export interface EmbedState {
  /** The host has sent its first message. */
  connected: boolean;
  hostName: string;
}

export const embedState = createStore<EmbedState>(() => ({ connected: false, hostName: '' }));
export const useEmbedState = <T>(select: (s: EmbedState) => T) => useStore(embedState, select);

let hostOrigin: string | null = null;
let listening = false;

function reply(message: Record<string, unknown>): void {
  if (hostOrigin) window.parent.postMessage(message, hostOrigin);
}

const messageOf = (err: unknown, fallback: string) => (err instanceof Error && err.message ? err.message : fallback);

/** Pixels per square for an export: the asked (or own) setting, made smaller if the token would be bigger than the host takes. */
export function embedPxPerSquare(squares: number, asked: number | undefined, maxSide: number | undefined, own: number): number {
  let px = Number.isFinite(asked) && asked! > 0 ? asked! : own;
  if (Number.isFinite(maxSide) && maxSide! > 0) px = Math.min(px, Math.floor(maxSide! / squares));
  return Math.max(MIN_CUSTOM_PX, Math.min(MAX_CUSTOM_PX, Math.round(px)));
}

/** The size to give the token for a size the host sent, or null if it makes no sense. */
export function sizeFromHost(size: EmbedLoad['size']): TokenDocument['size'] | null {
  if (!size || typeof size !== 'object') return null;
  const known = SIZE_PRESETS.find((s) => s.id === size.preset);
  if (known && (!Number.isFinite(size.squares) || size.squares === known.squares)) return { preset: known.id, squares: known.squares };
  const squares = Number(size.squares);
  if (!Number.isFinite(squares) || squares <= 0 || squares > 20) return known ? { preset: known.id, squares: known.squares } : null;
  return { preset: 'custom', squares };
}

async function load(msg: EmbedLoad): Promise<void> {
  if (typeof msg.hostName === 'string') embedState.setState({ hostName: msg.hostName.slice(0, 40) });
  if (!(msg.image instanceof Blob)) throw new Error('No picture was sent.');
  const fileName = typeof msg.fileName === 'string' ? msg.fileName.slice(0, 200) : 'picture';
  // One token at a time: a batch left on from before would take the picture in as another token.
  if (batchStore.getState().on) setBatchMode(false);
  // A new picture names the token after its file; here the token keeps its name unless the host sends one.
  const kept = getDoc().art.assetId ? getDoc().name : '';
  await importImageFile(msg.image, fileName);
  const size = sizeFromHost(msg.size);
  const name = (typeof msg.name === 'string' ? msg.name.trim().slice(0, 120) : '') || kept;
  updateFrameAndArt((doc) => ({ ...doc, ...(name ? { name } : {}), ...(size ? { size } : {}) }));
}

async function exportForHost(msg: EmbedExport): Promise<Record<string, unknown>> {
  const doc = getDoc();
  if (!doc.art.assetId) throw new Error('Add a picture first.');
  const own = getExportSettings();
  const pxPerSquare = embedPxPerSquare(doc.size.squares, msg.pxPerSquare, msg.maxSide, own.pxPerSquare);
  const missing: MissingParts = new Set();
  const png = await exportToken(doc, getAssets(), { format: 'png', pxPerSquare, quality: own.quality }, missing);
  const side = outputSize(doc.size.squares, pxPerSquare);
  return { png, width: side, height: side, name: doc.name, squares: doc.size.squares, preset: doc.size.preset, warning: missingPartsMessage(missing) };
}

/** Tells the host the user wants the token: it answers with EXPORT. */
export function submitToHost(): void {
  reply({ type: EMBED_SUBMIT });
}

/** Sends the host the token's name, size and whether it has a picture, whenever they change. */
function watchState(): void {
  let last = '';
  const send = () => {
    const doc = getDoc();
    const state = { name: doc.name, squares: doc.size.squares, preset: doc.size.preset, hasArt: doc.art.assetId !== null };
    const key = JSON.stringify(state);
    if (key === last || !hostOrigin) return;
    last = key;
    reply({ type: EMBED_STATE, ...state });
  };
  docHistory.subscribe(send);
  embedState.subscribe(send);
}

/** Starts answering the host. Call once the autosaved token is back; does nothing outside the embed address. */
export function listenForHost(): void {
  if (listening || !isEmbedded()) return;
  listening = true;
  window.addEventListener('message', (e: MessageEvent) => {
    if (e.source !== window.parent) return;
    const data = e.data as { type?: unknown; id?: unknown } | null;
    if (!data || typeof data !== 'object' || typeof data.type !== 'string' || !data.type.startsWith('tokenmaker:embed-')) return;
    if (hostOrigin === null) {
      if (!/^https?:\/\//.test(e.origin)) return;
      hostOrigin = e.origin;
      embedState.setState({ connected: true });
    } else if (e.origin !== hostOrigin) return;
    const id = typeof data.id === 'number' ? data.id : 0;
    if (data.type === EMBED_LOAD) {
      load(data as EmbedLoad).then(
        () => reply({ type: EMBED_LOADED, id }),
        (err: unknown) => reply({ type: EMBED_ERROR, id, message: messageOf(err, "That picture couldn't be opened.") }),
      );
    } else if (data.type === EMBED_EXPORT) {
      exportForHost(data as EmbedExport).then(
        (result) => reply({ type: EMBED_EXPORTED, id, ...result }),
        (err: unknown) => reply({ type: EMBED_ERROR, id, message: messageOf(err, 'The token could not be made.') }),
      );
    }
  });
  watchState();
  // Nothing in it, so any page framing this one may hear it.
  window.parent.postMessage({ type: EMBED_READY, version: EMBED_VERSION }, '*');
}

/** For tests: forget the host. */
export function resetEmbedForTests(): void {
  hostOrigin = null;
  listening = false;
  embedState.setState({ connected: false, hostName: '' });
}
