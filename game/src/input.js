// Verdant Vale — mouse and keyboard input: clicking plots plants, waters and
// harvests; clicking the panel buys seed, sells the harvest and ends the day.
// All hit-testing is in canvas coordinates, scaled from the page size.

import { CROPS, LAYOUT } from './config.js';
import { BED_H, BED_W, plotRect } from './render.js';
import { buySeed, endDay, harvestValue, sellHarvest, usePlot } from './state.js';
import { sfxCoin, sfxDay, sfxError, sfxHarvest, sfxPlant, sfxWater, unlockAudio } from './audio.js';

export function createInput(canvas, state) {
  const ui = { hover: null, mouse: null };

  function toCanvas(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    };
  }

  function hitPlot(pos) {
    for (let b = 0; b < 4; b++) {
      for (let p = 0; p < 6; p++) {
        const r = plotRect(b, p);
        if (pos.x >= r.x && pos.x <= r.x + r.w && pos.y >= r.y && pos.y <= r.y + r.h) {
          return { bed: b, plot: p };
        }
      }
    }
    return null;
  }

  function hitPanel(pos) {
    const x = LAYOUT.panelX;
    const w = LAYOUT.panelW;
    if (pos.x < x || pos.x > x + w) return null;
    // Buy buttons: seed rows start at panel y 84 + 100 + 26, each 40 tall.
    const seedTop = 84 + 100 + 26;
    for (let i = 0; i < CROPS.length; i++) {
      const rowY = seedTop + i * 40;
      if (pos.y >= rowY + 5 && pos.y <= rowY + 31 && pos.x >= x + 292 && pos.x <= x + 324) {
        return { kind: 'buy', crop: CROPS[i].id };
      }
      if (pos.y >= rowY && pos.y <= rowY + 36 && pos.x >= x + 18 && pos.x <= x + 324) {
        return { kind: 'seed', crop: CROPS[i].id };
      }
    }
    // Sell-all and End Day buttons sit after the seed rows and the basket.
    // Their y depends on how many harvest rows there are; recompute it here
    // the same way the renderer lays them out.
    const basketTop = seedTop + CROPS.length * 40 + 12 + 24;
    const entries = Object.keys(state.harvest).length;
    const basketH = entries === 0 ? 26 : entries * 24;
    const sellY = basketTop + basketH + 4;
    if (pos.y >= sellY && pos.y <= sellY + 38 && pos.x >= x + 18 && pos.x <= x + w - 18) {
      return { kind: 'sell' };
    }
    const endY = sellY + 52 + 4;
    if (pos.y >= endY && pos.y <= endY + 46 && pos.x >= x + 18 && pos.x <= x + w - 18) {
      return { kind: 'endday' };
    }
    // Mute toggle in the top bar.
    if (pos.y >= 20 && pos.y <= 50 && pos.x >= 1220 && pos.x <= 1252) return { kind: 'mute' };
    return null;
  }

  function startGame() {
    state.started = true;
    unlockAudio();
  }

  canvas.addEventListener('pointermove', (event) => {
    const pos = toCanvas(event);
    ui.mouse = pos;
    ui.hover = hitPlot(pos);
    canvas.style.cursor = state.tool === 'can' && pos.x < LAYOUT.panelX ? 'none' : 'default';
  });
  canvas.addEventListener('pointerleave', () => {
    ui.mouse = null;
    ui.hover = null;
  });

  canvas.addEventListener('pointerdown', (event) => {
    unlockAudio();
    const pos = toCanvas(event);
    if (!state.started) {
      // Title screen: the big start button.
      if (pos.x >= 490 && pos.x <= 790 && pos.y >= 510 && pos.y <= 556) startGame();
      return;
    }
    if (state.over) {
      // Summary screen: play another year.
      if (pos.x >= 490 && pos.x <= 790 && pos.y >= 500 && pos.y <= 546) {
        window.location.reload();
      }
      return;
    }
    const panel = hitPanel(pos);
    if (panel) {
      if (panel.kind === 'buy') {
        if (buySeed(state, panel.crop)) sfxCoin();
        else sfxError();
      } else if (panel.kind === 'seed') {
        state.selectedSeed = panel.crop;
        state.tool = panel.crop;
      } else if (panel.kind === 'sell') {
        if (sellHarvest(state)) sfxCoin();
        else sfxError();
      } else if (panel.kind === 'endday') {
        endDay(state);
        sfxDay();
      } else if (panel.kind === 'mute') {
        state.muted = !state.muted;
      }
      return;
    }
    const plot = hitPlot(pos);
    if (plot) {
      const before = JSON.stringify(state.beds[plot.bed].plots[plot.plot]);
      const ok = usePlot(state, plot.bed, plot.plot);
      const after = JSON.stringify(state.beds[plot.bed].plots[plot.plot]);
      if (ok && before !== after) {
        const p = state.beds[plot.bed].plots[plot.plot];
        if (p.crop && p.growth === 0) sfxPlant();
        else if (p.water >= 0.99) sfxWater();
        else sfxHarvest();
      } else if (!ok) {
        sfxError();
      }
    }
  });

  window.addEventListener('keydown', (event) => {
    if (!state.started || state.over) {
      if (event.key === 'Enter') startGame();
      return;
    }
    const k = event.key.toLowerCase();
    if (k >= '1' && k <= '6') {
      const crop = CROPS[Number(k) - 1];
      if (crop) {
        state.selectedSeed = crop.id;
        state.tool = crop.id;
      }
    } else if (k === 'w' || k === 'c') {
      state.tool = 'can';
      state.selectedSeed = null;
    } else if (k === 'n' || k === 'enter') {
      endDay(state);
      sfxDay();
    } else if (k === 's') {
      if (sellHarvest(state)) sfxCoin();
    } else if (k === 'm') {
      state.muted = !state.muted;
    }
  });

  return ui;
}

// Geometry the panel buttons use, shared with the renderer: the seed rows
// start below the tools block inside the panel.
export function panelSeedTop() {
  return 84 + 100 + 26;
}
