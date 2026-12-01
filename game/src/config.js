// Verdant Vale — configuration: crops, seasons, palette and tuning.
// Every number here is a design choice for the gardening game: crops pay off
// on different schedules, water and soil carry between days, and each season
// rewards a different planting plan.

export const TILE_W = 1280;
export const TILE_H = 720;

// Four seasons, seven days each. A season is the unit the calendar shows and
// the unit a planting plan is judged against.
export const SEASONS = [
  { name: 'Spring', short: 'SPR', color: '#7ec850', sky: '#bfe8a8' },
  { name: 'Summer', short: 'SUM', color: '#f2b234', sky: '#ffe9a8' },
  { name: 'Autumn', short: 'AUT', color: '#e07b39', sky: '#f7c98f' },
  { name: 'Winter', short: 'WIN', color: '#7fb2d9', sky: '#d8e8f5' },
];
export const DAYS_PER_SEASON = 7;

// Crops. days: days of full watering to mature. cost: coins per seed.
// sell: coins per harvested crop. seasons: the seasons a crop loves
// (growth x1.25 there, x0.8 elsewhere; winter slows everything to x0.6).
// yield: how many units one harvest gives.
export const CROPS = [
  {
    id: 'radish', name: 'Radish', days: 2, cost: 2, sell: 5, yield: 1,
    seasons: [0, 2], leaf: '#3f9e4d', fruit: '#d94f5c', top: '#57b368',
    blurb: 'Quick and cheap — ready in two days.',
  },
  {
    id: 'lettuce', name: 'Lettuce', days: 2, cost: 3, sell: 6, yield: 1,
    seasons: [0], leaf: '#69b455', fruit: '#8fd07a', top: '#a5dd8f',
    blurb: 'Leafy spring green, fast to the table.',
  },
  {
    id: 'carrot', name: 'Carrot', days: 3, cost: 4, sell: 9, yield: 1,
    seasons: [0, 1, 2, 3], leaf: '#2f8f3e', fruit: '#ef7d2e', top: '#4da34d',
    blurb: 'Steady in every season, always welcome.',
  },
  {
    id: 'tomato', name: 'Tomato', days: 4, cost: 6, sell: 15, yield: 2,
    seasons: [1], leaf: '#2e7d32', fruit: '#e0392f', top: '#66bb6a',
    blurb: 'Summer gold — thirsty, but pays double.',
  },
  {
    id: 'sunflower', name: 'Sunflower', days: 4, cost: 5, sell: 12, yield: 1,
    seasons: [1], leaf: '#3d8b40', fruit: '#f6c945', top: '#8a6d2f',
    blurb: 'Turns its face to the summer sun.',
  },
  {
    id: 'pumpkin', name: 'Pumpkin', days: 6, cost: 10, sell: 28, yield: 1,
    seasons: [2], leaf: '#2f7d3a', fruit: '#ef8f2a', top: '#c97b1e',
    blurb: 'Slow autumn giant — the big payday.',
  },
];

export const WEATHERS = [
  { id: 'sunny', name: 'Sunny', chance: 0.6, icon: '☀', rain: false },
  { id: 'cloudy', name: 'Cloudy', chance: 0.25, icon: '☁', rain: false },
  { id: 'rain', name: 'Rain', chance: 0.15, icon: '☂', rain: true },
];

// Layout: the garden lives on the left, the gardener's panel on the right.
export const LAYOUT = {
  topBarH: 64,
  gardenX: 24,
  gardenY: 84,
  bedGapX: 20,
  bedGapY: 18,
  bedCols: 3,
  bedRows: 2,
  plotW: 118,
  plotH: 118,
  plotGap: 10,
  panelX: 896,
  panelW: 360,
  bottomBarH: 36,
};

export const PALETTE = {
  skyTop: '#aee3f5',
  skyBottom: '#e8f7e0',
  soil: '#7a5230',
  soilDark: '#5d3d22',
  soilWet: '#4a2f1a',
  bedWood: '#a9743f',
  bedWoodDark: '#8a5a2e',
  panel: '#fff8e7',
  panelEdge: '#d9c49a',
  ink: '#2e2a22',
  inkSoft: '#6b6252',
  gold: '#f2b234',
  green: '#3f9e4d',
  red: '#d94f5c',
  blue: '#4a90d9',
  button: '#5da24a',
  buttonDark: '#41703a',
};

export const START_COINS = 40;
export const START_SEEDS = { radish: 3, lettuce: 2, carrot: 2, tomato: 0, sunflower: 0, pumpkin: 0 };
export const WATER_PER_DAY = 1; // a watering sets soil moisture to full
export const DRY_GROWTH = 0.35; // growth rate on dry soil, relative to watered
export const WILT_AFTER_DAYS = 2; // mature crops wilt after this many days
export const WILT_VALUE = 0.5; // wilted crops sell for half
