/* Turn guide icons, one per step, keyed by rule section. Drawn for this site on a 48 x 48 grid. */
(() => {
'use strict';
const line = (d, w = 3.5) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const fill = d => `<path d="${d}" fill="currentColor"/>`;
const hole = d => `<path d="${d}" class="ico-hole"/>`;
const star = (x, y, r) => fill('M' + Array.from({ length: 10 }, (_, i) => {
  const a = -Math.PI / 2 + i * Math.PI / 5, k = i % 2 ? r * 0.42 : r;
  return `${(x + k * Math.cos(a)).toFixed(1)} ${(y + k * Math.sin(a)).toFixed(1)}`;
}).join('L') + 'z');

const ICONS = {
  // turn order: two arrows chasing each other
  '4.0': line('M11 20a14 14 0 0 1 24-6') + fill('M39 8v12H27z') + line('M37 28a14 14 0 0 1-24 6') + fill('M9 40V28h12z'),
  // command points: a cube and the move it pays for
  '4.1': fill('M7 27l9-5 9 5-9 5z') + fill('M7 30l8 4.500V44l-8-4.500zM25 30l-8 4.500V44l8-4.500z') + line('M17 17c3-9 13-11 20-5') + fill('M42 8l-1 13-11-6z'),
  // retreat: the way back
  '4.2': line('M20 40h8a11 11 0 0 0 0-22H14', 5) + fill('M5 18l13-11v22z'),
  // machine gun on its tripod
  '4.1.3': fill('M4 17h24v-3h6v3h10v4H34v4H17l-3 6H8l3-8H4z') + line('M24 25l-8 17M24 25l9 17M24 25v13', 3),
  // assign damage: gun sight
  '5.0.1': `<circle cx="24" cy="24" r="14" fill="none" stroke="currentColor" stroke-width="3.5"/>` + line('M24 4v13M24 31v13M4 24h13M31 24h13') + '<circle cx="24" cy="24" r="3" fill="currentColor"/>',
  // defence: shield
  '5.4': fill('M24 4l17 6v12c0 11-8 18-17 22C15 40 7 33 7 22V10z') + hole('M24 11l11 4v7c0 7-5 12-11 15z'),
  // damage applied: shell burst
  '5.0.3': fill('M24 3l5 12 11-7-4 13 10 3-10 6 7 12-13-4-2 11-6-10-10 8 3-13-12-2 11-7-7-11 13 3z') + '<circle cx="24" cy="25" r="5" class="ico-hole"/>',
  // destroyed units: helmet on a grounded rifle
  '7.5': fill('M12 17c0-7 5-12 12-12s12 5 12 12l4 3H8z') + line('M24 21v17', 4) + fill('M20 27h8l-1 6h-6z') + line('M10 43h28', 4),
  // assault: crossed bayonets
  '6.0': line('M9 39L34 14M39 39L14 14', 4) + fill('M32 11L43 5l-6 11zM16 11L5 5l6 11z') + line('M8 30l10 10M40 30L30 40', 3.5),
  // capture flags
  '7.1': line('M11 5v39', 4) + fill('M13 7h29l-7 9 7 9H13z') + `<g class="ico-hole">${star(24, 16, 6)}</g>`,
  // collect resources: jerrycan
  '7.2': fill('M10 14l7-9h19a3 3 0 0 1 3 3v33a3 3 0 0 1-3 3H13a3 3 0 0 1-3-3z') + hole('M18 9h13v4H18z') + `<path d="M17 21l15 16M32 21L17 37" class="ico-cut"/>`,
  // victory check: medal
  '7.3': fill('M13 4h9l5 14h-9zM35 4h-9l-5 14h9z') + '<circle cx="24" cy="31" r="13" fill="currentColor"/>' + `<g class="ico-hole">${star(24, 31, 9)}</g>`,
  // spend: a tank rolling off the line
  '7.4': fill('M14 17h15l3 8H11z') + line('M30 20h15', 3.5) + fill('M6 25h35l4 5-4 3H5l-2-4z') + fill('M9 34h30a5 5 0 0 1 0 10H9a5 5 0 0 1 0-10z') + [11, 20, 28, 37].map(x => `<circle cx="${x}" cy="39" r="2.6" class="ico-hole"/>`).join(''),
  // repair and reinforce: wrench and cross
  '7.6': line('M11 40l17-17', 7) + fill('M27 27c-6-4-7-13-1-18 3-3 7-4 11-2l-7 7 1 5 5 1 7-7c2 4 1 8-2 11-4 4-9 5-14 3z') + fill('M10 5h7v6h6v7h-6v6h-7v-6H4v-7h6z'),
};
window.stepIcon = sec => `<svg class="ico" viewBox="0 0 48 48" aria-hidden="true">${ICONS[sec] || ''}</svg>`;
})();
