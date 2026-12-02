/**
 * The LFO module's side of the Studio bridge (nc-studio src/bridge.ts): the Studio's Global LFOs (read, set, hear),
 * who uses which, and the clock for the live waves. Standalone (no Studio) it gets null.
 */
import type { GlobalLfos } from "@netcomposer/nc-notes";

export interface TransportLike {
  readonly running: boolean;
  readonly bpm: number;
  beatAt(time: number): number;
}
export interface StudioHost {
  readonly ctx?: AudioContext;
  readonly clock?: { readonly transport: TransportLike };
  globalLfos?(): GlobalLfos;
  setGlobalLfos?(next: GlobalLfos): GlobalLfos;
  onGlobalLfos?(listener: (lfos: GlobalLfos) => void): () => void;
  lfoUsers?(): { instance: string; name: string; uses: { lfo: number; label: string }[] }[];
  onLfoUsers?(listener: () => void): () => void;
}
interface StudioApi {
  readonly version: number;
  attach(app: string, options?: { instance?: number }): StudioHost | null;
}

/** Attach to the Studio as the LFO module (null: standalone, or a Studio without Global LFOs). */
export function studioHost(): StudioHost | null {
  try {
    if (typeof window === "undefined" || window.parent === window) return null;
    const api = (window.parent as Window & { ncStudio?: StudioApi }).ncStudio;
    const host = api && api.version === 1 ? api.attach("lfo", { instance: 1 }) : null;
    return host && typeof host.globalLfos === "function" ? host : null;
  } catch {
    return null;
  }
}
