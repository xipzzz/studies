/* Land the booster: one button, three rounds. One unit in the scene is shown as five metres. */
(() => {
  const $ = (s) => document.querySelector(s), root = document.documentElement, G = 2, PUSH = 5.6, TOP = 34, SAFE = 1, M = 5;
  const ROUNDS = [{ v: 3, fuel: 4.6, next: 'Next time you start with more speed and less fuel.' }, { v: 5, fuel: 4, next: 'The last round is fast, with almost no fuel to spare.' }, { v: 7, fuel: 3.6 }];
  const P = { y: TOP, v: 0, h: 0, fire: 0, tip: 0, boom: 0, fuel: 1 }; let mode = 'title', round = 0, held = false, wait = 0, fell = false, won = 0;
  const S = studio({ canvas: $('#stage'), first: 'landing', scenes: ['landing'], clean: true, onReady: () => { S.stage.get('landing').pilot = P; root.classList.add('ready'); fit(); demo(); }, onFail: () => { root.classList.add('nogl'); $('#say').textContent = 'This needs 3D'; $('#more').textContent = 'Your browser could not start 3D graphics, so the game cannot run here.'; $('#start').hidden = true; }, onFit: fit, before: tick, onFrame: hud }); S.auto = false;
  function fit() { if (S.stage) S.stage.shift = { landing: { x: mode === 'fly' ? 0.02 : 0.24, y: 0.04 } }; }
  const heightAt = (y) => S.clamp(0.86 * (1 - Math.pow(Math.max(0, y) / 36, 1 / 2.15))), tall = () => innerWidth / innerHeight < 0.82;
  const reset = (v) => Object.assign(P, { y: TOP, v: -v, h: heightAt(TOP), tip: 0, boom: 0, fuel: 1 });
  const demo = () => { mode = 'title'; root.className = root.className.replace(/\b(title|fly|over)\b/g, '').trim() + ' title'; reset(4); };
  const set = (m) => { mode = m; ['title', 'fly', 'over'].forEach((k) => root.classList.toggle(k, k === m)); fit(); };
  // the last moment to start the engine and still stop at the pad
  const lastCall = (v, y) => { const a = PUSH - G; return (v * v) / (2 * a) >= y - 0.25; };
  function tick(dt) {
    if (S.still) return; const n = 3; for (let i = 0; i < n; i++) step(dt / n);
  }
  function step(dt) {
    const down = P.y > 0; let on = false;
    if (down) {
      if (mode === 'fly') on = held && P.fuel > 0; else on = P.on ? P.v < -0.55 || !lastCall(P.v * 0.0, 1) : (P.on = lastCall(P.v, P.y));
      if (mode === 'title' && P.on) on = P.v < -Math.sqrt(Math.max(0.12, 2 * (PUSH - G) * 0.94 * P.y));
      if (mode === 'fly' && on) P.fuel = Math.max(0, P.fuel - dt / ROUNDS[round].fuel);
      P.v += (on ? PUSH - G : -G) * dt; P.y += P.v * dt; if (P.y > TOP + 2) { P.y = TOP + 2; P.v = Math.min(0, P.v); } P.h = heightAt(P.y); if (P.y <= 0) touch();
    } else { wait += dt; if (fell) { P.tip = Math.min(1.5, P.tip + dt * (0.12 + P.tip * 2.6)); P.h = Math.min(0.93, P.h + dt * 0.05); } else P.h = Math.min(1, P.h + dt * 0.075); if (mode === 'title' && wait > 5) { reset(4); P.on = false; wait = 0; } }
    const f = on ? 1 : 0; P.fire += (f - P.fire) * (1 - Math.exp(-dt * (f ? 16 : 11))); if (P.fire < 0.01) P.fire = 0;
  }
  function touch() {
    const hit = -P.v; P.y = 0; P.v = 0; wait = 0; P.on = false; held = false; $('#fire').classList.remove('on'); fell = mode === 'fly' && hit > SAFE; P.h = 0.86; if (mode === 'title') return;
    const sp = (hit * M).toFixed(1), left = Math.round(P.fuel * 100); set('over'); if (fell) { P.boom = 90; P.tip = 0.02; S.stage.ripple(0.55, 0.72); }
    if (fell) say(hit > 4 ? 'Too fast' : 'So close', `You hit the pad at ${sp} metres a second. It has to be under 5. ${P.fuel > 0 ? 'Start the engine a little earlier.' : 'The fuel ran out, so wait a little longer before you fire.'}`, 'Try again');
    else { won = Math.max(won, round + 1); marks(); if (round < 2) say(hit < 0.4 ? 'Perfect' : 'Landed', `Touchdown at ${sp} metres a second with ${left}% fuel left. ${ROUNDS[round].next}`, `Start round ${round + 2}`); else say('Three for three', `Touchdown at ${sp} metres a second with ${left}% fuel left. That was the hardest one.`, 'Play again'); }
  }
  const say = (a, b, c) => { $('#say').textContent = a; $('#more').textContent = b; $('#start').textContent = c; $('#live').textContent = a + '. ' + b; setTimeout(() => $('#start').focus({ preventScroll: true }), 500); };
  const marks = () => document.querySelectorAll('#rounds li').forEach((l, i) => { l.className = i < won ? 'ok' : i === round && mode !== 'title' ? 'now' : ''; });
  const begin = () => { if (!S.stage) return; if (S.still) S.setStill(false); if (mode === 'over' && !fell) { if (round === 2) { round = 0; won = 0; } else round++; } reset(ROUNDS[round].v); fell = false; held = false; wait = 0; P.on = false; set('fly'); marks(); scrollTo(0, 0); $('#live').textContent = `Round ${round + 1}. Hold the button to fire.`; $('#fire').focus({ preventScroll: true });
    // where the engine has to start at the latest
    const v = ROUNDS[round].v, a = (PUSH - G) * [0.84, 0.9, 0.95][round], y = (v * v + 2 * G * TOP) / (2 * a + 2 * G); $('#gauge .zone').style.height = (y / TOP) * 100 + '%'; $('#gauge .hint').style.bottom = (y / TOP) * 100 + '%'; $('#gauge .hint').hidden = round > 1; };
  const press = (d) => { if (mode !== 'fly') { held = false; return; } held = d; $('#fire').classList.toggle('on', d); };
  $('#start').addEventListener('click', begin);
  $('#main').addEventListener('pointerdown', (e) => { if (mode === 'fly' && !e.button) { e.preventDefault(); press(true); } }); ['pointerup', 'pointercancel', 'blur'].forEach((n) => addEventListener(n, () => press(false)));
  addEventListener('keydown', (e) => { if (mode === 'fly' && (e.code === 'Space' || e.code === 'Enter' || e.code === 'ArrowUp')) { e.preventDefault(); if (!e.repeat) press(true); } }); addEventListener('keyup', (e) => { if (e.code === 'Space' || e.code === 'Enter' || e.code === 'ArrowUp') { if (held) e.preventDefault(); press(false); } });
  $('#fire').addEventListener('contextmenu', (e) => e.preventDefault()); $('#fire').addEventListener('click', (e) => e.preventDefault());
  const hy = $('#hy'), hv = $('#hv'), hf = $('#hf'), dot = $('#gauge i'); function hud() { if (mode !== 'fly') return; hy.textContent = Math.max(0, Math.round(P.y * M)); hv.textContent = Math.round(Math.abs(P.v) * M); $('#vbox').classList.toggle('hot', -P.v > SAFE && lastCall(P.v, P.y)); hf.style.transform = `scaleX(${P.fuel.toFixed(3)})`; $('#read').classList.toggle('low', P.fuel < 0.25); dot.style.bottom = Math.min(100, (P.y / TOP) * 100) + '%'; }
  marks(); S.boot();
})();
