// Verdant Vale — the garden's state and its rules: planting, watering,
// growing, harvesting, buying seed, selling the harvest and ending the day.
// Water and soil carry between days: a plot watered today is still damp
// tomorrow, and a dry plot grows slowly instead of not at all.

import {
  CROPS, DAYS_PER_SEASON, SEASONS, START_COINS, START_SEEDS,
  DRY_GROWTH, WILT_AFTER_DAYS, WILT_VALUE, WATER_PER_DAY,
} from './config.js';
import { makeRng, rollWeather } from './rng.js';

export function cropById(id) {
  return CROPS.find((c) => c.id === id);
}

export function newGarden(seed) {
  const rng = makeRng(seed);
  const beds = [];
  for (let b = 0; b < 4; b++) {
    const plots = [];
    for (let p = 0; p < 6; p++) {
      plots.push({ crop: null, growth: 0, water: 0, matureDays: 0, wilted: false });
    }
    beds.push({ plots });
  }
  return {
    seed,
    rng,
    beds,
    day: 1, // day of the current season, 1..7
    season: 0, // index into SEASONS
    yearDay: 1,
    coins: START_COINS,
    seeds: { ...START_SEEDS },
    harvest: {}, // crop id -> units harvested
    harvestWilted: {}, // crop id -> wilted units harvested (sell at half price)
    weather: rollWeather(rng),
    tool: 'can', // 'can' or a crop id (the seed being planted)
    selectedSeed: null,
    message: 'Welcome to Verdant Vale! Plant a seed, water it, harvest it.',
    messageAge: 0,
    totalEarned: 0,
    harvestedCount: 0,
    plantedCount: 0,
    wateredCount: 0,
    over: false,
    summary: null,
    muted: false,
    started: false,
  };
}

export function seasonFactor(crop, seasonIndex) {
  if (seasonIndex === 3) return 0.6; // winter slows every crop
  return crop.seasons.includes(seasonIndex) ? 1.25 : 0.8;
}

export function plotStage(plot) {
  if (!plot.crop) return 'empty';
  if (plot.wilted) return 'wilted';
  if (plot.growth >= 1) return 'mature';
  if (plot.growth >= 0.66) return 'growing';
  if (plot.growth >= 0.33) return 'sprout';
  return 'seed';
}

export function canPlant(state, bedIndex, plotIndex) {
  const plot = state.beds[bedIndex].plots[plotIndex];
  if (plot.crop) return { ok: false, why: 'That plot is already planted.' };
  const id = state.selectedSeed;
  if (!id) return { ok: false, why: 'Pick a seed from the seed box first.' };
  if ((state.seeds[id] ?? 0) <= 0) return { ok: false, why: `No ${cropById(id).name} seeds left — buy more.` };
  return { ok: true };
}

export function plant(state, bedIndex, plotIndex) {
  const check = canPlant(state, bedIndex, plotIndex);
  if (!check.ok) {
    say(state, check.why);
    return false;
  }
  const id = state.selectedSeed;
  const plot = state.beds[bedIndex].plots[plotIndex];
  plot.crop = id;
  plot.growth = 0;
  plot.water = 0.25; // freshly turned soil holds a little moisture
  plot.matureDays = 0;
  plot.wilted = false;
  state.seeds[id] -= 1;
  state.plantedCount += 1;
  say(state, `Planted ${cropById(id).name}. Water it to help it grow!`);
  return true;
}

export function water(state, bedIndex, plotIndex) {
  const plot = state.beds[bedIndex].plots[plotIndex];
  if (!plot.crop) {
    say(state, 'Nothing planted here to water.');
    return false;
  }
  if (plot.water >= 0.99) {
    say(state, 'This soil is already soaked.');
    return false;
  }
  plot.water = WATER_PER_DAY;
  state.wateredCount += 1;
  say(state, `Watered the ${cropById(plot.crop).name}.`);
  return true;
}

export function harvest(state, bedIndex, plotIndex) {
  const plot = state.beds[bedIndex].plots[plotIndex];
  if (!plot.crop) return false;
  if (plot.growth < 1) {
    say(state, `The ${cropById(plot.crop).name} is not ripe yet — ${Math.round(plot.growth * 100)}% grown.`);
    return false;
  }
  const crop = cropById(plot.crop);
  const units = crop.yield;
  if (plot.wilted) {
    state.harvestWilted[crop.id] = (state.harvestWilted[crop.id] ?? 0) + units;
    state.harvestedCount += units;
    plot.crop = null;
    plot.growth = 0;
    plot.water = 0.2;
    plot.matureDays = 0;
    plot.wilted = false;
    say(state, `Harvested ${units} wilted ${crop.name} — wilted crops sell for half.`);
    return true;
  }
  state.harvest[crop.id] = (state.harvest[crop.id] ?? 0) + units;
  state.harvestedCount += units;
  plot.crop = null;
  plot.growth = 0;
  plot.water = 0.2;
  plot.matureDays = 0;
  plot.wilted = false;
  say(state, `Harvested ${units} ${crop.name}! Sell it from the harvest basket.`);
  return true;
}

// Clicking a plot applies whatever the gardener holds: a seed plants, the can
// waters, and a ripe crop is always harvested first.
export function usePlot(state, bedIndex, plotIndex) {
  const plot = state.beds[bedIndex].plots[plotIndex];
  if (plot.crop && plot.growth >= 1) return harvest(state, bedIndex, plotIndex);
  if (state.tool === 'can') return water(state, bedIndex, plotIndex);
  return plant(state, bedIndex, plotIndex);
}

export function buySeed(state, id) {
  const crop = cropById(id);
  if (state.coins < crop.cost) {
    say(state, `Not enough coins for ${crop.name} seed (${crop.cost} coins).`);
    return false;
  }
  state.coins -= crop.cost;
  state.seeds[id] = (state.seeds[id] ?? 0) + 1;
  say(state, `Bought a ${crop.name} seed for ${crop.cost} coins.`);
  return true;
}

export function harvestValue(state) {
  let total = 0;
  for (const [id, units] of Object.entries(state.harvest)) {
    total += units * cropById(id).sell;
  }
  // Wilted crops still sell, at half price — the basket shows the honest price.
  for (const [id, units] of Object.entries(state.harvestWilted)) {
    total += units * wiltValue(state, id);
  }
  return total;
}

export function sellHarvest(state) {
  const value = harvestValue(state);
  if (value <= 0) {
    say(state, 'The harvest basket is empty — nothing to sell.');
    return false;
  }
  state.coins += value;
  state.totalEarned += value;
  state.harvest = {};
  state.harvestWilted = {};
  say(state, `Sold the harvest for ${value} coins!`);
  return true;
}

export function say(state, text) {
  state.message = text;
  state.messageAge = 0;
}

// One night passes: crops grow by how wet their soil is, soil dries out,
// ripe crops age toward wilting, and tomorrow's weather is rolled.
export function endDay(state) {
  if (state.over) return;
  const season = state.season;
  for (const bed of state.beds) {
    for (const plot of bed.plots) {
      if (!plot.crop) {
        plot.water = Math.max(0, plot.water - 0.4);
        continue;
      }
      const crop = cropById(plot.crop);
      const wet = plot.water >= 0.5;
      const rate = (wet ? 1 : DRY_GROWTH) * seasonFactor(crop, season) / crop.days;
      plot.growth = Math.min(1, plot.growth + rate);
      plot.water = Math.max(0, plot.water - 0.6);
      if (plot.growth >= 1) {
        plot.matureDays += 1;
        if (plot.matureDays > WILT_AFTER_DAYS) plot.wilted = true;
      }
    }
  }
  // Advance the calendar.
  state.day += 1;
  state.yearDay += 1;
  if (state.day > DAYS_PER_SEASON) {
    state.day = 1;
    state.season += 1;
    if (state.season >= SEASONS.length) {
      finishYear(state);
      return;
    }
    say(state, `${SEASONS[state.season].name} has arrived — check what it rewards!`);
  }
  state.weather = rollWeather(state.rng);
  if (state.weather === 'rain') {
    for (const bed of state.beds) for (const plot of bed.plots) plot.water = 1;
    say(state, `Day ${state.day} of ${SEASONS[state.season].name} — rain waters every bed for free!`);
  } else {
    say(state, `Day ${state.day} of ${SEASONS[state.season].name}. ${state.weather === 'sunny' ? 'A sunny day — water thirsty crops.' : 'A cloudy day in the vale.'}`);
  }
}

export function wiltValue(state, id) {
  // Wilted crops still sell, at half value — the basket shows the honest price.
  return cropById(id).sell * WILT_VALUE;
}

function finishYear(state) {
  const basket = harvestValue(state);
  state.coins += basket;
  state.totalEarned += basket;
  state.harvest = {};
  state.over = true;
  state.summary = {
    coins: state.coins,
    earned: state.totalEarned,
    planted: state.plantedCount,
    watered: state.wateredCount,
    harvested: state.harvestedCount,
  };
  say(state, 'The year is done — what a garden!');
}
