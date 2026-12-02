import { describe, expect, it } from "vitest";
import {
  hzText,
  hzToSlider,
  sliderToHz,
  sliderToSync,
  syncText,
  syncToSlider,
  windowFor,
} from "../src/rate";

describe("the LFO module's Rate (Peter, 2026-12-02)", () => {
  it("Hz on a log scale, 0.01 to 20; Sync in steps, 1/16 to 16 bars", () => {
    expect(sliderToHz(0)).toBe(0.01);
    expect(sliderToHz(1)).toBe(20);
    expect(sliderToHz(hzToSlider(0.25))).toBe(0.25);
    expect(sliderToSync(0)).toBe(0.25);
    expect(sliderToSync(1)).toBe(64);
    expect(sliderToSync(syncToSlider(16))).toBe(16);
    expect(syncText(16)).toBe("4 bars");
    expect(hzText(1.2)).toBe("1.20 Hz");
    expect(windowFor("sync", 1, 16)).toBe(32);
    expect(windowFor("hz", 0.01, 4)).toBe(60);
  });
});
