// Emberfall Vale v4 — boot, input and the frame loop.
// ?shot=cover|route|map|victory renders one composed scene for the entry
// screenshots; without it, the full open world is playable offline.

import { drawScene, SHOT_NAMES } from './scenes.js';
import { createGame, WORLD_W, WORLD_H } from './play.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const seed = Number.parseInt(params.get('seed') ?? '7', 10) || 7;
const shot = params.get('shot');

if (shot && SHOT_NAMES.includes(shot)) {
  drawScene(ctx, shot, seed);
  window.__shotReady = shot;
} else {
  const game = createGame(ctx, seed);
  const input = {
    up: false, down: false, left: false, right: false,
    hurry: false, interact: false, toggleMap: false, restart: false,
  };
  const keyMap = {
    KeyW: 'up', ArrowUp: 'up',
    KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
  };
  window.addEventListener('keydown', (event) => {
    if (keyMap[event.code]) {
      input[keyMap[event.code]] = true;
      event.preventDefault();
    } else if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') input.hurry = true;
    else if (event.code === 'KeyE' && !event.repeat) input.interact = true;
    else if (event.code === 'KeyM' && !event.repeat) input.toggleMap = true;
    else if (event.code === 'KeyR' && !event.repeat) input.restart = true;
  });
  window.addEventListener('keyup', (event) => {
    if (keyMap[event.code]) input[keyMap[event.code]] = false;
    else if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') input.hurry = false;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const sx = ((event.clientX - rect.left) / rect.width) * canvas.width;
    const sy = ((event.clientY - rect.top) / rect.height) * canvas.height;
    const cam = game.camera();
    game.state.waypoint = {
      x: Math.min(WORLD_W - 40, Math.max(40, cam.x + sx)),
      y: Math.min(WORLD_H - 40, Math.max(60, cam.y + sy)),
    };
  });

  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    game.update(dt, input);
    game.draw();
    window.requestAnimationFrame(frame);
  };
  game.draw();
  window.__gameReady = true;
  window.requestAnimationFrame(frame);
}
