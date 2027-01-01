(() => {
'use strict';
const { rules: R, factions: F, commanders: C, maps: M, guide: G } = window.DATA;
const app = document.getElementById('app');

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const load = (k, d) => { try { const v = localStorage.getItem('coh.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } };
const save = (k, v) => { try { localStorage.setItem('coh.' + k, JSON.stringify(v)); } catch (e) { /* private mode */ } };
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const uniq = a => [...new Set(a)];

const FAC = { us: 'US Forces', wm: 'Wehrmacht', uk: 'British', su: 'Soviet', okw: 'OKW', uni: 'Universal' };
const SETS = { Core: 'Core and faction sets', ECC: 'Elite Commanders', ERP: 'Eastern Reinforcements', StuG: 'StuG Pack', Path: 'Pathfinder Pack', LsBr: 'Lost Brigades', Universal: 'Universal' };
const BOXES = ['Core', 'LMP', 'Core x2', 'LMP x2'];
const pageImg = (book, p) => `img/pages/${book}${String(p).padStart(2, '0')}.webp`;
const secHref = n => `#/rules/s/${n}`;
const res = m => `<span class="res" aria-label="Manpower ${m.mp}, munitions ${m.mu}, fuel ${m.fu}"><b class="mp" title="Manpower">${m.mp}</b><b class="mu" title="Munitions">${m.mu}</b><b class="fu" title="Fuel">${m.fu}</b></span>`;

/* ---------- image viewer ---------- */
const lb = $('#lightbox'), lbImg = $('#lb-img');
let lbList = [], lbAt = 0, lbFrom = null;
function showLb(i) {
  lbAt = (i + lbList.length) % lbList.length;
  lbImg.src = lbList[lbAt];
  lb.classList.remove('zoomed');
  $('#lb-prev').hidden = $('#lb-next').hidden = lbList.length < 2;
}
function closeLb() { lb.hidden = true; document.body.style.overflow = ''; if (lbFrom) lbFrom.focus(); }
document.addEventListener('click', e => {
  const z = e.target.closest('[data-zoom]');
  if (!z) return;
  lbFrom = z;
  const group = z.closest('[data-group]') || app;
  lbList = $$('[data-zoom]', group).map(x => x.dataset.zoom);
  lb.hidden = false;
  document.body.style.overflow = 'hidden';
  showLb(lbList.indexOf(z.dataset.zoom));
  $('#lb-close').focus();
});
$('#lb-close').onclick = closeLb;
$('#lb-prev').onclick = () => showLb(lbAt - 1);
$('#lb-next').onclick = () => showLb(lbAt + 1);
$('#lb-zoom').onclick = () => lb.classList.toggle('zoomed');
lbImg.onclick = () => lb.classList.toggle('zoomed');
document.addEventListener('keydown', e => {
  if (lb.hidden) return;
  if (e.key === 'Escape') closeLb();
  if (e.key === 'ArrowLeft') showLb(lbAt - 1);
  if (e.key === 'ArrowRight') showLb(lbAt + 1);
});
const zoom = (src, alt, thumb = src) => `<button class="zoom" data-zoom="${src}"><img src="${thumb}" alt="${esc(alt)}" loading="lazy"></button>`;
const pageStrip = (book, pages) => `<div class="pages" data-group>${pages.map(p => `<button data-zoom="${pageImg(book, p)}" aria-label="Open booklet page ${p - 1}"><img src="${pageImg(book, p)}" alt="Booklet page ${p - 1}" loading="lazy" width="150" height="150"></button>`).join('')}</div>`;

/* ---------- search ---------- */
const INDEX = [
  { type: 'Lesson', title: 'Learn to play', text: 'Hands-on tutorial for new players: how to play, first game, basic training, beginner.', href: '#/learn' },
  ...R.sections.map(s => ({ type: 'Rule', title: `${s.n} ${s.t}`, text: s.body.map(b => b[1]).join(' '), href: secHref(s.n) })),
  ...R.glossary.map(g => ({ type: 'Glossary', title: g.t, text: g.d, href: `#/rules/az/${encodeURIComponent(g.t)}` })),
  ...C.map(c => ({ type: 'Commander', title: `${c.name} (${FAC[c.f]})`, text: `${c.tiers.join(', ')}. ${c.faq}`, href: `#/commanders/${c.id}` })),
  ...F.map(f => ({ type: 'Faction guide', title: f.name, text: f.guide.map(b => b[1]).join(' '), href: `#/factions/${f.id}` })),
  ...M.missions.map(m => ({ type: 'Map', title: m.name, text: `${m.players} ${m.box} ${m.panels.join(' ')} ${m.note}`, href: `#/maps/${m.id}` })),
  ...G.flatMap(c => c.sections.map(([id, t]) => ({ type: 'Strategy', title: t, text: `${c.name} strategy guide`, href: `#/strategy/${c.id}/${id}` }))),
];
function search(q) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length || q.trim().length < 2) return [];
  return INDEX.map(d => {
    const t = d.title.toLowerCase(), x = d.text.toLowerCase();
    if (!words.every(w => t.includes(w) || x.includes(w))) return null;
    let score = words.reduce((n, w) => n + (t.includes(w) ? 20 : 0) + Math.min(x.split(w).length - 1, 8), 0);
    if (t.includes(q.toLowerCase().trim())) score += 50;
    return { ...d, score };
  }).filter(Boolean).sort((a, b) => b.score - a.score);
}
function mark(text, words) {
  if (!words.length) return esc(text);
  const re = new RegExp('(' + words.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')', 'gi');
  return text.split(re).map((part, i) => i % 2 ? `<mark>${esc(part)}</mark>` : esc(part)).join('');
}
function snippet(text, words) {
  const i = Math.max(0, Math.min(...words.map(w => { const at = text.toLowerCase().indexOf(w); return at < 0 ? 1e9 : at; })));
  const from = i > 1e8 ? 0 : Math.max(0, i - 60);
  return (from ? '... ' : '') + text.slice(from, from + 180) + (text.length > from + 180 ? ' ...' : '');
}
function bindSearch(input, out) {
  const run = () => {
    const q = input.value, words = q.toLowerCase().split(/\s+/).filter(Boolean), hits = search(q);
    save('q', q);
    out.innerHTML = q.trim().length < 2 ? '' : `<p class="muted">${hits.length} result${hits.length === 1 ? '' : 's'}</p>` +
      hits.slice(0, 60).map(h => `<a class="tile" style="margin-bottom:.5rem" href="${h.href}"><span class="badge">${h.type}</span><h3>${mark(h.title, words)}</h3><span class="small">${mark(snippet(h.text, words), words)}</span></a>`).join('');
  };
  input.addEventListener('input', run);
  run();
}

/* ---------- views ---------- */
const views = {};

views[''] = () => {
  app.innerHTML = `
  <section class="banner">
    <img src="img/home/hero.webp" width="1600" height="911" alt="A US soldier points past a Sherman tank while a dive bomber attacks">
    <div class="banner-text"><h1>Company of Heroes</h1><p>Board game field manual</p></div>
  </section>
  <div class="panel hero"><p>Look up a rule, pick a map or check a commander without leaving the table.</p>
    <input type="search" id="q" placeholder="Search rules, commanders, maps" aria-label="Search everything"><div id="hits"></div></div>
  <div class="grid home">
    ${[['learn', 'Learn to play', 'New here? Twelve hands-on lessons on the real board.', 'img/learn/board.webp'],
      ['rules', 'Rules', `By section, A to Z, or search. ${R.glossary.length} glossary terms.`, pageImg('r', 1)],
      ['turn', 'Turn guide', 'Step through each round and tick off the phases.', 'img/home/table.webp'],
      ['factions', 'Factions', 'Guides, unit boards, Lost Brigades and aircraft.', F[0].boards[0].img],
      ['commanders', 'Commanders', `${C.length} commander boards, filtered by faction and set.`, C[0].img],
      ['maps', 'Maps', `${M.missions.length} missions with stockpiles and setup notes.`, M.missions[0].img],
      ['strategy', 'Strategy', "Stefan Sasse's guide to play, factions, commanders and maps.", 'img/home/table.webp'],
      ['aid', 'Player aid', 'View or download the two-sided reference.', 'img/pages/aid1.webp'],
      ['resources', 'Resources', 'Videos, 3D prints, painting, player finder and a timer.', 'img/home/box.webp']]
      .map(([h, t, d, img]) => `<a class="tile" href="#/${h}"><img class="thumb" src="${img}" alt="" loading="lazy"><h3>${t}</h3><p>${d}</p></a>`).join('')}
  </div>
  <div class="panel about-game">
    <img src="img/home/box.webp" width="700" height="702" alt="Company of Heroes board game, 2nd edition box cover" loading="lazy">
    <div><h2>The game</h2><p>Company of Heroes is a Second World War tactics board game from Bad Crow Games, based on the video game. Teams fight over capture points, spend manpower, munitions and fuel, and bring in units and commander abilities as the battle goes on.</p>
      <p><a class="btn" href="https://badcrowgames.com/company-of-heroes/" target="_blank" rel="noopener">Official game page</a></p></div>
  </div>`;
  bindSearch($('#q'), $('#hits'));
};

/* rules */
function rulesShell(mode, inner) {
  app.innerHTML = `<div class="row">
    ${[['', 'By section'], ['az', 'A to Z'], ['search', 'Search'], ['ref', 'Quick tables']].map(([m, t]) => `<a class="btn" ${mode === m ? 'aria-current="page" style="border-color:var(--brass);background:var(--brass);color:#1d2016"' : ''} href="#/rules${m ? '/' + m : ''}">${t}</a>`).join('')}
    </div>${inner}`;
}
function ruleBody(body) {
  const out = [];
  let list = '';
  const close = () => { if (list) { out.push(`</${list}>`); list = ''; } };
  for (const [kind, text, lead] of body) {
    const num = kind === 'p' && /^(\d{1,2})\.\s+(.*)$/.exec(text);
    const dot = kind === 'p' && /^•\s*(.*)$/.exec(text);
    if (num || dot) {
      const tag = num ? 'ol' : 'ul';
      if (list !== tag) { close(); out.push(num ? `<ol start="${num[1]}">` : '<ul>'); list = tag; }
      out.push(`<li>${esc(num ? num[2] : dot[1])}</li>`);
      continue;
    }
    close();
    if (kind === 'h') out.push(`<h3>${esc(text)}</h3>`);
    else if (kind === 'r') out.push(`<h3 class="resources">${[['mp', 'Manpower'], ['fu', 'Fuel'], ['mu', 'Munitions'], ['vp', 'Victory']].map(([c, n]) => `<span class="${c}">${n}</span>`).join(' ')}</h3>`);
    else if (kind === 'n') out.push(`<p class="callout">${esc(text)}</p>`);
    else if (lead && text.startsWith(lead)) out.push(`<p><strong>${esc(lead)}</strong>${esc(text.slice(lead.length))}</p>`);
    else out.push(`<p>${esc(text)}</p>`);
  }
  close();
  return out.join('');
}
views.rules = (mode, arg) => {
  if (mode === 'az') return rulesAZ(arg);
  if (mode === 'search') {
    rulesShell('search', '<div class="panel"><h1>Search</h1><input type="search" id="q" placeholder="Try: smoke, assault, camouflage" aria-label="Search"><div id="hits"></div></div>');
    const q = $('#q'); q.value = load('q', ''); bindSearch(q, $('#hits')); q.focus();
    return;
  }
  if (mode === 'ref') return rulesRef();
  const s = R.sections.find(x => x.n === arg);
  const at = s ? R.sections.indexOf(s) : -1;
  const toc = `<div class="panel toc">${R.chapters.map(([n, t]) => {
    const kids = R.sections.filter(x => x.n.split('.')[0] === n);
    return `<details ${s && s.n.split('.')[0] === n ? 'open' : ''}><summary><span class="secnum">${n}</span>${t}</summary>${kids.map(k => `<a href="${secHref(k.n)}" ${s === k ? 'aria-current="page"' : ''}><span class="secnum">${k.n}</span>${esc(k.t)}</a>`).join('')}</details>`;
  }).join('')}</div>`;
  let body = '<div class="panel"><h1>Rules</h1><p>Pick a section. Each one has its text and the matching rulebook pages, which carry the diagrams and icons.</p><p class="muted small">Source: rulebook 2.07.</p></div>';
  if (s) {
    body = `<article class="panel"><h1><span class="secnum">${s.n}</span>${esc(s.t)}</h1>
      <p class="muted small">Rulebook page${s.pages.length > 1 ? 's' : ''} ${s.pages.map(p => p - 1).join(', ')}. Tap a page for diagrams and icons.</p>
      ${pageStrip('r', s.pages)}
      <div class="rule-text">${ruleBody(s.body)}</div>
      <div class="row">${at > 0 ? `<a class="btn" href="${secHref(R.sections[at - 1].n)}">‹ ${R.sections[at - 1].n}</a>` : ''}${at < R.sections.length - 1 ? `<a class="btn" href="${secHref(R.sections[at + 1].n)}">${R.sections[at + 1].n} ›</a>` : ''}</div></article>`;
  }
  rulesShell('', `<div class="rules-layout">${toc}<div id="sec">${body}</div></div>`);
  if (s && matchMedia('(max-width:819px)').matches) $('#sec').scrollIntoView();
};
function rulesAZ(arg) {
  const term = arg ? decodeURIComponent(arg) : '';
  const items = [
    ...R.glossary.map(g => ({ t: g.t, d: g.d, page: g.page })),
    ...R.sections.map(s => ({ t: s.t, sec: s.n })),
  ].sort((a, b) => a.t.localeCompare(b.t));
  const letterOf = t => /^[a-z]/i.test(t) ? t[0].toUpperCase() : '#';
  const letters = uniq(items.map(i => letterOf(i.t)));
  rulesShell('az', `<div class="panel"><h1>A to Z</h1><input type="search" id="f" placeholder="Filter terms" aria-label="Filter terms"><div class="az">${letters.map(l => `<button class="chip" data-l="${l}">${l}</button>`).join('')}</div><div id="list"></div></div>`);
  const draw = filter => {
    const f = filter.toLowerCase();
    const shown = items.filter(i => i.t.toLowerCase().includes(f));
    $('#list').innerHTML = uniq(shown.map(i => letterOf(i.t))).map(l => `<h2 id="l-${l}">${l}</h2><dl>${shown.filter(i => letterOf(i.t) === l).map(i => i.sec
      ? `<dt><a href="${secHref(i.sec)}">${esc(i.t)}</a> <span class="badge">section ${i.sec}</span></dt>`
      : `<dt data-term="${esc(i.t)}">${esc(i.t)}</dt><dd>${esc(i.d)}</dd>`).join('')}</dl>`).join('') || '<p>No terms match.</p>';
  };
  draw('');
  $('#f').oninput = e => draw(e.target.value);
  $$('[data-l]').forEach(b => b.onclick = () => { $('#f').value = ''; draw(''); document.getElementById('l-' + b.dataset.l).scrollIntoView(); });
  if (term) { const el = $$('[data-term]').find(x => x.dataset.term === term); if (el) { el.scrollIntoView({ block: 'center' }); el.innerHTML = `<mark>${esc(term)}</mark>`; } }
}
function rulesRef() {
  const D = 'Defence die', N = 'Immune', n = 'No die';
  const rows = [['Infantry (green)', n, D, n, n], ['Light vehicle (yellow)', D, n, D, n], ['Heavy vehicle (red)', N, D + '*', D, N], ['Emplacement (purple)', D, n, n, n], ['Building', N, N, n, n]];
  const ice = [['Infantry', 0, 1, 1, 0], ['Light vehicle', 0, 1, 1, 2], ['Heavy vehicle', 0, 1, 2, 3], ['Emplacement', 0, 1, 1, 1]];
  const head = '<tr><th>Target</th><th>Anti-infantry</th><th>Armour piercing</th><th>High explosive</th><th>Flame</th></tr>';
  const table = r => `<div style="overflow-x:auto"><table class="matrix">${head}${r.map(x => `<tr><th>${x[0]}</th>${x.slice(1).map(v => `<td>${v === 0 ? '-' : v}</td>`).join('')}</tr>`).join('')}</table></div>`;
  rulesShell('ref', `<div class="panel"><h1>Quick tables</h1><h2>Resistance defence matrix</h2>${table(rows)}<p class="small muted">* See <a href="${secHref('5.7')}">5.7 frontal armour</a>. Full rules in <a href="${secHref('5.5')}">5.5</a>.</p>
    <h2>Ice checks (damage dice per symbol)</h2>${table(ice)}<p class="small muted">See <a href="${secHref('10.4')}">10.4 ice rules</a>.</p>
    <h2>Icons</h2><div data-group class="boards">${zoom(pageImg('r', 36), 'Icon reference from the back of the rulebook')}</div></div>`);
}

/* learn to play */
views.learn = id => Learn.view(app, id, { load, save, secHref });

/* turn guide */
const PHASES = [
  ['Maneuver phase', [
    ['Turn order: the first team alternates each round. Full game: first team draws and picks an Operation.', '4.0'],
    ['Spend command points, alternating teams (3 per player per turn). Each hex moved costs 1 CP.', '4.1'],
    ['Infantry retreats, in team order.', '4.2', true]]],
  ['Damage phase', [
    ['Machine guns assign damage and pins.', '4.1.3'],
    ['Neutralize, assign all other damage, collect XP.', '5.0.1'],
    ['Defender rolls defence dice.', '5.4'],
    ['Apply the remaining damage.', '5.0.3'],
    ['Remove destroyed units, collect XP and VP.', '7.5'],
    ['Resolve assaults.', '6.0', true]]],
  ['Supply phase', [
    ['Neutralize, capture flags and adjust incomes.', '7.1'],
    ['Collect resources into stockpiles.', '7.2'],
    ['Check the VP end game trigger.', '7.3'],
    ['Spend: upgrades, new units, tier buildings.', '7.4'],
    ['Remove retreat and pin dice, then reinforce and repair.', '7.6']]],
];
const PHASE_ART = {
  'Maneuver phase': ['img/guide/rb-movement.webp', '4.1'],
  'Damage phase': ['img/guide/rb-assault.webp', '5.0.1'],
  'Supply phase': ['img/guide/rb-controlling-points.webp', '7.2'],
};
views.turn = () => {
  let walk = false;
  const st = Object.assign({ round: 1, full: true, done: [], len: 1, team: false }, load('turn', {}));
  const draw = () => {
    save('turn', st);
    const trigger = (st.team ? [21, 24, 27] : [18, 21, 24])[st.len];
    app.innerHTML = `<div class="panel"><h1>Turn guide</h1>
      <div class="row"><span class="round">Round ${st.round}</span></div>
      <div class="row"><span class="label">Rules</span><button class="chip" data-a="first" aria-pressed="${!st.full}">First game</button><button class="chip" data-a="full" aria-pressed="${st.full}">Full game</button></div>
      <div class="row"><span class="label">Game</span><button class="chip" data-a="solo" aria-pressed="${!st.team}">1 vs 1</button><button class="chip" data-a="team" aria-pressed="${st.team}">Team</button>
        ${['Short', 'Medium', 'Long'].map((l, i) => `<button class="chip" data-len="${i}" aria-pressed="${st.len === i}">${l}</button>`).join('')}</div>
      <p>Game ends at <strong>${trigger} VP</strong>. Some missions set their own trigger.</p></div>
      <div class="walk"><button class="btn" id="walk" aria-expanded="${walk}" aria-controls="anim">${walk ? 'Hide walkthrough' : '▶ Watch the walkthrough'}</button></div>
      <div class="panel anim" id="anim" ${walk ? '' : 'hidden'}></div>
      <h2>Checklist</h2>
      ${PHASES.map(([name, steps]) => `<div class="panel phase"><div class="phase-head"><img src="${PHASE_ART[name][0]}" alt="" loading="lazy">${stepIcon(PHASE_ART[name][1])}<h2>${name}</h2></div>${steps.filter(s => st.full || !s[2]).map(s => {
        const id = s[1] + name;
        return `<label class="step ${st.done.includes(id) ? 'done' : ''}"><input type="checkbox" data-id="${id}" ${st.done.includes(id) ? 'checked' : ''}><span class="medal">${stepIcon(s[1])}</span><span>${s[0]} <a href="${secHref(s[1])}">${s[1]}</a></span></label>`;
      }).join('')}</div>`).join('')}
      <div class="row"><button class="btn" data-a="next">Next round</button><button class="btn" data-a="reset">New game</button></div>`;
    const play = () => TurnAnim.mount($('#anim'), { full: st.full, trigger, ruleHref: secHref });
    if (walk) play();
    $('#walk').onclick = e => {
      walk = !walk;
      e.target.textContent = walk ? 'Hide walkthrough' : '▶ Watch the walkthrough';
      e.target.setAttribute('aria-expanded', walk);
      $('#anim').hidden = !walk;
      if (walk) { TurnAnim.start(); play(); } else { TurnAnim.stop(); $('#anim').innerHTML = ''; }
    };
    $$('[data-id]').forEach(c => c.onchange = () => { st.done = c.checked ? [...st.done, c.dataset.id] : st.done.filter(x => x !== c.dataset.id); c.closest('.step').classList.toggle('done', c.checked); save('turn', st); });
    $$('[data-len]').forEach(b => b.onclick = () => { st.len = +b.dataset.len; draw(); });
    $$('[data-a]').forEach(b => b.onclick = () => {
      const a = b.dataset.a;
      if (a === 'first') st.full = false;
      if (a === 'full') st.full = true;
      if (a === 'solo') st.team = false;
      if (a === 'team') st.team = true;
      if (a === 'next') { st.round++; st.done = []; }
      if (a === 'reset') { if (!confirm('Start a new game? The round counter goes back to 1.')) return; st.round = 1; st.done = []; }
      draw();
      if (a === 'next') scrollTo(0, 0);
    });
  };
  draw();
};

/* factions */
views.factions = id => {
  const f = F.find(x => x.id === id);
  if (!f) {
    app.innerHTML = `<h1>Factions</h1><div class="grid">${F.map(x => `<a class="tile" href="#/factions/${x.id}"><img class="shot" src="${x.boards[0].img}" alt=""><h3>${x.name}</h3><p class="small">${esc(x.guide[1][1])}</p></a>`).join('')}</div>`;
    return;
  }
  const n = C.filter(c => c.f === f.id).length;
  const list = /^\d\.\s/;
  app.innerHTML = `<p><a href="#/factions">‹ All factions</a></p>
  <article class="panel"><h1>${f.name}</h1>
    <div class="row"><a class="btn" href="#/commanders?f=${f.id}">${n} commanders</a><button class="btn" data-go="boards">Unit boards</button><button class="btn" data-go="brigades">Lost Brigades</button><button class="btn" data-go="planes">Aircraft</button></div>
    ${f.guide.map(b => b[0] === 'h' ? `<h3>${esc(b[1])}</h3>` : `<p ${list.test(b[1]) ? 'style="padding-left:1.2rem"' : ''}>${esc(b[1])}</p>`).join('')}
    <h2 id="boards">Unit boards</h2><div class="boards" data-group>${f.boards.map(b => `<figure style="margin:0">${zoom(b.img, b.t)}<figcaption class="small">${b.t}</figcaption></figure>`).join('')}</div>
    <h2 id="brigades">Lost Brigades</h2><p class="small muted">See <a href="${secHref('9.0')}">rule 9.0</a>.</p><div class="boards" data-group>${f.brigades.map(b => zoom(b, f.name + ' Lost Brigade cards')).join('')}</div>
    <h2 id="planes">Aircraft</h2><div class="boards" data-group>${f.planes.map(b => zoom(b, f.name + ' aircraft card')).join('')}</div>
    <h2>Faction booklet pages</h2>${pageStrip('f', f.pages)}
  </article>`;
  $$('[data-go]').forEach(b => b.onclick = () => document.getElementById(b.dataset.go).scrollIntoView({ behavior: 'smooth' }));
};

/* strategy guide by Stefan Sasse, one HTML file per category */
views.strategy = async (cat, sec) => {
  const c = G.find(x => x.id === cat) || G[0];
  const subs = c.sections.filter(s => s[2] === 2);
  app.innerHTML = `<div class="panel" id="top"><h1>Strategy guide</h1>
    <p class="small">By Stefan Sasse, used with his permission. <a href="https://boardgamegeek.com/filepage/300115/coh2-strategy-guide" target="_blank" rel="noopener">Original on BoardGameGeek</a>. Written mostly in 2023, so where it differs from the current <a href="#/rules">rules</a>, the rules win. Pictures captioned with a rulebook page or as building boards were added for this site.</p>
    <nav class="cats" aria-label="Guide categories">${G.map(x => `<a class="btn" href="#/strategy/${x.id}" ${x.id === c.id ? 'aria-current="page"' : ''}>${x.name}</a>`).join('')}</nav>
    ${subs.length ? `<p class="small muted jump-label">Jump to</p><div class="jumps">${subs.map(s => `<button class="chip" data-sec="${s[0]}">${esc(s[1])}</button>`).join('')}</div>` : ''}
    </div><article class="panel guide" data-group><p class="muted">Loading...</p></article>
    <button class="btn to-top" aria-label="Back to the guide buttons">&uarr; Top</button>`;
  const body = $('.guide'), top = $('#top');
  const jump = id => { const el = document.getElementById('g-' + id); if (el) el.scrollIntoView(); };
  $$('[data-sec]').forEach(b => b.onclick = () => { history.replaceState(null, '', `#/strategy/${c.id}/${b.dataset.sec}`); jump(b.dataset.sec); });
  $('.to-top').onclick = () => top.scrollIntoView({ behavior: 'smooth' });
  try {
    const r = await fetch(`guide/${c.id}.html`);
    if (!r.ok) throw new Error(r.status);
    const html = await r.text();
    if (!body.isConnected) return; // the reader has moved on
    body.innerHTML = html;
    if (sec) jump(sec);
  } catch (e) {
    body.innerHTML = '<p>This part of the guide could not be loaded. Check your connection and reload.</p>';
  }
};

/* commanders */
views.commanders = (id, _, params) => {
  if (id) return commander(id);
  const st = Object.assign({ f: '', sets: [], q: '' }, load('cmd', {}));
  if (params.get('f')) { st.f = params.get('f'); st.q = ''; }
  const sets = Object.keys(SETS).filter(s => s !== 'Universal');
  app.innerHTML = `<div class="panel"><h1>Commanders</h1>
    <input type="search" id="q" placeholder="Name or ability, e.g. Puma" aria-label="Filter commanders" value="${esc(st.q)}">
    <div class="row"><span class="label">Faction</span>${['', ...Object.keys(FAC)].map(k => `<button class="chip" data-f="${k}">${k ? FAC[k] : 'All'}</button>`).join('')}</div>
    <div class="row"><span class="label">Sets</span>${sets.map(s => `<button class="chip" data-s="${s}">${SETS[s]}</button>`).join('')}</div>
    <p class="small muted">Choose the sets you own. No selection shows everything. Universal commanders show for every faction.</p></div>
    <p id="count" class="muted"></p><div class="grid" id="list"></div>`;
  const draw = () => {
    save('cmd', st);
    $$('[data-f]').forEach(b => b.setAttribute('aria-pressed', b.dataset.f === st.f));
    $$('[data-s]').forEach(b => b.setAttribute('aria-pressed', st.sets.includes(b.dataset.s)));
    const q = st.q.toLowerCase();
    const list = C.filter(c => (!st.f || c.f === st.f || c.f === 'uni') && (!st.sets.length || st.sets.includes(c.set) || c.set === 'Universal') && (!q || c.tiers.join(' ').toLowerCase().includes(q)))
      .sort((a, b) => a.name.localeCompare(b.name));
    $('#count').textContent = `${list.length} commander${list.length === 1 ? '' : 's'}`;
    $('#list').innerHTML = list.map(c => `<a class="tile" href="#/commanders/${c.id}"><img src="${c.img}" alt="" loading="lazy" width="1100" height="660"><h3>${esc(c.name)}</h3><span class="badge">${FAC[c.f]}</span><span class="badge">${c.set}</span></a>`).join('');
  };
  $('#q').oninput = e => { st.q = e.target.value; draw(); };
  $$('[data-f]').forEach(b => b.onclick = () => { st.f = b.dataset.f; draw(); });
  $$('[data-s]').forEach(b => b.onclick = () => { const s = b.dataset.s; st.sets = st.sets.includes(s) ? st.sets.filter(x => x !== s) : [...st.sets, s]; draw(); });
  draw();
};
function commander(id) {
  const c = C.find(x => x.id === id);
  if (!c) { location.hash = '#/commanders'; return; }
  const faq = c.faq.split(/(?=Tier \d(?: and Tier \d)? ?[-–])/).filter(x => x.trim());
  app.innerHTML = `<p><a href="#/commanders">‹ All commanders</a></p><article class="panel"><h1>${esc(c.name)}</h1>
    <span class="badge">${FAC[c.f]}</span><span class="badge">${SETS[c.set]}</span>
    <div data-group>${zoom(c.img, c.name + ' commander board')}</div>
    <h2>Tiers</h2><ol class="tiers">${c.tiers.map(t => `<li>${esc(t)}</li>`).join('')}</ol>
    <h2>Commander FAQ</h2>${faq.length ? faq.map(t => `<p>${esc(t)}</p>`).join('') + `<p class="small muted">Faction booklet page ${c.faqPage - 1}.</p>` : '<p class="muted">No FAQ entry for this commander.</p>'}
    <p class="small"><a href="${secHref('8.1')}">Rule 8.1: commander details</a></p></article>`;
}

/* maps */
views.maps = id => {
  if (id === 'panels') return panelsView();
  if (id) return mission(id);
  const st = Object.assign({ q: '', size: '', box: [], panel: '', flags: [], sort: 'book' }, load('maps', {}));
  const FLAGS = { '1v1': 'Hide free-for-all', ffa: 'Free-for-all', asym: 'Asymmetrical', winter: 'Winter', bunker: 'Bunkers', no2e: 'Works with 1E maps' };
  const panelsAll = M.panels.map(p => p.code);
  app.innerHTML = `<div class="panel"><h1>Maps and missions</h1>
    <input type="search" id="q" placeholder="Mission name" aria-label="Filter missions" value="${esc(st.q)}">
    <div class="row"><span class="label">Panels</span>${['', '1', '2', '3', '4'].map(k => `<button class="chip" data-size="${k}">${k || 'Any'}</button>`).join('')}</div>
    <div class="row"><span class="label">I own</span>${BOXES.map(b => `<button class="chip" data-box="${b}">${b}</button>`).join('')}</div>
    <div class="row"><span class="label">Show</span>${Object.entries(FLAGS).map(([k, v]) => `<button class="chip" data-flag="${k}">${v}</button>`).join('')}</div>
    <div class="row"><select id="panel" aria-label="Uses panel"><option value="">Any map panel</option>${panelsAll.map(p => `<option ${st.panel === p ? 'selected' : ''}>${p}</option>`).join('')}</select>
      <select id="sort" aria-label="Sort"><option value="book">Booklet order</option><option value="name">By name</option></select>
      <button class="btn" id="random">Pick one for me</button><a class="btn" href="#/maps/panels">Map panels</a></div>
    <p class="small muted">LMP is the Legacy Map Pack. "x2" means two copies. Choose what you own, or leave blank for all.</p></div>
    <p id="count" class="muted"></p><div class="grid maps" id="list"></div>`;
  $('#sort').value = st.sort;
  let list = [];
  const draw = () => {
    save('maps', st);
    $$('[data-size]').forEach(b => b.setAttribute('aria-pressed', b.dataset.size === st.size));
    $$('[data-box]').forEach(b => b.setAttribute('aria-pressed', st.box.includes(b.dataset.box)));
    $$('[data-flag]').forEach(b => b.setAttribute('aria-pressed', st.flags.includes(b.dataset.flag)));
    const q = st.q.toLowerCase(), has = f => st.flags.includes(f);
    list = M.missions.filter(m => (!q || m.name.toLowerCase().includes(q)) && (!st.size || m.size === st.size) && (!st.box.length || st.box.includes(m.box))
      && (!st.panel || m.panels.includes(st.panel)) && (!has('1v1') || !m.ffa) && (!has('ffa') || m.ffa) && (!has('asym') || m.asym)
      && (!has('winter') || m.winter) && (!has('bunker') || m.bunker) && (!has('no2e') || !m.only2e));
    if (st.sort === 'name') list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    $('#count').textContent = `${list.length} mission${list.length === 1 ? '' : 's'}`;
    $('#random').disabled = !list.length;
    $('#list').innerHTML = list.map(m => `<a class="tile" href="#/maps/${m.id}"><img class="shot" src="${m.img}" alt="" loading="lazy"><h3>${esc(m.name)}</h3><p class="small">${m.players}<br>${m.panels.join(', ')}</p>${res(m)} <span class="badge">${m.box}</span>${m.asym ? '<span class="badge">asymmetrical</span>' : ''}${m.only2e ? '<span class="badge">2E only</span>' : ''}</a>`).join('');
  };
  $('#q').oninput = e => { st.q = e.target.value; draw(); };
  $$('[data-size]').forEach(b => b.onclick = () => { st.size = b.dataset.size; draw(); });
  const toggle = (arr, v) => arr.includes(v) ? arr.filter(x => x !== v) : [...arr, v];
  $$('[data-box]').forEach(b => b.onclick = () => { st.box = toggle(st.box, b.dataset.box); draw(); });
  $$('[data-flag]').forEach(b => b.onclick = () => { st.flags = toggle(st.flags, b.dataset.flag); draw(); });
  $('#panel').onchange = e => { st.panel = e.target.value; draw(); };
  $('#sort').onchange = e => { st.sort = e.target.value; draw(); };
  $('#random').onclick = () => { location.hash = '#/maps/' + list[Math.floor(Math.random() * list.length)].id; };
  draw();
};
function mission(id) {
  const m = M.missions.find(x => x.id === id);
  if (!m) { location.hash = '#/maps'; return; }
  app.innerHTML = `<p><a href="#/maps">‹ All missions</a></p><article class="panel"><h1>${esc(m.name)}</h1>
    <div class="split"><div data-group>${zoom(m.img, m.name + ' map setup')}</div><div>
      <p><strong>Starting stockpile</strong><br>${res(m)}</p>
      <p><strong>Starting income</strong><br>${res({ mp: 1, mu: 1, fu: 1 })}</p>
      <p><strong>End game trigger</strong><br>${m.vp ? m.vp + ' VP' : 'Set by game length. See the <a href="#/turn">turn guide</a>.'}</p>
      <p><strong>Players</strong><br>${m.players}${m.square ? ' (square layout)' : ''}</p>
      <p><strong>Panels</strong><br>${m.panels.join(', ')} <span class="badge">${m.box}</span></p>
      ${m.note ? `<p><strong>Notes</strong><br>${esc(m.note)}</p>` : ''}
      ${m.winter ? `<p class="small">Winter panels: check the <a href="${secHref('10.4')}">ice rules</a>.</p>` : ''}
    </div></div>
    <h2>Mission booklet page ${m.page - 1}</h2>${pageStrip('m', [m.page])}
    <p class="small">Map features by panel:</p>${pageStrip('m', [4, 5])}</article>`;
}
function panelsView() {
  app.innerHTML = `<p><a href="#/maps">‹ All missions</a></p><div class="panel"><h1>Map panels</h1>
    <p class="small muted">MR Moro River, AF Ardennes Forest, MO Monastery, SG Stalingrad, TP Trois Ponts, HL Hill 331.</p>
    <div class="boards" data-group>${M.panels.map(p => `<figure style="margin:0">${zoom(p.img, p.code + ' map panel')}<figcaption>${p.code}</figcaption></figure>`).join('')}</div>
    <h2>Setup and features</h2>${pageStrip('m', [2, 3, 4, 5])}</div>`;
}

/* player aid and about */
views.aid = () => {
  app.innerHTML = `<div class="panel"><h1>Player aid</h1>
    <div class="row"><a class="btn" href="downloads/coh-player-aid.pdf" download="Company of Heroes player aid.pdf">Download PDF</a></div>
    <div data-group>${zoom('img/pages/aid1.webp', 'Player aid side one')}${zoom('img/pages/aid2.webp', 'Player aid side two')}</div></div>`;
};
const YT = 'https://www.youtube.com/', TV = 'https://www.thingiverse.com/thing:';
const RES = [
  ['Learn to play', [
    [YT + 'watch?v=9AQ3uwcx6cM', 'Learn to Play Company of Heroes'],
    [YT + 'watch?v=y1hwrMBgtjY', 'How to play, part 1', 'EZBoardGames, second edition.'],
    [YT + 'watch?v=ZOg7AZFtywE', 'How to play, part 2', 'EZBoardGames, second edition.'],
    [YT + 'watch?v=TQ8FHp1jh4g', 'How to play solo', 'EZBoardGames, second edition.']]],
  ['Faction overviews', [
    [YT + 'live/ERUisT9B0J8', 'OKW'], [YT + 'live/1-_3AfPPaeI', 'Wehrmacht'], [YT + 'live/PAJF5Wph92Y', 'US'],
    [YT + 'live/B2Uo5GJse4g', 'Soviets'], [YT + 'live/U7FbU5KgBeY', 'British']],
    'Five-minute faction videos (some run longer) from Bad Crow BryK.'],
  ['Solo and co-op', [
    [YT + 'live/XDMzUDkBtsg', 'Co-op and solo playthrough with Lost Brigades', 'Bad Crow BryK.']]],
  ['Unboxing', [
    [YT + 'playlist?list=PLv1wlaPG5bt97hNEjHZR4F9H9JbckKAmx', 'Second edition unboxing videos', 'Playlist.']]],
  ['3D prints', [
    [TV + '6133581', 'Forward emplacement', 'tafa. The original emplacement model with a tent added. Prints without supports.'],
    [TV + '5782566', 'Light cover marker', 'tafa.'],
    [TV + '4946879', 'Two-hex bridge', 'tafa. 156.5 x 72 mm, with intact and destroyed road decks. Fits an infantry tray, not a vehicle tray.'],
    [TV + '4946001', 'Impassable terrain marker', 'tafa. Includes long straight and three-hex versions.'],
    [TV + '4829268', 'OKW forward base', 'Julians3dEmporium. Emplacement for the OKW forward base, printed in resin.'],
    [TV + '4947583', 'Collapsed building', 'dejawho. Sized like the game buildings, to replace the Terrain Pack 2 ruins.'],
    [TV + '5237371', 'Destroyed house', 'Hippophilius. Several ruined versions. The designer does not own the game, so sizes may differ.'],
    [TV + '4900838', 'Movement trays', 'Northernmenace. Designed for resin printing, and should print on filament too.'],
    [TV + '4901717', 'Vehicle base', 'BeePerNet. The dice sit in a recess, so they stay put when the base moves.'],
    [TV + '4831130', 'Component tray dividers', 'DJForget. Some are curved to make cubes easier to lift out. The lid still fits.'],
    [TV + '4833144', 'Box insert, base game and Terrain Pack 1', 'MikeMennillo. Organizer for the four-player base game and Terrain Pack 1.'],
    [TV + '2746947', 'Tree', 'donald_stouffer. 50 x 50 mm base, prints in one piece. Snip off the strings after printing.'],
    [TV + '637554', 'Sandbag collection', 'onebitpixel. Marked as a work in progress.'],
    [TV + '3658830', 'Sandbag defences', 'gametree3d. Spare designs to tinker with.'],
    [TV + '4674258', 'Sandbag position', 'Volt3000. For mortars or medium machine guns. No supports.'],
    [TV + '2417678', '1/72 sandbag fortification', 'PabloNada. A resized model.'],
    [TV + '566764', 'Bocage hedgerow vines', 'onebitpixel. Modular hedgerow made for Flames of War, work in progress.'],
    [TV + '3553160', '1:100 tanks and vehicles', 'm_bergman. The full download is broken, so get the files one at a time.']],
    'From <a href="https://www.thingiverse.com/tafa/collections/29863289/things" target="_blank" rel="noopener">tafa\'s collection on Thingiverse</a>. Each model has its own licence.'],
  ['Painting tutorials', [
    [YT + 'watch?v=MGYmJqZJJ3k', 'Terrain Packs 1 and 2', 'Gaminggeek.'],
    [YT + 'watch?v=p6KwjhkSvLk', 'US armour', 'PaintingwithMartin.']]],
  ['Picture collection', [
    ['https://drive.google.com/file/d/1XzszrkZ2zrdXVlP34UJd4VuTR-TMXIlk', 'High resolution', 'Over 400 MB.'],
    ['https://drive.google.com/file/d/1iBZQhgg8ZPYeb39xdOVl-sV4WnmLxscO', 'Low resolution', 'About 50 MB.']],
    'Pictures gathered from Discord by LoneSoldier84, on Google Drive.'],
  ['Player finder', [
    ['https://docs.google.com/forms/d/e/1FAIpQLSeVOZ_jmGkBFyoLZNwimcZoyIpCkSk_GtDzNfdb0kqsgjpeiA/viewform', 'Add yourself', 'Sign-up form.'],
    ['https://www.google.com/maps/d/viewer?mid=1alo3MJlLDLAEVZdkVU-tqvbZCD_XiiA&ll=51.532977231811365%2C15.346432565491682&z=5', 'Open the map', 'Look for players near you.']],
    'Find people near you for an in-person game. The map is public and run by the community, not by this site. A postal code is enough for your pin, so leave out your street address. To be removed, message ThatDutchGuy on Discord.'],
  ['Turn timer', [
    ['https://timer.rhinozstudio.com', 'CoH Tactical Timer', 'A web chess-style clock that times the Maneuver and Supply phases.']]],
];
views.resources = () => {
  app.innerHTML = `<div class="panel"><h1>Resources</h1><p>Videos, files and tools made by other people. They open in a new tab and need a connection.</p>
    <div class="jumps all">${RES.map(([t], i) => `<button class="chip" data-i="${i}">${t}</button>`).join('')}</div></div>`
    + RES.map(([t, items, note], i) => `<div class="panel" id="res${i}"><h2 style="margin-top:0">${t}</h2>${note ? `<p>${note}</p>` : ''}<ul class="links">${items.map(([url, name, text]) =>
      `<li><a href="${url}" target="_blank" rel="noopener">${name}</a>${text ? `<span class="muted small">${text}</span>` : ''}</li>`).join('')}</ul></div>`).join('');
  $$('[data-i]').forEach(b => b.onclick = () => $('#res' + b.dataset.i).scrollIntoView({ behavior: 'smooth' }));
};
views.about = () => {
  app.innerHTML = `<div class="panel"><h1>About</h1>
    <p>A fan-made field manual for the Company of Heroes board game by <a href="https://badcrowgames.com/company-of-heroes/" rel="noopener">Bad Crow Games</a>. Game material is used with permission. The strategy guide is by Stefan Sasse, used with his permission. Company of Heroes is a trademark of SEGA and Relic Entertainment.</p>
    <p>Rules text comes from rulebook 2.07, faction booklet 2.049 and mission booklet 2.027. Where this site and the printed rules differ, the printed rules win. Text pulled from the booklets drops inline icons, so check the page image when a sentence looks short of a symbol.</p>
    <p>Made by <a href="https://boardgamegeek.com/profile/slyfoxbgg" rel="noopener">Ivan</a>. Spotted a mistake? Email <a href="mailto:skirmishgames.app@gmail.com">skirmishgames.app@gmail.com</a>.</p>
    <h2>Support the site</h2><p>This site is free, with no ads and no account. If it helps your games, you can buy me a coffee.</p>
    <p><a class="btn" href="https://buymeacoffee.com/skirmishgames" target="_blank" rel="noopener">Buy me a coffee</a></p>
    <p class="small"><a href="https://skirmishgames.app">More skirmish game tools</a></p>
    <h2>Use it offline</h2><p>Saves every page and image on this device, about 90 MB.</p>
    <button class="btn" id="offline">Save for offline</button> <span id="progress" role="status" class="small"></span></div>`;
  $('#offline').onclick = saveOffline;
};
async function saveOffline() {
  const out = $('#progress'), btn = $('#offline');
  if (!('caches' in window)) { out.textContent = 'This browser cannot save pages.'; return; }
  btn.disabled = true;
  const range = (b, n) => Array.from({ length: n }, (_, i) => pageImg(b, i + 1));
  const urls = uniq(['./', 'css/styles.css', 'js/app.js', 'js/anim.js', 'js/icons.js', 'js/learn.js', ...Learn.art, ...Object.values(PHASE_ART).map(a => a[0]), 'js/data/voice.js', ...Object.keys(DATA.voice).map(k => `assets/voice/${k}.mp3`), 'js/data/rules.js', 'js/data/factions.js', 'js/data/commanders.js', 'js/data/maps.js', 'js/data/guide.js', ...G.map(c => `guide/${c.id}.html`), 'downloads/coh-player-aid.pdf', 'img/pages/aid1.webp', 'img/pages/aid2.webp',
    ...$$('script[src],link[rel=stylesheet]').map(e => e.getAttribute('src') || e.getAttribute('href')),
    'img/home/hero.webp', 'img/home/table.webp', 'img/home/box.webp', ...range('r', 36), ...range('f', 40), ...range('m', 32), ...C.map(c => c.img), ...M.missions.map(m => m.img), ...M.panels.map(p => p.img),
    ...F.flatMap(f => [...f.boards.map(b => b.img), ...f.brigades, ...f.planes])]);
  // the guide pictures are listed inside the guide pages
  for (const c of G) {
    const html = await fetch(`guide/${c.id}.html`).then(r => r.ok ? r.text() : '').catch(() => '');
    for (const m of html.matchAll(/src="(img\/(?:guide|cards)\/[^"]+)"/g)) if (!urls.includes(m[1])) urls.push(m[1]);
  }
  const cache = await caches.open('coh-v1');
  let done = 0, failed = 0;
  for (let i = 0; i < urls.length; i += 6) {
    await Promise.all(urls.slice(i, i + 6).map(u => cache.add(u).catch(() => { failed++; }).then(() => { done++; })));
    out.textContent = `${done} of ${urls.length}`;
  }
  out.textContent = failed ? `Saved, but ${failed} files failed. Try again.` : 'Saved. The site now works without a connection.';
  btn.disabled = false;
}

/* ---------- router ---------- */
function route() {
  const [path, query] = location.hash.replace(/^#\/?/, '').split('?');
  const parts = path.split('/');
  if (!lb.hidden) closeLb();
  let [view, a, b] = parts;
  if (view === 'rules' && a === 's') { a = 's'; }
  const fn = views[view] || views[''];
  if (view === 'rules' && a === 's') fn('', b);
  else fn(a, b, new URLSearchParams(query));
  $$('.tabs a').forEach(t => { if (t.getAttribute('href') === '#/' + view) t.setAttribute('aria-current', 'page'); else t.removeAttribute('aria-current'); });
}
addEventListener('hashchange', () => { scrollTo(0, 0); route(); });
$('#theme').onclick = () => {
  const dark = document.documentElement.dataset.theme !== 'dark';
  if (dark) document.documentElement.dataset.theme = 'dark'; else delete document.documentElement.dataset.theme;
  try { localStorage.setItem('coh.theme', dark ? 'dark' : 'light'); } catch (e) { /* private mode */ }
};
route();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
