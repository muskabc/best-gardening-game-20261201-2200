// Boot and main loop for Furrowlight Garden: movement, tool routing
// for clicks and keys, day flow, and the shot/selftest modes.
import { BED_X, BED_Y, TOOLS } from './config.js';
import { CROPS } from './crops.js';
import { createInput, endFrame, wasPressed } from './input.js';
import { bedRect, draw, plotAt, uiButtons } from './render.js';
import { makeRng } from './rng.js';
import { runSelftest, stageShot } from './shots.js';
import { playSound } from './audio.js';
import {
  buySeed, createWorld, deliverOrder, endDay, refillCan, sellHarvest,
  startYear, updateParticles, useToolOnPlot,
} from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);

function fitCanvas() {
  const scale = Math.min(window.innerWidth / canvas.width, window.innerHeight / canvas.height);
  canvas.style.width = `${Math.floor(canvas.width * scale)}px`;
  canvas.style.height = `${Math.floor(canvas.height * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

if (params.has('selftest')) {
  const out = runSelftest();
  document.body.style.background = '#000';
  document.body.innerHTML = `<pre id="selftest" style="color:#0f0;font:16px monospace;padding:20px">${out}</pre>`;
  window.__selftest = out;
} else if (params.has('shot')) {
  const w = stageShot(params.get('shot'), Number(params.get('seed') || 7));
  draw(ctx, w, 1.2);
  window.__shotReady = true;
} else {
  let world = createWorld(makeRng((Math.random() * 1e9) | 0));
  try {
    world.best = Number(localStorage.getItem('furrowlight-best') || 0);
  } catch { world.best = 0; }
  const input = createInput(canvas);
  let last = performance.now();
  let time = 0;

  function cycleSeed() {
    const idx = CROPS.findIndex((c) => c.id === world.seedChoice);
    world.seedChoice = CROPS[(idx + 1) % CROPS.length].id;
    world.tool = 'plant';
  }

  function handleButton(id) {
    if (id === 'start' || id === 'restart') {
      world = startYear(world);
      return;
    }
    if (id === 'nextday') {
      world.mode = 'play';
      return;
    }
    if (world.mode !== 'play') return;
    if (id.startsWith('tool:')) world.tool = id.slice(5);
    else if (id === 'endday') playSound(endDay(world));
    else if (id === 'well') playSound(refillCan(world));
    else if (id === 'deliver') playSound(deliverOrder(world));
    else if (id.startsWith('seed:')) {
      const cropId = id.slice(5);
      if (world.seedChoice === cropId && world.tool === 'plant') playSound(buySeed(world, cropId));
      else {
        world.seedChoice = cropId;
        world.tool = 'plant';
      }
    } else if (id.startsWith('sell:')) playSound(sellHarvest(world, id.slice(5)));
  }

  function frame(now) {
    const dt = Math.min(0.033, (now - last) / 1000);
    last = now;
    time += dt;
    if (world.mode === 'title' && (wasPressed(input, 'enter') || wasPressed(input, ' '))) {
      world = startYear(world);
    } else if (world.mode === 'dayend' && (wasPressed(input, 'enter') || wasPressed(input, ' '))) {
      world.mode = 'play';
    } else if (world.mode === 'yearend' && (wasPressed(input, 'enter') || wasPressed(input, ' '))) {
      world = startYear(world);
    }
    if (world.mode === 'play') {
      const g = world.gardener;
      const speed = 230;
      let moved = false;
      if (input.held.has('a') || input.held.has('arrowleft')) { g.x -= speed * dt; g.facing = -1; moved = true; }
      if (input.held.has('d') || input.held.has('arrowright')) { g.x += speed * dt; g.facing = 1; moved = true; }
      if (input.held.has('w') || input.held.has('arrowup')) { g.y -= speed * dt; moved = true; }
      if (input.held.has('s') || input.held.has('arrowdown')) { g.y += speed * dt; moved = true; }
      if (moved) g.stepT += dt;
      g.x = Math.max(BED_X - 6, Math.min(880, g.x));
      g.y = Math.max(BED_Y - 4, Math.min(556, g.y));
      TOOLS.forEach((tool, i) => {
        if (wasPressed(input, String(i + 1))) world.tool = tool;
      });
      if (wasPressed(input, 'q') || wasPressed(input, 'tab')) cycleSeed();
      if (wasPressed(input, 'n')) playSound(endDay(world));
      if (wasPressed(input, 'e')) {
        const r = bedRect(world.selectedPlot);
        playSound(useToolOnPlot(world, world.selectedPlot, { x: r.x + r.w / 2, y: r.y + r.h / 2 }));
      }
      const hover = plotAt(input.mouse.x, input.mouse.y);
      if (hover >= 0) world.selectedPlot = hover;
    }
    if (input.mouse.clicked) {
      const { x, y } = input.mouse;
      const hit = uiButtons(world).find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
      if (hit) handleButton(hit.id);
      else if (world.mode === 'play') {
        const idx = plotAt(x, y);
        if (idx >= 0) {
          const r = bedRect(idx);
          world.gardener.facing = x >= world.gardener.x ? 1 : -1;
          playSound(useToolOnPlot(world, idx, { x: r.x + r.w / 2, y: r.y + r.h / 2 }));
        }
      }
    }
    updateParticles(world, dt);
    if (world.mode === 'yearend') {
      try { localStorage.setItem('furrowlight-best', String(world.best)); } catch { /* private mode */ }
    }
    draw(ctx, world, time);
    endFrame(input);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
