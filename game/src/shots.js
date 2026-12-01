// Verdant Vale — deterministic screenshot states: the same seed always grows
// the same garden, so the cover and the play shots are reproducible renders
// of the real game. The game reads ?shot=<name>&seed=<n> on boot and sets
// its garden up to that moment, with the title or summary overlay as asked.

import { cropById } from './state.js';

function setPlot(state, bed, plot, cropId, growth, water, wilted = false) {
  const p = state.beds[bed].plots[plot];
  p.crop = cropId;
  p.growth = growth;
  p.water = water;
  p.matureDays = growth >= 1 ? 1 : 0;
  p.wilted = wilted;
}

// The cover: a young spring garden on day 1, title overlay on top.
function shotStart(state) {
  state.started = false;
  state.day = 1;
  state.season = 0;
  setPlot(state, 0, 0, 'radish', 0.2, 0.8);
  setPlot(state, 0, 1, 'lettuce', 0.45, 0.7);
  setPlot(state, 0, 3, 'carrot', 0.1, 0.9);
  setPlot(state, 1, 2, 'radish', 0.7, 0.6);
  setPlot(state, 2, 4, 'lettuce', 0.3, 0.8);
  setPlot(state, 3, 1, 'carrot', 0.55, 0.5);
  return null;
}

// Mid-game: day 4 of summer, crops at every stage, the watering can in hand
// hovering a thirsty tomato bed.
function shotPlay(state) {
  state.started = true;
  state.day = 4;
  state.season = 1;
  state.weather = 'sunny';
  state.coins = 63;
  state.seeds = { radish: 2, lettuce: 1, carrot: 3, tomato: 2, sunflower: 1, pumpkin: 0 };
  setPlot(state, 0, 0, 'tomato', 0.5, 0.3);
  setPlot(state, 0, 1, 'tomato', 0.8, 0.2);
  setPlot(state, 0, 2, 'carrot', 1, 0.6);
  setPlot(state, 0, 3, 'radish', 0.15, 0.9);
  setPlot(state, 1, 0, 'sunflower', 0.6, 0.4);
  setPlot(state, 1, 1, 'sunflower', 0.9, 0.3);
  setPlot(state, 1, 4, 'carrot', 0.35, 0.8);
  setPlot(state, 2, 2, 'lettuce', 1, 0.7);
  setPlot(state, 2, 3, 'lettuce', 0.5, 0.6);
  setPlot(state, 3, 0, 'carrot', 0.75, 0.2);
  setPlot(state, 3, 5, 'radish', 1, 0.5);
  state.tool = 'can';
  state.selectedSeed = null;
  // Hover the can over the thirsty tomato at bed 0, plot 1.
  return { bed: 0, plot: 1 };
}

// Harvest time: day 6 of autumn, pumpkins and tomatoes ripe, a full basket.
function shotHarvest(state) {
  state.started = true;
  state.day = 6;
  state.season = 2;
  state.weather = 'cloudy';
  state.coins = 112;
  state.seeds = { radish: 1, lettuce: 0, carrot: 2, tomato: 1, sunflower: 0, pumpkin: 2 };
  state.harvest = { tomato: 4, carrot: 3, radish: 2 };
  setPlot(state, 0, 0, 'pumpkin', 1, 0.5);
  setPlot(state, 0, 1, 'pumpkin', 0.85, 0.4);
  setPlot(state, 0, 2, 'pumpkin', 1, 0.6);
  setPlot(state, 1, 0, 'tomato', 1, 0.5);
  setPlot(state, 1, 1, 'tomato', 1, 0.4);
  setPlot(state, 1, 3, 'carrot', 1, 0.7);
  setPlot(state, 2, 2, 'pumpkin', 0.6, 0.3);
  setPlot(state, 2, 4, 'carrot', 0.9, 0.5);
  setPlot(state, 3, 1, 'tomato', 0.7, 0.3);
  setPlot(state, 3, 3, 'radish', 1, 0.6);
  state.tool = 'can';
  state.selectedSeed = null;
  return null;
}

// The year's end: the season summary over a full, tired garden.
function shotEnd(state) {
  state.started = true;
  state.day = 7;
  state.season = 3;
  state.weather = 'sunny';
  state.coins = 186;
  state.totalEarned = 231;
  state.plantedCount = 31;
  state.wateredCount = 44;
  state.harvestedCount = 27;
  setPlot(state, 0, 0, 'carrot', 1, 0.4);
  setPlot(state, 0, 2, 'carrot', 0.8, 0.3);
  setPlot(state, 1, 1, 'lettuce', 0.5, 0.5);
  setPlot(state, 2, 3, 'pumpkin', 1, 0.4, true);
  setPlot(state, 3, 4, 'radish', 0.4, 0.6);
  state.over = true;
  state.summary = {
    coins: 186,
    earned: 231,
    planted: 31,
    watered: 44,
    harvested: 27,
  };
  return null;
}

const SHOTS = { start: shotStart, play: shotPlay, harvest: shotHarvest, end: shotEnd };

// Apply a ?shot= state to a fresh garden. Returns a demo mouse target
// ({bed, plot}) the renderer should hover, or null.
export function applyShot(state, name) {
  const fn = SHOTS[name];
  if (!fn) return null;
  return fn(state);
}

export function readQuery() {
  const params = new URLSearchParams(window.location.search);
  return {
    shot: params.get('shot'),
    seed: Number(params.get('seed') ?? '1') || 1,
  };
}
