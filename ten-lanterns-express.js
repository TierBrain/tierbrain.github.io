/* Ten Lanterns: the Night Express, the streamliner that carries a Lantern Tour from world to world.
   scene(from, to, o) draws one journey in a 1600 x 900 box: the departure board drops in, the train runs at
   full tilt with the land streaking past, a tunnel swallows it, and it brakes into the next world's station.
   The resting picture (no animation) is the arrival itself, so with reduced motion the station simply shows.
   Only transform and opacity move. A design of our own: no real locomotive, line or station is drawn. */
(function(){
'use strict';

const NAVY = '#1b2440', NAVY2 = '#24305a', DEEP = '#0f1830', RED = '#d6452c', RED2 = '#a8321e', SAFFRON = '#f2a93b', SAFFRON2 = '#f6c46a', TEAL = '#2f7f7a', TEAL2 = '#226062', CREAM = '#f3e6c8';
const DISPLAY = "'Bebas Neue','Oswald','Arial Narrow',sans-serif", LABEL = "'Oswald','Arial Narrow',sans-serif";
const STATIONS = { rome: 'Arena Halt', submarine: 'Harbour Pier', flight: 'Airfield Halt', railway: 'Summit Junction', galleon: 'Storm Quay',
  cave: 'Snowline End', balloon: 'Meadow Halt', manor: 'Manor Road', bigtop: 'Fairground Siding', city: 'Smoke City Terminus' };
const START = 'Lantern Central';
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const f = n => (Math.round(n * 10) / 10).toString();
const range = (a, b, s) => { const out = []; for (let x = a; x <= b + 1e-6; x += s) out.push(x); return out; };
const rays = (cx, cy, colour, n) => range(0, n - 2, 2).map(k => { const a1 = k / n * 2 * Math.PI, a2 = (k + 1) / n * 2 * Math.PI;
  return '<path d="M' + cx + ' ' + cy + ' L' + f(cx + 2600 * Math.cos(a1)) + ' ' + f(cy + 2600 * Math.sin(a1)) + ' L' + f(cx + 2600 * Math.cos(a2)) + ' ' + f(cy + 2600 * Math.sin(a2)) + 'Z" fill="' + colour + '"/>'; }).join('');

/* ---- the streamliner: two coaches and a teardrop-nosed engine, facing right, drawn from its back corner ---- */
function train(){
  let t = '';
  // the lamp's beam, ahead of the nose
  t += '<path d="M1306 -30 L1760 -120 L1760 60Z" fill="' + CREAM + '" opacity=".16"/>';
  [0, 410].forEach(x => {
    t += '<path d="M' + x + ' 0 V-96 Q' + x + ' -120 ' + (x + 24) + ' -120 H' + (x + 376) + ' Q' + (x + 400) + ' -120 ' + (x + 400) + ' -96 V0Z" fill="' + RED + '"/>';
    t += range(x + 26, x + 350, 46).map(w => '<rect x="' + w + '" y="-102" width="30" height="30" rx="5" fill="' + SAFFRON2 + '"/>').join('');
    t += '<rect x="' + (x + 6) + '" y="-117" width="388" height="5" rx="2" fill="' + SAFFRON + '"/>';
  });
  t += '<rect x="398" y="-108" width="16" height="96" fill="' + NAVY + '"/><rect x="808" y="-108" width="16" height="96" fill="' + NAVY + '"/>';
  // the engine: a long teardrop nose
  t += '<path d="M820 0 V-96 Q820 -120 844 -120 H1110 C1236 -120 1306 -72 1330 -14 Q1334 0 1316 0Z" fill="' + RED + '"/>';
  t += '<path d="M1132 -112 H1176 C1222 -108 1256 -94 1276 -76 H1132Z" fill="' + NAVY + '" stroke="' + CREAM + '" stroke-width="4"/>';
  t += '<rect x="846" y="-117" width="270" height="5" rx="2" fill="' + SAFFRON + '"/>';
  t += range(856, 1060, 52).map(w => '<rect x="' + w + '" y="-102" width="34" height="30" rx="5" fill="' + SAFFRON2 + '"/>').join('');
  // the cream stripe running the length, sweeping down the nose, with three speed whiskers
  t += '<path d="M0 -56 H1150 C1228 -54 1286 -38 1318 -18 L1322 -8 C1286 -28 1226 -44 1150 -46 H0Z" fill="' + CREAM + '"/>';
  t += [0, 1, 2].map(k => '<path d="M' + (1150 - k * 60) + ' ' + (-34 + k * 8) + ' H' + (1240 - k * 50) + '" stroke="' + CREAM + '" stroke-width="5" stroke-linecap="round" opacity=".85"/>').join('');
  t += '<text x="960" y="-62" font-family="' + LABEL + '" font-weight="600" font-size="20" letter-spacing="4" fill="' + CREAM + '">NIGHT EXPRESS</text>';
  // skirts, wheels peeping, and the lantern lamp in the nose
  t += '<rect x="0" y="-14" width="1318" height="14" fill="' + RED2 + '"/>';
  t += [60, 330, 470, 740, 880, 1150].map(x => '<circle cx="' + x + '" cy="4" r="11" fill="' + DEEP + '"/>').join('');
  t += '<g class="tlx-lamp"><circle cx="1306" cy="-30" r="12" fill="' + SAFFRON + '"/><circle cx="1306" cy="-30" r="6" fill="' + CREAM + '"/></g>';
  return t;
}

/* ---- the run: night sky, a low moon, land streaking past ---- */
function run(){
  let s = '<rect width="1600" height="900" fill="' + NAVY + '"/>' + rays(1320, 230, '#212d55', 32);
  s += '<circle cx="1320" cy="230" r="86" fill="' + SAFFRON + '"/><circle cx="1320" cy="230" r="66" fill="' + SAFFRON2 + '"/>';
  const hills = '<path d="M0 640 L120 560 L240 610 L380 520 L520 600 L660 540 L800 620 L940 530 L1080 600 L1220 520 L1360 600 L1480 560 L1600 640 V700 H0Z" fill="' + TEAL2 + '"/>';
  s += '<g class="tlx-far"><g>' + hills + '<g transform="translate(1600 0)">' + hills + '</g></g></g>';
  const posts = range(0, 1200, 400).map(x => '<rect x="' + x + '" y="520" width="26" height="200" fill="' + DEEP + '"/>').join('');
  s += '<rect x="0" y="690" width="1600" height="210" fill="' + DEEP + '"/>';
  s += '<g class="tlx-near">' + posts + '<g transform="translate(1600 0)">' + posts + '</g></g>';
  s += '<g class="tlx-lines">' + [[180, 260], [320, 420], [470, 300], [760, 360], [600, 520], [900, 240], [1040, 460]].map(([y, w], k) => '<rect x="' + (k * 210) + '" y="' + y + '" width="' + w + '" height="4" rx="2" fill="' + CREAM + '" opacity=".35"/>').join('') + '</g>';
  return s;
}

/* ---- the stations: every world gets a platform, a name board and its poster on the wall; Smoke City's
   terminus is dressed in full ---- */
function platform(sky, wall, name, poster){
  let s = '<rect width="1600" height="900" fill="' + sky + '"/>';
  s += '<rect x="0" y="300" width="1600" height="360" fill="' + wall + '"/>';
  // the canopy on columns, with a saffron trim
  s += '<path d="M0 250 H1600 V300 H0Z" fill="' + NAVY + '"/><rect x="0" y="292" width="1600" height="10" fill="' + SAFFRON + '"/>';
  s += range(80, 1520, 360).map(x => '<rect x="' + x + '" y="300" width="22" height="360" fill="' + NAVY + '"/><path d="M' + (x - 30) + ' 302 Q' + (x + 11) + ' 340 ' + (x + 52) + ' 302Z" fill="' + NAVY + '"/>').join('');
  // the platform edge and the track
  s += '<rect x="0" y="660" width="1600" height="60" fill="' + CREAM + '"/><rect x="0" y="660" width="1600" height="8" fill="' + SAFFRON + '"/><rect x="0" y="720" width="1600" height="180" fill="' + DEEP + '"/>';
  // the name board
  s += '<g transform="translate(800 360)"><rect x="-400" y="-46" width="800" height="92" rx="10" fill="' + NAVY + '" stroke="' + CREAM + '" stroke-width="6"/>'
    + '<text y="20" text-anchor="middle" font-family="' + DISPLAY + '" font-size="54" letter-spacing="4" fill="' + CREAM + '">' + esc(name.toUpperCase()) + '</text></g>';
  // the world's poster on the wall, and two lamps
  if (poster) s += '<g transform="translate(250 412) scale(.78)"><rect x="-78" y="-104" width="156" height="208" rx="4" fill="' + CREAM + '"/><g transform="translate(0 -18) scale(1.15)"><svg x="-60" y="-60" width="120" height="120" viewBox="-60 -60 120 120" overflow="hidden">' + poster + '</svg></g><rect x="-62" y="62" width="124" height="22" fill="' + NAVY + '"/></g>';
  s += [600, 1000].map(x => '<g transform="translate(' + x + ' 470)"><rect x="-4" y="0" width="8" height="190" fill="' + NAVY + '"/><circle cx="0" cy="-4" r="20" fill="' + SAFFRON2 + '"/><circle cx="0" cy="-4" r="11" fill="' + CREAM + '"/></g>').join('');
  return s;
}
function cityTerminus(){
  let s = '<rect width="1600" height="900" fill="' + NAVY + '"/>' + rays(800, 300, '#212d55', 36);
  // searchlights, then the towers behind the station, windows lit
  s += [[300, -18], [1300, 16]].map(([x, a]) => '<path d="M' + x + ' 640 L' + (x - 120 + a * 6) + ' 0 L' + (x + 120 + a * 6) + ' 0Z" fill="' + CREAM + '" opacity=".08"/>').join('');
  const r = (() => { let a = 99; return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; })();
  let x = -10; while (x < 1610) { const w = 90 + r() * 90, h = 260 + r() * 260, top = 560 - h, c = r() < .5 ? TEAL : TEAL2;
    s += '<path d="M' + f(x) + ' 560 V' + f(top + 30) + ' H' + f(x + w * .2) + ' V' + f(top) + ' H' + f(x + w * .8) + ' V' + f(top + 30) + ' H' + f(x + w) + ' V560Z" fill="' + c + '"/>';
    for (let y = top + 50; y < 540; y += 36) for (let cx = x + 14; cx < x + w - 16; cx += 24) if (r() < .45) s += '<rect x="' + f(cx) + '" y="' + f(y) + '" width="10" height="14" fill="' + SAFFRON + '"/>';
    x += w + 14; }
  // the terminus: an art deco fan arch over the platform
  s += '<path d="M200 560 V330 Q800 120 1400 330 V560Z" fill="' + DEEP + '" opacity=".92"/>';
  s += range(0, 10, 1).map(k => { const a = Math.PI * (1 - k / 10), cx = 800, cy = 560; return '<path d="M' + cx + ' ' + cy + ' L' + f(cx + 560 * Math.cos(a)) + ' ' + f(cy - 360 * Math.sin(a)) + '" stroke="' + SAFFRON + '" stroke-width="4" opacity=".55"/>'; }).join('');
  s += '<path d="M200 330 Q800 120 1400 330" stroke="' + SAFFRON + '" stroke-width="12" fill="none"/>';
  s += '<g transform="translate(800 300)"><circle r="56" fill="' + CREAM + '" stroke="' + NAVY + '" stroke-width="8"/><path d="M0 0 V-38 M0 0 L26 12" stroke="' + NAVY + '" stroke-width="7" stroke-linecap="round"/></g>';
  s += '<g transform="translate(800 430)"><rect x="-420" y="-46" width="840" height="92" rx="10" fill="' + RED + '" stroke="' + CREAM + '" stroke-width="6"/>'
    + '<text y="20" text-anchor="middle" font-family="' + DISPLAY + '" font-size="54" letter-spacing="4" fill="' + CREAM + '">SMOKE CITY TERMINUS</text></g>';
  s += [330, 1270].map(x => '<g transform="translate(' + x + ' 470)"><rect x="-4" y="0" width="8" height="190" fill="' + CREAM + '"/><circle cx="0" cy="-4" r="20" fill="' + SAFFRON2 + '"/><circle cx="0" cy="-4" r="11" fill="' + CREAM + '"/></g>').join('');
  s += '<rect x="0" y="560" width="1600" height="100" fill="' + NAVY2 + '"/>';
  s += '<rect x="0" y="660" width="1600" height="60" fill="' + CREAM + '"/><rect x="0" y="660" width="1600" height="8" fill="' + SAFFRON + '"/><rect x="0" y="720" width="1600" height="180" fill="' + DEEP + '"/>';
  return s;
}
/* ---- the nine other stations, each dressed for its world ---- */
const ring = (x, y, r, a, b2) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + a + '"/><circle cx="' + x + '" cy="' + y + '" r="' + f(r * .76) + '" fill="' + b2 + '"/>';
function nameBoard(name, fill, edge, ink, y){
  return '<g transform="translate(800 ' + (y || 380) + ')"><rect x="-400" y="-46" width="800" height="92" rx="10" fill="' + fill + '" stroke="' + edge + '" stroke-width="6"/>'
    + '<text y="20" text-anchor="middle" font-family="' + DISPLAY + '" font-size="54" letter-spacing="4" fill="' + ink + '">' + esc(name.toUpperCase()) + '</text></g>';
}
const lamp = (x, post, glow) => '<g transform="translate(' + x + ' 470)"><rect x="-4" y="0" width="8" height="190" fill="' + post + '"/><circle cx="0" cy="-4" r="20" fill="' + (glow || SAFFRON2) + '"/><circle cx="0" cy="-4" r="11" fill="' + CREAM + '"/></g>';
const edge = () => '<rect x="0" y="660" width="1600" height="60" fill="' + CREAM + '"/><rect x="0" y="660" width="1600" height="8" fill="' + SAFFRON + '"/><rect x="0" y="720" width="1600" height="180" fill="' + DEEP + '"/>';
const stars = (seed, n, ymax) => { let a = seed, s = ''; const r = () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; for (let i = 0; i < n; i++) s += '<circle cx="' + f(r() * 1600) + '" cy="' + f(150 + r() * (ymax - 150)) + '" r="' + f(1.5 + r() * 2) + '" fill="' + CREAM + '" opacity=".8"/>'; return s; };

const DRESS = {
  // Ancient Rome: the arena wall behind a colonnade
  rome: () => '<rect width="1600" height="900" fill="' + SAFFRON + '"/>' + rays(1420, 210, SAFFRON2, 28) + ring(1420, 210, 96, SAFFRON2, CREAM)
    + '<rect x="0" y="250" width="1600" height="290" fill="' + RED2 + '"/><rect x="0" y="244" width="1600" height="14" fill="#8a2a18"/>'
    + range(10, 1590, 90).map(x => '<path d="M' + (x + 10) + ' 380 V318 a35 35 0 0 1 70 0 V380Z" fill="' + SAFFRON + '"/>').join('')
    + range(0, 1600, 100).map(x => '<path d="M' + (x + 14) + ' 540 V470 a36 36 0 0 1 72 0 V540Z" fill="#6e1f12"/>').join('')
    + range(60, 1560, 200).map((x, k) => '<path d="M' + x + ' 244 V176" stroke="' + NAVY + '" stroke-width="5"/><path d="M' + (x + 2) + ' 178 L' + (x + 58) + ' 190 L' + (x + 2) + ' 204Z" fill="' + (k % 2 ? CREAM : NAVY) + '"/>').join('')
    + range(60, 1540, 245).map(x => '<rect x="' + x + '" y="300" width="36" height="360" fill="' + CREAM + '"/><rect x="' + (x - 8) + '" y="292" width="52" height="16" fill="' + CREAM + '"/>').join('')
    + '<rect x="0" y="276" width="1600" height="22" fill="' + CREAM + '"/>'
    + nameBoard('Arena Halt', CREAM, NAVY, NAVY) + edge(),
  // the submarine: a harbour pier at night, the boat alongside, a lighthouse sweeping
  submarine: () => '<rect width="1600" height="900" fill="' + NAVY + '"/>' + rays(1380, 210, '#212d55', 28) + stars(21, 30, 330) + ring(1380, 210, 64, SAFFRON, SAFFRON2)
    + '<rect x="0" y="390" width="1600" height="270" fill="' + TEAL2 + '"/><path d="M0 390 Q100 378 200 390 T400 390 T600 390 T800 390 T1000 390 T1200 390 T1400 390 T1600 390" stroke="' + CREAM + '" stroke-width="4" fill="none" opacity=".5"/>'
    + '<g transform="translate(150 150)"><path d="M-26 300 L-16 0 H16 L26 300Z" fill="' + CREAM + '"/><path d="M-20 70 H20 M-22 150 H22 M-24 230 H24" stroke="' + RED + '" stroke-width="18"/><rect x="-24" y="-30" width="48" height="34" fill="' + NAVY2 + '"/><circle cy="-14" r="10" fill="' + SAFFRON2 + '"/><path d="M-40 -46 L0 -64 L40 -46Z" fill="' + RED + '"/>'
    + '<g class="tlx-beam"><path d="M0 -14 L420 -110 L420 70Z" fill="' + CREAM + '" opacity=".14"/></g></g>'
    + '<g transform="translate(960 452) scale(.95)"><ellipse cx="300" cy="18" rx="300" ry="40" fill="' + RED + '"/><rect x="250" y="-52" width="110" height="62" rx="12" fill="' + SAFFRON + '"/><path d="M330 -52 V-100 H362" stroke="' + SAFFRON + '" stroke-width="12" fill="none" stroke-linecap="round"/>'
    + range(80, 520, 64).map(x => '<circle cx="' + x + '" cy="18" r="11" fill="' + CREAM + '"/>').join('') + '</g>'
    + range(40, 1560, 160).map(x => '<rect x="' + x + '" y="510" width="22" height="150" fill="#5a3418"/>').join('') + '<rect x="0" y="500" width="1600" height="16" fill="#8a5a2a"/>'
    + nameBoard('Harbour Pier', NAVY, CREAM, CREAM, 330) + lamp(560, NAVY) + lamp(1040, NAVY) + edge(),
  // the night flight: an airfield, the airliner on the apron, a control tower and a windsock
  flight: () => '<rect width="1600" height="900" fill="' + NAVY + '"/>' + rays(1300, 200, '#212d55', 32) + stars(31, 40, 360)
    + '<circle cx="1300" cy="200" r="70" fill="' + SAFFRON + '"/><circle cx="1326" cy="184" r="62" fill="' + NAVY + '"/>'
    + '<rect x="0" y="470" width="1600" height="190" fill="' + NAVY2 + '"/>' + range(20, 1600, 60).map(x => '<circle cx="' + x + '" cy="486" r="5" fill="' + SAFFRON + '"/>').join('')
    + '<g transform="translate(200 250)"><rect x="-34" y="0" width="68" height="220" fill="' + NAVY2 + '"/><rect x="-70" y="-62" width="140" height="66" rx="6" fill="' + CREAM + '"/><rect x="-60" y="-52" width="120" height="36" fill="' + SAFFRON2 + '"/><rect x="-78" y="-74" width="156" height="14" fill="' + RED + '"/></g>'
    + '<g transform="translate(980 440)"><path d="M-30 -4 L220 -14 Q270 -14 290 0 Q270 14 220 14 L-30 8Z" fill="' + RED + '"/><path d="M60 0 L20 70 H50 L120 2Z M70 -4 L40 -60 H66 L120 -6Z" fill="' + RED2 + '"/><path d="M-30 -4 L-50 -50 H-26 L0 -6Z" fill="' + RED2 + '"/>'
    + range(10, 200, 22).map(x => '<rect x="' + x + '" y="-7" width="10" height="7" rx="2" fill="' + CREAM + '"/>').join('') + '</g>'
    + '<g transform="translate(1500 300)"><rect x="-3" y="0" width="6" height="170" fill="' + CREAM + '"/><g class="tlx-sock"><path d="M3 4 L90 14 L90 34 L3 40Z" fill="' + RED + '"/><path d="M33 8 V37 M63 11 V35" stroke="' + CREAM + '" stroke-width="10"/></g></g>'
    + '<path d="M0 520 H1600" stroke="' + CREAM + '" stroke-width="3" stroke-dasharray="40 30" opacity=".6"/>'
    + nameBoard('Airfield Halt', NAVY, SAFFRON, CREAM, 330) + lamp(560, CREAM) + lamp(1040, CREAM) + edge(),
  // the mountain railway: a junction in the peaks, the old steam engine waiting on the branch
  railway: () => '<rect width="1600" height="900" fill="' + NAVY + '"/>' + rays(300, 190, '#212d55', 32) + stars(41, 40, 300) + ring(300, 190, 60, SAFFRON, CREAM)
    + '<path d="M0 520 L180 300 L330 430 L520 220 L720 420 L900 260 L1100 440 L1280 240 L1460 400 L1600 330 V660 H0Z" fill="' + TEAL + '"/>'
    + [[180, 300], [520, 220], [900, 260], [1280, 240]].map(([x, y]) => '<path d="M' + x + ' ' + y + ' L' + (x - 50) + ' ' + (y + 60) + ' L' + (x - 16) + ' ' + (y + 50) + ' L' + x + ' ' + (y + 66) + ' L' + (x + 18) + ' ' + (y + 50) + ' L' + (x + 50) + ' ' + (y + 60) + 'Z" fill="' + CREAM + '"/>').join('')
    + '<path d="M0 560 L300 470 L620 540 L1000 450 L1600 540 V660 H0Z" fill="' + TEAL2 + '"/>'
    + '<g transform="translate(1180 520)"><rect x="0" y="-60" width="150" height="56" rx="26" fill="' + NAVY + '"/><rect x="-80" y="-86" width="80" height="82" rx="4" fill="' + DEEP + '"/><rect x="-66" y="-74" width="40" height="30" fill="' + SAFFRON2 + '"/><rect x="104" y="-104" width="24" height="46" fill="' + DEEP + '"/>'
    + '<path d="M150 -8 L176 4 H150Z" fill="' + RED + '"/><circle cx="154" cy="-34" r="9" fill="' + CREAM + '"/>' + [-40, 40, 100].map(x => '<circle cx="' + x + '" cy="2" r="16" fill="' + DEEP + '"/><circle cx="' + x + '" cy="2" r="6" fill="' + RED + '"/>').join('')
    + '<g class="tlx-puff">' + [[116, -130, 18], [96, -162, 24], [70, -200, 30]].map(([x, y, r]) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + CREAM + '" opacity=".6"/>').join('') + '</g>'
    + '<rect x="-110" y="18" width="320" height="8" fill="' + SAFFRON + '"/></g>'
    + '<g transform="translate(160 300)"><rect x="-5" y="0" width="10" height="360" fill="' + CREAM + '"/><g class="tlx-arm"><rect x="0" y="16" width="90" height="20" fill="' + RED + '"/><rect x="62" y="16" width="10" height="20" fill="' + CREAM + '"/></g><circle cx="-14" cy="26" r="9" fill="#9fe0b0"/></g>'
    + nameBoard('Summit Junction', NAVY, CREAM, CREAM, 360) + '<g transform="translate(800 425)"><rect x="-250" y="-14" width="500" height="34" rx="6" fill="' + CREAM + '"/><text y="10" text-anchor="middle" font-family="' + LABEL + '" font-weight="600" font-size="20" letter-spacing="3" fill="' + NAVY + '">CHANGE HERE FOR THE MOUNTAIN LINE</text></g>'
    + edge(),
  // the galleon: a storm-lashed quay, the ship riding at the harbour wall
  galleon: () => '<rect width="1600" height="900" fill="' + NAVY + '"/><rect y="300" width="1600" height="360" fill="' + TEAL + '"/>'
    + '<g class="tlx-flash"><rect width="1600" height="900" fill="' + CREAM + '" opacity=".25"/><path d="M1270 150 L1230 260 L1266 258 L1214 380" stroke="' + SAFFRON2 + '" stroke-width="10" fill="none" stroke-linejoin="round"/></g>'
    + '<path d="M0 230 Q300 180 600 220 T1200 200 T1600 220 V160 H0Z" fill="' + NAVY2 + '"/>'
    + '<g transform="translate(330 470)"><g class="tlx-roll"><path d="M-220 -30 L240 -30 L200 40 L-180 40Z" fill="#8a5a2a"/><path d="M-210 -14 H230" stroke="#5a3418" stroke-width="5"/>'
    + [[-110, 230], [20, 280], [150, 222]].map(([x, h]) => '<path d="M' + x + ' -30 V-' + (h + 20) + '" stroke="#5a3418" stroke-width="8"/><path d="M' + (x - 64) + ' -' + h + ' Q' + x + ' -' + (h - 30) + ' ' + (x + 64) + ' -' + h + ' L' + (x + 72) + ' -' + f(h * .55) + ' Q' + x + ' -' + f(h * .45) + ' ' + (x - 72) + ' -' + f(h * .55) + 'Z" fill="' + CREAM + '"/><path d="M' + (x - 76) + ' -' + f(h * .46) + ' Q' + x + ' -' + f(h * .34) + ' ' + (x + 76) + ' -' + f(h * .46) + ' L' + (x + 82) + ' -60 Q' + x + ' -52 ' + (x - 82) + ' -60Z" fill="#e8d6aa"/>').join('')
    + '<path d="M20 -300 L70 -290 L20 -280Z" fill="' + RED + '"/></g></g>'
    + '<rect x="0" y="500" width="1600" height="160" fill="' + NAVY2 + '"/>' + range(0, 1600, 80).map(x => '<rect x="' + x + '" y="500" width="76" height="36" fill="' + NAVY + '"/>').join('')
    + range(1000, 1560, 180).map(x => '<rect x="' + x + '" y="476" width="30" height="30" rx="8" fill="' + DEEP + '"/>').join('')
    + '<g class="tlx-rain">' + range(0, 1600, 70).map((x, k) => '<path d="M' + x + ' ' + (140 + (k * 97) % 460) + ' l-18 46" stroke="' + CREAM + '" stroke-width="3" opacity=".45"/>').join('') + '</g>'
    + nameBoard('Storm Quay', CREAM, NAVY, NAVY, 400) + lamp(1300, DEEP) + edge(),
  // the Ice Age cave: a snowbound halt at the end of the line, the cave mouth glowing
  cave: () => '<rect width="1600" height="900" fill="' + NAVY + '"/>' + stars(51, 60, 420)
    + '<path d="M0 470 Q200 400 420 440 T860 420 T1300 450 T1600 430 V660 H0Z" fill="' + CREAM + '"/>'
    + '<path d="M1060 660 V360 Q1180 170 1380 230 Q1560 290 1600 250 V660Z" fill="#5a3418"/><path d="M1160 660 V470 Q1250 330 1340 470 V660Z" fill="#2a1508"/>'
    + '<g class="tlx-glow"><ellipse cx="1250" cy="600" rx="150" ry="110" fill="' + SAFFRON + '" opacity=".55"/><ellipse cx="1250" cy="620" rx="80" ry="60" fill="' + RED + '" opacity=".7"/></g>'
    + '<path d="M1060 360 L1080 400 L1096 370 L1112 410 L1130 362" stroke="' + CREAM + '" stroke-width="10" fill="none" stroke-linejoin="round"/>'
    + '<rect x="0" y="250" width="1000" height="44" fill="' + NAVY2 + '"/><path d="M0 250 Q500 226 1000 250" fill="' + CREAM + '"/>' + range(40, 960, 60).map(x => '<path d="M' + x + ' 294 l8 34 l8 -34Z" fill="' + CREAM + '"/>').join('')
    + range(80, 900, 280).map(x => '<rect x="' + x + '" y="294" width="20" height="366" fill="' + NAVY2 + '"/>').join('')
    + '<g transform="translate(1520 600)"><rect x="-30" y="-50" width="60" height="62" fill="' + RED + '"/><rect x="-40" y="-30" width="80" height="14" fill="' + CREAM + '"/></g>'
    + '<g class="tlx-snow">' + range(0, 1600, 53).map((x, k) => '<circle cx="' + x + '" cy="' + (160 + (k * 131) % 480) + '" r="' + (3 + k % 3) + '" fill="' + CREAM + '"/>').join('') + '</g>'
    + nameBoard('Snowline End', NAVY, CREAM, CREAM, 380) + edge(),
  // the hot air balloon: a country halt, the balloon tethered in the meadow
  balloon: () => '<rect width="1600" height="900" fill="#9fd0e0"/>' + rays(1420, 190, '#b2dbe7', 28) + ring(1420, 190, 84, SAFFRON2, SAFFRON)
    + [[220, 220], [660, 170], [1050, 250]].map(([x, y]) => '<g fill="' + CREAM + '"><ellipse cx="' + x + '" cy="' + y + '" rx="110" ry="30"/><ellipse cx="' + (x - 30) + '" cy="' + (y - 20) + '" rx="50" ry="30"/><ellipse cx="' + (x + 30) + '" cy="' + (y - 24) + '" rx="46" ry="30"/></g>').join('')
    + '<path d="M0 460 Q300 400 640 440 T1280 420 T1600 440 V660 H0Z" fill="' + TEAL + '"/>'
    + '<path d="M0 520 L300 470 L620 520 L960 480 L1300 530 L1600 490 V660 H0Z" fill="' + TEAL2 + '"/><path d="M300 470 L620 520 L560 660 L240 660Z" fill="' + SAFFRON + '"/><path d="M960 480 L1300 530 L1360 660 L1000 660Z" fill="#e8c28a"/>'
    + '<g transform="translate(190 300)"><g class="tlx-sway"><path d="M0 -150 C120 -150 140 0 26 110 L-26 110 C-140 0 -120 -150 0 -150Z" fill="' + RED + '"/><path d="M0 -150 C46 -150 52 0 10 110 L-10 110 C-52 0 -46 -150 0 -150Z" fill="' + SAFFRON + '"/><path d="M0 -150 C20 -150 22 0 4 110 L-4 110 C-22 0 -20 -150 0 -150Z" fill="' + CREAM + '"/>'
    + '<path d="M-26 110 L-20 160 M26 110 L20 160" stroke="#5a3418" stroke-width="3"/><rect x="-30" y="160" width="60" height="40" rx="6" fill="#8a5a2a"/></g><path d="M0 200 L0 300" stroke="#5a3418" stroke-width="3" stroke-dasharray="6 6"/></g>'
    + '<g transform="translate(1340 470)"><rect x="-90" y="-70" width="180" height="20" fill="' + RED + '"/><rect x="-80" y="-50" width="12" height="240" fill="' + CREAM + '"/><rect x="68" y="-50" width="12" height="240" fill="' + CREAM + '"/><path d="M-100 -70 L0 -120 L100 -70Z" fill="' + RED2 + '"/></g>'
    + nameBoard('Meadow Halt', CREAM, TEAL2, TEAL2, 360) + edge(),
  // the manor: a little gas-lit station, the manor on its hill, bats against the moon
  manor: () => '<rect width="1600" height="900" fill="' + NAVY + '"/>' + rays(1240, 220, '#212d55', 32) + stars(61, 40, 420) + ring(1240, 220, 110, SAFFRON, CREAM)
    + '<path d="M0 520 Q300 420 640 470 T1200 400 T1600 440 V660 H0Z" fill="' + DEEP + '"/>'
    + '<g transform="translate(1100 410)"><path d="M-160 0 V-130 L-110 -200 L-60 -130 V-160 L10 -270 L80 -160 V-130 H140 L190 -220 L240 -130 V0Z" fill="' + DEEP + '"/>'
    + [[-130, -100], [-90, -100], [-20, -150], [30, -150], [-20, -80], [110, -100], [170, -100]].map(([x, y], k) => '<rect x="' + x + '" y="' + y + '" width="22" height="36" rx="11" fill="' + (k % 3 === 1 ? NAVY2 : SAFFRON) + '"/>').join('') + '</g>'
    + [[300, 200], [380, 240], [460, 190]].map(([x, y]) => '<path d="M' + x + ' ' + y + ' q12 -12 24 0 q12 -12 24 0 q-12 4 -24 14 q-12 -10 -24 -14Z" fill="' + DEEP + '"/>').join('')
    + '<path d="M0 300 H900 V330 H0Z" fill="' + DEEP + '"/>' + range(60, 860, 200).map(x => '<rect x="' + x + '" y="330" width="16" height="330" fill="' + DEEP + '"/>').join('')
    + '<path d="' + range(0, 1600, 30).map(x => 'M' + x + ' 660 V600 l-6 -12 h12 l-6 12').join(' ') + '" stroke="' + DEEP + '" stroke-width="5" fill="' + DEEP + '"/><path d="M0 612 H1600" stroke="' + DEEP + '" stroke-width="6"/>'
    + nameBoard('Manor Road', NAVY2, CREAM, CREAM, 380) + lamp(240, DEEP, SAFFRON) + lamp(640, DEEP, SAFFRON) + edge(),
  // the big top: a fairground siding, circus wagons beside the track
  bigtop: () => '<rect width="1600" height="900" fill="' + NAVY + '"/>' + rays(1100, 300, '#212d55', 36) + stars(71, 40, 300)
    + '<g transform="translate(1100 560)">' + range(0, 11, 1).map(k => { const x1 = -380 + k * 760 / 12, x2 = x1 + 760 / 12; return '<path d="M0 -380 L' + f(x1) + ' 0 L' + f(x2) + ' 0Z" fill="' + (k % 2 ? CREAM : RED) + '"/>'; }).join('')
    + '<path d="M0 -380 V-430" stroke="' + CREAM + '" stroke-width="6"/><path d="M0 -430 L50 -418 L0 -406Z" fill="' + SAFFRON + '"/></g>'
    + '<path d="M80 150 Q800 230 1520 150" stroke="' + CREAM + '" stroke-width="3" fill="none"/>' + range(0, 18, 1).map(k => { const t = (k + .5) / 19, x = 80 + t * 1440, y = 150 + 4 * t * (1 - t) * 80; return '<path d="M' + f(x - 16) + ' ' + f(y) + ' L' + f(x + 16) + ' ' + f(y) + ' L' + f(x) + ' ' + f(y + 34) + 'Z" fill="' + [RED, SAFFRON, TEAL, CREAM][k % 4] + '"/>'; }).join('')
    + '<rect x="0" y="560" width="1600" height="100" fill="' + DEEP + '"/>'
    + [100, 400].map((x, k) => '<g transform="translate(' + x + ' 560)"><rect x="0" y="-150" width="250" height="130" rx="10" fill="' + (k ? TEAL : RED) + '"/><rect x="-6" y="-162" width="262" height="20" rx="6" fill="' + SAFFRON + '"/>'
      + '<path d="' + range(20, 220, 40).map(c => 'M' + c + ' -130 V-40').join(' ') + '" stroke="' + CREAM + '" stroke-width="6"/>' + [50, 200].map(c => '<circle cx="' + c + '" cy="-14" r="24" fill="' + SAFFRON + '"/><circle cx="' + c + '" cy="-14" r="8" fill="' + DEEP + '"/>').join('') + '</g>').join('')
    + nameBoard('Fairground Siding', RED, CREAM, CREAM, 400) + edge()
};
function station(id, poster){
  if (id === 'city') return cityTerminus();
  return DRESS[id] ? DRESS[id]() : platform(NAVY, NAVY2, STATIONS[id] || START, poster);
}
const UNDER = { rome: SAFFRON, submarine: NAVY, flight: NAVY, railway: NAVY, galleon: NAVY, cave: NAVY, balloon: '#9fd0e0', manor: NAVY, bigtop: NAVY, city: NAVY };

/* ---- the departure board along the top ---- */
function board(o){
  return '<g class="tlx-board"><rect x="230" y="30" width="1140" height="104" rx="10" fill="' + DEEP + '" stroke="' + SAFFRON + '" stroke-width="5"/>'
    + '<text x="268" y="72" font-family="' + LABEL + '" font-weight="600" font-size="22" letter-spacing="5" fill="' + SAFFRON + '">NEXT STOP</text>'
    + '<text x="268" y="118" font-family="' + DISPLAY + '" font-size="42" letter-spacing="3" fill="' + CREAM + '">' + esc((o.toName || '').toUpperCase()) + '</text>'
    + '<text x="1332" y="72" text-anchor="end" font-family="' + LABEL + '" font-weight="600" font-size="22" letter-spacing="4" fill="' + SAFFRON + '">' + esc(o.due || '') + '</text>'
    + '<text x="1332" y="118" text-anchor="end" font-family="' + DISPLAY + '" font-size="38" letter-spacing="3" fill="' + (o.late ? '#ff8a6a' : '#9fe0b0') + '">' + esc(o.status || '') + '</text></g>';
}

function scene(from, to, o){
  o = o || {};
  const toName = STATIONS[to] || START;
  let s = '<svg class="tlx" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false"><defs><clipPath id="tlx-frame"><rect width="1600" height="900"/></clipPath></defs><g clip-path="url(#tlx-frame)">';
  // the arrival (the resting picture) underneath; the run and the tunnel play over it
  const under = UNDER[to] || NAVY;
  s += '<g class="tlx-stationl"><rect width="1600" height="900" fill="' + under + '"/><rect y="720" width="1600" height="180" fill="' + DEEP + '"/><g class="tlx-arrive">' + station(to, o.poster) + '</g></g>';
  s += '<g class="tlx-runl">' + run() + '</g>';
  s += '<g transform="translate(130 640)"><g class="tlx-train"><g class="tlx-bob">' + train() + '</g></g></g>';
  s += '<rect x="0" y="652" width="1600" height="10" fill="' + SAFFRON + '"/>';
  s += '<g opacity=".55">' + range(0, 1580, 80).map(x => '<rect x="' + x + '" y="760" width="44" height="12" rx="2" fill="' + NAVY2 + '"/>').join('') + '<rect x="0" y="790" width="1600" height="6" fill="' + NAVY2 + '"/></g>';
  s += '<g class="tlx-tunnel"><rect x="-5000" y="0" width="2600" height="900" fill="' + DEEP + '"/><rect x="-5040" y="0" width="48" height="900" fill="' + NAVY2 + '"/><rect x="-4996" y="0" width="10" height="900" fill="' + SAFFRON + '"/></g>';
  s += board({ toName, due: o.due, status: o.status, late: o.late });
  return s + '</g></svg>';
}

const CSS = `
.tlx{display:block;width:100%;height:100%}
.tlx .tlx-runl{opacity:0}
.tlx.run .tlx-runl{animation:tlx-runvis 5.4s linear both}
.tlx.run .tlx-stationl{animation:tlx-stationvis 5.4s linear both}
.tlx.run .tlx-arrive{animation:tlx-arrive 1.9s cubic-bezier(.12,.72,.28,1) 3.35s both}
.tlx.run .tlx-train{animation:tlx-in 1.7s cubic-bezier(.55,0,.85,.6) both}
.tlx.run .tlx-bob{animation:tlx-bob .32s ease-in-out 1.6s 6 alternate}
.tlx.run .tlx-far{animation:tlx-scroll 1.1s linear infinite}
.tlx.run .tlx-near{animation:tlx-scroll400 .14s linear infinite}
.tlx.run .tlx-lines{animation:tlx-lines .5s linear infinite}
.tlx.run .tlx-tunnel{animation:tlx-tunnel 1s linear 2.85s both}
.tlx.run .tlx-board{animation:tlx-drop .6s cubic-bezier(.3,1.4,.5,1) .15s both}
.tlx.run .tlx-lamp{animation:tlx-lamp 1.2s ease-in-out infinite}
@keyframes tlx-runvis{0%,61%{opacity:1}62%,100%{opacity:0}}
@keyframes tlx-stationvis{0%,61%{opacity:0}62%,100%{opacity:1}}
@keyframes tlx-arrive{from{transform:translateX(1500px)}to{transform:translateX(0)}}
@keyframes tlx-in{from{transform:translateX(-1800px)}to{transform:translateX(0)}}
@keyframes tlx-bob{from{transform:translateY(0)}to{transform:translateY(-4px)}}
@keyframes tlx-scroll{from{transform:translateX(0)}to{transform:translateX(-1600px)}}
@keyframes tlx-scroll400{from{transform:translateX(0)}to{transform:translateX(-400px)}}
@keyframes tlx-lines{from{transform:translateX(400px);opacity:.2}50%{opacity:1}to{transform:translateX(-600px);opacity:.2}}
@keyframes tlx-tunnel{from{transform:translateX(6700px)}to{transform:translateX(2300px)}}
@keyframes tlx-drop{from{transform:translateY(-180px);opacity:0}to{transform:translateY(0);opacity:1}}
@keyframes tlx-lamp{50%{opacity:.6}}
.tlx .tlx-beam{animation:tlx-sweep 4s ease-in-out infinite alternate}
.tlx .tlx-sock,.tlx .tlx-sway{animation:tlx-swing 2.4s ease-in-out infinite alternate}
.tlx .tlx-puff{animation:tlx-rise 2s ease-out infinite}
.tlx .tlx-flash{opacity:0;animation:tlx-flash 3.2s linear 1s infinite}
.tlx .tlx-roll{animation:tlx-roll 3s ease-in-out infinite alternate}
.tlx .tlx-rain{animation:tlx-rain .5s linear infinite}
.tlx .tlx-glow{animation:tlx-lamp 1.6s ease-in-out infinite}
.tlx .tlx-snow{animation:tlx-snow 6s linear infinite}
@keyframes tlx-sweep{from{transform:rotate(-8deg)}to{transform:rotate(8deg)}}
@keyframes tlx-swing{from{transform:rotate(-3deg)}to{transform:rotate(3deg)}}
@keyframes tlx-rise{from{transform:translateY(0);opacity:1}to{transform:translateY(-60px);opacity:0}}
@keyframes tlx-flash{0%,88%,100%{opacity:0}90%,94%{opacity:1}}
@keyframes tlx-roll{from{transform:rotate(-2.5deg)}to{transform:rotate(2.5deg)}}
@keyframes tlx-rain{from{transform:translate(0,0)}to{transform:translate(-18px,46px)}}
@keyframes tlx-snow{from{transform:translateY(-40px)}to{transform:translateY(40px)}}
@media (prefers-reduced-motion:reduce){.tlx *{animation:none!important}}
`;
let styled = false;
function ensureStyle(){ if (styled || typeof document === 'undefined') return; styled = true; const st = document.createElement('style'); st.id = 'tlx-style'; st.textContent = CSS; document.head.appendChild(st); }

window.TL_EXPRESS = { scene: (a, b, o) => { ensureStyle(); return scene(a, b, o); }, STATIONS, START, RUN_MS: 5400 };
})();
