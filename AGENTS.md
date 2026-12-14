# AGENTS.md: LFO

For AI agents (and people) working in this repo. The spec is `specs/global-lfo.md` in Peter's NetComposer project.

## What this is

OLGA / LFO (named OLGA by Peter, 2026-12-13; was LFO / GLOBAL MODULATORS): the NetComposer Studio's four Global LFOs (Peter, 2026-12-02). Each has a
waveform, a Rate in Hz or Sync, and a Grid. The Studio holds and saves them (nc-studio `global-lfos.ts`); every
instrument computes them itself with nc-notes `lfoValue`, so they are in phase everywhere. This page edits them and
shows who uses which. It makes no sound and has no Mix strip. Served at https://netcomposer.art/lfo/ and inside
NetComposer Studio. Vite and TypeScript, no framework, nc-ui kit.

## Commands

```sh
pnpm install --frozen-lockfile
pnpm typecheck
pnpm lint          # biome, then nc-ui's ui-guard (0 raw colours / px against ui-guard.json)
pnpm test          # vitest
pnpm build         # tsc + vite build into dist/
pnpm build:site    # dist/ + BUILD.txt for netcomposer.art (tools/pull-app.mjs lfo there)
```

## Rules

- **The LFO maths lives in nc-notes** (`global-lfo.ts`), never here: every instrument must compute the same value.
- **Vendored libraries, never edited here:** `vendor/nc-ui`, `vendor/nc-notes`, `vendor/nc-clock`, each with a
  `VENDORED_FROM` line. Change the library in its own repo, merge, then re-vendor.
- **Look (Peter):** elegance, Swiss precision; ASTRID's greys; no accent colour. Rectangles with small rounded
  corners, never pills; only dots are circles. No green. **Tokens only.**

## Where to ask

Open an issue on netcomposer-art/olga. Peter Semmelhack decides product, sound and design questions.
