import { clamp } from './util.js';

// Touch controls: a thumb stick on the left, drag anywhere else to look, and buttons for the rest.
// `actions` holds what the buttons do: fly, menu.
const REACH = 52; // how far the thumb travels from the middle of the stick to full walking speed

export function touchControls(player, dom, $, actions) {
  const stick = $('stick'), knob = stick.firstElementChild, pad = player.pad;
  let move = null, look = null;
  const rest = () => { move = null; pad.f = pad.s = 0; pad.run = false; stick.classList.remove('held', 'run'); stick.style.left = stick.style.top = ''; knob.style.transform = ''; };
  const show = () => document.body.classList.add('touch');

  // Stops the mouse events a browser makes up after a touch, and with them pointer capture.
  dom.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
  dom.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'touch' || !player.enabled) return;
    show(); actions.closeMenu();
    const left = e.clientX < innerWidth * 0.42 && e.clientY > innerHeight * 0.35;
    if (left && !move) {
      move = { id: e.pointerId, x: e.clientX, y: e.clientY };
      stick.classList.add('held'); stick.style.left = `${e.clientX}px`; stick.style.top = `${e.clientY}px`;
    } else if (!look) look = { id: e.pointerId, x: e.clientX, y: e.clientY };
  });
  addEventListener('pointermove', (e) => {
    if (move && e.pointerId === move.id) {
      const dx = e.clientX - move.x, dy = e.clientY - move.y, d = Math.hypot(dx, dy), k = Math.min(1, REACH / (d || 1));
      const far = clamp((d - 6) / (REACH - 6), 0, 1), run = d > REACH * 1.5; // push well past the rim to run
      pad.s = d ? (dx / d) * far : 0; pad.f = d ? (-dy / d) * far : 0; pad.run = run;
      stick.classList.toggle('run', run); knob.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
    } else if (look && e.pointerId === look.id) {
      const k = 2.6 / Math.min(innerWidth, innerHeight, 700); // a swipe across the short side turns you about 150 degrees
      player.yaw += (e.clientX - look.x) * k; player.pitch = clamp(player.pitch + (e.clientY - look.y) * k, -1.45, 1.45);
      look.x = e.clientX; look.y = e.clientY;
    }
  });
  const end = (e) => { if (move && e.pointerId === move.id) rest(); if (look && e.pointerId === look.id) look = null; };
  addEventListener('pointerup', end); addEventListener('pointercancel', end);
  addEventListener('blur', () => { rest(); look = null; pad.v = 0; });

  for (const [id, v] of [['up', 1], ['down', -1]]) {
    const b = $(id), stop = () => { pad.v = 0; };
    b.addEventListener('pointerdown', (e) => { pad.v = v; try { b.setPointerCapture(e.pointerId); } catch (_) { /* fine without */ } });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, stop);
  }
  $('fly').addEventListener('click', actions.fly);
  $('menu').addEventListener('click', actions.menu);
}
