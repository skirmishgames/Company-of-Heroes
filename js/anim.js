/* Animated turn guide: one SVG scene per step of a round. All shapes are drawn here. */
(() => {
'use strict';

const BLUE = '#2f5d8a', GREY = '#5b5750', GREEN = '#3f7d3a', RED = '#a5281b', GOLD = '#c9a54a', PURPLE = '#6b4a8a', YELLOW = '#d6a91c';
const STEP_MS = 8000;

/* hex board: column, row to pixel */
const at = (c, r) => [40 + c * 46, 46 + r * 52 + (c % 2 ? 26 : 0)];
const hexPath = (x, y, s = 30) => Array.from({ length: 6 }, (_, i) => {
  const a = Math.PI / 3 * i;
  return `${(x + s * Math.cos(a)).toFixed(1)},${(y + s * Math.sin(a)).toFixed(1)}`;
}).join(' ');
const board = () => {
  let out = '';
  for (let c = 0; c < 7; c++) for (let r = 0; r < 3; r++) out += `<polygon class="hex" points="${hexPath(...at(c, r))}"/>`;
  return out;
};

/* a: animation spec read after the scene is inserted */
const A = (type, delay, extra = {}) => `data-a='${JSON.stringify({ type, delay, ...extra })}'`;
const g = (x, y, inner, attrs = '') => `<g transform="translate(${x} ${y})"><g ${attrs}>${inner}</g></g>`;
const text = (x, y, s, cls = 'lbl', attrs = '') => `<text x="${x}" y="${y}" class="${cls}" text-anchor="middle" ${attrs}>${s}</text>`;

const icon = {
  inf: '<circle cy="-4" r="4" fill="#fff"/><path d="M-7 9c0-10 14-10 14 0z" fill="#fff"/>',
  mg: '<path d="M-9 0h15v-3h4v6H-2l-4 7h-3l3-7h-3z" fill="#fff"/>',
  tank: '<rect x="-10" y="1" width="20" height="7" rx="3.5" fill="#fff"/><rect x="-6" y="-5" width="10" height="7" fill="#fff"/><rect x="3" y="-3" width="9" height="2.5" fill="#fff"/>',
};
const unit = (c, r, kind, team, attrs = '') => {
  const [x, y] = at(c, r);
  return g(x, y, `<circle r="17" fill="${team}" stroke="#f3ecd6" stroke-width="2"/>${icon[kind]}`, attrs);
};
const pips = (x, y, n, lose = 0, delay = 0) => Array.from({ length: n }, (_, i) =>
  `<circle cx="${x - (n - 1) * 5 + i * 10}" cy="${y + 24}" r="3.6" fill="${GREEN}" stroke="#fff" ${i >= n - lose ? A('out', delay + (n - 1 - i) * 300) : ''}/>`).join('');
const flag = (x, y, colour, attrs = '') => g(x, y, `<path d="M-6 12V-14" stroke="#222" stroke-width="2.5"/><path d="M-5-14h17l-5 6 5 6H-5z" fill="${colour}" stroke="#f3ecd6"/>`, attrs);
const die = (x, y, fill, mark, attrs = '') => g(x, y, `<rect x="-10" y="-10" width="20" height="20" rx="4" fill="${fill}" stroke="#222"/>${mark}`, attrs);
const dmgDie = (x, y, attrs) => die(x, y, RED, '<circle r="3.5" fill="#fff"/>', attrs);
const defDie = (x, y, result, attrs) => die(x, y, '#fff', `<circle r="5" fill="${result}"/>`, attrs);
const cube = (x, y, fill, attrs = '') => g(x, y, `<rect x="-6" y="-6" width="12" height="12" rx="2" fill="${fill}" stroke="#222"/>`, attrs);
const tag = (x, y, s, fill, attrs = '') => g(x, y, `<rect x="${-s.length * 4 - 8}" y="-11" width="${s.length * 8 + 16}" height="22" rx="4" fill="${fill}"/><text class="tag" text-anchor="middle" y="4">${s}</text>`, attrs);
/* a die thrown from one hex to another */
const shot = (from, to, delay, offset = 0) => {
  const [x1, y1] = at(...from), [x2, y2] = at(...to);
  return dmgDie(x2 + offset, y2 - 24, A('fly', delay, { dx: x1 - x2 - offset, dy: y1 - y2 + 24 }));
};
const move = (c, r, kind, team, path, delay, attrs = {}) => {
  const [x, y] = at(c, r);
  const pts = path.map(p => { const [px, py] = at(...p); return [px - x, py - y]; });
  return unit(c, r, kind, team, A('path', delay, { pts, ...attrs }));
};

const RES = [['Manpower', '#857000'], ['Fuel', '#2f7d32'], ['Munitions', '#b8321f']];
const hq = (withIncome, counts) => RES.map(([name, colour], i) => {
  const y = 62 + i * 48;
  return `<rect x="24" y="${y - 18}" width="312" height="36" rx="4" class="slot"/><rect x="24" y="${y - 18}" width="8" height="36" fill="${colour}"/>${text(78, y + 4, name)}${withIncome(colour, y, counts[i])}`;
}).join('');

const SCENES = [
  {
    phase: 'Maneuver', title: 'Set the turn order', rule: '4.0',
    text: full => `The team going first swaps every round. The very first round is decided by rolling damage dice.${full ? ' The first player draws an Operations card and secretly picks how many turns the phase lasts.' : ''}`,
    draw: full => `${tag(100, 70, 'ALLIES', BLUE)}${tag(260, 70, 'AXIS', GREY)}
      ${g(100, 122, `<circle r="22" fill="${GOLD}"/><text class="tag dark" text-anchor="middle" y="5">1ST</text>`, A('path', 2200, { pts: [[160, 0]], dur: 1200 }))}
      ${[0, 1, 2].map(i => dmgDie(70 + i * 30, 172, A('spin', 300 + i * 150))).join('')}
      ${[0, 1, 2].map(i => dmgDie(230 + i * 30, 172, A('spin', 500 + i * 150))).join('')}
      ${full ? g(180, 112, '<rect x="-30" y="-42" width="60" height="84" rx="5" fill="#efe6cc" stroke="#222" stroke-width="2"/><text class="tag dark" text-anchor="middle" y="-10">OPS</text><text class="tag dark" text-anchor="middle" y="14">2 or 4</text>', A('pop', 3600)) : ''}
      ${text(180, 210, 'Next round, the other team starts', 'lbl', A('in', 3600))}`,
  },
  {
    phase: 'Maneuver', title: 'Spend command points', rule: '4.1',
    text: full => `Teams take turns. Each player spends up to 3 CP per turn, 1 CP per hex, and a unit can use 3 CP per round. Leave the cubes in the hexes it entered.${full ? ' Set-up machine guns now fire on enemy infantry moving into their arc (Overwatch).' : ' The phase lasts four turns.'}`,
    draw: () => `${board()}
      ${[[1, 1], [2, 0], [3, 0]].map((p, i) => cube(at(...p)[0] + 14, at(...p)[1] + 14, BLUE, A('pop', 900 + i * 700))).join('')}
      ${[[5, 1], [4, 1]].map((p, i) => cube(at(...p)[0] + 14, at(...p)[1] + 14, GREY, A('pop', 4300 + i * 700))).join('')}
      ${move(0, 1, 'inf', BLUE, [[1, 1], [2, 0], [3, 0]], 500, { dur: 2100 })}
      ${move(6, 1, 'tank', GREY, [[5, 1], [4, 1]], 3900, { dur: 1400 })}
      ${tag(70, 205, 'Allies: 3 CP', BLUE, A('flash', 200, { dur: 3000 }))}${tag(290, 205, 'Axis: 2 CP', GREY, A('flash', 3700, { dur: 3000 }))}`,
  },
  {
    phase: 'Maneuver', title: 'Retreat infantry', rule: '4.2', full: true,
    text: () => 'Infantry can retreat on your turn, with a last chance at the end of the phase in turn order. Add a retreat die and move up to 6 hexes toward a retreat point. It costs no CP.',
    draw: () => `${board()}
      ${[[0, 0], [0, 1], [0, 2]].map(p => `<polygon points="${hexPath(...at(...p))}" fill="${BLUE}" opacity=".35"/>`).join('')}
      ${unit(5, 0, 'tank', GREY)}
      ${move(4, 1, 'inf', BLUE, [[3, 1], [2, 2], [1, 1], [0, 1]], 1400, { dur: 2800 })}
      ${g(at(4, 1)[0], at(4, 1)[1] - 28, `<g ${A('path', 1400, { pts: [[-46, -26], [-92, 26], [-138, -26], [-184, 0]], dur: 2800 })}><g ${A('pop', 500)}><rect x="-10" y="-10" width="20" height="20" rx="4" fill="#fff" stroke="#222"/><text class="tag dark" text-anchor="middle" y="5">R</text></g></g>`)}
      ${text(64, 210, 'Spawn area', 'lbl')}`,
  },
  {
    phase: 'Damage', title: 'Machine guns fire and pin', rule: '4.1.3',
    text: () => 'Set-up machine guns assign damage first, all at once. Infantry they target are pinned: they cannot attack, neutralize or capture for the rest of the round.',
    draw: () => `${board()}${unit(1, 1, 'mg', BLUE)}${unit(4, 1, 'inf', GREY)}
      ${shot([1, 1], [4, 1], 800)}
      ${tag(at(4, 1)[0], at(4, 1)[1] + 34, 'PINNED', '#222', A('pop', 2200))}`,
  },
  {
    phase: 'Damage', title: 'Neutralize, assign damage, gain XP', rule: '5.0.1',
    text: () => 'Your units on enemy points remove the enemy flag. Then every other unit puts its damage dice beside one target it can see and reach. Each player gains 1 XP, plus 1 per enemy unit targeted.',
    draw: () => `${board()}${flag(at(2, 0)[0], at(2, 0)[1] - 6, GREY, A('lift', 500))}${unit(2, 0, 'inf', BLUE)}
      ${unit(2, 2, 'tank', BLUE)}${unit(5, 0, 'inf', GREY)}${unit(5, 1, 'mg', GREY)}
      ${shot([2, 0], [5, 0], 2000, -11)}${shot([2, 2], [5, 1], 2500)}${shot([5, 0], [2, 0], 3000, 11)}
      ${[0, 1, 2].map(i => cube(24 + i * 16, 206, '#fff', A('pop', 3800 + i * 300))).join('')}${text(112, 211, 'Allied XP: 1 + 2')}`,
  },
  {
    phase: 'Damage', title: 'Roll defence', rule: '5.4',
    text: () => 'The defender rolls all defence dice together. Green or black blocks one damage, red fails. Flame damage cannot be blocked.',
    draw: () => `${tag(180, 36, '3 damage coming in', RED)}
      ${[0, 1, 2].map(i => dmgDie(120 + i * 60, 76, A('in', 200 + i * 150))).join('')}
      ${[GREEN, '#111', '#c4321f'].map((c, i) => defDie(120 + i * 60, 134, c, A('spin', 1200 + i * 250))).join('')}
      ${text(120, 172, 'Blocked', 'lbl', A('in', 2800))}${text(180, 172, 'Blocked', 'lbl', A('in', 3100))}${text(240, 172, 'Fail', 'lbl', A('in', 3400))}`,
  },
  {
    phase: 'Damage', title: 'Apply damage', rule: '5.0.3',
    text: () => 'Subtract the successful defence dice from the damage. Remove figures or turn the pip die. All damage is simultaneous, so a destroyed unit still deals its own.',
    draw: () => `${board()}${unit(2, 1, 'inf', BLUE)}${unit(4, 1, 'inf', GREY)}
      ${pips(...at(2, 1), 3, 1, 1500)}${pips(...at(4, 1), 3, 3, 1500)}
      ${tag(at(2, 1)[0], at(2, 1)[1] - 32, '-1', RED, A('rise', 1400))}${tag(at(4, 1)[0], at(4, 1)[1] - 32, '-3', RED, A('rise', 1400))}`,
  },
  {
    phase: 'Damage', title: 'Remove the destroyed', rule: '7.5',
    text: () => 'Take destroyed units off the board. The attacking team scores 1 VP per unit, except for Heroic Sacrifice units. The owner gains 1 XP for each unit lost.',
    draw: () => `${board()}${unit(2, 1, 'inf', BLUE)}${unit(4, 1, 'inf', GREY, A('die', 900))}
      ${tag(at(2, 1)[0], at(2, 1)[1] - 40, '+1 VP', BLUE, A('rise', 2000))}
      ${tag(at(4, 1)[0], at(4, 1)[1] - 40, '+1 XP', GREY, A('rise', 2500))}`,
  },
  {
    phase: 'Damage', title: 'Resolve assaults', rule: '6.0', full: true,
    text: () => 'If the defender is destroyed and the attacker survives, the attacker takes the hex. If both survive, the attacker must retreat.',
    draw: () => `${board()}
      ${move(1, 1, 'inf', BLUE, [[1.55, 1], [2, 1]], 800, { dur: 2600 })}
      ${unit(2, 1, 'inf', GREY, A('die', 1900))}
      ${move(4, 1, 'inf', BLUE, [[4.5, 1], [3.8, 1], [3, 1]], 3800, { dur: 2400 })}
      ${unit(5, 1, 'inf', GREY)}
      ${tag(86, 206, 'Takes the hex', BLUE, A('in', 3200))}${tag(264, 206, 'Both live: retreat', GREY, A('in', 5600))}`,
  },
  {
    phase: 'Supply', title: 'Capture and adjust incomes', rule: '7.1',
    text: () => 'Infantry (not pinned, retreating or in a transport), emplacements and capture vehicles flag the points they stand on. Each point gained raises every teammate\'s income by 1. Each point lost lowers it.',
    draw: () => `${board()}<circle cx="${at(3, 1)[0]}" cy="${at(3, 1)[1]}" r="23" fill="#857000" opacity=".55"/>
      ${move(1, 2, 'inf', BLUE, [[2, 1], [3, 1]], 300, { dur: 1600 })}
      ${flag(at(3, 1)[0] + 16, at(3, 1)[1] - 14, BLUE, A('plant', 2200))}
      ${tag(at(3, 1)[0], 206, 'Manpower income 1 > 2', '#857000', A('pop', 3200))}`,
  },
  {
    phase: 'Supply', title: 'Collect resources', rule: '7.2',
    text: () => 'Each player adds their income to their stockpile. Move the stockpile cubes, not the income cubes: income is never spent.',
    draw: () => `${text(150, 26, 'Income')}${text(270, 26, 'Stockpile')}
      ${hq((colour, y, n) => Array.from({ length: n }, (_, i) => cube(130 + i * 18, y, colour) + cube(248 + i * 18, y, colour, A('fly', 700 + i * 250 + y * 5, { dx: -118, dy: 0 }))).join(''), [3, 2, 1])}`,
  },
  {
    phase: 'Supply', title: 'Check for victory', rule: '7.3',
    say: 'If a team has reached the victory point end game trigger, the game ends here. The team controlling the most victory points on the map gets 3 bonus victory points, none on a tie, then the highest total wins.',
    text: (full, trigger) => `If a team has ${trigger} VP or more, the game ends here. The team controlling the most victory points on the map gets 3 bonus VP (none on a tie), then the highest total wins.`,
    draw: (full, trigger) => `${text(180, 52, 'Victory points', 'big')}
      <rect x="30" y="80" width="300" height="24" rx="12" class="slot"/><rect x="30" y="80" width="264" height="24" rx="12" fill="${BLUE}" ${A('grow', 400)}/>
      <rect x="30" y="126" width="300" height="24" rx="12" class="slot"/><rect x="30" y="126" width="186" height="24" rx="12" fill="${GREY}" ${A('grow', 400)}/>
      <path d="M294 68v96" stroke="${GOLD}" stroke-width="4" stroke-dasharray="7 5"/>${text(294, 184, `${trigger} VP`)}
      ${tag(180, 206, 'Trigger reached: final scoring', GREEN, A('pop', 2800))}`,
  },
  {
    phase: 'Supply', title: 'Spend and spawn', rule: '7.4',
    text: () => 'In turn order, teams alternate single purchases: units, upgrades, tier buildings and commander tiers. New units go in your spawn area. Once you pass, you are done for the round.',
    draw: () => `${board()}${[[0, 0], [0, 1], [0, 2]].map(p => `<polygon points="${hexPath(...at(...p))}" fill="${BLUE}" opacity=".35"/>`).join('')}
      ${unit(0, 1, 'tank', BLUE, A('drop', 1000))}
      ${[0, 1, 2, 3].map(i => cube(230 + i * 18, 200, '#857000', A('out', 700 + i * 150))).join('')}
      ${unit(2, 1, 'inf', BLUE)}${die(at(2, 1)[0] + 18, at(2, 1)[1] - 18, '#b8321f', '<text class="tag" text-anchor="middle" y="5">+</text>', A('pop', 3200))}
      ${g(250, 62, `<rect x="-52" y="-30" width="104" height="60" rx="5" fill="#efe6cc" stroke="#222" stroke-width="2"/><text class="tag dark" text-anchor="middle" y="5">TIER 2</text>`, A('flip', 4600))}
      ${text(56, 212, 'Spawn area')}`,
  },
  {
    phase: 'Supply', title: 'Recover, reinforce, repair', rule: '7.6',
    text: () => 'Remove finished retreat dice and all pin dice. Then infantry next to a reinforcing unit or in your spawn area heal, and wrench units repair adjacent vehicles and emplacements.',
    draw: () => `${board()}${unit(1, 1, 'inf', BLUE)}${unit(4, 1, 'tank', BLUE)}${unit(3, 1, 'inf', BLUE)}
      ${tag(at(1, 1)[0], at(1, 1)[1] + 34, 'PINNED', '#222', A('out', 900))}
      ${pips(...at(3, 1), 2)}<circle cx="${at(3, 1)[0] + 10}" cy="${at(3, 1)[1] + 24}" r="3.6" fill="${GREEN}" stroke="#fff" ${A('pop', 2600)}/>
      ${tag(at(3, 1)[0], at(3, 1)[1] - 32, '+1', GREEN, A('rise', 2500))}
      ${tag(at(4, 1)[0] + 20, at(4, 1)[1] + 30, 'Repair +1', PURPLE, A('rise', 3800))}`,
  },
];

function animate(el) {
  const s = JSON.parse(el.dataset.a);
  const t = (x, y) => `translate(${x}px,${y}px)`;
  const scale = k => `scale(${k})`;
  el.style.transformBox = 'fill-box';
  el.style.transformOrigin = 'center';
  const frames = {
    in: [{ opacity: 0 }, { opacity: 1 }],
    out: [{ opacity: 1 }, { opacity: 0 }],
    pop: [{ opacity: 0, transform: scale(.2) }, { opacity: 1, transform: scale(1.25), offset: .7 }, { opacity: 1, transform: scale(1) }],
    spin: [{ opacity: 0, transform: 'rotate(-360deg) scale(.4)' }, { opacity: 1, transform: 'rotate(0deg) scale(1)' }],
    fly: [{ opacity: 0, transform: t(s.dx, s.dy) }, { opacity: 1, offset: .15 }, { opacity: 1, transform: t(0, 0) }],
    path: [{ transform: t(0, 0) }, ...(s.pts || []).map(p => ({ transform: t(...p) }))],
    rise: [{ opacity: 0, transform: t(0, 14) }, { opacity: 1, transform: t(0, 0) }],
    die: [{ opacity: 1, transform: scale(1) }, { opacity: 1, transform: scale(1.25), offset: .3 }, { opacity: 0, transform: scale(.2) }],
    lift: [{ opacity: 1, transform: t(0, 0) }, { opacity: 0, transform: t(0, -26) }],
    plant: [{ opacity: 0, transform: t(0, -30) }, { opacity: 1, transform: t(0, 0) }],
    drop: [{ opacity: 0, transform: t(0, -60) }, { opacity: 1, transform: t(0, 0) }],
    grow: [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }],
    flip: [{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }],
    flash: [{ opacity: 0 }, { opacity: 1, offset: .1 }, { opacity: 1, offset: .9 }, { opacity: 0 }],
  }[s.type];
  if (s.type === 'grow') el.style.transformOrigin = 'left';
  const dur = s.dur || { out: 400, die: 900, spin: 900, fly: 900, grow: 2000, flip: 1000 }[s.type] || 600;
  return el.animate(frames, { delay: s.delay, duration: dur, fill: 'both', easing: s.type === 'path' ? 'ease-in-out' : 'ease' });
}

let index = 0;
let playing = null;
let sound = false;
/* one audio element, so phones keep it unlocked after the first tap */
const voice = new Audio();
addEventListener('hashchange', () => voice.pause());

function mount(box, { full, trigger, ruleHref }) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (playing === null) playing = !still;
  const scenes = SCENES.filter(s => full || !s.full);
  index = Math.min(index, scenes.length - 1);
  box.innerHTML = `<div class="anim-phases">${['Maneuver', 'Damage', 'Supply'].map(p => `<button class="chip" data-phase="${p}">${p}</button>`).join('')}</div>
    <div class="anim-stage"></div>
    <div class="anim-bar"><i></i></div>
    <div class="anim-controls"><button class="btn" data-go="-1" aria-label="Previous step">‹</button><button class="btn" data-go="play"></button><button class="btn" data-go="1" aria-label="Next step">›</button><button class="chip" data-go="replay">Replay</button><button class="chip" data-go="sound"></button></div>
    <div class="anim-caption"></div>`;
  const stage = box.querySelector('.anim-stage');
  const bar = box.querySelector('.anim-bar i');
  const playBtn = box.querySelector('[data-go="play"]');
  let running = [];
  let timer = null;

  const soundBtn = box.querySelector('[data-go="sound"]');
  const talk = () => { voice.play().catch(() => {}); };
  const sync = () => {
    soundBtn.textContent = sound ? 'Sound on' : 'Sound off';
    soundBtn.setAttribute('aria-pressed', sound);
    if (sound && playing && !voice.ended) talk(); else voice.pause();
    playBtn.textContent = playing ? 'Pause' : 'Play';
    running.forEach(a => playing ? (a.playState === 'paused' && a.play()) : a.pause());
  };
  const show = () => {
    const s = scenes[index];
    running.forEach(a => a.cancel());
    stage.innerHTML = `<svg viewBox="0 0 360 224" role="img" aria-label="${s.phase} phase: ${s.title}">${s.draw(full, trigger)}</svg>`;
    running = [...stage.querySelectorAll('[data-a]')].map(animate);
    const n = SCENES.indexOf(s);
    const key = full && DATA.voice[`${n}-full`] ? `${n}-full` : `${n}`;
    voice.pause();
    voice.src = `assets/voice/${key}.mp3`;
    /* with sound on, a step lasts as long as its narration */
    const ms = sound ? Math.max(STEP_MS, DATA.voice[key] * 1000 + 800) : STEP_MS;
    timer = bar.animate([{ width: '0%' }, { width: '100%' }], { duration: ms, fill: 'both' });
    timer.onfinish = () => { if (playing && box.isConnected) { index = (index + 1) % scenes.length; show(); } };
    running.push(timer);
    if (still && !playing) running.forEach(a => { if (a !== timer) a.finish(); });
    sync();
    box.querySelector('.anim-caption').innerHTML = `<p class="muted small">${s.phase} phase, step ${scenes.filter(x => x.phase === s.phase).indexOf(s) + 1} of ${scenes.filter(x => x.phase === s.phase).length}</p>
      <h3>${s.title}</h3><p>${s.text(full, trigger)} <a href="${ruleHref(s.rule)}">Rule ${s.rule}</a></p>`;
    box.querySelectorAll('[data-phase]').forEach(b => b.setAttribute('aria-pressed', b.dataset.phase === s.phase));
  };
  box.querySelectorAll('[data-phase]').forEach(b => b.onclick = () => { index = scenes.findIndex(s => s.phase === b.dataset.phase); show(); });
  box.querySelectorAll('[data-go]').forEach(b => b.onclick = () => {
    const go = b.dataset.go;
    if (go === 'play') {
      playing = !playing;
      if (playing && timer.playState === 'finished') show();
      else sync();
    } else if (go === 'sound') {
      sound = !sound;
      if (sound) playing = true;
      show();
    } else if (go === 'replay') show();
    else { index = (index + Number(go) + scenes.length) % scenes.length; show(); }
  });
  show();
}

/* opening the walkthrough starts it from the top, with sound */
const start = () => { index = 0; playing = true; sound = true; };
const stop = () => voice.pause();

window.TurnAnim = { mount, start, stop, scenes: SCENES };
})();
