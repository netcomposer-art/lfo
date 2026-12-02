/**
 * The Rate slider (pure): Hz on a log scale from 0.01 to 20; Sync stepped through one cycle per 1/16 … 16 bars.
 */
import { LFO_MAX_HZ, LFO_MIN_HZ, LFO_SYNC } from "@netcomposer/nc-notes";

export const hzToSlider = (hz: number) =>
  Math.log(Math.max(LFO_MIN_HZ, Math.min(LFO_MAX_HZ, hz)) / LFO_MIN_HZ) /
  Math.log(LFO_MAX_HZ / LFO_MIN_HZ);
export function sliderToHz(p: number): number {
  const hz = LFO_MIN_HZ * (LFO_MAX_HZ / LFO_MIN_HZ) ** Math.max(0, Math.min(1, p));
  return hz < 1 ? Math.round(hz * 100) / 100 : Math.round(hz * 10) / 10;
}
export const syncToSlider = (beats: number) => {
  const i = LFO_SYNC.findIndex((s) => s.beats === beats);
  return (i < 0 ? 4 : i) / (LFO_SYNC.length - 1);
};
export const sliderToSync = (p: number) =>
  LFO_SYNC[Math.round(Math.max(0, Math.min(1, p)) * (LFO_SYNC.length - 1))].beats;
export const hzText = (hz: number) => `${hz < 1 ? hz.toFixed(2) : hz.toFixed(hz < 10 ? 2 : 1)} Hz`;
export const syncText = (beats: number) => LFO_SYNC.find((s) => s.beats === beats)?.label ?? "";
/** How long the live wave shows: two cycles, in seconds (Hz) or beats (Sync). */
export const windowFor = (mode: "hz" | "sync", hz: number, beats: number) =>
  mode === "sync" ? beats * 2 : Math.max(0.2, Math.min(60, 2 / hz));
