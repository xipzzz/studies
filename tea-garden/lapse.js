// The building of the tea centre, at the stop of 2007. It starts by itself in the view of 1966, and the camera walks round the hill while the builders work. One small button stops it or plays it again.
const STEPS = [[0, 'Before: an old tree and a hilltop above the tea.'], [.05, 'The ground is cleared. The old tree stays, and the plan leaves room for it.'], [.19, 'First comes a strong concrete frame: pillars, then deep beams.'], [.33, 'The floor is laid on the beams.'], [.42, 'Only the upper part is steel. It is put together on site, piece by piece.'], [.57, 'The roof goes on, over open steel frames that keep it light.'], [.68, 'The windows and walls were made in a workshop. They are set between the posts.'], [.865, 'Paving, stairs and rails are next.'], [.965, 'After: 145 metres long and 9 metres wide, with tea tables over the valley.']];
const FROM = .1, TILL = .5; // the camera turns between these two moments of the work
const ease = (a, b, x) => Math.max(0, Math.min(1, (x - a) / (b - a)));
export function createLapse(set, wake) { // wake: builders work by day, so Play at night turns to morning
  const box = document.querySelector('#site'), go = box.querySelector('button'), out = box.querySelector('.out'), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let u = 0, turn = still ? 1 : 0, on = false, seen = false, said = '', dark = false;
  const goal = () => still ? 1 : ease(FROM, TILL, u); // with less motion asked for, the camera only moves with the scroll
  const put = () => { let i = 0; while (i < STEPS.length - 1 && u >= STEPS[i + 1][0]) i++; const t = dark && !on && u < .965 ? 'It is night, so nobody is building. Press Play for morning.' : STEPS[i][1], b = on ? 'Pause' : u >= 1 ? 'Play again' : 'Play'; if (t !== said) out.textContent = said = t; if (b !== go.textContent) go.textContent = b; set(u, turn); };
  const to = (v, run = false) => { seen = true; on = run; u = v; if (!run) turn = goal(); put(); };
  go.onclick = () => { if (!on) wake?.(); to(!on && u >= 1 ? 0 : u, !on); }; put();
  return { to, get on() { return on; }, get u() { return u; }, get turn() { return turn; },
    // near: on the way to 2007 or there. here: close enough to begin
    update(dt, near, here, ready, night) {
      if (night !== dark) { dark = night; if (dark) on = false; put(); }
      if (!near && (u || seen)) { u = 0; on = seen = false; turn = goal(); put(); }
      if (here && ready && !seen && !dark) to(0, true);
      if (!on || !here) return;
      const g = goal(); turn += Math.max(-dt / 2.5, Math.min(dt, g - turn)); // played again: the camera first walks back to the view of 1966
      if (turn - g < .02) u = Math.min(1, u + dt / (u > .95 ? 50 : 30));
      if (u >= 1) on = false; put();
    } };
}
