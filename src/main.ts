import { sharedNow } from "@netcomposer/nc-clock";
/**
 * OLGA / LFO (Peter, 2026-12-02, named OLGA 2026-12-13; mockup "Global LFOs — the Studio module", approved as drawn). Four LFOs
 * for the whole Studio. Every instrument computes each one itself from these settings and the Studio's clock (nc-notes
 * lfoValue), so they are in phase everywhere with no lag. Instruments pick them in their Modulation rows as Global LFO
 * 1–4; this page shows who uses which. Saved with the Studio, not with an instrument's preset.
 *
 * Look: ASTRID's greys, Swiss: one grid, hairlines, quiet type. No accent colour.
 */
import {
  DEFAULT_GLOBAL_LFOS,
  type GlobalLfo,
  type GlobalLfos,
  LFO_GRIDS,
  LFO_WAVES,
  type LfoWave,
  lfoRange,
  lfoValue,
  waveAt,
} from "@netcomposer/nc-notes";
import { createSlider } from "@netcomposer/nc-ui";
import {
  hzText,
  hzToSlider,
  sliderToHz,
  sliderToSync,
  syncText,
  syncToSlider,
  windowFor,
} from "./rate";
import { studioHost } from "./studio-host";
import "./style.css";

type Attrs = Record<string, string | undefined>;
function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Attrs = {},
  ...children: (Node | string | null | false)[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined) el.setAttribute(k, v);
  for (const c of children) if (c !== null && c !== false) el.append(c);
  return el;
}
const SVG = "http://www.w3.org/2000/svg";

const host = studioHost();
let lfos: GlobalLfos = host?.globalLfos?.() ?? DEFAULT_GLOBAL_LFOS;

function setLfo(i: number, patch: Partial<GlobalLfo>, rebuild = true): void {
  const next: GlobalLfos = {
    v: 1,
    lfos: lfos.lfos.map((l, j) => (j === i ? { ...l, ...patch } : l)),
  };
  lfos = host?.setGlobalLfos?.(next) ?? next;
  if (rebuild) paint();
  else paintRow(i);
}
host?.onGlobalLfos?.((next) => {
  // Our own change comes back the same: nothing to redraw.
  if (JSON.stringify(next) === JSON.stringify(lfos)) return;
  lfos = next;
  paint();
});
host?.onLfoUsers?.(() => paintUsers());

// ---- header
const app = document.getElementById("app") as HTMLElement;
const status = h("span", { class: "lfo-mono lfo-status" });
const header = h(
  "header",
  { class: "nc-page-hd" },
  h(
    "div",
    {},
    h(
      "h1",
      { class: "nc-page-title" },
      // The module's name (Peter, 2026-12-13: "Name the LFO module 'Olga'"): OLGA, as VANE / Arp.
      "OLGA ",
      h("span", { class: "nc-page-sep" }, "/"),
      " LFO ",
      h("span", { class: "nc-page-sep" }, "/"),
      " ",
      h("span", { class: "nc-mono" }, "01"),
    ),
    h("p", { class: "nc-page-sub" }, "A TRIKI module."),
  ),
  h("div", { class: "nc-page-actions" }, status),
);
const intro = h(
  "p",
  { class: "lfo-intro" },
  host
    ? "Four LFOs for the whole Studio. Every instrument works each one out from these settings and the Studio's clock, so they are always in phase, everywhere, with no lag. Any instrument can pick them in its Modulation rows as Global LFO 1–4. They are saved with the Studio, not with an instrument's preset."
    : "Open this in the Studio: the Global LFOs live there, and every instrument in it can pick them.",
);
const table = h("section", { class: "lfo-table", "aria-label": "Global LFOs" });
const notes = h(
  "div",
  { class: "lfo-notes" },
  h(
    "p",
    {},
    h("strong", {}, "Hz"),
    " 0.01–20 Hz, free of the tempo. ",
    h("strong", {}, "Sync"),
    " one cycle per 1/16 … 16 bars, locked to the bar on Play.",
  ),
  h(
    "p",
    {},
    h("strong", {}, "Grid"),
    " samples and holds the output on 1 bar … 1/16T steps (ASTRID's Grid). Off is continuous. Grids step while stopped too.",
  ),
  h(
    "p",
    {},
    h("strong", {}, "Used by"),
    " lists every Modulation row that picks this LFO, so nothing moves without you knowing why.",
  ),
);
app.append(header, h("main", { class: "nc-page-body lfo-body" }, intro, table, notes));

// ---- rows
interface RowEls {
  row: HTMLElement;
  waveName: HTMLElement;
  value: HTMLElement;
  range: HTMLElement;
  used: HTMLElement;
  canvas: HTMLCanvasElement;
  rate: HTMLElement;
}
const rows: RowEls[] = [];

function waveGlyph(w: LfoWave): SVGSVGElement {
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("viewBox", "0 0 36 14");
  svg.setAttribute("class", "lfo-glyph");
  svg.setAttribute("aria-hidden", "true");
  const pts: string[] = [];
  for (let k = 0; k <= 72; k++) {
    const x = k / 72;
    const cycles = w === "random-hold" || w === "random-smooth" ? 3 + x * 8 : x;
    pts.push(`${(x * 36).toFixed(1)},${(7 - waveAt(w, cycles, 5) * 6).toFixed(1)}`);
  }
  const line = document.createElementNS(SVG, "polyline");
  line.setAttribute("points", pts.join(" "));
  svg.append(line);
  return svg;
}

function row(i: number): RowEls {
  const l = lfos.lfos[i];
  const waves = h(
    "div",
    { class: "lfo-waves", role: "radiogroup", "aria-label": `LFO ${i + 1} waveform` },
    ...LFO_WAVES.map((w) => {
      const b = h(
        "button",
        {
          class: "lfo-wave",
          type: "button",
          role: "radio",
          "aria-checked": String(w.id === l.wave),
          "aria-label": w.label,
          title: w.label,
          "data-lfo-wave": w.id,
        },
        waveGlyph(w.id),
      );
      b.addEventListener("click", () => setLfo(i, { wave: w.id }));
      return b;
    }),
  );
  const modes = h(
    "div",
    { class: "lfo-modes" },
    ...(["hz", "sync"] as const).map((m) => {
      const b = h(
        "button",
        {
          class: "lfo-toggle",
          type: "button",
          "aria-pressed": String(l.mode === m),
          "data-lfo-mode": m,
        },
        m === "hz" ? "Hz" : "Sync",
      );
      b.addEventListener("click", () => setLfo(i, { mode: m }));
      return b;
    }),
  );
  const sync = l.mode === "sync";
  const slider = createSlider({
    id: `lfo-${i + 1}-rate`,
    label: `LFO ${i + 1} rate`,
    min: 0,
    max: 1,
    step: 0.001,
    value: sync ? syncToSlider(l.syncBeats) : hzToSlider(l.hz),
    format: (v) =>
      lfos.lfos[i].mode === "sync" ? syncText(sliderToSync(v)) : hzText(sliderToHz(v)),
    onInput: (v) => {
      slider.el.style.setProperty("--lfo-p", `${(v * 100).toFixed(2)}%`);
      setLfo(
        i,
        lfos.lfos[i].mode === "sync" ? { syncBeats: sliderToSync(v) } : { hz: sliderToHz(v) },
        false,
      );
    },
  });
  slider.el.classList.add("lfo-slider");
  slider.el.style.setProperty(
    "--lfo-p",
    `${((sync ? syncToSlider(l.syncBeats) : hzToSlider(l.hz)) * 100).toFixed(2)}%`,
  );
  const grid = h("select", { class: "nc-select lfo-grid", "aria-label": `LFO ${i + 1} grid` });
  for (const g of LFO_GRIDS) grid.append(h("option", { value: g.value }, g.label));
  grid.value = l.grid;
  grid.addEventListener("change", () => setLfo(i, { grid: grid.value }, false));
  // Amount and Offset (Peter, 2026-12-02, "Global LFOs — Amount and Offset", approved): every instrument gets
  // offset + amount × wave, held to −1…1.
  const pctText = (v: number) => `${Math.round(v * 100)}%`;
  const signedPct = (v: number) =>
    `${v > 0.004 ? "+" : v < -0.004 ? "−" : ""}${Math.abs(Math.round(v * 100))}%`;
  const shapeSlider = (
    key: "amount" | "offset",
    label: string,
    hint: string,
    min: number,
    value: number,
    format: (v: number) => string,
  ) => {
    const fill = (v: number) =>
      key === "amount" ? `${(v * 100).toFixed(2)}%` : `${(((v + 1) / 2) * 100).toFixed(2)}%`;
    const s = createSlider({
      id: `lfo-${i + 1}-${key}`,
      label: `LFO ${i + 1} ${label.toLowerCase()}`,
      min,
      max: 1,
      step: 0.01,
      value,
      format,
      onInput: (v) => {
        const snapped = key === "offset" && Math.abs(v) < 0.02 ? 0 : v;
        s.el.style.setProperty("--lfo-p", fill(snapped));
        setLfo(i, { [key]: snapped }, false);
      },
    });
    s.el.classList.add("lfo-slider", `lfo-${key}`);
    s.el.style.setProperty("--lfo-p", fill(value));
    return h(
      "div",
      { class: "lfo-shape-one" },
      h("span", { class: "lfo-shape-label" }, label),
      s.el,
      h("span", { class: "lfo-sub lfo-shape-hint" }, hint),
    );
  };
  const shape = h(
    "div",
    { class: "lfo-shape" },
    shapeSlider(
      "amount",
      "Amount",
      "How far it swings, for every instrument",
      0,
      l.amount ?? 1,
      pctText,
    ),
    shapeSlider("offset", "Offset", "Where it swings around", -1, l.offset ?? 0, signedPct),
  );
  const waveName = h("span", { class: "lfo-sub" });
  const value = h("span", { class: "lfo-value" });
  const range = h("span", { class: "lfo-range" });
  const used = h("span", { class: "lfo-used-list" });
  const canvas = h("canvas", { class: "lfo-live", "aria-hidden": "true" });
  const rate = h("div", { class: "lfo-rate" }, modes, slider.el);
  const el = h(
    "div",
    { class: "lfo-row", "data-lfo": String(i + 1) },
    h("div", { class: "lfo-name" }, h("span", { class: "lfo-title" }, `LFO ${i + 1}`), waveName),
    waves,
    rate,
    grid,
    h(
      "div",
      { class: "lfo-now" },
      h("span", { class: "lfo-sub" }, "now"),
      value,
      h("span", { class: "lfo-sub lfo-range-label" }, "range"),
      range,
    ),
    shape,
    h("span", { class: "lfo-sub lfo-used-label" }, "Used by"),
    h("div", { class: "lfo-used" }, used, canvas),
  );
  return { row: el, waveName, value, range, used, canvas, rate };
}

function paintRow(i: number): void {
  const r = rows[i];
  if (!r) return;
  const l = lfos.lfos[i];
  r.waveName.textContent = LFO_WAVES.find((w) => w.id === l.wave)?.label ?? "";
  const [lo, hi] = lfoRange(l);
  const sig = (v: number) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v).toFixed(2)}`;
  r.range.textContent = `${sig(lo)} … ${sig(hi)}`;
}

function paintUsers(): void {
  const users = host?.lfoUsers?.() ?? [];
  rows.forEach((r, i) => {
    const list = users.flatMap((u) =>
      u.uses.filter((x) => x.lfo === i).map((x) => `${u.name} · ${x.label}`),
    );
    r.used.textContent = list.length ? list.join("  ·  ") : host ? "Not used yet" : "—";
    r.used.dataset.none = String(!list.length);
  });
}

function paint(): void {
  rows.length = 0;
  const head = h(
    "div",
    { class: "lfo-head", "aria-hidden": "true" },
    h("span", {}, "LFO"),
    h("span", {}, "Waveform"),
    h("span", {}, "Rate · Hz or Sync"),
    h("span", {}, "Grid · sample and hold"),
    h("span", { class: "lfo-right" }, "Value"),
  );
  for (let i = 0; i < 4; i++) rows.push(row(i));
  table.replaceChildren(head, ...rows.map((r) => r.row));
  rows.forEach((_, i) => paintRow(i));
  paintUsers();
}

// ---- live: each LFO's wave around now, with a playhead, and its value
function clockNow(): { beat: number; seconds: number; bpm: number; running: boolean } {
  const t = host?.clock?.transport;
  const seconds = host?.ctx?.currentTime ?? performance.now() / 1000;
  const bpm = t?.bpm ?? 120;
  if (t?.running) return { beat: t.beatAt(sharedNow()), seconds, bpm, running: true };
  return { beat: (performance.now() / 1000) * (bpm / 60), seconds, bpm, running: false };
}
let colors: { ink: string; div: string; sub: string; band: string } | null = null;
function draw(): void {
  const now = clockNow();
  if (!colors) {
    const cs = getComputedStyle(app);
    colors = {
      ink: cs.getPropertyValue("--nc-ui-text").trim(),
      div: cs.getPropertyValue("--nc-ui-divider").trim(),
      sub: cs.getPropertyValue("--nc-ui-text-sub").trim(),
      band:
        cs.getPropertyValue("--nc-ui-color-div-0").trim() ||
        cs.getPropertyValue("--nc-ui-divider").trim(),
    };
  }
  const bar = Math.floor(now.beat / 4) + 1;
  const beat = Math.floor(now.beat % 4) + 1;
  status.textContent = `${Math.round(now.bpm)} BPM · bar ${bar}.${beat}${host ? " · in phase in every instrument" : ""}`;
  rows.forEach((r, i) => {
    const l = lfos.lfos[i];
    const v = lfoValue(l, i, now);
    r.value.textContent = `${v >= 0 ? "+" : "−"}${Math.abs(v).toFixed(2)}`;
    const cv = r.canvas;
    const w = cv.clientWidth;
    const hh = cv.clientHeight;
    if (!w || !hh) return;
    const dpr = window.devicePixelRatio || 1;
    if (cv.width !== Math.round(w * dpr)) cv.width = Math.round(w * dpr);
    if (cv.height !== Math.round(hh * dpr)) cv.height = Math.round(hh * dpr);
    const g = cv.getContext("2d");
    if (!g || !colors) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, hh);
    const yOf = (v: number) => hh / 2 - v * (hh / 2 - 2);
    const shaped = (l.amount ?? 1) !== 1 || (l.offset ?? 0) !== 0;
    // The range it can reach (shaded), when Amount or Offset narrow or move it.
    if (shaped) {
      const [lo, hi] = lfoRange(l);
      g.fillStyle = colors.band;
      g.fillRect(0, yOf(hi), w, Math.max(1, yOf(lo) - yOf(hi)));
    }
    g.fillStyle = colors.div;
    g.fillRect(0, Math.round(hh / 2), w, 1);
    const span = windowFor(l.mode, l.hz, l.syncBeats);
    const head = 0.62;
    const at = (x: number) => {
      const d = (x / w - head) * span;
      return l.mode === "sync"
        ? { beat: now.beat + d, seconds: now.seconds + (d * 60) / now.bpm, bpm: now.bpm }
        : { beat: now.beat + (d * now.bpm) / 60, seconds: now.seconds + d, bpm: now.bpm };
    };
    const trace = (lfo: GlobalLfo) => {
      g.beginPath();
      for (let x = 0; x <= w; x += 2) {
        const y = yOf(lfoValue(lfo, i, at(x)));
        if (x === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.stroke();
    };
    // The full-swing shape, dashed, under what every instrument gets.
    if (shaped) {
      g.strokeStyle = colors.sub;
      g.lineWidth = 1;
      g.setLineDash([3, 4]);
      trace({ ...l, amount: 1, offset: 0 });
      g.setLineDash([]);
    }
    g.strokeStyle = colors.ink;
    g.lineWidth = 1.5;
    trace(l);
    g.fillStyle = colors.ink;
    g.fillRect(Math.round(w * head), 0, 1, hh);
  });
  requestAnimationFrame(draw);
}

paint();
requestAnimationFrame(draw);
// Tests and the Studio's e2e read the state here.
(window as Window & { __lfo?: unknown }).__lfo = { get: () => lfos, hosted: !!host };
