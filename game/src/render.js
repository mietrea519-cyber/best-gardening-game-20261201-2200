// Verdant Vale — every pixel the player sees, drawn on one canvas: the
// sky and lawn, four wooden beds with crops at every stage of growth, the
// gardener's panel (tools, seed box, harvest basket, calendar), and the
// title and season-summary overlays. Plants are drawn by code, so each crop
// is recognisable at every stage and the game loads no image files.

import { CROPS, DAYS_PER_SEASON, LAYOUT, PALETTE, SEASONS, WEATHERS } from './config.js';
import { cropById, harvestValue, plotStage, wiltValue } from './state.js';

export const BED_W = 390;
export const BED_H = 262;
const PAD = 8;

export function plotRect(bedIndex, plotIndex) {
  const bx = LAYOUT.gardenX + (bedIndex % 2) * (BED_W + LAYOUT.bedGapX);
  const by = LAYOUT.gardenY + Math.floor(bedIndex / 2) * (BED_H + LAYOUT.bedGapY);
  const col = plotIndex % LAYOUT.bedCols;
  const row = Math.floor(plotIndex / LAYOUT.bedCols);
  return {
    x: bx + PAD + col * (LAYOUT.plotW + LAYOUT.plotGap),
    y: by + PAD + row * (LAYOUT.plotH + LAYOUT.plotGap),
    w: LAYOUT.plotW,
    h: LAYOUT.plotH,
    bedX: bx,
    bedY: by,
  };
}

export function bedRect(bedIndex) {
  return {
    x: LAYOUT.gardenX + (bedIndex % 2) * (BED_W + LAYOUT.bedGapX),
    y: LAYOUT.gardenY + Math.floor(bedIndex / 2) * (BED_H + LAYOUT.bedGapY),
    w: BED_W,
    h: BED_H,
  };
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, weight = '600', align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, -apple-system, "Segoe UI", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function circle(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

// ---- plants: one recognisable silhouette per crop, per stage ----

function drawLeaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.28, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPlant(ctx, crop, stage, cx, baseY, size, sway, wilted) {
  const leaf = wilted ? '#8a7a52' : crop.leaf;
  const fruit = wilted ? '#a08a5a' : crop.fruit;
  const top = wilted ? '#7a6a42' : crop.top;
  const s = size / 100;
  ctx.save();
  ctx.translate(cx, baseY);
  if (stage === 'seed') {
    circle(ctx, -8 * s, -4 * s, 3 * s, '#e8dcc0');
    circle(ctx, 6 * s, -6 * s, 3 * s, '#e8dcc0');
    circle(ctx, 0, -2 * s, 3 * s, '#d9cba6');
    ctx.restore();
    return;
  }
  const droop = wilted ? 0.9 : 0;
  if (stage === 'sprout') {
    drawLeaf(ctx, -4 * s, -6 * s, 18 * s, -0.7 - droop, leaf);
    drawLeaf(ctx, 4 * s, -6 * s, 18 * s, 0.7 + droop, leaf);
    ctx.restore();
    return;
  }
  // Stem, swaying gently.
  const lean = Math.sin(sway) * 3 * s;
  ctx.strokeStyle = wilted ? '#7a6a42' : '#3d7a35';
  ctx.lineWidth = 4 * s;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(lean, -22 * s, lean * 1.6, -40 * s);
  ctx.stroke();
  if (stage === 'growing') {
    drawLeaf(ctx, lean * 0.7, -18 * s, 22 * s, -0.9 - droop, leaf);
    drawLeaf(ctx, lean * 0.7, -26 * s, 22 * s, 0.9 + droop, leaf);
    drawLeaf(ctx, lean * 1.2, -34 * s, 18 * s, -0.4 - droop, top);
    ctx.restore();
    return;
  }
  // Mature: the full plant, fruit showing.
  drawLeaf(ctx, lean * 0.6, -16 * s, 26 * s, -1.0 - droop, leaf);
  drawLeaf(ctx, lean * 0.6, -24 * s, 26 * s, 1.0 + droop, leaf);
  drawLeaf(ctx, lean * 1.4, -36 * s, 20 * s, -0.5 - droop, top);
  drawLeaf(ctx, lean * 1.4, -36 * s, 20 * s, 0.5 + droop, top);
  const fx = lean * 1.6;
  const fy = -44 * s;
  if (crop.id === 'radish') {
    circle(ctx, fx, -8 * s, 13 * s, fruit);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.arc(fx - 4 * s, -12 * s, 4 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.id === 'lettuce') {
    ellipse(ctx, fx, -14 * s, 20 * s, 13 * s, fruit);
    ellipse(ctx, fx, -20 * s, 14 * s, 9 * s, top);
  } else if (crop.id === 'carrot') {
    ctx.fillStyle = fruit;
    ctx.beginPath();
    ctx.moveTo(fx - 10 * s, -6 * s);
    ctx.lineTo(fx + 10 * s, -6 * s);
    ctx.lineTo(fx, 14 * s);
    ctx.closePath();
    ctx.fill();
    drawLeaf(ctx, fx, -8 * s, 20 * s, -0.5, top);
    drawLeaf(ctx, fx, -8 * s, 20 * s, 0.5, top);
  } else if (crop.id === 'tomato') {
    circle(ctx, fx - 9 * s, -44 * s, 9 * s, fruit);
    circle(ctx, fx + 9 * s, -38 * s, 9 * s, fruit);
    circle(ctx, fx, -50 * s, 9 * s, fruit);
  } else if (crop.id === 'sunflower') {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ellipse(ctx, fx + Math.cos(a) * 13 * s, fy + Math.sin(a) * 13 * s, 8 * s, 4 * s, fruit);
    }
    circle(ctx, fx, fy, 10 * s, top);
    circle(ctx, fx, fy, 5 * s, '#5d4326');
  } else if (crop.id === 'pumpkin') {
    ellipse(ctx, fx, -10 * s, 20 * s, 15 * s, fruit);
    ctx.strokeStyle = '#c97b1e';
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.ellipse(fx, -10 * s, 11 * s, 14 * s, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCan(ctx, x, y, scale, tilt) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);
  // Body
  ctx.fillStyle = '#4a90d9';
  ctx.beginPath();
  ctx.moveTo(-14, -8);
  ctx.lineTo(10, -8);
  ctx.lineTo(14, 10);
  ctx.lineTo(-10, 10);
  ctx.closePath();
  ctx.fill();
  // Spout
  ctx.strokeStyle = '#3570ad';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(10, -4);
  ctx.lineTo(24, -14);
  ctx.stroke();
  circle(ctx, 25, -15, 4, '#7fb2e5');
  // Handle
  ctx.strokeStyle = '#3570ad';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(-14, 0, 8, Math.PI * 0.6, Math.PI * 1.5);
  ctx.stroke();
  // Water drops
  ctx.fillStyle = '#7fb2e5';
  circle(ctx, 30, -6, 2.5, '#7fb2e5');
  circle(ctx, 34, 2, 2, '#7fb2e5');
  ctx.restore();
}

// ---- the whole frame ----

export function render(ctx, state, ui, nowMs) {
  const W = 1280;
  const H = 720;
  const time = nowMs / 1000;

  // Sky and lawn.
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(0.45, PALETTE.skyBottom);
  sky.addColorStop(0.46, '#8fce6e');
  sky.addColorStop(1, '#6db356');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Soft hills.
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.ellipse(200, 700, 420, 90, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(1050, 710, 480, 100, 0, Math.PI, Math.PI * 2);
  ctx.fill();

  drawTopBar(ctx, state);
  drawGarden(ctx, state, ui, time);
  drawPanel(ctx, state, ui);
  drawBottomBar(ctx, state);

  if (!state.started) drawTitle(ctx, state);
  else if (state.over) drawSummary(ctx, state);

  // The tool in hand follows the mouse over the garden.
  if (state.started && !state.over && ui.mouse && ui.mouse.x < LAYOUT.panelX) {
    if (state.tool === 'can') {
      drawCan(ctx, ui.mouse.x + 14, ui.mouse.y - 6, 1, -0.15);
    } else if (state.selectedSeed) {
      const crop = cropById(state.selectedSeed);
      ctx.save();
      ctx.translate(ui.mouse.x + 12, ui.mouse.y - 10);
      ctx.fillStyle = crop.fruit;
      rr(ctx, -10, -12, 20, 24, 4);
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();
      text(ctx, '✿', 0, 6, 14, '#fff', '700', 'center');
      ctx.restore();
    }
  }
}

function drawTopBar(ctx, state) {
  ctx.fillStyle = 'rgba(255,248,231,0.96)';
  ctx.fillRect(0, 0, 1280, LAYOUT.topBarH);
  ctx.fillStyle = PALETTE.panelEdge;
  ctx.fillRect(0, LAYOUT.topBarH - 2, 1280, 2);

  text(ctx, '🌱 VERDANT VALE', 24, 40, 26, PALETTE.ink, '800');
  text(ctx, 'a gardening game', 268, 40, 14, PALETTE.inkSoft, '500');

  // Season calendar: four seasons, seven dots each, today in gold.
  const calX = 470;
  const calY = 14;
  text(ctx, 'SEASON', calX, calY + 10, 10, PALETTE.inkSoft, '700');
  SEASONS.forEach((season, si) => {
    const x = calX + 62 + si * 108;
    const active = si === state.season;
    ctx.fillStyle = active ? season.color : '#e8dcc0';
    rr(ctx, x, calY, 100, 36, 8);
    ctx.fill();
    if (active) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    text(ctx, season.short, x + 50, calY + 15, 11, active ? '#fff' : PALETTE.inkSoft, '800', 'center');
    for (let d = 0; d < DAYS_PER_SEASON; d++) {
      const dx = x + 14 + d * 11;
      const dy = calY + 27;
      const isToday = active && d + 1 === state.day;
      const isPast = active && d + 1 < state.day;
      circle(ctx, dx, dy, isToday ? 5 : 3.5, isToday ? PALETTE.gold : isPast ? season.color : 'rgba(255,255,255,0.75)');
      if (isToday) {
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(dx, dy, 5, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  });

  // Coins, weather, mute.
  const weather = WEATHERS.find((w) => w.id === state.weather);
  text(ctx, `🪙 ${state.coins}`, 1050, 40, 22, '#8a6d1f', '800', 'right');
  text(ctx, `${weather.icon} ${weather.name}`, 1160, 40, 16, PALETTE.inkSoft, '600', 'right');
  text(ctx, state.muted ? '♪✕' : '♪', 1236, 40, 18, PALETTE.inkSoft, '600', 'center');
  text(ctx, `Day ${state.day} · ${SEASONS[state.season].name}`, 1050, 58, 11, PALETTE.inkSoft, '500', 'right');
}

function drawGarden(ctx, state, ui, time) {
  for (let b = 0; b < 4; b++) {
    const bed = bedRect(b);
    // Wooden bed frame.
    ctx.fillStyle = PALETTE.bedWoodDark;
    rr(ctx, bed.x - 4, bed.y - 4, bed.w + 8, bed.h + 8, 14);
    ctx.fill();
    ctx.fillStyle = PALETTE.bedWood;
    rr(ctx, bed.x, bed.y, bed.w, bed.h, 12);
    ctx.fill();
    text(ctx, ['North Bed', 'East Bed', 'South Bed', 'West Bed'][b], bed.x + 14, bed.y + 20, 12, 'rgba(255,255,255,0.85)', '700');
    for (let p = 0; p < 6; p++) {
      const r = plotRect(b, p);
      const plot = state.beds[b].plots[p];
      const wet = plot.water;
      const soil = plot.crop
        ? mixColor(PALETTE.soil, PALETTE.soilWet, wet)
        : mixColor('#8a6a44', PALETTE.soilWet, wet * 0.7);
      ctx.fillStyle = soil;
      rr(ctx, r.x, r.y, r.w, r.h, 10);
      ctx.fill();
      // Furrows.
      ctx.strokeStyle = 'rgba(0,0,0,0.12)';
      ctx.lineWidth = 2;
      for (let f = 1; f <= 3; f++) {
        ctx.beginPath();
        ctx.moveTo(r.x + 8, r.y + (r.h / 4) * f);
        ctx.lineTo(r.x + r.w - 8, r.y + (r.h / 4) * f);
        ctx.stroke();
      }
      if (plot.crop) {
        const crop = cropById(plot.crop);
        const stage = plotStage(plot);
        const sway = time * 1.2 + (b * 6 + p) * 0.7;
        drawPlant(ctx, crop, stage, r.x + r.w / 2, r.y + r.h - 18, 96, sway, plot.wilted);
        // Growth bar and thirst.
        const pct = plot.growth;
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        rr(ctx, r.x + 10, r.y + r.h - 12, r.w - 20, 6, 3);
        ctx.fill();
        ctx.fillStyle = plot.wilted ? '#a08a5a' : stage === 'mature' ? PALETTE.gold : PALETTE.green;
        rr(ctx, r.x + 10, r.y + r.h - 12, (r.w - 20) * pct, 6, 3);
        ctx.fill();
        if (plot.wilted) {
          text(ctx, 'WILTED', r.x + r.w / 2, r.y + 18, 11, '#f5e6c8', '800', 'center');
        } else if (stage === 'mature') {
          text(ctx, 'RIPE!', r.x + r.w / 2, r.y + 18, 12, '#ffe9a8', '800', 'center');
        } else if (plot.water < 0.5) {
          text(ctx, '💧', r.x + r.w - 16, r.y + 22, 15, '#fff', '700', 'center');
        }
      }
      // Hover ring.
      if (ui.hover && ui.hover.bed === b && ui.hover.plot === p) {
        ctx.strokeStyle = PALETTE.gold;
        ctx.lineWidth = 3;
        rr(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 12);
        ctx.stroke();
      }
    }
  }
}

function drawPanel(ctx, state, ui) {
  const x = LAYOUT.panelX;
  const w = LAYOUT.panelW;
  ctx.fillStyle = PALETTE.panel;
  rr(ctx, x, 84, w, 596, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();

  let y = 84;
  // Tools.
  text(ctx, 'TOOLS', x + 18, y + 26, 12, PALETTE.inkSoft, '800');
  const canSel = state.tool === 'can';
  ctx.fillStyle = canSel ? '#dcefe0' : '#f3ead2';
  rr(ctx, x + 18, y + 36, w - 36, 52, 10);
  ctx.fill();
  if (canSel) {
    ctx.strokeStyle = PALETTE.green;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  drawCan(ctx, x + 52, y + 62, 1.1, -0.1);
  text(ctx, 'Watering Can', x + 78, y + 58, 16, PALETTE.ink, '700');
  text(ctx, canSel ? 'in hand — click a plot to water' : 'press W to pick it up', x + 78, y + 78, 12, PALETTE.inkSoft, '500');
  y += 100;

  // Seed box.
  text(ctx, 'SEED BOX — click a seed, then a plot  (keys 1–6)', x + 18, y + 16, 12, PALETTE.inkSoft, '800');
  y += 26;
  CROPS.forEach((crop, i) => {
    const rowY = y + i * 40;
    const owned = state.seeds[crop.id] ?? 0;
    const sel = state.selectedSeed === crop.id;
    ctx.fillStyle = sel ? '#dcefe0' : i % 2 ? '#fdf3d8' : '#fff8e7';
    rr(ctx, x + 18, rowY, w - 36, 36, 8);
    ctx.fill();
    if (sel) {
      ctx.strokeStyle = PALETTE.green;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    circle(ctx, x + 38, rowY + 18, 9, crop.fruit);
    text(ctx, crop.name, x + 54, rowY + 16, 14, PALETTE.ink, '700');
    text(ctx, `${crop.days}d · ${crop.seasons.map((s) => SEASONS[s].short).join('/')}`, x + 54, rowY + 30, 10, PALETTE.inkSoft, '500');
    text(ctx, `🪙${crop.cost}`, x + 218, rowY + 22, 13, '#8a6d1f', '700');
    text(ctx, `×${owned}`, x + 262, rowY + 22, 13, PALETTE.ink, '700');
    // Buy button.
    ctx.fillStyle = state.coins >= crop.cost ? PALETTE.button : '#b9ac93';
    rr(ctx, x + 292, rowY + 5, 32, 26, 7);
    ctx.fill();
    text(ctx, '+', x + 308, rowY + 24, 16, '#fff', '800', 'center');
  });
  y += CROPS.length * 40 + 12;

  // Harvest basket.
  text(ctx, 'HARVEST BASKET', x + 18, y + 14, 12, PALETTE.inkSoft, '800');
  y += 24;
  const entries = Object.entries(state.harvest);
  const wiltedEntries = Object.entries(state.harvestWilted);
  if (entries.length === 0 && wiltedEntries.length === 0) {
    text(ctx, 'Nothing harvested yet.', x + 18, y + 16, 13, PALETTE.inkSoft, '500');
    y += 26;
  } else {
    for (const [id, units] of entries) {
      const crop = cropById(id);
      circle(ctx, x + 30, y + 8, 8, crop.fruit);
      text(ctx, `${crop.name} ×${units}`, x + 46, y + 13, 13, PALETTE.ink, '600');
      text(ctx, `🪙${units * crop.sell}`, x + w - 18, y + 13, 13, '#8a6d1f', '700', 'right');
      y += 24;
    }
    for (const [id, units] of wiltedEntries) {
      const crop = cropById(id);
      circle(ctx, x + 30, y + 8, 8, '#a08a5a');
      text(ctx, `${crop.name} ×${units} (wilted)`, x + 46, y + 13, 13, PALETTE.inkSoft, '600');
      text(ctx, `🪙${units * wiltValue(state, id)}`, x + w - 18, y + 13, 13, '#8a6d1f', '700', 'right');
      y += 24;
    }
  }
  const value = harvestValue(state);
  ctx.fillStyle = value > 0 ? PALETTE.gold : '#b9ac93';
  rr(ctx, x + 18, y + 4, w - 36, 38, 9);
  ctx.fill();
  text(ctx, value > 0 ? `SELL ALL — 🪙${value}` : 'SELL ALL', x + w / 2, y + 29, 15, '#fff', '800', 'center');
  y += 52;

  // End day.
  ctx.fillStyle = PALETTE.button;
  rr(ctx, x + 18, y + 4, w - 36, 46, 10);
  ctx.fill();
  ctx.fillStyle = PALETTE.buttonDark;
  rr(ctx, x + 18, y + 42, w - 36, 8, 4);
  ctx.fill();
  text(ctx, '🌙  END DAY  (N)', x + w / 2, y + 34, 17, '#fff', '800', 'center');
}

function drawBottomBar(ctx, state) {
  ctx.fillStyle = 'rgba(46,42,34,0.85)';
  rr(ctx, 24, 684, 872, 28, 8);
  ctx.fill();
  text(ctx, state.message, 38, 703, 13, '#fff8e7', '600');
  text(ctx, '1–6 seeds · W water · N end day · S sell · M mute', 1256, 703, 12, 'rgba(255,248,231,0.75)', '500', 'right');
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(30,40,25,0.55)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = '#fff8e7';
  rr(ctx, 340, 150, 600, 420, 18);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, '🌱', 640, 240, 64, PALETTE.green, '700', 'center');
  text(ctx, 'VERDANT VALE', 640, 300, 44, PALETTE.ink, '800', 'center');
  text(ctx, 'A gardening game — grow the vale, one season at a time.', 640, 332, 16, PALETTE.inkSoft, '500', 'center');
  const lines = [
    '• Pick a seed from the Seed Box, click a plot to plant it.',
    '• Water thirsty crops with the can — wet soil grows fast.',
    '• Harvest ripe crops, sell them, and buy better seeds.',
    '• Each season rewards different crops. Plan ahead!',
    '• Rain waters every bed for free. Winter slows all growth.',
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 372 + i * 26, 14, PALETTE.ink, '500', 'center'));
  ctx.fillStyle = PALETTE.button;
  rr(ctx, 490, 510, 300, 46, 12);
  ctx.fill();
  text(ctx, '▶  START GARDENING', 640, 540, 18, '#fff', '800', 'center');
}

function drawSummary(ctx, state) {
  ctx.fillStyle = 'rgba(30,40,25,0.55)';
  ctx.fillRect(0, 0, 1280, 720);
  const s = state.summary;
  ctx.fillStyle = '#fff8e7';
  rr(ctx, 380, 140, 520, 440, 18);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, '🌻  THE YEAR IS DONE', 640, 200, 30, PALETTE.ink, '800', 'center');
  text(ctx, 'Four seasons of planting, watering and harvesting.', 640, 228, 14, PALETTE.inkSoft, '500', 'center');
  const rows = [
    ['Coins in hand', `🪙 ${s.coins}`],
    ['Coins earned all year', `🪙 ${s.earned}`],
    ['Seeds planted', `${s.planted}`],
    ['Plots watered', `${s.watered}`],
    ['Crops harvested', `${s.harvested}`],
  ];
  rows.forEach(([label, value], i) => {
    const ry = 272 + i * 40;
    text(ctx, label, 440, ry, 16, PALETTE.ink, '600');
    text(ctx, value, 840, ry, 16, '#8a6d1f', '800', 'right');
  });
  ctx.fillStyle = PALETTE.button;
  rr(ctx, 490, 500, 300, 46, 12);
  ctx.fill();
  text(ctx, '↻  PLAY ANOTHER YEAR', 640, 530, 18, '#fff', '800', 'center');
}

function mixColor(a, b, t) {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const r = Math.round(((pa >> 16) & 255) * (1 - t) + ((pb >> 16) & 255) * t);
  const g = Math.round(((pa >> 8) & 255) * (1 - t) + ((pb >> 8) & 255) * t);
  const bl = Math.round((pa & 255) * (1 - t) + (pb & 255) * t);
  return `rgb(${r},${g},${bl})`;
}
