// Small things to try, inside the story text of a stop. They are real buttons, so touch, mouse and keyboard all work, and scrolling stays free.
// For somebody who touches nothing, the leaf and the cup show the change by themselves once, up to the time that the factory and the tasters use.
const BREW = [['1 min', 'Pale and mild. Much taste is still in the leaf.'], ['3 min', 'Amber and lively. Most of the caffeine is out.'], ['6 min', 'Deep and full. Tasters brew for 6 minutes.'], ['10 min', 'Dark, bitter and drying. Little more caffeine comes out.']];
const AIR = [['Now', 'Still green. Black tea dried now tastes harsh.'], ['1 hour', 'Turning. The green taste is fading.'], ['2 hours', 'Copper, bright and brisk. BOH stops about here.'], ['6 hours', 'Too long. Brown leaf, and a flat, dull tea.']];
const PICK = [['Let it grow', 'A young shoot: a closed bud, with leaves below.', 2], ['2 leaves', 'Two leaves and the bud. Young and soft, for better tea.', 1], ['5 leaves', 'Five leaves and the bud. More weight, but poorer tea.', 0]];
export function createTry({ set, play }) {
  const shows = [];
  const make = (id, name, list, first, ask, last) => { const box = document.querySelector(id); if (!box) return; const row = box.querySelector('.row'), out = box.querySelector('.out'); row.setAttribute('role', 'group'); row.setAttribute('aria-label', ask); const spot = box.parentElement; let touched = false;
    const all = list.map(([t], i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.onclick = () => { touched = true; out.setAttribute('aria-live', 'polite'); pick(i, true); }; row.append(b); return b; }); const pick = (i, by) => { all.forEach((b, j) => b.setAttribute('aria-pressed', j === i)); out.textContent = list[i][1]; set(name, list[i][2] ?? i); if (by) play(name); }; pick(first); if (last) { let t = 0, i = first; shows.push(dt => { if (touched || i >= last || !spot.classList.contains('on')) return; t += dt; if (t > (i === first ? 1.8 : 2.2)) { t = 0; pick(++i); } }); } };
  make('#pick', 'pick', PICK, 0, 'How much of the shoot to pick');
  make('#wait2', 'copper', AIR, 0, 'How long the leaf meets the air', 2);
  make('#brew', 'cup', BREW, 0, 'How long to brew', 2);
  return dt => shows.forEach(f => f(dt));
}
