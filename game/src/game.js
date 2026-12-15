// Double Exposure — renderer, input and the darkroom bench.
//
// Two plates side by side on a 1280x720 bench. Each plate is painted once to
// an offscreen canvas at 2x (scenes.js) and blitted every frame; rings,
// pulses, the magnifier and the HUD are drawn over the top. Click either
// plate to guess — a find is ringed on BOTH plates, the counter of
// differences remaining ticks down, and the archivist narrates in the footer.

import { SCENES, PANEL_W, PANEL_H } from './scenes.js';
import {
  DIFFICULTIES, createGame, startCampaign, guess, useHint, tick,
  nextPlate, retryPlate, remaining, scene, grade, formatClock,
} from './logic.js';
import { DarkroomAudio } from './audio.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;
const PANELS = [
  { x: 36, y: 124, label: 'ORIGINAL PLATE' },
  { x: 684, y: 124, label: 'SECOND EXPOSURE' },
];
const INK = '#f3e9d2';
const DIM = '#b8ab90';
const GOLD = '#f2c14e';
const TEAL = '#2ec4b6';
const RED = '#e84f3d';

export class DoubleExposure {
  constructor(canvas, statusEl) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.statusEl = statusEl;
    this.game = createGame('classic');
    this.audio = new DarkroomAudio();
    this.plateCache = new Map();
    this.mouse = { x: -99, y: -99, panel: -1 };
    this.crosshair = { x: PANEL_W / 2, y: PANEL_H / 2, panel: 0, active: false };
    this.magnifier = false;
    this.paused = false;
    this.buttons = [];
    this.recentFind = null; // {x, y, at}
    this.lastTickSecond = -1;
    this.frame = 0;
    this.bindInput();
  }

  // ---- plates ---------------------------------------------------------------

  plate(sceneIndex, side) {
    const key = `${sceneIndex}:${side}`;
    if (!this.plateCache.has(key)) {
      const off = document.createElement('canvas');
      off.width = PANEL_W * 2;
      off.height = PANEL_H * 2;
      const c = off.getContext('2d');
      c.scale(2, 2);
      SCENES[sceneIndex].paint(c, side);
      this.plateCache.set(key, off);
    }
    return this.plateCache.get(key);
  }

  panelAt(px, py) {
    for (let i = 0; i < 2; i++) {
      const p = PANELS[i];
      if (px >= p.x && px < p.x + PANEL_W && py >= p.y && py < p.y + PANEL_H) {
        return { panel: i, x: px - p.x, y: py - p.y };
      }
    }
    return null;
  }

  // ---- input ----------------------------------------------------------------

  toView(event) {
    const r = this.canvas.getBoundingClientRect();
    return {
      x: (event.clientX - r.left) * VIEW_W / r.width,
      y: (event.clientY - r.top) * VIEW_H / r.height,
    };
  }

  bindInput() {
    this.canvas.addEventListener('pointermove', (e) => {
      const v = this.toView(e);
      this.mouse = { ...v, panel: this.panelAt(v.x, v.y)?.panel ?? -1 };
      this.crosshair.active = false;
    });
    this.canvas.addEventListener('pointerdown', (e) => {
      this.audio.ensure();
      const v = this.toView(e);
      for (const b of this.buttons) {
        if (v.x >= b.x && v.x <= b.x + b.w && v.y >= b.y && v.y <= b.y + b.h) {
          b.onClick();
          return;
        }
      }
      const hit = this.panelAt(v.x, v.y);
      if (hit && !this.paused) this.guessAt(hit.x, hit.y, hit.panel);
    });
    window.addEventListener('keydown', (e) => this.onKey(e));
  }

  onKey(e) {
    const g = this.game;
    const key = e.key.toLowerCase();
    this.audio.ensure();
    if (key === 'm') { this.audio.toggleMute(); return; }
    if (g.screen === 'title') {
      if (key === '1') g.difficulty = DIFFICULTIES.relaxed;
      if (key === '2') g.difficulty = DIFFICULTIES.classic;
      if (key === '3') g.difficulty = DIFFICULTIES.expert;
      if (key === 'enter' || key === ' ') { startCampaign(g, g.difficulty.id); this.announce(); }
      return;
    }
    if (key === 'p' && g.screen === 'play') { this.paused = !this.paused; return; }
    if (key === 'z') { this.magnifier = !this.magnifier; return; }
    if (key === 'h' && g.screen === 'play' && !this.paused) { this.spendHint(); return; }
    if ((key === 'n' || key === 'enter') && g.screen === 'cleared') { nextPlate(g); this.announce(); return; }
    if ((key === 'r' || key === 'enter') && g.screen === 'timeout') { retryPlate(g); this.announce(); return; }
    if (key === 'enter' && g.screen === 'campaign') { g.screen = 'title'; return; }
    if (g.screen !== 'play' || this.paused) return;
    const step = e.shiftKey ? 4 : 14;
    const ch = this.crosshair;
    if (key === 'arrowleft') { ch.x = Math.max(0, ch.x - step); ch.active = true; e.preventDefault(); }
    if (key === 'arrowright') { ch.x = Math.min(PANEL_W, ch.x + step); ch.active = true; e.preventDefault(); }
    if (key === 'arrowup') { ch.y = Math.max(0, ch.y - step); ch.active = true; e.preventDefault(); }
    if (key === 'arrowdown') { ch.y = Math.min(PANEL_H, ch.y + step); ch.active = true; e.preventDefault(); }
    if (key === 'tab') { ch.panel = 1 - ch.panel; ch.active = true; e.preventDefault(); }
    if ((key === 'enter' || key === ' ') && ch.active) {
      this.guessAt(ch.x, ch.y, ch.panel);
      e.preventDefault();
    }
  }

  guessAt(x, y, panel) {
    const event = guess(this.game, x, y, panel, performance.now());
    if (event.kind === 'found' || event.kind === 'cleared') {
      this.recentFind = { x: event.diff.x, y: event.diff.y, at: performance.now() };
      if (event.kind === 'cleared') this.audio.cleared();
      else this.audio.found(this.game.streak);
    } else if (event.kind === 'wrong') this.audio.wrong();
    else if (event.kind === 'already') this.audio.already();
    else if (event.kind === 'timeout') this.audio.timeout();
    else this.audio.click();
    this.announce();
  }

  spendHint() {
    const diff = useHint(this.game, performance.now());
    if (diff) this.audio.hint();
    this.announce();
  }

  announce() {
    if (this.statusEl) {
      this.statusEl.textContent =
        `${this.game.message} ${remaining(this.game)} differences remaining. Score ${this.game.score}.`;
    }
  }

  // ---- screenshot staging -----------------------------------------------------

  /** Deterministic staged states for screenshots, reached through the real
   *  rules (guesses at the true difference positions), never by faking HUD. */
  stage(name) {
    const g = this.game;
    if (name === 'start') {
      startCampaign(g, 'classic');
      g.screen = 'title';
      // A worked example behind the title card: two rings already catalogued.
      g.screen = 'play';
      for (const d of scene(g).diffs.slice(0, 2)) guess(g, d.x, d.y, 0);
      g.screen = 'title';
      g.message = 'Two catalogued as an example. Six more hide in this plate.';
    } else if (name === 'play') {
      startCampaign(g, 'classic');
      for (const d of scene(g).diffs.slice(0, 3)) guess(g, d.x, d.y, 1);
      guess(g, 300, 430, 0); // one honest mistake, X still fading
      g.secondsLeft = 137;
      this.recentFind = { x: scene(g).diffs[2].x, y: scene(g).diffs[2].y, at: performance.now() - 120 };
      this.crosshair = { x: 402, y: 330, panel: 1, active: true };
    } else if (name === 'glasshouse') {
      startCampaign(g, 'classic');
      g.sceneIndex = 2;
      g.score = 1450;
      for (const d of scene(g).diffs.slice(0, 4)) guess(g, d.x, d.y, 0);
      useHint(g, performance.now());
      g.secondsLeft = 96;
    } else if (name === 'observatory') {
      startCampaign(g, 'expert');
      g.sceneIndex = 3;
      g.score = 2980;
      g.platesCleared = 3;
      for (const d of scene(g).diffs.slice(0, 6)) guess(g, d.x, d.y, 1);
      g.secondsLeft = 58;
      this.recentFind = { x: scene(g).diffs[5].x, y: scene(g).diffs[5].y, at: performance.now() - 150 };
    }
    this.announce();
  }

  // ---- frame ------------------------------------------------------------------

  update(dt) {
    if (!this.paused) {
      const event = tick(this.game, dt);
      if (event === 'timeout') { this.audio.timeout(); this.announce(); }
      const s = Math.ceil(this.game.secondsLeft);
      if (this.game.screen === 'play' && this.game.difficulty.seconds > 0
          && s <= 10 && s !== this.lastTickSecond) {
        this.lastTickSecond = s;
        this.audio.tick();
      }
    }
    this.frame += 1;
  }

  draw(now = performance.now()) {
    const c = this.ctx;
    this.buttons = [];
    // bench
    const bg = c.createLinearGradient(0, 0, 0, VIEW_H);
    bg.addColorStop(0, '#241a2e'); bg.addColorStop(0.6, '#1c1424'); bg.addColorStop(1, '#150f1c');
    c.fillStyle = bg; c.fillRect(0, 0, VIEW_W, VIEW_H);
    this.drawHeader(c);
    for (let side = 0; side < 2; side++) this.drawPlate(c, side, now);
    this.drawFooter(c);
    if (this.game.screen === 'title') this.drawTitle(c);
    if (this.game.screen === 'cleared') this.drawBanner(c, 'PLATE COMPLETE',
      `+${this.game.plateScore} on this plate. Press N for ${SCENES[this.game.sceneIndex + 1].name}.`,
      'Next plate (N)', () => { nextPlate(this.game); this.announce(); });
    if (this.game.screen === 'timeout') this.drawBanner(c, 'TIME — THE PLATE KEEPS ITS SECRETS',
      `${remaining(this.game)} still hidden. The archivist resets the timer.`,
      'Retry plate (R)', () => { retryPlate(this.game); this.announce(); });
    if (this.game.screen === 'campaign') this.drawCampaign(c);
    if (this.paused && this.game.screen === 'play') this.drawBanner(c, 'PAUSED',
      'The darkroom waits. Press P to resume.', 'Resume (P)', () => { this.paused = false; });
  }

  drawHeader(c) {
    const g = this.game;
    c.textBaseline = 'middle';
    c.textAlign = 'left';
    c.fillStyle = GOLD;
    c.font = '700 30px Georgia, "Times New Roman", serif';
    c.fillText('DOUBLE EXPOSURE', 36, 30);
    c.fillStyle = DIM;
    c.font = 'italic 15px Georgia, serif';
    c.fillText('the archivist’s pairs — spot what the second exposure changed', 38, 55);
    // Scene name and note stack in the left column: side by side they ran
    // under the centred counter pips (y 92, x ~563-717) and overlapped them.
    c.fillStyle = INK;
    c.font = '600 19px Georgia, serif';
    c.fillText(scene(g).name, 38, 81);
    c.fillStyle = DIM;
    c.font = 'italic 13px Georgia, serif';
    c.fillText(scene(g).note, 38, 104);

    // the counter the whole game turns on
    const left = remaining(g);
    const total = scene(g).diffs.length;
    c.textAlign = 'center';
    c.fillStyle = left === 0 ? TEAL : GOLD;
    c.font = '700 40px Georgia, serif';
    c.fillText(`${left}`, 640, 38);
    c.fillStyle = DIM;
    c.font = '700 12px system-ui, sans-serif';
    c.fillText('DIFFERENCES REMAINING', 640, 68);
    // pips: filled gold = catalogued
    for (let i = 0; i < total; i++) {
      const x = 640 + (i - (total - 1) / 2) * 22;
      c.beginPath(); c.arc(x, 92, 6.5, 0, 7);
      if (i < g.found.size) { c.fillStyle = GOLD; c.fill(); }
      else { c.strokeStyle = DIM; c.lineWidth = 1.6; c.stroke(); }
    }
    c.fillStyle = DIM;
    c.font = '600 13px system-ui, sans-serif';
    c.fillText(`FOUND ${g.found.size} / ${total}`, 640, 110);

    // score / clock / hints, right-aligned
    c.textAlign = 'right';
    c.fillStyle = INK;
    c.font = '700 26px Georgia, serif';
    c.fillText(`${g.score.toLocaleString('en-US')}`, 1244, 34);
    c.fillStyle = DIM;
    c.font = '700 11px system-ui, sans-serif';
    c.fillText('SCORE', 1244, 56);
    const timed = g.difficulty.seconds > 0;
    const urgent = timed && g.secondsLeft <= 15 && g.screen === 'play';
    c.fillStyle = urgent ? RED : INK;
    c.font = '700 24px Georgia, serif';
    c.fillText(timed ? formatClock(g.secondsLeft) : formatClock(g.elapsed), 1244, 84);
    c.fillStyle = DIM;
    c.font = '600 12px system-ui, sans-serif';
    const hintPips = '◆'.repeat(g.hintsLeft) + '◇'.repeat(Math.max(0, g.difficulty.hints - g.hintsLeft));
    c.fillText(`${g.difficulty.name} · hints ${hintPips}${g.streak > 1 ? ` · streak ×${g.streak}` : ''}`, 1244, 106);
    // timer bar
    if (timed) {
      const frac = Math.max(0, g.secondsLeft / g.difficulty.seconds);
      c.fillStyle = 'rgba(243,233,210,0.14)';
      c.fillRect(1024, 116, 220, 5);
      c.fillStyle = urgent ? RED : TEAL;
      c.fillRect(1024, 116, 220 * frac, 5);
    }
  }

  drawPlate(c, side, now) {
    const g = this.game;
    const p = PANELS[side];
    // frame + caption
    c.fillStyle = '#0f0b16';
    c.beginPath(); c.roundRect(p.x - 7, p.y - 7, PANEL_W + 14, PANEL_H + 14, 10); c.fill();
    c.strokeStyle = side === 0 ? 'rgba(242,193,78,0.55)' : 'rgba(46,196,182,0.55)';
    c.lineWidth = 2;
    c.beginPath(); c.roundRect(p.x - 7, p.y - 7, PANEL_W + 14, PANEL_H + 14, 10); c.stroke();
    c.drawImage(this.plate(g.sceneIndex, side), p.x, p.y, PANEL_W, PANEL_H);
    c.textAlign = side === 0 ? 'left' : 'right';
    c.fillStyle = side === 0 ? GOLD : TEAL;
    c.font = '700 12px system-ui, sans-serif';
    c.fillText(p.label, side === 0 ? p.x + 2 : p.x + PANEL_W - 2, p.y + PANEL_H + 20);

    c.save();
    c.beginPath(); c.rect(p.x, p.y, PANEL_W, PANEL_H); c.clip();
    // found rings on BOTH plates, numbered in catalogue order
    let n = 0;
    for (const diff of scene(g).diffs) {
      if (!g.found.has(diff.id)) continue;
      n += 1;
      const x = p.x + diff.x, y = p.y + diff.y;
      c.strokeStyle = GOLD; c.lineWidth = 3.4;
      c.beginPath(); c.arc(x, y, diff.r * 0.82, 0, 7); c.stroke();
      c.strokeStyle = 'rgba(20,14,10,0.65)'; c.lineWidth = 1.4;
      c.beginPath(); c.arc(x, y, diff.r * 0.82 + 2.6, 0, 7); c.stroke();
      c.fillStyle = GOLD;
      c.beginPath(); c.arc(x + diff.r * 0.58, y - diff.r * 0.58, 11, 0, 7); c.fill();
      c.fillStyle = '#241a10';
      c.font = '700 13px system-ui, sans-serif';
      c.textAlign = 'center';
      c.fillText(`${n}`, x + diff.r * 0.58, y - diff.r * 0.58 + 0.5);
    }
    // recent-find pulse
    if (this.recentFind && now - this.recentFind.at < 700) {
      const t = (now - this.recentFind.at) / 700;
      c.strokeStyle = `rgba(242,193,78,${0.85 * (1 - t)})`;
      c.lineWidth = 3;
      c.beginPath();
      c.arc(p.x + this.recentFind.x, p.y + this.recentFind.y, 18 + t * 44, 0, 7);
      c.stroke();
    }
    // hint pulse on both plates
    if (g.hintAt && now < g.hintAt.until) {
      const t = ((now % 900) / 900);
      c.strokeStyle = `rgba(46,196,182,${0.9 * (1 - t)})`;
      c.lineWidth = 3.4;
      c.beginPath(); c.arc(p.x + g.hintAt.x, p.y + g.hintAt.y, 12 + t * 40, 0, 7); c.stroke();
      c.strokeStyle = TEAL; c.lineWidth = 2;
      c.beginPath(); c.arc(p.x + g.hintAt.x, p.y + g.hintAt.y, 12, 0, 7); c.stroke();
    }
    // wrong marks (only the plate that was clicked), fading
    for (const mark of g.wrongMarks) {
      if (mark.side !== side) continue;
      const age = now - mark.at;
      if (mark.at !== 0 && age > 1600) continue;
      const alpha = mark.at === 0 ? 0.9 : Math.max(0, 0.95 - age / 1600);
      const x = p.x + mark.x, y = p.y + mark.y;
      c.strokeStyle = `rgba(232,79,61,${alpha})`; c.lineWidth = 4; c.lineCap = 'round';
      c.beginPath();
      c.moveTo(x - 11, y - 11); c.lineTo(x + 11, y + 11);
      c.moveTo(x + 11, y - 11); c.lineTo(x - 11, y + 11);
      c.stroke();
    }
    c.restore();

    // keyboard crosshair
    if (this.crosshair.active && this.crosshair.panel === side && g.screen === 'play') {
      const x = p.x + this.crosshair.x, y = p.y + this.crosshair.y;
      c.strokeStyle = '#ffffff'; c.lineWidth = 2;
      c.beginPath(); c.arc(x, y, 16, 0, 7); c.stroke();
      c.beginPath();
      c.moveTo(x - 24, y); c.lineTo(x - 8, y); c.moveTo(x + 8, y); c.lineTo(x + 24, y);
      c.moveTo(x, y - 24); c.lineTo(x, y - 8); c.moveTo(x, y + 8); c.lineTo(x, y + 24);
      c.stroke();
    }
    // magnifier lens over the hovered plate
    if (this.magnifier && this.mouse.panel === side && g.screen === 'play') {
      const mx = this.mouse.x, my = this.mouse.y;
      const zoom = 1.9, R = 92;
      c.save();
      c.beginPath(); c.arc(mx, my, R, 0, 7); c.clip();
      const src = this.plate(g.sceneIndex, side);
      const sx = (mx - p.x) * 2, sy = (my - p.y) * 2;
      c.drawImage(src, sx - R / zoom * 2, sy - R / zoom * 2, R / zoom * 4, R / zoom * 4,
        mx - R, my - R, R * 2, R * 2);
      c.restore();
      c.strokeStyle = GOLD; c.lineWidth = 3;
      c.beginPath(); c.arc(mx, my, R, 0, 7); c.stroke();
      c.strokeStyle = '#6d4c2e'; c.lineWidth = 9; c.lineCap = 'round';
      c.beginPath(); c.moveTo(mx + R * 0.72, my + R * 0.72); c.lineTo(mx + R * 1.12, my + R * 1.12); c.stroke();
    }
  }

  drawFooter(c) {
    const g = this.game;
    c.textAlign = 'center';
    c.fillStyle = INK;
    c.font = 'italic 17px Georgia, serif';
    c.fillText(g.message || 'Click either plate where the two exposures disagree.', 640, 646);
    c.fillStyle = DIM;
    c.font = '13px system-ui, sans-serif';
    c.fillText(
      'click either plate · arrows + Enter to guess · Tab switch plate · H hint · Z magnifier · P pause · M mute',
      640, 674);
    // hint button (mouse path to the same rule)
    if (g.screen === 'play') {
      this.button(c, 36, 632, 150, 34, `Hint (H) · ${g.hintsLeft} left`, () => this.spendHint(),
        g.hintsLeft > 0);
      this.button(c, 1094, 632, 150, 34, this.magnifier ? 'Lens on (Z)' : 'Lens (Z)',
        () => { this.magnifier = !this.magnifier; }, true);
    }
  }

  button(c, x, y, w, h, label, onClick, enabled = true, accent = GOLD) {
    c.fillStyle = enabled ? 'rgba(242,193,78,0.14)' : 'rgba(184,171,144,0.08)';
    c.beginPath(); c.roundRect(x, y, w, h, 8); c.fill();
    c.strokeStyle = enabled ? accent : 'rgba(184,171,144,0.4)';
    c.lineWidth = 1.8;
    c.beginPath(); c.roundRect(x, y, w, h, 8); c.stroke();
    c.fillStyle = enabled ? INK : DIM;
    c.font = '600 15px system-ui, sans-serif';
    c.textAlign = 'center';
    c.fillText(label, x + w / 2, y + h / 2 + 0.5);
    if (enabled) this.buttons.push({ x, y, w, h, onClick });
  }

  drawTitle(c) {
    const g = this.game;
    c.fillStyle = 'rgba(16,11,22,0.78)';
    c.beginPath(); c.roundRect(390, 150, 500, 420, 18); c.fill();
    c.strokeStyle = 'rgba(242,193,78,0.6)'; c.lineWidth = 2;
    c.beginPath(); c.roundRect(390, 150, 500, 420, 18); c.stroke();
    c.textAlign = 'center';
    c.fillStyle = GOLD;
    c.font = '700 44px Georgia, serif';
    c.fillText('DOUBLE', 640, 206);
    c.fillText('EXPOSURE', 640, 252);
    c.fillStyle = DIM;
    c.font = 'italic 16px Georgia, serif';
    c.fillText('four paired plates · eight quiet changes in each', 640, 288);
    c.fillStyle = INK;
    c.font = '16px Georgia, serif';
    c.fillText('Click either plate where they disagree.', 640, 322);
    c.fillText('A find is ringed on both. Clear all four plates.', 640, 346);
    const ids = ['relaxed', 'classic', 'expert'];
    ids.forEach((id, i) => {
      const d = DIFFICULTIES[id];
      const x = 424 + i * 150;
      const chosen = g.difficulty.id === id;
      c.fillStyle = chosen ? 'rgba(242,193,78,0.22)' : 'rgba(243,233,210,0.06)';
      c.beginPath(); c.roundRect(x, 376, 138, 74, 10); c.fill();
      c.strokeStyle = chosen ? GOLD : 'rgba(184,171,144,0.45)';
      c.lineWidth = chosen ? 2.6 : 1.6;
      c.beginPath(); c.roundRect(x, 376, 138, 74, 10); c.stroke();
      c.fillStyle = chosen ? GOLD : INK;
      c.font = '700 18px Georgia, serif';
      c.fillText(`${i + 1} · ${d.name}`, x + 69, 400);
      c.fillStyle = DIM;
      c.font = '12px system-ui, sans-serif';
      c.fillText(d.seconds ? `${formatClock(d.seconds)} a plate` : 'no clock', x + 69, 422);
      c.fillText(`${d.hints} hint${d.hints === 1 ? '' : 's'}`, x + 69, 439);
      this.buttons.push({
        x, y: 376, w: 138, h: 74,
        onClick: () => { g.difficulty = d; },
      });
    });
    c.fillStyle = DIM;
    c.font = 'italic 14px Georgia, serif';
    c.fillText(g.difficulty.blurb, 640, 474);
    this.button(c, 520, 494, 240, 48, 'Open the first plate  ⏎',
      () => { startCampaign(g, g.difficulty.id); this.announce(); }, true);
  }

  drawBanner(c, title, sub, label, onClick) {
    c.fillStyle = 'rgba(16,11,22,0.82)';
    c.beginPath(); c.roundRect(340, 268, 600, 178, 16); c.fill();
    c.strokeStyle = 'rgba(46,196,182,0.65)'; c.lineWidth = 2;
    c.beginPath(); c.roundRect(340, 268, 600, 178, 16); c.stroke();
    c.textAlign = 'center';
    c.fillStyle = TEAL;
    c.font = '700 30px Georgia, serif';
    c.fillText(title, 640, 316);
    c.fillStyle = INK;
    c.font = 'italic 16px Georgia, serif';
    c.fillText(sub, 640, 352);
    this.button(c, 520, 376, 240, 46, label, onClick, true, TEAL);
  }

  drawCampaign(c) {
    const g = this.game;
    const { mark, title } = grade(g);
    c.fillStyle = 'rgba(16,11,22,0.86)';
    c.beginPath(); c.roundRect(330, 196, 620, 330, 18); c.fill();
    c.strokeStyle = 'rgba(242,193,78,0.7)'; c.lineWidth = 2;
    c.beginPath(); c.roundRect(330, 196, 620, 330, 18); c.stroke();
    c.textAlign = 'center';
    c.fillStyle = GOLD;
    c.font = '700 34px Georgia, serif';
    c.fillText('THE ARCHIVE IS COMPLETE', 640, 248);
    c.font = '700 92px Georgia, serif';
    c.fillText(mark, 640, 338);
    c.fillStyle = INK;
    c.font = 'italic 20px Georgia, serif';
    c.fillText(title, 640, 398);
    c.font = '16px system-ui, sans-serif';
    c.fillStyle = DIM;
    c.fillText(
      `score ${g.score.toLocaleString('en-US')} · found ${g.totalFound} · wrong ${g.totalWrong} · hints ${g.totalHints} · best streak ×${g.bestStreak}`,
      640, 434);
    this.button(c, 520, 456, 240, 46, 'Back to the bench  ⏎',
      () => { g.screen = 'title'; }, true);
  }
}
