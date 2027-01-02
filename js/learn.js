/* Learn to play: twelve short hands-on lessons on the Moro River board, First Game Rules. */
(() => {
'use strict';
const ART = 'img/learn/';
const W = 1000 / 6.5, ROW = 125.4, RY = 83.6;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const pause = ms => new Promise(r => setTimeout(r, reduced ? 0 : ms));
const rand = n => Math.floor(Math.random() * n);
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

/* ---------- board ---------- */
const key = (c, r) => `${c},${r}`;
const parse = k => k.split(',').map(Number);
const xOf = (c, r) => c + (r % 2 ? 0.5 : 0);
const px = k => { const [c, r] = parse(k); return [xOf(c, r) * W, r * ROW - 291]; };
const HEXES = [];
for (let r = 3; r <= 10; r++) for (let c = r % 2 ? 0 : 1; c <= 6; c++) HEXES.push(key(c, r));
const SPAWN = HEXES.filter(k => k.endsWith(',10'));
const RIVER = ['5,4', '6,5'];
const BUILDINGS = ['1,5', '4,4', '4,5', '6,6'];
const WALLS = ['3,3|4,3', '4,3|4,4', '2,5|3,6', '3,5|3,6', '3,6|4,6'];
const POINTS = { '1,4': ['vp', 'fu'], '4,3': ['mp', 'fu'], '5,5': ['vp', 'mu'], '1,7': ['mu', 'mp'], '4,7': ['fu', 'mu'] };
const RES = { mp: 'Manpower', mu: 'Munitions', fu: 'Fuel', vp: 'Victory Points' };
const dist = (a, b) => {
  const [c1, r1] = parse(a), [c2, r2] = parse(b), dy = Math.abs(r1 - r2), dx = Math.abs(xOf(c1, r1) - xOf(c2, r2));
  return dy + Math.max(0, dx - dy / 2);
};
const near = k => HEXES.filter(h => dist(h, k) === 1);
const wall = (a, b) => WALLS.includes(`${a}|${b}`) || WALLS.includes(`${b}|${a}`);
/* hexes a unit can reach: it may pass through other units but not stop on them */
function reach(S, u, cp) {
  const cost = { [u.at]: 0 };
  let edge = [u.at];
  for (let n = 1; n <= cp; n++) {
    const next = [];
    for (const k of edge) for (const h of near(k)) {
      if (h in cost || RIVER.includes(h) || wall(k, h) || (TYPES[u.type].wheels && BUILDINGS.includes(h))) continue;
      cost[h] = n;
      next.push(h);
    }
    edge = next;
  }
  for (const v of S.units) delete cost[v.at];
  return cost;
}

const TYPES = {
  rifle: { name: 'Riflemen', hp: 4, side: 'us' },
  mortar: { name: 'Mortar Team', hp: 3, side: 'us', crew: true },
  jeep: { name: 'Willys Jeep', hp: 2, side: 'us', wheels: true },
  gren: { name: 'Grenadier squad', hp: 4, side: 'wm' },
  mg: { name: 'MG42 Team', hp: 3, side: 'wm', crew: true },
};
const U = (id, type, at, more = {}) => ({ id, type, at, hp: TYPES[type].hp, cp: 0, set: false, ...more });

const hexPts = (x, y, k = 1) => [[0, -1], [0.5, -0.5], [0.5, 0.5], [0, 1], [-0.5, 0.5], [-0.5, -0.5]]
  .map(([a, b]) => `${(x + a * W * k).toFixed(1)},${(y + b * RY * k).toFixed(1)}`).join(' ');

function token(u) {
  const t = TYPES[u.type], [x, y] = px(u.at);
  const cubes = Array.from({ length: u.cp }, (_, i) => `<rect x="${-30 + i * 21}" y="50" width="18" height="18" rx="3" class="cube"/>`).join('');
  return `<g transform="translate(${x} ${y + 6})"><g class="tok ${t.side}" data-unit="${u.id}">
    <circle r="49" class="ring"/><image href="${ART}u-${u.type}.webp" x="-43" y="-43" width="86" height="86" clip-path="url(#lc)"/>
    <path transform="translate(-36 30)" d="M0 19C-26 2-17-18 0-7 17-18 26 2 0 19z" class="heart ${t.wheels ? 'y' : ''}"/><text x="-36" y="41" class="hp">${u.hp}</text>
    ${t.crew && !u.set ? `<image href="${ART}st-nofire.webp" x="16" y="14" width="34" height="34"/>` : ''}
    ${t.crew && u.set ? '<g transform="translate(33 31)"><circle r="17" class="ready"/><path d="M-8 0l6 6 10-12" class="tick"/></g>' : ''}
    ${u.pin ? `<image href="${ART}st-pin.webp" x="14" y="-50" width="38" height="38"/>` : ''}
    ${cubes}</g></g>`;
}
function point(k, S) {
  const [x, y] = px(k), busy = S.units.some(u => u.at === k), [a, b] = POINTS[k];
  const s = busy ? 46 : 74, up = busy ? y - 82 : y - 44;
  const flag = S.flags[k];
  return `<image href="${ART}res-${a}.webp" x="${x - s * 0.9}" y="${up}" width="${s}" height="${s}"/><image href="${ART}res-${b}.webp" x="${x - s * 0.15}" y="${up + s * 0.18}" width="${s}" height="${s}"/>
    ${flag ? `<g transform="translate(${x + 42} ${y - 48})"><path d="M0 46V-16" stroke="#1d2016" stroke-width="5"/><path d="M2-16h34l-9 12 9 12H2z" class="flag ${flag}"/></g>` : ''}`;
}
/* marks: { hex: { cls, label, say } }; targets are clickable hexes */
function mapSvg(S, { targets = {}, marks = {}, lines = [] } = {}) {
  const name = k => {
    const u = S.units.find(v => v.at === k), p = POINTS[k];
    const [c, r] = parse(k);
    return [u && TYPES[u.type].name, p && `${RES[p[0]]} and ${RES[p[1]]} point`, BUILDINGS.includes(k) && 'building', `column ${c}, row ${r}`].filter(Boolean).join(', ');
  };
  return `<svg class="l-map" viewBox="0 0 1078 1058" role="group" aria-label="Part of the Moro River board">
    <defs><clipPath id="lc"><circle r="43"/></clipPath></defs>
    <image href="${ART}board.webp" width="1078" height="1058"/>
    ${Object.entries(marks).map(([k, m]) => `<polygon points="${hexPts(...px(k), 0.97)}" class="mark ${m}"/>`).join('')}
    ${Object.entries(targets).filter(([, t]) => t !== 'quiet').map(([k]) => `<polygon points="${hexPts(...px(k), 0.95)}" class="mark go"/>`).join('')}
    ${Object.keys(POINTS).map(k => point(k, S)).join('')}
    ${lines.map(([a, b, cls]) => { const [x1, y1] = px(a), [x2, y2] = px(b); return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="aim ${cls || ''}"/>`; }).join('')}
    ${S.units.map(token).join('')}
    ${Object.entries(targets).map(([k, t]) => { const [x, y] = px(k); return (typeof t === 'number' ? `<g transform="translate(${x} ${POINTS[k] ? y + 48 : y})" class="cost"><rect x="-17" y="-17" width="34" height="34" rx="5"/><text y="10">${t}</text></g>` : '') + `<polygon points="${hexPts(x, y)}" class="hit" data-hex="${k}" tabindex="0" role="button" aria-label="${name(k)}${typeof t === 'number' ? `, ${t} command points` : ''}"/>`; }).join('')}
  </svg>`;
}
function slide(root, id, from, to) {
  const el = root.querySelector(`[data-unit="${id}"]`);
  if (!el || reduced || from === to) return Promise.resolve();
  const [x1, y1] = px(from), [x2, y2] = px(to);
  return el.animate([{ transform: `translate(${x1 - x2}px,${y1 - y2}px)` }, { transform: 'none' }], { duration: 250 + 200 * dist(from, to), easing: 'ease-in-out' }).finished.catch(() => {});
}

/* ---------- dice ---------- */
const FACES = ['ai', 'ap', 'speed', 'he', 'flame', 'none'];
const FACE_NAME = { ai: 'black', ap: 'black', speed: 'black', he: 'green', flame: 'red', none: 'red' };
const roll = () => FACES[rand(6)];
const blocks = f => FACE_NAME[f] !== 'red';
const heDamage = f => ({ red: 0, black: 1, green: 2 })[FACE_NAME[f]];
const dieImg = (f, cls = '') => `<img class="die ${cls}" src="${ART}die-${f}.webp" width="48" height="48" alt="${FACE_NAME[f]} face">`;
async function tumble(el, results, good) {
  el.innerHTML = results.map(f => dieImg(f)).join('');
  const dice = [...el.children];
  if (!reduced) for (let i = 0; i < 9; i++) {
    dice.forEach(d => { d.src = `${ART}die-${roll()}.webp`; d.style.transform = `rotate(${rand(50) - 25}deg)`; });
    await pause(75);
  }
  dice.forEach((d, i) => { d.src = `${ART}die-${results[i]}.webp`; d.alt = `${FACE_NAME[results[i]]} face`; d.style.transform = ''; d.classList.add(good(results[i]) ? 'yes' : 'no'); });
}
const DMG = { ai: 'Anti-Infantry', ap: 'Armour Piercing', he: 'High Explosive', flame: 'Flame' };
const TARGETS = {
  gren: ['Grenadiers', 'Infantry', 'green heart', { ai: 'auto', ap: 'def', he: 'auto', flame: 'auto' }],
  kubel: ['Kubelwagen', 'Light vehicle', 'yellow heart', { ai: 'def', ap: 'auto', he: 'def', flame: 'auto' }],
  pz4: ['Panzer IV', 'Heavy vehicle', 'red heart', { ai: 'immune', ap: 'auto', he: 'def', flame: 'immune' }],
  bofors: ['Bofors gun', 'Emplacement', 'purple heart', { ai: 'def', ap: 'auto', he: 'auto', flame: 'auto' }],
};

/* ---------- reusable steps ---------- */
/* show the map and read on */
const look = (say, opts = {}) => ({ say, run(x) { x.map(opts); x.next(); } });
/* tap the right hexes */
const tap = (say, right, { wrong = {}, other = 'Not that one. Try again.', good, all = false, marks = {}, lines = [], setup } = {}) => ({
  say, run(x) {
    if (setup) setup(x.S);
    const found = [];
    const draw = () => x.map({ marks: { ...marks, ...Object.fromEntries(found.map(k => [k, 'ok'])) }, lines, targets: found.length && (!all || found.length === right.length) ? {} : Object.fromEntries(HEXES.map(k => [k, 'quiet'])) }, k => {
      if (found.includes(k)) return;
      if (!right.includes(k)) { x.no(wrong[k] || other); return; }
      found.push(k);
      if (all && found.length < right.length) { x.say(`That's ${found.length} of ${right.length}.`); draw(); } else { draw(); x.done(good); }
    });
    draw();
  },
});
/* multiple choice */
const ask = (say, list, good, { map } = {}) => ({
  say, run(x) {
    const options = list.map(o => [Math.random(), o]).sort((a, b) => a[0] - b[0]).map(o => o[1]);
    if (map) x.map(map === true ? {} : map); else x.stage('');
    x.extra(`<div class="l-choices">${options.map((o, i) => `<button class="l-choice" data-i="${i}">${o[0]}</button>`).join('')}</div>`);
    x.all('[data-i]').forEach(b => b.onclick = () => {
      const o = options[+b.dataset.i];
      if (o[1] === true) { x.all('[data-i]').forEach(c => { c.disabled = true; }); b.classList.add('right'); x.done(good); } else { b.disabled = true; b.classList.add('wrong'); x.no(o[1]); }
    });
  },
});

/* ---------- lesson 2: unit board ---------- */
const SPOTS = [
  ['health', 27, 18.6, 11, 8.4, "That's the Riflemen's health: 4. You put 4 figures in the tray and remove one for each point of damage."],
  ['range', 40, 18.6, 16, 8.4, "That's the range: 2 icons, so 2 hexes."],
  ['attack', 59.5, 18.6, 8.5, 8.4, "That's the attack: one Anti-Infantry damage."],
  ['wrench', 69.5, 18.6, 9.5, 8.4, "That's a wrench. The squad can build defences such as sandbags, and repair vehicles."],
  ['cost', 81, 17.8, 12, 9.4, "That's the cost: 4 Manpower."],
  ['xp', 26.5, 28, 29, 9.6, "That's the experience upgrade: pay 2 XP for one extra damage die."],
  ['mun', 62.5, 28, 27, 9.6, "That's the Munitions upgrade: pay 3 Munitions for one extra damage die."],
  ['nofire', 18, 55.6, 7, 5.6, "That's the No-Fire icon. This unit can't shoot until it sets up."],
  ['mrange', 37, 44, 19, 8, "That's the Mortar's range. The grey first icon means it can't hit an adjacent hex."],
  ['jeep', 27, 71.8, 11, 7.4, "That's the Jeep's health. The heart is yellow, so it's a light vehicle."],
];
const spot = (say, id, good) => ({
  say, run(x) {
    x.stage(`<div class="l-card"><img src="img/cards/us_BCFF4C89.webp" alt="US Headquarters unit board" width="1100" height="1344">${SPOTS.map(s => `<button class="spot" data-s="${s[0]}" aria-label="${s[0]}" style="left:${s[1]}%;top:${s[2]}%;width:${s[3]}%;height:${s[4]}%"></button>`).join('')}</div>`);
    x.all('.spot').forEach(b => b.onclick = () => {
      if (b.dataset.s !== id) { x.no(SPOTS.find(s => s[0] === b.dataset.s)[5]); return; }
      b.classList.add('right');
      x.all('.spot').forEach(c => { c.disabled = true; });
      x.done(good);
    });
  },
});

/* ---------- headquarters board ---------- */
const ORDER = ['mp', 'mu', 'fu', 'vp'];
const hq = (inc, stock) => `<div class="l-hq"><img src="${ART}hq.webp" width="1000" height="595" alt="Headquarters board">
  ${ORDER.map((k, i) => cubeAt(inc[k], [58, 126, 192, 261][i], `${RES[k]} income ${inc[k]}`)).join('')}${ORDER.map((k, i) => cubeAt(stock[k], [334, 402, 470, 537][i], `${RES[k]} stockpile ${stock[k]}`)).join('')}</div>`;
const cubeAt = (n, y, label) => `<span class="wc" role="img" aria-label="${label}" style="left:${(n ? 155 + 67.6 * (n - 1) : 88) / 10}%;top:${y / 5.95}%"></span>`;
const price = o => Object.entries(o).map(([k, n]) => `<span class="pr">${n}${k === 'xp' ? ' XP' : `<img src="${ART}res-${k}.webp" alt="${RES[k]}" width="24" height="24">`}</span>`).join(' ');

/* ---------- state the later lessons share ---------- */
const FIELD = () => [U('a', 'rifle', '4,7'), U('b', 'rifle', '1,7'), U('m', 'mortar', '5,8', { set: true }), U('g', 'gren', '5,5'), U('h', 'gren', '1,4')];
const blank = units => () => ({ units: units(), flags: {} });

/* ---------- lessons ---------- */
const LESSONS = [
{ id: 'goal', title: 'How you win', rule: '2.2', blurb: 'Victory Points and the map.', state: blank(() => []), steps: [
  look('Company of Heroes is a fight over points on a map. You win by collecting <strong>Victory Points (VP)</strong>, and most of them come from holding star hexes. This is part of Moro River, the map the rulebook picks for your first game.'),
  tap('Two hexes here have a <strong>star</strong> token. Tap both.', ['1,4', '5,5'], { all: true, other: 'Look for the blue token with a white star.', good: 'Each star you control pays 1 VP every round. Wrecking enemy units pays 1 VP each, but the stars are where games are won.' }),
  tap('Points pay two resources at once. Tap the one that pays <strong>fuel and munitions</strong>: the jerrycan and the bullets.', ['4,7'], { wrong: { '1,4': 'That one pays Victory Points and fuel.', '4,3': 'That one pays Manpower and fuel.', '5,5': 'That one pays Victory Points and munitions.', '1,7': 'That one pays munitions and Manpower.' }, other: 'Look for the green jerrycan next to the red bullets.', good: 'The fist is Manpower. Manpower and fuel buy units, and munitions buy upgrades.' }),
  ask('A short 1 vs 1 game ends in the Supply phase of the round where a side has <strong>18 VP</strong>. Your opponent is on 16 and you have 12. What do you do?', [['Chase the nearest enemy squad', "A kill is worth 1 VP, once. A star hex pays every round."], ['Take star hexes', true], ['Save Manpower for a tank', "Your opponent is two points from the end. You may not get to use it."]], 'Right. Taking a star from your opponent cuts their income and adds to yours.', { map: { marks: { '1,4': 'note', '5,5': 'note' } } }),
] },
{ id: 'board', title: 'Read a unit board', rule: '2.3', blurb: 'Health, range, attack and cost.', state: blank(() => []), steps: [
  spot("This is the US tier 1 board, with everything you can buy at the start. Look at the <strong>Riflemen</strong> row. Tap their <strong>health</strong>.", 'health', '4 health. The colour matters too: green is infantry, yellow is a light vehicle, red is a heavy vehicle and purple is an emplacement.'),
  spot('Now tap how far the Riflemen can <strong>shoot</strong>.', 'range', 'Two icons, so 2 hexes. All units also see 2 hexes unless an icon says otherwise.'),
  spot('Tap what the Riflemen <strong>cost</strong>.', 'cost', '4 Manpower. Your first three squads are free. You pay for everything after that.'),
  spot('Look at the <strong>Mortar Team</strong>. One icon warns that it arrives packed up and unable to fire. Tap it.', 'nofire', 'The No-Fire icon marks weapon teams: mortars, machine guns and anti-tank guns. They have to set up before they can shoot.'),
] },
{ id: 'deploy', title: 'Deploy your squads', rule: '2.4', blurb: 'Pick three squads and place them.', state: blank(() => []), steps: [
  { say: 'You start with <strong>three infantry squads</strong> from your tier 1 board, in any mix. Pick a squad below, then tap a bright hex in your Spawn Area, the back row.', run(x) {
    let type = 'rifle';
    const draw = () => {
      const left = 3 - x.S.units.length;
      x.map({ targets: left ? Object.fromEntries(SPAWN.filter(k => !x.S.units.some(u => u.at === k)).map(k => [k, 'go'])) : {} }, k => {
        x.S.units.push(U('s' + x.S.units.length, type, k));
        draw();
      });
      x.extra(left ? `<div class="row l-pick">${['rifle', 'mortar'].map(t => `<button class="l-unit" data-t="${t}" aria-pressed="${t === type}"><img src="${ART}u-${t}.webp" alt="" width="52" height="52">${TYPES[t].name}</button>`).join('')}</div><p class="small muted">${plural(left, 'squad')} to place</p>` : '');
      x.all('[data-t]').forEach(b => b.onclick = () => { type = b.dataset.t; draw(); });
      if (!left) {
        const n = x.S.units.filter(u => u.type === 'mortar').length;
        x.done(`Ready. Every squad is within 3 hexes of a point, which is what the rulebook recommends, because 3 hexes is the most a squad can move in a round. ${n === 3 ? 'Three mortars is legal but risky: they have to set up, and they need someone else to spot for them.' : n ? 'A mortar behind riflemen is a good pair, because the riflemen can spot for it.' : 'Three Riflemen squads can spread out and take points quickly.'}`);
      }
    };
    draw();
  } },
  ask('One more thing about setup. The team that will go <strong>second</strong> in round 1 does something first. What?', [['Places all its starting units first', true], ['Takes an extra squad', 'Both sides start with three squads.'], ['Collects resources', 'Nobody collects until the Supply phase.']], "Right. So the team going first gets to see the enemy's setup before placing its own.", { map: true }),
] },
{ id: 'move', title: 'Command points', rule: '4.1', blurb: 'Play a full Maneuver phase.', state: () => ({ units: [U('a', 'rifle', '4,10'), U('b', 'rifle', '2,10'), U('m', 'mortar', '5,10'), U('g', 'gren', '6,3'), U('h', 'gren', '2,3')], flags: {} }), steps: [
  look('The <strong>Maneuver phase</strong> has 4 turns each, alternating between teams. On your turn you spend up to <strong>3 command points (CP)</strong>. One CP moves one unit one hex.<br><br>A single unit can use 3 CP in the whole round, so you have to spread them out. In a real game the enemy starts farther away than this.'),
  { say: 'Your orders are below. Tap a squad, then tap a numbered hex. The number is the CP it costs. River hexes and <span class="red">red lines</span> block movement.', run: maneuver },
  ask('You finished with a turn in hand. What happens to CP you don\'t use?', [['They carry over to the next round', "CP can't be stored or shared."], ['They are lost', true], ['Your opponent gets them', 'Your opponent has their own 12.']], 'Right. Use spare CP to pull a weak squad back or to get closer to the next point.', { map: true }),
] },
{ id: 'sight', title: 'Sight and range', rule: '5.1', blurb: 'Who can shoot whom.', state: blank(FIELD), steps: [
  tap('Both sides have moved. Your Riflemen in the trees (marked) have <strong>range 2</strong>. Tap the enemy squad they can shoot.', ['5,5'], { marks: { '4,7': 'note' }, wrong: { '1,4': "That's much too far for these Riflemen." }, other: 'Tap one of the two Grenadier squads.', good: 'Two hexes away with nothing in between.' }),
  tap('Your <strong>Mortar Team</strong> has range 2 to 4, and the same Grenadiers are 3 hexes away. But a unit only <strong>sees</strong> 2 hexes. Tap the friendly squad that is spotting for the mortar.', ['4,7'], { marks: { '5,8': 'note' }, lines: [['5,8', '5,5', 'dash']], wrong: { '1,7': "They're too far from the bridge to see it.", '5,8': "The mortar can't see that far itself." }, other: 'Tap one of your Riflemen squads.', good: 'If one of your units sees an enemy, all of them do. The Riflemen see the Grenadiers, so the mortar can fire.' }),
  tap('Your other Riflemen moved up. The Grenadiers on the star hex are 2 hexes away, but the shot is <strong>blocked</strong>. Tap the hex in the way.', ['1,5'], { setup: S => { S.units.find(u => u.id === 'b').at = '2,6'; }, marks: { '2,6': 'note' }, lines: [['2,6', '1,4', 'bad']], other: 'Follow the dotted line from the Riflemen to the Grenadiers.', good: 'You can shoot into a building but not through it. Check by drawing a line from the centre of one hex to the centre of the other.' }),
  ask('Could a <strong>mortar</strong> fire over that building, with a friend spotting?', [['Yes', true], ['No', 'Look at the arc over its attack icon on the unit board.']], 'Yes. Mortar fire is <strong>indirect</strong>, shown by the arc over the icon, so it goes over buildings.', { map: { marks: { '2,6': 'note' } } }),
] },
{ id: 'dice', title: 'Damage dice', rule: '5.5', blurb: 'Four kinds of damage, four kinds of target.', state: blank(() => []), steps: [
  { say: "Damage isn't rolled to hit. You place a die showing your damage type, and the target may get a <strong>defence die</strong> against it. Green and black faces block 1 damage, and red faces fail.<br><br>Try the firing range until you've ticked off all four.", run: firingRange },
  ask('An enemy <strong>Panzer IV</strong> rolls up to your Riflemen, who deal Anti-Infantry damage. What now?', [['Shoot it with everything', "Anti-Infantry damage does nothing to a heavy vehicle."], ['Buy an Armour Piercing upgrade or an anti-tank unit', true], ['Burn it with flame', 'Heavy vehicles are immune to flame too.']], "Right. Riflemen can buy an Armour Piercing die with Munitions or XP, which makes them a threat to tanks."),
] },
{ id: 'fight', title: 'Firefight', rule: '5.0.1', blurb: 'Assign damage, roll and remove losses.', state: () => { const u = FIELD(); u[3].hp = 2; return { units: u, flags: {}, xp: 0, vp: 0 }; }, steps: [
  { say: 'The <strong>Damage phase</strong>. Everyone fires at the same time, and each unit picks one target. The Grenadiers on the bridge are down to 2 health and are shooting at your Riflemen in the trees.<br><br>Tap your <strong>Riflemen</strong>, then their target. Then do the same with the <strong>mortar</strong>.', run: assign },
  ask('You collect <strong>experience (XP)</strong> as soon as damage is assigned: 1 every round, plus 1 for each <strong>different</strong> enemy unit you target. How much do you get?', [['1 XP', "That's the free one. You also targeted an enemy unit."], ['2 XP', true], ['3 XP', 'Two of your units fired, but both at the same squad.']], '1 free and 1 for the Grenadiers. Two units on one target still count once.', { map: { lines: [['4,7', '5,5'], ['5,8', '5,5', 'dash'], ['5,5', '4,7', 'bad']] } }),
  { say: 'The Riflemen deal 1 damage. The mortar fires <strong>High Explosive</strong>, which the attacker rolls: red misses, black deals 1 and green deals 2. Infantry in the open get no defence against either.', run(x) {
    x.map({ lines: [['4,7', '5,5'], ['5,8', '5,5', 'dash']] });
    x.button('Roll the mortar die', async out => {
      const f = roll(); await tumble(out, [f], v => heDamage(v) > 0);
      const g = x.S.units.find(u => u.id === 'g'), total = 1 + heDamage(f);
      x.S.hit = total;
      x.done(`${heDamage(f) === 0 ? 'A miss' : heDamage(f) === 1 ? 'A hit for 1' : 'A crit for 2'}. With the Riflemen that's ${total} damage against ${g.hp} health, so the Grenadiers ${total >= g.hp ? 'will be destroyed' : 'will survive on 1'}. They still get to shoot back, because all damage is simultaneous.`);
    });
  } },
  { say: 'Now your Riflemen take 1 Anti-Infantry damage. The shot crosses the <span class="grn">green line</span> around their hex. That\'s <strong>Heavy Cover</strong>, worth 2 defence dice. Yellow Light Cover gives 1, and a building gives 3.', run(x) {
    x.map({ lines: [['5,5', '4,7', 'bad']] });
    x.button('Roll 2 defence dice', async out => {
      const f = [roll(), roll()], n = f.filter(blocks).length;
      await tumble(out, f, blocks);
      const a = x.S.units.find(u => u.id === 'a');
      if (!n) a.hp--;
      x.done(n ? `${n === 2 ? 'Two blocks' : 'One block'}, and you only needed one. No loss. Each die blocks 4 times out of 6, so cover is worth walking to.` : 'Both failed, which happens 1 time in 9. You lose 1 figure and the squad drops to 3 health.');
    });
  } },
  { say: 'Last step: remove losses.', run(x) {
    const g = x.S.units.find(u => u.id === 'g');
    const dead = x.S.hit >= g.hp;
    if (dead) x.S.units = x.S.units.filter(u => u !== g); else g.hp -= x.S.hit;
    x.map({ marks: { '5,5': dead ? 'note' : '' } });
    x.done(dead ? 'The Grenadiers are gone. You score <strong>1 VP</strong>, and their owner gets 1 XP as a consolation. The star hex is open.' : 'The Grenadiers hang on with 1 health. If you had destroyed them you would have scored <strong>1 VP</strong>. They still hold the star hex.');
  } },
] },
{ id: 'pin', title: 'Machine guns', rule: '4.1.3', blurb: 'Pinned squads and how to avoid it.', state: () => ({ units: [U('a', 'rifle', '2,5'), U('b', 'rifle', '1,5'), U('x', 'mg', '2,3', { set: true })], flags: {} }), steps: [
  tap('This <strong>MG42</strong> is set up and has range 3. Machine guns fire first in the Damage phase, and they <strong>pin</strong> the infantry they target. Tap the Riflemen squad it can pin.', ['2,5'], { wrong: { '1,5': "Infantry inside a building can't be pinned." }, other: 'Tap one of your two Riflemen squads.', good: "That squad is in the open. The one in the building can still be shot, but it can't be pinned, and it rolls 3 defence dice." }),
  { say: 'Pinned. The squad gets a red Pinned die until the end of the round.', run(x) { x.S.units[0].pin = true; x.map({ lines: [['2,3', '2,5', 'bad']] }); x.next(); } },
  ask('What can the pinned squad still do this round?', [['Shoot back', "A pinned squad can't assign damage."], ['Capture the point it stands on', "Pinned infantry can't neutralize or capture."], ['Roll defence dice if it has cover', true]], "Right. It can't shoot and it can't capture, but cover still works.", { map: { lines: [['2,3', '2,5', 'bad']] } }),
  ask('Which of these can an MG42 <strong>not</strong> pin?', [['Another machine gun that is set up', true], ['A Mortar Team', 'Mortar crews are infantry, so they can be pinned.'], ['Riflemen behind sandbags', "Cover gives defence dice. It doesn't stop a pin."]], "Right. Set-up machine guns can't be pinned, and neither can vehicles."),
] },
{ id: 'income', title: 'Capture and collect', rule: '7.1', blurb: 'Flags, income and stockpiles.', state: () => ({ units: FIELD(), flags: {}, inc: { mp: 1, mu: 1, fu: 1, vp: 0 }, stock: { mp: 4, mu: 2, fu: 3, vp: 0 } }), steps: [
  { say: 'The <strong>Supply phase</strong>. Infantry standing on a point captures it. Tap each point that <strong>your</strong> squads capture.', run(x) {
    const mine = ['4,7', '1,7'];
    const draw = () => x.map({ targets: mine.every(k => x.S.flags[k]) ? {} : Object.fromEntries(HEXES.map(k => [k, 'quiet'])) }, k => {
      if (!mine.includes(k)) { x.no(k === '5,5' || k === '1,4' ? 'The Grenadiers are standing on that one, so it goes to them.' : k === '4,3' ? 'Nobody is standing on that point.' : 'Tap the points your Riflemen are standing on.'); return; }
      x.S.flags[k] = 'us'; draw();
      if (mine.every(h => x.S.flags[h])) { x.S.flags['5,5'] = x.S.flags['1,4'] = 'wm'; draw(); x.done('Two points for you. The Grenadiers take both stars. A point stays yours after you leave, so your squads are free to move on next round.'); } else x.say('One more.');
    });
    draw();
  } },
  { say: 'Your headquarters board tracks <strong>income</strong> at the top and <strong>stockpiles</strong> below, with white cubes. Each token on a point raises that income by 1.<br><br>You took <strong>fuel and munitions</strong>, and <strong>munitions and Manpower</strong>. Set your new income.', run(x) {
    const S = x.S, want = { mp: 2, mu: 3, fu: 2, vp: 0 };
    const draw = () => {
      x.stage(hq(S.inc, S.stock));
      x.extra(`<div class="l-steps">${ORDER.map(k => `<div><img src="${ART}res-${k}.webp" alt="" width="34" height="34"><span>${RES[k]}</span><button class="btn" data-k="${k}" data-d="-1" aria-label="Lower ${RES[k]} income">-</button><b>${S.inc[k]}</b><button class="btn" data-k="${k}" data-d="1" aria-label="Raise ${RES[k]} income">+</button></div>`).join('')}</div><button class="btn" id="l-check">Check</button>`);
      x.all('[data-k]').forEach(b => b.onclick = () => { const { k, d } = b.dataset; S.inc[k] = Math.max(0, Math.min(4, S.inc[k] + +d)); draw(); x.one(`[data-k="${k}"][data-d="${d}"]`).focus(); });
      x.one('#l-check').onclick = () => {
        const bad = ORDER.find(k => S.inc[k] !== want[k]);
        if (bad) { x.no(bad === 'vp' ? "You don't hold a star, so your VP income stays at 0." : `Check ${RES[bad]}. You started at 1 and hold ${plural(want[bad] - 1, 'point')} that ${want[bad] === 2 ? 'pays' : 'pay'} it.`); return; }
        x.extra(''); x.done('Correct. Both points pay munitions, so that one went up by 2.');
      };
    };
    draw();
  } },
  { say: 'Now collect. Every stockpile goes up by its income. The income cubes stay where they are.', run(x) {
    const S = x.S;
    x.stage(hq(S.inc, S.stock));
    x.button('Collect resources', () => {
      ORDER.forEach(k => { S.stock[k] += S.inc[k]; });
      x.stage(hq(S.inc, S.stock));
      x.done('You now have 6 Manpower, 5 munitions and 5 fuel. The Grenadiers gained 2 VP from the stars. Next you check whether anyone has reached the VP target. Nobody has, so the round goes on.');
    });
  } },
] },
{ id: 'spend', title: 'Spend it', rule: '7.4', blurb: 'Buy units and upgrades, and reinforce.', state: () => ({ units: [U('a', 'rifle', '4,7'), U('b', 'rifle', '1,7'), U('m', 'mortar', '5,8', { set: true })], flags: { '4,7': 'us', '1,7': 'us' }, stock: { mp: 6, mu: 5, fu: 5, xp: 2 }, ups: [] }), steps: [
  { say: 'You have resources to spend. Teams take turns buying one thing at a time. Buy at least <strong>one unit</strong> and <strong>one upgrade</strong>.', run: shop },
  tap('At the end of the round, damaged infantry can <strong>reinforce</strong>. A squad in your Spawn Area gets 1 health back. Tap the squad that will recover.', ['3,10'], { setup: S => { S.units = [U('a', 'rifle', '3,10', { hp: 2 }), U('b', 'rifle', '3,9', { hp: 2 })]; }, wrong: { '3,9': "It has to be on a Spawn Area hex. Next to one doesn't count." }, other: 'Tap one of the two damaged squads.', good: 'Pulling a battered squad back costs time, but it denies your opponent the VP for destroying it.' }),
  ask('Your tier 2 and 3 boards start face down. How do you get better units?', [['Reach 10 VP', "Victory Points don't unlock anything."], ['Pay the cost on the back of the board and flip it', true], ['They unlock in round 3', "There's no set round. It's up to you."]], "Right. You do it in this step, tier 2 before tier 3, and you can buy from the new board straight away."),
] },
{ id: 'wheels', title: 'Light vehicles', rule: '4.1.5', blurb: 'Drive a Jeep to a star hex.', state: () => ({ units: [U('j', 'jeep', '1,8', { speed: true })], flags: {} }), steps: [
  { say: 'Light vehicles come with a <strong>Speed Die</strong>: one free hex each round, used before any CP. Tier 1 light vehicles can capture points too.<br><br>Drive the Jeep to the <strong>star hex</strong> this turn. Only infantry can enter buildings, so go around.', run: drive },
  ask('What else is a Jeep good for?', [['Fighting tanks', "It deals one Anti-Infantry damage. A tank won't notice."], ['Carrying an infantry squad', true], ['Holding a building', "Vehicles can't enter buildings."]], "Right. The squad and the Jeep each have their own 3 CP, so together they cover a lot of ground. And machine guns can't pin a Jeep.", { map: true }),
] },
{ id: 'exam', title: 'Final exam', rule: '3.0', blurb: 'Six questions, then your first game.', state: blank(() => []), steps: [
  ask('<strong>1 of 6.</strong> What is the order of a round?', [['Supply, Maneuver, Damage', 'You move first.'], ['Maneuver, Damage, Supply', true], ['Maneuver, Supply, Damage', 'You fight before you get paid.']], 'Move, fight, get paid.'),
  ask('<strong>2 of 6.</strong> A Mortar Team wants to move 2 hexes and fire this round. How much CP does it need?', [['2 CP', 'It also has to set up.'], ['3 CP', true], ['4 CP', 'A unit can only use 3 CP in a round.']], '2 to move and 1 to set up. That uses its whole round.'),
  ask('<strong>3 of 6.</strong> Grenadiers in a <strong>building</strong> are hit by 2 Anti-Infantry damage. How many defence dice do they roll?', [['2, one for each damage', 'Infantry have no resistance to Anti-Infantry. Think about the building.'], ['3, for the building', true], ['5, both together', 'They would get the extra 2 dice against Armour Piercing damage, not this.']], 'A building gives a flat 3 dice, however many shots come in.'),
  ask('<strong>4 of 6.</strong> Your squad captured a fuel point last round and then walked away. Nobody else has been there. Who controls it?', [['You', true], ['Nobody', 'The flag stays up when you leave.']], "You keep it until an enemy unit steps on it. Any enemy unit can neutralize it, even one that can't capture."),
  ask('<strong>5 of 6.</strong> You destroy an enemy Grenadier squad. Who gets what?', [['You get 1 VP, they get 1 XP', true], ['You get 1 VP and 1 XP', 'You were paid XP for the shot. Destroying the squad adds VP only.'], ['You get 2 VP', "It's 1 VP for any unit."]], 'Losing units hurts, but the XP helps the loser catch up.'),
  ask('<strong>6 of 6.</strong> Someone reaches 18 VP in a short game. What happens?', [['They win on the spot', 'There is one more award to hand out.'], ['The side with the most VP income from star hexes gets 3 bonus VP, then the highest total wins', true], ['Play one more round', 'The game ends in that Supply phase.']], "Right. If the star hexes are split evenly, nobody gets the bonus. If the final score is tied, the team that went first in round 1 wins."),
] },
];

/* ---------- bigger exercises ---------- */
function maneuver(x) {
  const S = x.S;
  const START = JSON.stringify(S.units);
  const SCRIPT = [[['g', '5,5'], ['h', '1,3']], [['h', '1,4']], [], []];
  let turn = 1, cp = 3, sel = null, busy = false;
  const u = id => S.units.find(v => v.id === id);
  const inBand = m => dist(m.at, '5,5') >= 2 && dist(m.at, '5,5') <= 4;
  const goals = () => [
    ['A Riflemen squad on the fuel and munitions point', ['a', 'b'].some(i => u(i).at === '4,7')],
    ['A Riflemen squad on the munitions and Manpower point', ['a', 'b'].some(i => u(i).at === '1,7')],
    ['The Mortar Team set up, 2 to 4 hexes from the bridge star', u('m').set && inBand(u('m'))],
  ];
  const stuck = () => {
    const g = goals();
    return (!g[2][1] && u('m').cp === 3) || (['a', 'b'].some(i => u(i).cp === 3 && !['4,7', '1,7'].includes(u(i).at))) || turn > 4;
  };
  const draw = () => {
    const v = sel && u(sel), left = v ? Math.min(cp, 3 - v.cp) : 0;
    const go = v && !v.set && left > 0 ? reach(S, v, left) : {};
    const targets = { ...go };
    if (!busy) S.units.filter(w => TYPES[w.type].side === 'us').forEach(w => { targets[w.at] = 'quiet'; });
    const g = goals(), won = g.every(k => k[1]);
    x.map({ targets: won || turn > 4 ? {} : targets, marks: v ? { [v.at]: 'note' } : {} }, async k => {
      if (busy) return;
      const on = S.units.find(w => w.at === k && TYPES[w.type].side === 'us');
      if (on) { sel = on.id; x.say(on.cp === 3 ? 'That unit has used its 3 CP for this round.' : !cp ? 'No CP left this turn. End your turn.' : on.set ? 'Set up and ready to fire. It would have to pay 1 CP to pack up before moving.' : ''); draw(); return; }
      const cost = go[k], from = v.at;
      v.at = k; v.cp += cost; cp -= cost;
      if (v.cp === 3) sel = null;
      draw();
      await slide(x.root, v.id, from, k);
      check();
    });
    const canSet = v && v.type === 'mortar' && left > 0;
    x.extra(`<ul class="l-goals">${g.map(([t, ok]) => `<li class="${ok ? 'ok' : ''}">${t}</li>`).join('')}</ul>
      <div class="row l-turn"><span>Turn ${Math.min(turn, 4)} of 4</span><span class="cubes" role="img" aria-label="${cp} command points left">${Array.from({ length: 3 }, (_, i) => `<i class="${i < cp ? '' : 'off'}"></i>`).join('')}</span></div>
      <div class="row">${canSet ? `<button class="btn" id="l-set">${v.set ? 'Pack up' : 'Set up'} (1 CP)</button>` : ''}${won || turn > 4 ? '' : '<button class="btn" id="l-end">End turn</button>'}<button class="btn alt" id="l-again">Start over</button></div>`);
    if (canSet) x.one('#l-set').onclick = () => {
      if (busy) return;
      v.set = !v.set; v.cp++; cp--; draw();
      if (v.set && !inBand(v)) x.no('Set up, but too far from the bridge. Its range is 2 to 4 hexes.');
      check();
    };
    if (x.one('#l-end')) x.one('#l-end').onclick = async () => {
      if (busy) return;
      busy = true; sel = null;
      x.say("The enemy takes its turn.");
      for (const [id, to] of SCRIPT[turn - 1]) {
        const e = u(id), from = e.at;
        e.at = to; e.cp += dist(from, to); draw();
        await slide(x.root, id, from, to);
      }
      await pause(300);
      turn++; cp = 3; busy = false; draw();
      if (turn > 4) x.no("That was your last turn and the orders aren't done. Tap Start over and try again."); else x.say(`Turn ${turn}. You have 3 CP again.`);
    };
    x.one('#l-again').onclick = () => { if (busy) return; S.units = JSON.parse(START); turn = 1; cp = 3; sel = null; x.say(''); draw(); };
  };
  const check = () => {
    if (goals().every(g => g[1])) {
      x.extra(''); x.map({});
      x.done(`Orders complete in ${plural(turn, 'turn')}. Each Riflemen squad spent 3 CP walking. The mortar kept 1 CP back to set up, or it couldn't fire this round.`);
    } else if (stuck()) x.no("A unit has used its 3 CP and its order isn't done. Tap Start over and plan the route first.");
    else if (!cp) x.say("That's your 3 CP. End your turn.");
  };
  draw();
}

function firingRange(x) {
  let die = 'ai', at = 'gren', busy = false;
  const seen = {}, tasks = [
    ['Hit something that is immune', r => r === 'immune'],
    ['Damage the Panzer IV with no defence roll', (r, d, t) => t === 'pz4' && r === 'auto'],
    ['Make the Grenadiers roll a defence die', (r, d, t) => t === 'gren' && r === 'def'],
    ['Fire High Explosive', (r, d) => d === 'he'],
  ].map(t => ({ text: t[0], test: t[1], ok: false }));
  const WORD = { immune: 'Immune', auto: 'Hits', def: 'Rolls' };
  x.stage(`<div class="l-range">
    <p class="label">Your damage die</p><div class="row">${Object.keys(DMG).map(d => `<button class="l-unit" data-die="${d}"><img src="${ART}die-${d}.webp" alt="" width="52" height="52">${DMG[d]}</button>`).join('')}</div>
    <p class="label">Target</p><div class="row">${Object.entries(TARGETS).map(([k, t]) => `<button class="l-unit" data-at="${k}"><img src="${ART}u-${k}.webp" alt="" width="52" height="52">${t[0]}<small>${t[1]}</small></button>`).join('')}</div>
    <div class="row"><button class="btn" id="l-fire">Fire</button><span id="l-roll" class="l-roll"></span></div>
    <p id="l-out" role="status"></p></div>`);
  x.extra('<ul class="l-goals" id="l-tasks"></ul><div style="overflow-x:auto"><table class="matrix" id="l-matrix"></table></div>');
  const draw = () => {
    x.all('[data-die]').forEach(b => b.setAttribute('aria-pressed', b.dataset.die === die));
    x.all('[data-at]').forEach(b => b.setAttribute('aria-pressed', b.dataset.at === at));
    x.one('#l-tasks').innerHTML = tasks.map(t => `<li class="${t.ok ? 'ok' : ''}">${t.text}</li>`).join('');
    x.one('#l-matrix').innerHTML = `<tr><th>Target</th>${Object.keys(DMG).map(d => `<th><img src="${ART}die-${d}.webp" alt="${DMG[d]}" width="30" height="30"></th>`).join('')}</tr>${Object.entries(TARGETS).map(([k, t]) => `<tr><th>${t[1]}</th>${Object.keys(DMG).map(d => `<td>${seen[d + k] ? WORD[t[3][d]] : '?'}</td>`).join('')}</tr>`).join('')}`;
  };
  x.all('[data-die]').forEach(b => b.onclick = () => { die = b.dataset.die; draw(); });
  x.all('[data-at]').forEach(b => b.onclick = () => { at = b.dataset.at; draw(); });
  x.one('#l-fire').onclick = async () => {
    if (busy) return;
    busy = true;
    const d = die, t = at, r = TARGETS[t][3][d], [name, kind] = TARGETS[t], out = x.one('#l-out'), box = x.one('#l-roll');
    box.innerHTML = ''; out.textContent = '';
    let dmg = 1, msg = '';
    if (r === 'immune') msg = `No effect. A ${kind.toLowerCase()} is immune to ${DMG[d]} damage.`;
    else {
      if (d === 'he') {
        const f = roll(); await tumble(box, [f], v => heDamage(v) > 0); dmg = heDamage(f);
        msg = `The attacker rolls High Explosive: ${['a miss', 'a hit for 1', 'a crit for 2'][dmg]}. `;
        await pause(700);
      }
      if (dmg && r === 'def') {
        const f = roll(); if (box.isConnected) await tumble(box, [f], blocks);
        if (blocks(f)) dmg--;
        msg += `The ${kind.toLowerCase()} rolls 1 defence die: ${FACE_NAME[f]}, ${blocks(f) ? 'so 1 damage is blocked' : 'a fail'}. `;
      }
      if (r === 'auto' && d !== 'he') msg += `No defence die for a ${kind.toLowerCase().replace(/^infantry$/, 'squad in the open')} against ${DMG[d]}. `;
      msg += `${name} ${dmg ? `take ${dmg} damage` : 'take no damage'}.`.replace(/^(Kubelwagen|Panzer IV|Bofors gun) take/, '$1 takes');
    }
    busy = false;
    if (!out.isConnected) return;
    out.textContent = msg;
    seen[d + t] = true;
    tasks.forEach(k => { if (k.test(r, d, t)) k.ok = true; });
    draw();
    if (tasks.every(k => k.ok)) x.done("That's the defence matrix. You don't need to memorize it: it's printed on the back of your tier 3 board. In short, use Anti-Infantry on infantry and Armour Piercing on vehicles.");
  };
  draw();
}

function assign(x) {
  const S = x.S, shots = {};
  let sel = null;
  const draw = () => {
    const lines = [['5,5', '4,7', 'bad'], ...(shots.a ? [['4,7', '5,5']] : []), ...(shots.m ? [['5,8', '5,5', 'dash']] : [])];
    const all = shots.a && shots.m;
    x.map({ lines, marks: sel ? { [S.units.find(u => u.id === sel).at]: 'note' } : {}, targets: all ? {} : Object.fromEntries(S.units.map(u => [u.at, 'quiet'])) }, k => {
      const u = S.units.find(v => v.at === k);
      if (TYPES[u.type].side === 'us') {
        if (u.id === 'b') { x.no('These Riflemen have range 2, and the nearest Grenadiers are 3 hexes away. They have no shot.'); return; }
        if (shots[u.id]) { x.say('That unit has its target already.'); return; }
        sel = u.id; x.say(`${TYPES[u.type].name} selected. Tap a target.`); draw(); return;
      }
      if (!sel) { x.no('Tap one of your own units first.'); return; }
      if (u.id === 'h') { x.no("Those Grenadiers are out of range."); return; }
      shots[sel] = true; sel = null; draw();
      if (shots.a && shots.m) x.done('Two units on one squad. Concentrating fire is how you break through.'); else x.say('Good. Now the other unit.');
    });
  };
  draw();
}

function shop(x) {
  const S = x.S;
  const UNITS = { rifle: { mp: 4 }, mortar: { mp: 4 }, jeep: { mp: 2, fu: 1 } };
  const UPS = [['xp-ap', 'Riflemen: Armour Piercing die', 'ap', { xp: 2 }], ['mu-ap', 'Riflemen: Armour Piercing die', 'ap', { mu: 3 }], ['xp-ai', 'Riflemen: Anti-Infantry die', 'ai', { xp: 2 }], ['mu-ai', 'Riflemen: Anti-Infantry die', 'ai', { mu: 3 }]];
  const can = o => Object.entries(o).every(([k, n]) => S.stock[k] >= n);
  const pay = o => Object.entries(o).forEach(([k, n]) => { S.stock[k] -= n; });
  let placing = null, bought = 0, over = false;
  const draw = () => {
    x.map({ targets: placing ? Object.fromEntries(SPAWN.filter(k => !S.units.some(u => u.at === k)).map(k => [k, 'go'])) : {} }, k => {
      S.units.push(U('n' + S.units.length, placing, k)); placing = null; bought++; x.say('New units always appear in your Spawn Area.'); draw();
    });
    const ready = bought && S.ups.length && !placing;
    x.extra(over ? '' : `<p class="l-purse">${price({ mp: S.stock.mp, mu: S.stock.mu, fu: S.stock.fu, xp: S.stock.xp })}</p>
      ${placing ? '<p><strong>Tap a bright hex in the back row to place it.</strong></p>' : `<div class="l-shop">${Object.entries(UNITS).map(([t, o]) => `<button data-buy="${t}" ${can(o) ? '' : 'disabled'}><img src="${ART}u-${t}.webp" alt="" width="52" height="52"><span>${TYPES[t].name}<small>New unit</small></span>${price(o)}</button>`).join('')}
      ${UPS.map(([id, t, d, o]) => `<button data-up="${id}" ${can(o) && !S.ups.some(u => u.startsWith(id.slice(0, 2))) ? '' : 'disabled'}><img src="${ART}die-${d}.webp" alt="" width="52" height="52"><span>${t}<small>${S.ups.includes(id) ? 'Bought' : 'Upgrade'}</small></span>${price(o)}</button>`).join('')}</div>
      ${ready ? '<button class="btn" id="l-pass">Done buying</button>' : ''}`}`);
    x.all('[data-buy]').forEach(b => b.onclick = () => { placing = b.dataset.buy; pay(UNITS[placing]); draw(); x.one('.l-map').scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' }); });
    x.all('[data-up]').forEach(b => b.onclick = () => { const up = UPS.find(v => v[0] === b.dataset.up); pay(up[3]); S.ups.push(up[0]); x.say("You put that die in the squad's tray, and it fires every round from now on."); draw(); });
    if (x.one('#l-pass')) x.one('#l-pass').onclick = () => {
      over = true; draw();
      x.done(`Done. You have ${S.stock.mp} Manpower, ${S.stock.mu} munitions and ${S.stock.fu} fuel left, and they carry over to next round. Each squad can buy one XP upgrade and one Munitions upgrade.`);
    };
  };
  draw();
}

function drive(x) {
  const S = x.S, start = JSON.stringify(S.units);
  let cp = 3;
  const j = () => S.units[0];
  const draw = () => {
    const u = j(), free = u.speed ? 1 : 0, go = reach(S, u, cp + free), targets = {};
    Object.entries(go).forEach(([k, n]) => { targets[k] = n - free; });
    const there = u.at === '1,4';
    x.map({ targets: there ? {} : targets, marks: { '1,4': 'note' } }, async k => {
      const cost = targets[k], from = u.at;
      u.at = k; u.speed = false; u.cp += cost; cp -= cost; draw();
      await slide(x.root, 'j', from, k);
      if (k === '1,4') { S.flags[k] = 'us'; x.extra(''); x.map({}); x.done('Four hexes in one turn: one free, three paid. In the Supply phase the Jeep captures the star.'); } else if (!cp) x.no("Out of CP, and not on the star. Tap Start over."); else x.say(`${cp} CP left.`);
    });
    if (!there) {
      x.extra(`<div class="row l-turn"><span>${u.speed ? 'Speed Die ready' : 'Speed Die used'}</span>${u.speed ? `<img class="die" src="${ART}die-speed.webp" alt="" width="34" height="34">` : ''}<span class="cubes" role="img" aria-label="${cp} command points left">${[0, 1, 2].map(i => `<i class="${i < cp ? '' : 'off'}"></i>`).join('')}</span></div><div class="row"><button class="btn alt" id="l-again">Start over</button></div>`);
      x.one('#l-again').onclick = () => { S.units = JSON.parse(start); cp = 3; x.say(''); draw(); };
    }
  };
  draw();
}

/* ---------- pages ---------- */
/* board state at the start of each step played this visit, so players can step back and forth */
const played = {};
let openAtEnd = false;
const copy = o => JSON.parse(JSON.stringify(o));
function view(app, arg, { load, save, secHref }) {
  const done = new Set(load('learn', []));
  const i = LESSONS.findIndex(l => l.id === arg);
  if (arg === 'graduate') return graduate(app, done);
  if (i < 0) return list(app, done);
  const L = LESSONS[i], mem = played[L.id] = played[L.id] || { states: [], solved: 0 };
  let S = L.state(), at = 0, run = 0, moved = false;
  if (openAtEnd && mem.states.length === L.steps.length) { at = L.steps.length - 1; S = copy(mem.states[at]); }
  openAtEnd = false;
  app.innerHTML = `<div class="learn"><div class="l-top"><a href="#/learn">All lessons</a><span class="small muted">Lesson ${i + 1} of ${LESSONS.length}</span></div>
    <div class="l-grid"><section class="panel l-brief"><h1>${L.title}</h1><div class="l-dots" id="l-dots" role="img"></div><div id="l-text"></div><p id="l-msg" role="status"></p><div class="row l-nav"><button class="btn alt" id="l-back">Back</button><span id="l-next"></span></div></section>
    <div class="l-play"><div id="l-stage"></div><div id="l-extra" class="panel"></div></div></div>
    <p class="small muted">First Game Rules. Full text: <a href="${secHref(L.rule)}">rule ${L.rule}</a>.</p></div>`;
  const q = s => app.querySelector(s), stage = q('#l-stage'), extra = q('#l-extra'), msg = q('#l-msg'), next = q('#l-next');
  const toTop = el => { const r = el.getBoundingClientRect(); if (r.top < 56 || r.bottom > innerHeight) q('.l-brief').scrollIntoView({ block: 'start', behavior: reduced ? 'auto' : 'smooth' }); };
  const show = (t, cls) => { msg.className = cls; msg.innerHTML = t || ''; if (cls === 'no') toTop(msg); };
  const finish = () => {
    done.add(L.id); save('learn', [...done]);
    leave();
  };
  const leave = () => {
    location.hash = LESSONS[i + 1] ? `#/learn/${LESSONS[i + 1].id}` : '#/learn/graduate';
  };
  const base = {
    root: app, one: q, all: s => [...app.querySelectorAll(s)],
    stage(html) { stage.innerHTML = html; },
    extra(html) { extra.innerHTML = html; extra.hidden = !html; },
    map(opts, onHex) {
      stage.innerHTML = mapSvg(S, opts);
      if (!onHex) return;
      stage.querySelectorAll('[data-hex]').forEach(h => {
        h.onclick = () => onHex(h.dataset.hex);
        h.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onHex(h.dataset.hex); } };
      });
    },
    button(label, fn) {
      extra.hidden = false;
      extra.innerHTML = `<div class="row"><button class="btn" id="l-do">${label}</button><span class="l-roll" id="l-roll"></span></div>`;
      q('#l-do').onclick = e => { e.target.disabled = true; fn(q('#l-roll')); };
    },
    say: t => show(t, 'say'),
    no: t => show(t, 'no'),
    done(t) { show(t, 'yes'); base.next(); },
    next() {
      const last = at === L.steps.length - 1;
      mem.solved = Math.max(mem.solved, at + 1);
      next.innerHTML = `<button class="btn">${last ? (LESSONS[i + 1] ? 'Next lesson' : 'Finish training') : 'Continue'}</button>`;
      next.firstChild.onclick = () => { if (last) finish(); else go(at + 1, S); };
      if (!msg.innerHTML) msg.className = 'skip';
      if (msg.className === 'yes') toTop(next);
    },
  };
  const go = (n, state) => { at = n; S = copy(state); moved = true; step(); };
  /* each step gets its own handle, which goes dead when the player leaves mid-roll */
  const handle = () => {
    const mine = ++run, live = () => mine === run && stage.isConnected, x = { S };
    for (const [k, v] of Object.entries(base)) x[k] = typeof v === 'function' ? (...args) => (live() ? v(...args) : undefined) : v;
    x.one = s => (live() && q(s)) || document.createElement('i');
    x.all = s => (live() ? base.all(s) : []);
    return x;
  };
  q('#l-back').onclick = () => {
    if (at) go(at - 1, mem.states[at - 1]);
    else { openAtEnd = true; location.hash = `#/learn/${LESSONS[i - 1].id}`; }
  };
  const step = () => {
    const x = handle();
    mem.states[at] = copy(S);
    show('', ''); x.extra('');
    const last = at === L.steps.length - 1;
    next.innerHTML = '';
    if (mem.solved > at && (last || mem.states[at + 1])) {
      next.innerHTML = '<button class="btn alt">Forward</button>';
      next.firstChild.onclick = () => { if (last) leave(); else go(at + 1, mem.states[at + 1]); };
    }
    q('#l-back').hidden = !at && !i;
    q('#l-back').textContent = at ? 'Back' : 'Previous lesson';
    const s = L.steps[at];
    q('#l-text').innerHTML = `<p>${s.say}</p>`;
    q('#l-dots').innerHTML = L.steps.map((_, n) => `<i class="${n < at ? 'ok' : n === at ? 'on' : ''}"></i>`).join('');
    q('#l-dots').setAttribute('aria-label', `Step ${at + 1} of ${L.steps.length}`);
    if (moved) q('.l-brief').scrollIntoView({ block: 'start', behavior: reduced ? 'auto' : 'smooth' });
    s.run(x);
  };
  step();
}
function list(app, done) {
  const first = LESSONS.find(l => !done.has(l.id));
  app.innerHTML = `<div class="learn"><div class="panel l-hero"><h1>Learn to play</h1>
    <p>Twelve short lessons you play on the real Moro River board. You move squads, roll dice and spend resources as the US against the Wehrmacht, using the First Game Rules. No setup, and no rulebook needed.</p>
    <div class="row"><a class="btn" href="#/learn/${(first || LESSONS[0]).id}">${done.size ? (first ? 'Continue training' : 'Play it again') : 'Start training'}</a>${done.size ? `<span>${done.size} of ${LESSONS.length} done</span>` : ''}</div></div>
    <ol class="l-list">${LESSONS.map((l, n) => `<li><a href="#/learn/${l.id}" class="${done.has(l.id) ? 'ok' : ''}"><b>${done.has(l.id) ? '✓' : n + 1}</b><span>${l.title}<small>${l.blurb}</small></span></a></li>`).join('')}</ol></div>`;
}
function graduate(app, done) {
  const left = LESSONS.filter(l => !done.has(l.id));
  app.innerHTML = `<div class="learn"><div class="panel l-hero"><h1>${left.length ? 'Nearly there' : 'Training complete'}</h1>
    <p>${left.length ? `You still have ${plural(left.length, 'lesson')} to go: ${left.map(l => `<a href="#/learn/${l.id}">${l.title}</a>`).join(', ')}.` : 'You know enough to play your first game.'}</p></div>
    <div class="panel"><h2 style="margin-top:0">Your first game</h2><ol>
      <li>Lay out the two <a href="#/maps/09-1">Moro River</a> panels and the resource tokens.</li>
      <li>Set income to 1 Manpower, 1 munitions and 1 fuel. Set stockpiles to 4 Manpower, 2 munitions and 3 fuel. VP starts at 0.</li>
      <li>Turn your tier 2 and 3 boards face down.</li>
      <li>Each player rolls three damage dice. Most green faces goes first, and black faces break ties.</li>
      <li>Place three infantry squads each. The team going second places first.</li>
      <li>Play to 18 VP, with the <a href="#/turn">turn guide</a> open on your phone.</li></ol></div>
    <div class="panel"><h2 style="margin-top:0">Save for later</h2><p>The full game adds these. Leave them out until the basics feel easy.</p><ul>
      <li><a href="#/rules/s/4.0.1">Operations deck</a>: the number of turns changes each round.</li>
      <li><a href="#/rules/s/4.1.4">Firing arcs and Overwatch</a>: weapon teams face one way, and machine guns hurt infantry that walk into their arc.</li>
      <li><a href="#/rules/s/4.2">Retreat</a> and <a href="#/rules/s/6.0">Assault</a>.</li>
      <li><a href="#/rules/s/5.7">Frontal armour</a> on heavy vehicles.</li>
      <li><a href="#/rules/s/8.0">Commanders</a>. The rulebook lists one per faction that suits a first game.</li></ul></div>
    <div class="row"><a class="btn" href="#/turn">Open the turn guide</a><a class="btn" href="#/factions">Pick a faction</a><a class="btn" href="#/learn">All lessons</a></div></div>`;
}
window.Learn = { view, lessons: LESSONS.map(l => l.id), art: ['board', 'hq', 'die-ai', 'die-ap', 'die-he', 'die-flame', 'die-speed', 'die-none', 'st-pin', 'st-nofire', 'res-mp', 'res-mu', 'res-fu', 'res-vp', 'u-rifle', 'u-mortar', 'u-jeep', 'u-gren', 'u-mg', 'u-kubel', 'u-pz4', 'u-bofors'].map(n => `${ART}${n}.webp`) };
})();
