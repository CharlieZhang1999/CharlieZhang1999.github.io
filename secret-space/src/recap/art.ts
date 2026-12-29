/** All artwork for the recap battle: paper-cut SVG, drawn for this page. */

const star = (x: number, y: number, r = 1) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff6dc"/>`;

/** [sky, ink, light] per month: the card's paper colours, reused for the lit spot on the moth's wing. */
export const palette: [string, string, string][] = [
  ['#2c4a6e', '#16283f', '#cfe6ff'], ['#6d2430', '#35101a', '#ffb27a'], ['#6fa8a0', '#24504e', '#ffe9b8'], ['#5d7690', '#263a4e', '#c9e2ea'],
  ['#8fa765', '#36491f', '#e9f2b0'], ['#d98b3a', '#5b2f12', '#ffe08a'], ['#2f93a8', '#0f4555', '#bdf3ee'], ['#33306b', '#17153a', '#f7e08e'],
  ['#c79a3e', '#54380f', '#fff0b0'], ['#4a2a5e', '#1f0f2c', '#ff9a45'], ['#a8512e', '#47190c', '#ffc37d'], ['#1f4a48', '#0c2322', '#ffd98a'],
];

/** Each scene fills a 120 x 84 window. */
const scenes: ((s: string, i: string, l: string) => string)[] = [
  // January: a street lamp in the snow
  (_, i, l) => `<circle cx="74" cy="30" r="24" fill="${l}" opacity=".25"/><circle cx="74" cy="30" r="13" fill="${l}" opacity=".4"/>
    <path fill="${i}" d="M72 40h4v36h-4zM66 40h16l-3-5H69zM67 22h14l-7-7z"/><path fill="#ffe7a8" d="M69 23h10v12H69z"/>
    <path fill="#eef6ff" d="M0 70q30-12 62-3t58-4v21H0z"/><path fill="#cfe0f2" d="M0 77q40-8 120 1v6H0z"/>
    ${[[14, 14], [30, 34], [44, 12], [54, 50], [98, 16], [108, 44], [20, 54], [92, 58]].map(([x, y]) => star(x, y, 1.7)).join('')}`,
  // February: lanterns across an alley
  (s, i, l) => `<path fill="${i}" d="M0 0h26v84H0zM94 0h26v84H94zM0 18l36-6v5L0 25zM120 26l-36-7v5l36 9z"/><path fill="${l}" opacity=".3" d="M46 84 56 44h8l10 40z"/>
    <path fill="none" stroke="${i}" d="M26 14q34 20 68 8"/>${[[40, 27], [60, 31], [80, 30]].map(([x, y]) => `<path stroke="${l}" d="M${x} ${y - 8}v22"/><ellipse cx="${x}" cy="${y}" rx="8" ry="6.5" fill="#e8483a"/><path fill="${l}" d="M${x - 4} ${y - 8}h8v2h-8zM${x - 4} ${y + 6}h8v2h-8z"/>`).join('')}
    <path fill="${l}" d="M8 40h8v10H8zM104 48h8v10h-8z"/><path fill="${s}" d="M8 62h8v10H8z"/>`,
  // March: a kite
  (_, i, l) => `<path fill="#fff" opacity=".35" d="M6 24q8-9 18-3 10-7 18 3zM84 52q8-8 16-2 8-6 16 2z"/><path fill="${i}" d="M0 72q36-18 74-6t46-5v23H0z"/>
    <path fill="none" stroke="#fff" stroke-width=".8" d="M74 38Q60 62 30 68"/><path fill="#e4604e" d="M80 8 96 24 74 40 66 20z"/><path fill="${l}" d="M80 8 74 40 66 20zM96 24 78 23 74 40z" opacity=".75"/>
    <path fill="none" stroke="#e4604e" stroke-width="2" d="M74 40q8 6 2 12t4 12"/><path fill="${i}" d="M28 56h4v13h-4z"/><circle cx="30" cy="54" r="3" fill="${i}"/>`,
  // April: one umbrella in the rain
  (_, i, l) => `<g stroke="${l}" stroke-width="1.2" opacity=".7">${Array.from({ length: 22 }, (_, k) => `<path d="M${(k * 29) % 124} ${(k * 17) % 66}l-3 9"/>`).join('')}</g>
    <path fill="#f0c04e" d="M28 46a32 30 0 0 1 64 0q-8-6-16 0-8-6-16 0-8-6-16 0-8-6-16 0z"/><path fill="#d79a2c" d="M60 16q-14 10-16 30 8-6 16 0zM60 16q14 10 16 30 8-6 16 0-4-28-32-30z" opacity=".55"/>
    <path fill="none" stroke="${i}" stroke-width="2" d="M60 44v22"/><path fill="${i}" d="M50 54q5-5 9 0l2 24H47zM63 56q5-5 9 0l2 22H61z"/><path fill="${l}" opacity=".5" d="M0 77h120v7H0z"/>`,
  // May: green plums and a letter
  (_, i, l) => `<path fill="none" stroke="${i}" stroke-width="3" d="M0 14q50 2 84 22M44 17q14-10 28-9"/>
    ${[[30, 18, 20], [64, 12, -30], [82, 30, 40], [14, 10, -20]].map(([x, y, r]) => `<path fill="${i}" transform="translate(${x} ${y}) rotate(${r})" d="M0 0q9-9 20 0-11 8-20 0z"/>`).join('')}
    ${[[34, 36], [50, 44], [86, 52]].map(([x, y]) => `<path stroke="${i}" d="M${x} ${y - 20}v12"/><circle cx="${x}" cy="${y}" r="9.5" fill="#b9d35a"/><path fill="${l}" opacity=".7" d="M${x - 6} ${y - 2}q2-6 7-5-4 1-7 5z"/>`).join('')}
    <g transform="rotate(-8 40 68)"><path fill="#fff8e4" d="M18 56h46v30H18z"/><path fill="none" stroke="#c9b98c" d="m18 56 23 15 23-15"/><circle cx="41" cy="71" r="4" fill="#d9503f"/></g>`,
  // June: a cicada against the sun
  (_, i, l) => `<circle cx="60" cy="38" r="30" fill="${l}"/><circle cx="60" cy="38" r="38" fill="${l}" opacity=".25"/><path fill="${i}" d="M52 84q3-50-2-84h13q-4 40 2 84z"/>
    <path fill="#fff" opacity=".7" d="M58 34q-22 12-20 36 14-6 20-26zM60 34q22 12 20 36-14-6-20-26z"/><path fill="#3f6b3a" d="M51 28q8-9 16 0l-2 24q-6 12-12 0z"/>
    <circle cx="51" cy="28" r="3" fill="#d9503f"/><circle cx="67" cy="28" r="3" fill="#d9503f"/><path stroke="${l}" d="M54 38h10M55 44h8M56 50h6"/>`,
  // July: soda and the sea
  (_, i, l) => `<circle cx="96" cy="20" r="11" fill="#fff0b0"/><path fill="${i}" opacity=".55" d="M0 50q15-9 30 0t30 0 30 0 30 0v34H0z"/><path fill="${l}" opacity=".6" d="M0 62q15-8 30 0t30 0 30 0 30 0v22H0z"/>
    <path fill="#e9fffb" opacity=".9" d="M46 14h14v14q10 6 10 18v30H36V46q0-12 10-18z"/><path fill="#59c7c4" d="M36 48h34v28H36z"/><path fill="#e4604e" d="M44 9h18v7H44z"/>
    ${[[43, 68, 2], [52, 60, 3], [62, 66, 2], [58, 53, 1.6], [46, 54, 1.8], [54, 38, 1.5]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/>`).join('')}<path fill="#fff" opacity=".6" d="M40 48h3v24h-3z"/>`,
  // August: a meteor turning back
  (_, i, l) => `${[[10, 10], [26, 30], [48, 8], [100, 12], [112, 36], [14, 50], [66, 22], [92, 52]].map(([x, y]) => star(x, y, 1.2)).join('')}
    <path fill="none" stroke="${l}" stroke-width="7" opacity=".2" d="M10 20q88-14 82 22-4 20-38 14"/><path fill="none" stroke="${l}" stroke-width="2.4" d="M22 18q76-10 70 24-4 20-38 14"/>
    <path fill="${l}" d="m52 46 3 7 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1z"/><path fill="${i}" d="M0 78 22 62l16 12 22-8 20 10 18-14 22 14v10H0z"/>`,
  // September: a letter carried by osmanthus
  (_, i, l) => `<circle cx="88" cy="24" r="16" fill="${l}" opacity=".8"/><path fill="none" stroke="${i}" stroke-width="2.6" d="M0 8q34 4 60 26M22 11q10 12 8 26"/>
    ${[[16, 8], [40, 18], [30, 30], [54, 28]].map(([x, y], k) => `<path fill="#3f5a24" transform="translate(${x} ${y}) rotate(${k * 40 - 30})" d="M0 0q10-7 20 0-10 7-20 0z"/>`).join('')}
    ${[[24, 16], [29, 20], [44, 26], [38, 24], [56, 38], [50, 35], [32, 40], [27, 36], [70, 52], [88, 48], [100, 62], [18, 58]].map(([x, y]) => `<g fill="#ff9d2e"><circle cx="${x - 1.6}" cy="${y}" r="1.9"/><circle cx="${x + 1.6}" cy="${y}" r="1.9"/><circle cx="${x}" cy="${y - 1.6}" r="1.9"/><circle cx="${x}" cy="${y + 1.6}" r="1.9"/></g>`).join('')}
    <g transform="rotate(10 66 64)"><path fill="#fff8e4" d="M44 50h44v27H44z"/><path fill="none" stroke="#b89b5a" stroke-width="1.2" d="m44 50 22 15 22-15"/><path fill="${i}" d="M78 68h7v6h-7z"/></g>`,
  // October: a pumpkin out for a walk
  (_, i, l) => `<circle cx="30" cy="22" r="14" fill="#f6e3b4"/><circle cx="36" cy="18" r="12" fill="#4a2a5e"/><path fill="${i}" d="M0 74q30-8 60-3t60-4v17H0zM104 70V30l-10-10 10 5 2-14 2 16 9-8-9 14v37z"/>
    <ellipse cx="62" cy="54" rx="24" ry="19" fill="#c85a1c"/><ellipse cx="62" cy="54" rx="15" ry="19" fill="#e8762a"/><ellipse cx="62" cy="54" rx="6" ry="19" fill="#f28d3c"/><path fill="#4d6b2a" d="M59 36q0-8 7-9l1 4q-4 1-3 6z"/>
    <path fill="${l}" d="m50 50 5-6 4 6zM66 50l4-6 5 6zM48 57q14 6 28 0-4 10-14 10t-14-10z"/><path stroke="${i}" stroke-width="3" d="M54 72v8M70 72v8"/>`,
  // November: a leaf with a date stamp
  (_, i, l) => `<path fill="#e8dcc0" d="M22 12h76v62H22z" transform="rotate(-3 60 42)"/><g stroke="#b9a678" stroke-width=".8">${[24, 32, 40, 48, 56, 64].map(y => `<path d="M28 ${y}h64"/>`).join('')}</g>
    <path fill="#d9602a" d="m60 12 6 12 11-5-3 13 15 1-10 10 8 9-16 2-3 9-8-6-8 6-3-9-16-2 8-9-10-10 15-1-3-13 11 5z"/><path fill="none" stroke="${i}" stroke-width="1.4" d="M60 22v52M60 50l14-12M60 50 46 38"/>
    <g transform="rotate(-12 88 64)"><path fill="none" stroke="#b4203c" stroke-width="1.6" d="M74 57h30v13H74z"/><path fill="#b4203c" d="M78 61h22v1.6H78zM78 65h15v1.6H78z"/></g><path fill="${l}" d="M8 60q6-9 13-5-3 9-13 5z"/>`,
  // December: twelve lights over the hills
  (_, i, l) => `<path fill="${i}" d="M0 66 26 48l22 16 26-22 46 26v16H0z"/>${Array.from({ length: 12 }, (_, k) => { const a = Math.PI * (1 + (k + .5) / 12), x = 60 + Math.cos(a) * 48, y = 60 + Math.sin(a) * 48; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6" fill="${l}" opacity=".22"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.6" fill="${l}"/>`; }).join('')}
    <path fill="${l}" d="M44 50q8-5 16 0 8-5 16 0v22q-8-5-16 0-8-5-16 0z"/><path fill="none" stroke="${i}" d="M60 50v22M48 55q5-2 9 0M48 60q5-2 9 0M63 55q5-2 9 0M63 60q5-2 9 0"/>`,
];

export const scene = (m: number): string => {
  const [s, i, l] = palette[m];
  return `<svg class="scene" viewBox="0 0 120 84" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path fill="${s}" d="M0 0h120v84H0z"/>${scenes[m](s, i, l)}</svg>`;
};

/** Centres of the twelve spots on the moth's wings, in the 600 x 380 drawing: January top left, clockwise by pairs. */
export const spots: [number, number][] = [
  [92, 78], [166, 112], [112, 156], [196, 184], [158, 252], [216, 292],
  [384, 292], [442, 252], [404, 184], [488, 156], [434, 112], [508, 78],
];

/** The memory-eating moth. Its wings are made of torn calendar paper; the twelve holes are the missing months. */
export const moth = (): string => {
  const wing = `
    <path class="w-back" d="M282 186C250 210 176 206 138 240c-26 24-14 66 14 84 12 8 14 26 22 34 8-10 16-14 28-14 40 0 72-50 86-116z"/>
    <path class="w-front" d="M286 178C262 96 160 24 34 26c-14 0-16 12-8 22 10 14 6 26 16 38 8 10 4 24 16 36 10 10 8 26 24 36 40 34 130 48 200 34z"/>
    <path class="w-edge" d="M34 26c-14 0-16 12-8 22 10 14 6 26 16 38 8 10 4 24 16 36 10 10 8 26 24 36l10-6c-12-10-10-24-20-36-10-10-8-24-16-36-8-10-6-24-14-34z"/>
    <path class="w-vein" d="M284 178Q190 110 60 44M284 182Q180 160 76 118M280 196Q210 220 160 300M284 200Q240 260 196 336"/>`;
  return `<svg class="moth-svg" viewBox="0 0 600 380" aria-hidden="true">
    <g class="wing left">${wing}</g><g class="wing right"><g transform="matrix(-1 0 0 1 600 0)">${wing}</g></g>
    <g class="m-body">
      <path class="m-feeler" d="M290 122Q270 70 226 58M310 122q20-52 64-64"/>
      <path class="m-feeler thin" d="M282 104l-14 2M274 88l-14 5M262 75l-11 8M248 66l-7 9M318 104l14 2M326 88l14 5M338 75l11 8M352 66l7 9"/>
      <path class="m-abdomen" d="M278 196h44q8 70-22 124-30-54-22-124z"/><path class="m-stripe" d="M278 222q22 8 44 0M281 246q19 8 38 0M286 270q14 7 28 0M292 292q8 4 16 0"/>
      <ellipse class="m-fur" cx="300" cy="178" rx="36" ry="34"/><path class="m-ruff" d="M262 160q10 12 14 2 6 14 14 2 6 12 10 0 4 12 10 0 8 12 14-2 4 10 14-2-4 28-38 30-34-2-38-30z"/>
      <circle class="m-fur" cx="300" cy="136" r="23"/><ellipse class="m-eye" cx="289" cy="136" rx="8" ry="10"/><ellipse class="m-eye" cx="311" cy="136" rx="8" ry="10"/><circle cx="291" cy="132" r="2.4" fill="#fff"/><circle cx="313" cy="132" r="2.4" fill="#fff"/>
    </g></svg>`;
};

/** The lamplighter: a small figure in a big raincoat. The lantern shows how much flame (energy) is left. */
export const keeper = (): string => `<svg class="keeper-svg" viewBox="0 0 200 240" aria-hidden="true">
  <ellipse cx="82" cy="230" rx="62" ry="8" fill="#000" opacity=".4"/>
  <circle class="glow" cx="158" cy="108" r="60"/>
  <path fill="#2a1a2c" d="M62 198h15v30H58q-2-8 4-10zM90 198h15v20q8 2 6 10H90z"/>
  <path fill="#e3a334" d="M82 66q30 0 38 52l14 88q-52 14-104 0l14-88q8-52 38-52z"/><path fill="#b97a1e" d="M82 66q-30 0-38 52l-14 88q16 5 32 6 0-90 20-146z"/>
  <path fill="#e3a334" d="M82 16q36 14 34 56-16 16-34 16T48 72q-2-42 34-56z"/><path fill="#b97a1e" d="M82 16Q46 30 48 72q6 6 14 10-4-40 20-66z"/>
  <path fill="#2a1a2c" d="M88 40q22 8 20 30-10 9-22 8-14-8-8-26 3-9 10-12z"/><circle cx="91" cy="60" r="2.6" fill="#ffe7a8"/><circle cx="102" cy="60" r="2.6" fill="#ffe7a8"/>
  <path fill="#f7ead0" d="M44 92q38 16 78 0l2 12q-42 16-82 0z"/><path fill="#d9503f" d="M52 98h16v30H56z"/>
  <path fill="none" stroke="#5b3a22" stroke-width="5" stroke-linecap="round" d="M112 176 140 52q8-10 18 0"/><path stroke="#5b3a22" stroke-width="2" d="M158 52v20"/>
  <path fill="#e3a334" d="M104 116q18 4 28 20l-10 14q-14-12-26-14z"/><circle cx="126" cy="142" r="8" fill="#2a1a2c"/>
  <path fill="#5b3a22" d="M144 72h28v6h-28zM144 138h28v6h-28z"/><path class="paper" d="M142 78h32q10 30 0 60h-32q-10-30 0-60z"/><path fill="none" stroke="#b9702a" opacity=".5" d="M137 98h42M137 118h42"/>
</svg>`;
