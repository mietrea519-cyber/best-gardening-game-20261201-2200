// Verdant Vale — boot and the game loop: build a fresh garden, apply a
// screenshot state when asked, then draw every animation frame. The canvas
// scales to its window while the game itself always plays at 1280×720.

import { newGarden } from './state.js';
import { createInput } from './input.js';
import { plotRect, render } from './render.js';
import { applyShot, readQuery } from './shots.js';
import { setMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const { shot, seed } = readQuery();
const state = newGarden(seed);
state.muted = false;
setMuted(false);

// A screenshot state pre-grows the garden; the demo mouse hovers the plot
// the shot is about (the thirsty tomato in the play shot).
let demoHover = applyShot(state, shot);

const ui = createInput(canvas, state);

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = 1280 * dpr;
  canvas.height = 720 * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

let lastMessage = '';
function frame(nowMs) {
  // The demo mouse sits still over its plot so the shot reads clearly.
  if (demoHover) {
    const r = plotRect(demoHover.bed, demoHover.plot);
    ui.mouse = { x: r.x + r.w / 2, y: r.y + r.h / 2 };
    ui.hover = demoHover;
  }
  state.messageAge += 1;
  render(ctx, state, ui, nowMs);
  const line = state.over
    ? 'The year is done.'
    : `${state.message} Day ${state.day} of ${['Spring', 'Summer', 'Autumn', 'Winter'][state.season]}. ${state.coins} coins.`;
  if (line !== lastMessage) {
    status.textContent = line;
    lastMessage = line;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
