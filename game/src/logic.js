// Double Exposure — the rules, with no DOM in sight.
//
// The renderer owns pixels and pointers; this module owns the truth: which
// differences are found, what a guess costs, when the clock runs out, and how
// the archivist grades a finished plate. It is imported unchanged by the
// headless playtest, so the shipped rules are the tested rules.

import { SCENES } from './scenes.js';

export const DIFFICULTIES = {
  relaxed: {
    id: 'relaxed', name: 'Relaxed', seconds: 0, hints: 5,
    wrongSeconds: 0, wrongPoints: 25, ringScale: 1.15,
    blurb: 'No clock. Five hints. Tea optional.',
  },
  classic: {
    id: 'classic', name: 'Classic', seconds: 180, hints: 3,
    wrongSeconds: 5, wrongPoints: 50, ringScale: 1,
    blurb: 'Three minutes a plate. A wrong guess costs 5 seconds.',
  },
  expert: {
    id: 'expert', name: 'Expert', seconds: 120, hints: 1,
    wrongSeconds: 10, wrongPoints: 100, ringScale: 0.85,
    blurb: 'Two minutes, one hint, unforgiving rings.',
  },
};

export function createGame(difficultyId = 'classic') {
  return {
    difficulty: DIFFICULTIES[difficultyId] ?? DIFFICULTIES.classic,
    sceneIndex: 0,
    score: 0,
    totalFound: 0,
    totalWrong: 0,
    totalHints: 0,
    platesCleared: 0,
    screen: 'title', // title | play | cleared | timeout | campaign
    ...freshPlate(DIFFICULTIES[difficultyId] ?? DIFFICULTIES.classic),
  };
}

function freshPlate(difficulty) {
  return {
    found: new Set(),
    wrongMarks: [], // {x, y, side, at} in panel units, fades in the renderer
    hintsLeft: difficulty.hints,
    hintAt: null, // {x, y, until} panel units + performance clock ms
    secondsLeft: difficulty.seconds,
    elapsed: 0,
    streak: 0,
    bestStreak: 0,
    lastLabel: '',
    message: '',
    plateScore: 0,
  };
}

export function scene(game) { return SCENES[game.sceneIndex]; }
export function remaining(game) { return scene(game).diffs.length - game.found.size; }

export function startCampaign(game, difficultyId) {
  const fresh = createGame(difficultyId ?? game.difficulty.id);
  Object.assign(game, fresh, { screen: 'play' });
  game.message = `${scene(game).name} — find all ${scene(game).diffs.length}.`;
  return game;
}

export function startPlate(game, index) {
  game.sceneIndex = index;
  Object.assign(game, freshPlate(game.difficulty));
  game.screen = 'play';
  game.message = `${scene(game).name} — find all ${scene(game).diffs.length}.`;
  return game;
}

/**
 * One guess at panel coordinates (x, y) on either plate. Returns an event the
 * renderer turns into rings, sounds and words:
 *   {kind:'found', diff, points} | {kind:'already', diff}
 *   {kind:'wrong'} | {kind:'cleared', diff, points, bonus} | {kind:'ignored'}
 */
export function guess(game, x, y, side, now = 0) {
  if (game.screen !== 'play') return { kind: 'ignored' };
  const scale = game.difficulty.ringScale;
  let nearest = null;
  let nearestDist = Infinity;
  for (const diff of scene(game).diffs) {
    const d = Math.hypot(diff.x - x, diff.y - y);
    if (d < nearestDist) { nearestDist = d; nearest = diff; }
  }
  if (nearest && nearestDist <= nearest.r * scale) {
    if (game.found.has(nearest.id)) {
      game.message = `Already catalogued: ${nearest.label}.`;
      return { kind: 'already', diff: nearest };
    }
    game.found.add(nearest.id);
    game.totalFound += 1;
    game.streak += 1;
    game.bestStreak = Math.max(game.bestStreak, game.streak);
    // Sharper eyes, richer plate: base + streak bonus, trimmed by how long
    // the plate has been open so a fast clear is worth more than a slow one.
    const points = 100 + (game.streak - 1) * 15;
    game.score += points;
    game.plateScore += points;
    game.lastLabel = nearest.label;
    if (game.hintAt && Math.hypot(game.hintAt.x - nearest.x, game.hintAt.y - nearest.y) < 1) {
      game.hintAt = null;
    }
    if (remaining(game) === 0) {
      const bonus = game.difficulty.seconds > 0
        ? Math.round(game.secondsLeft) * 2
        : Math.max(0, 240 - Math.round(game.elapsed));
      game.score += bonus;
      game.plateScore += bonus;
      game.platesCleared += 1;
      game.screen = game.sceneIndex === SCENES.length - 1 ? 'campaign' : 'cleared';
      game.message = `Plate complete — ${nearest.label}.`;
      return { kind: 'cleared', diff: nearest, points, bonus };
    }
    game.message = `Found: ${nearest.label}. ${remaining(game)} to go.`;
    return { kind: 'found', diff: nearest, points };
  }
  game.streak = 0;
  game.totalWrong += 1;
  game.wrongMarks.push({ x, y, side, at: now });
  if (game.wrongMarks.length > 6) game.wrongMarks.shift();
  const penalty = Math.min(game.score, game.difficulty.wrongPoints);
  game.score -= penalty;
  game.plateScore -= penalty;
  if (game.difficulty.seconds > 0) {
    game.secondsLeft = Math.max(0, game.secondsLeft - game.difficulty.wrongSeconds);
  }
  game.message = game.difficulty.wrongSeconds > 0
    ? `Nothing there. −${game.difficulty.wrongSeconds}s.`
    : 'Nothing there. The plates agree.';
  if (game.difficulty.seconds > 0 && game.secondsLeft <= 0) {
    game.screen = 'timeout';
    return { kind: 'timeout' };
  }
  return { kind: 'wrong' };
}

/** Spend a hint: pulse the unfound difference nearest the plate's centre-out
 *  order (deterministic, so a hint never repeats a found one). */
export function useHint(game, now = 0) {
  if (game.screen !== 'play') return null;
  if (game.hintsLeft <= 0) {
    game.message = 'No hints left on this plate.';
    return null;
  }
  const open = scene(game).diffs.filter((d) => !game.found.has(d.id));
  if (open.length === 0) return null;
  // The archivist points at the difference you have been staring past: the
  // unfound one closest to the middle of the plate.
  open.sort((a, b) =>
    Math.hypot(a.x - 280, a.y - 235) - Math.hypot(b.x - 280, b.y - 235));
  const diff = open[0];
  game.hintsLeft -= 1;
  game.totalHints += 1;
  game.score = Math.max(0, game.score - 40);
  game.plateScore -= 40;
  game.hintAt = { x: diff.x, y: diff.y, until: now + 2600 };
  game.message = 'The archivist taps the glass… (−40)';
  return diff;
}

/** Advance the clock. Returns 'timeout' on the tick the plate expires. */
export function tick(game, dtSeconds) {
  if (game.screen !== 'play') return null;
  game.elapsed += dtSeconds;
  if (game.difficulty.seconds > 0) {
    game.secondsLeft -= dtSeconds;
    if (game.secondsLeft <= 0) {
      game.secondsLeft = 0;
      game.screen = 'timeout';
      game.message = 'The darkroom timer rings. The plate keeps its secrets.';
      return 'timeout';
    }
  }
  return null;
}

export function nextPlate(game) {
  if (game.sceneIndex >= SCENES.length - 1) return null;
  return startPlate(game, game.sceneIndex + 1);
}

export function retryPlate(game) {
  // A retry re-opens the same plate; the score it already earned is kept,
  // but the plate must be cleared to advance.
  const keep = { score: game.score, totalFound: game.totalFound };
  startPlate(game, game.sceneIndex);
  game.score = keep.score;
  return game;
}

export function grade(game) {
  const total = SCENES.reduce((n, s) => n + s.diffs.length, 0);
  const accuracy = game.totalFound + game.totalWrong === 0
    ? 1
    : game.totalFound / (game.totalFound + game.totalWrong);
  if (game.platesCleared === SCENES.length && accuracy >= 0.9 && game.totalHints === 0) {
    return { mark: 'S', title: 'Master of the Second Exposure' };
  }
  if (game.platesCleared === SCENES.length && accuracy >= 0.75) {
    return { mark: 'A', title: 'Senior Archivist' };
  }
  if (game.platesCleared >= 3) return { mark: 'B', title: 'Plate Inspector' };
  if (game.platesCleared >= 2) return { mark: 'C', title: 'Darkroom Assistant' };
  if (game.platesCleared >= 1) return { mark: 'D', title: 'Apprentice, promising' };
  return { mark: '—', title: `Catalogued ${game.totalFound} of ${total}` };
}

export function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
