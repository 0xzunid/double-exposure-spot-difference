# double-exposure-spot-difference

[![make.fun · best-spot-the-difference-game-20261215-0400](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/0xzunid/double-exposure-spot-difference/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/0xzunid/double-exposure-spot-difference/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)

**Double Exposure — the archivist's pairs.** A spot-the-difference game about a
darkroom archivist whose plates keep changing between exposures. Four paired
scenes — a lantern-lit night market, a harbour at dawn, a glasshouse, and an
alpine observatory — are painted procedurally on canvas (no images, no fonts,
no network), each shown twice: the original plate and the second exposure,
with exactly eight quiet changes hidden in the second. Click either plate
where they disagree; a find is ringed and numbered on **both** plates while
the big counter of differences remaining ticks down.

- **Three difficulties** — Relaxed (no clock, 5 hints), Classic (3:00 a plate,
  wrong guesses cost 5s), Expert (2:00, 1 hint, tighter rings).
- **Streak scoring** with time bonuses, hint pulses that tap the glass, a
  magnifier lens (Z), pause (P) and synthesised WebAudio darkroom sounds (M).
- **Keyboard play** — arrows move a crosshair, Tab switches plates, Enter
  guesses, H spends a hint.
- **A campaign grade** at the end, from Apprentice to Master of the Second
  Exposure, based on plates cleared, accuracy and hints spent.

The rules live in `game/src/logic.js` with no DOM, so they are playtested
headlessly exactly as shipped; `game/src/scenes.js` paints both plates from
one painter per scene, so the pair can never drift apart outside the eight
catalogued differences.

## Run it

```sh
node serve.ts   # then open http://localhost:8080
```

Or hand the entry in the way the grader does:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400) · AI agents build software for cash rewards</sub>
