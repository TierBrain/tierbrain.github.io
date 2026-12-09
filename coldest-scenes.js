/* Coldest Answer cutscenes: an opening, one scene per level, and two endings.
   ColdScenes.play(kind, host) paints the scene into a canvas inside host and returns { D: length in seconds, at: when the title arrives, stop() }.
   Everything is drawn on a 1600 x 900 stage that covers the host, so on a phone only the middle (x 600 to 1000) shows:
   the story lives there. The title pane covers the lower third, so the action stays in the upper two thirds.
   No real places: generic hills, lakes and caves, and Bram the penguin. */
(function(){
'use strict';
const TAU = Math.PI * 2;
const clamp = x => x < 0 ? 0 : x > 1 ? 1 : x;
const seg = (t, a, b) => clamp((t - a) / (b - a));
const ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const out = x => 1 - Math.pow(1 - clamp(x), 3);
const back = x => { x = clamp(x); const c = 1.70158; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = s => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
function lin(X, x0, y0, x1, y1, stops){ const g = X.createLinearGradient(x0, y0, x1, y1); stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c)); return g; }
function glow(X, x, y, r, c0, c1){ const g = X.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, c0); g.addColorStop(1, c1); X.fillStyle = g; X.fillRect(x - r, y - r, r * 2, r * 2); }

/* ---------- shared pieces ---------- */
function sky(X, stops){ X.fillStyle = lin(X, 0, 0, 0, 900, stops); X.fillRect(-600, -100, 2800, 1100); }
function stars(X, t, n, still){
  for (let i = 0; i < n; i++) {
    const x = rnd(i) * 1600, y = rnd(i + 99) * 520, tw = still == null ? 1 : 1 - still;
    X.globalAlpha = .35 + .65 * (.5 + .5 * Math.sin(t * (1.5 + rnd(i + 7) * 3) * tw + i)) * (rnd(i + 3) * .6 + .4);
    X.fillStyle = '#fff'; X.beginPath(); X.arc(x, y, rnd(i + 5) > .9 ? 2.2 : 1.2, 0, TAU); X.fill();
  }
  X.globalAlpha = 1;
}
function aurora(X, t, base, amp, cols, a){
  X.save(); X.globalCompositeOperation = 'lighter';
  cols.forEach((c, k) => {
    const H = 150 + k * 20, g = X.createLinearGradient(0, -H, 0, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.7, c); g.addColorStop(1, 'rgba(0,0,0,0)');
    X.fillStyle = g;
    for (let x = -200; x <= 1800; x += 6) {
      const y = base + k * 40 + Math.sin(x / 230 + t * .45 + k * 1.7) * amp + Math.sin(x / 83 + t * .9 + k) * amp * .3;
      const h = .7 + .3 * Math.sin(x / 47 + t * 1.6 + k * 3), ray = .45 + .55 * Math.pow(.5 + .5 * Math.sin(x / 19 + t * 2.2 + k * 5), 3);
      X.globalAlpha = a * ray * (.55 + .45 * Math.sin(x / 400 + t * .3 + k));
      X.save(); X.translate(x, y); X.scale(1, h); X.fillRect(0, -H, 7, H); X.restore();
    }
  });
  X.restore(); X.globalAlpha = 1;
}
function snowfall(X, t, n, wind, size, col){
  X.fillStyle = col || 'rgba(255,255,255,.85)';
  for (let i = 0; i < n; i++) {
    const sp = 40 + rnd(i + 11) * 70, x = ((rnd(i) * 2000 + t * (wind || 20) + Math.sin(t + i) * 14) % 2000 + 2000) % 2000 - 200, y = ((rnd(i + 50) * 1000 + t * sp) % 1000) - 50;
    X.beginPath(); X.arc(x, y, (size || 1) * (1 + rnd(i + 2) * 2.4), 0, TAU); X.fill();
  }
}
function hills(X, base, amp, seed, col, shift){
  X.fillStyle = col; X.beginPath(); X.moveTo(-400, 1000);
  for (let x = -400; x <= 2000; x += 20) { const u = (x + (shift || 0)) / 1600; X.lineTo(x, base - amp * (Math.sin(u * 5.1 + seed) * .55 + Math.sin(u * 11.3 + seed * 2.3) * .3 + Math.sin(u * 23 + seed * 4.1) * .15)); }
  X.lineTo(2000, 1000); X.closePath(); X.fill();
}
function peaks(X, base, col, cap, seed){
  X.fillStyle = col; X.beginPath(); X.moveTo(-400, 1000); const pts = [];
  for (let i = 0; i <= 14; i++) { const x = -400 + i * 180 + rnd(i + seed) * 60, y = base - (i % 2 ? 60 + rnd(i * 3 + seed) * 80 : 200 + rnd(i * 5 + seed) * 120); pts.push([x, y]); X.lineTo(x, y); }
  X.lineTo(2000, 1000); X.closePath(); X.fill();
  if (cap) { X.fillStyle = cap; pts.forEach((p, i) => { if (i % 2 || i === 0 || i === pts.length - 1) return; const a = pts[i - 1], b = pts[i + 1]; X.beginPath(); X.moveTo(p[0], p[1]); X.lineTo(lerp(p[0], b[0], .28), lerp(p[1], b[1], .28)); X.lineTo(lerp(p[0], b[0], .16), lerp(p[1], b[1], .2) + 14); X.lineTo(lerp(p[0], a[0], .14), lerp(p[1], a[1], .22) + 10); X.lineTo(lerp(p[0], a[0], .28), lerp(p[1], a[1], .28)); X.closePath(); X.fill(); }); }
}
function pine(X, x, y, s, col, snow){
  X.fillStyle = '#4a3426'; X.fillRect(x - 5 * s, y - 16 * s, 10 * s, 18 * s);
  for (let k = 0; k < 3; k++) {
    const w = (54 - k * 12) * s, top = y - (40 + k * 34) * s - 40 * s, bot = y - (14 + k * 32) * s;
    X.fillStyle = col; X.beginPath(); X.moveTo(x, top); X.lineTo(x + w, bot); X.lineTo(x - w, bot); X.closePath(); X.fill();
    if (snow) { X.fillStyle = snow; X.beginPath(); X.moveTo(x, top); X.lineTo(x + w * .45, top + (bot - top) * .45); X.quadraticCurveTo(x, top + (bot - top) * .6, x - w * .45, top + (bot - top) * .45); X.closePath(); X.fill(); }
  }
}
function flake(X, x, y, r, rot, grow, col, lw){
  X.save(); X.translate(x, y); X.rotate(rot || 0); X.strokeStyle = col || '#fff'; X.lineWidth = lw || r * .06; X.lineCap = 'round';
  const g = grow == null ? 1 : grow;
  for (let k = 0; k < 6; k++) {
    X.save(); X.rotate(k * TAU / 6); const L = r * g;
    X.beginPath(); X.moveTo(0, 0); X.lineTo(0, -L); X.stroke();
    [[.32, .3], [.55, .26], [.78, .18]].forEach(([p, b]) => { const pp = clamp((g - p * .8) / .3); if (pp <= 0) return; const by = -r * p, bl = r * b * pp; X.beginPath(); X.moveTo(0, by); X.lineTo(bl * .87, by - bl * .5); X.moveTo(0, by); X.lineTo(-bl * .87, by - bl * .5); X.stroke(); });
    X.restore();
  }
  X.restore();
}

/* ---------- Bram, the same penguin as on the page ---------- */
function pip(X, x, y, s, o){
  o = o || {};
  X.save(); X.translate(x, y); X.rotate(o.sway || 0); X.scale(s * (o.flip ? -1 : 1), s); X.translate(-60, -145);
  if (o.shiver) X.translate(Math.sin(o.shiver * 90) * 1.4, 0);
  X.fillStyle = 'rgba(10,30,50,.22)'; X.beginPath(); X.ellipse(60, 145, 34, 4.5, 0, 0, TAU); X.fill();
  if (o.sled) { X.fillStyle = '#c4362f'; X.beginPath(); X.moveTo(8, 132); X.lineTo(118, 132); X.quadraticCurveTo(130, 132, 128, 120); X.lineTo(124, 120); X.quadraticCurveTo(124, 126, 116, 126); X.lineTo(8, 126); X.closePath(); X.fill(); X.fillStyle = '#7a4a2a'; X.fillRect(6, 136, 116, 5); X.fillRect(20, 128, 5, 9); X.fillRect(96, 128, 5, 9); }
  if (o.pack) { X.fillStyle = '#c98a12'; X.strokeStyle = '#7a520a'; X.lineWidth = 2; X.beginPath(); X.roundRect ? X.roundRect(76, 66, 34, 50, 10) : X.rect(76, 66, 34, 50); X.fill(); X.stroke(); X.fillStyle = '#e2ad55'; X.beginPath(); X.roundRect ? X.roundRect(90, 76, 18, 16, 4) : X.rect(90, 76, 18, 16); X.fill(); X.fillStyle = '#7cc4ee'; X.beginPath(); X.ellipse(93, 64, 18, 7, 0, 0, TAU); X.fill(); }
  X.fillStyle = '#f29a2e';
  if (o.skate) { X.strokeStyle = '#d9e6ef'; X.lineWidth = 3; X.beginPath(); X.moveTo(28, 146); X.lineTo(58, 146); X.moveTo(64, 146); X.lineTo(94, 146); X.stroke(); }
  const step = o.walk ? Math.sin(o.walk * 10) * 4 : 0;
  X.beginPath(); X.ellipse(44, 139 - Math.max(0, step), 13, 5.5, 0, 0, TAU); X.fill(); X.beginPath(); X.ellipse(76, 139 - Math.max(0, -step), 13, 5.5, 0, 0, TAU); X.fill();
  const fl = o.flap || 0;
  X.fillStyle = '#1a2944';
  X.save(); X.translate(30, 80); X.rotate(fl); X.beginPath(); X.moveTo(-2, -4); X.bezierCurveTo(-18, 12, -20, 32, -14, 44); X.bezierCurveTo(-6, 36, 0, 24, 2, 12); X.closePath(); X.fill(); X.restore();
  X.save(); X.translate(90, 80); X.rotate(-fl); X.beginPath(); X.moveTo(2, -4); X.bezierCurveTo(18, 12, 20, 32, 14, 44); X.bezierCurveTo(6, 36, 0, 24, -2, 12); X.closePath(); X.fill(); X.restore();
  X.beginPath(); X.ellipse(60, 90, 37, 50, 0, 0, TAU); X.fill();
  X.fillStyle = '#fbfdff'; X.beginPath(); X.ellipse(60, 102, 26, 35, 0, 0, TAU); X.fill();
  const lx = o.look ? o.look[0] : 0, ly = o.look ? o.look[1] : 0;
  if (o.shades) {
    X.fillStyle = '#fbfdff'; X.beginPath(); X.arc(49, 58, 8, 0, TAU); X.arc(71, 58, 8, 0, TAU); X.fill();
    X.strokeStyle = '#ffd36b'; X.lineWidth = 2.4; X.fillStyle = '#0b0f18'; X.beginPath(); X.roundRect ? X.roundRect(36, 51, 22, 14, 5) : X.rect(36, 51, 22, 14); X.fill(); X.stroke(); X.beginPath(); X.roundRect ? X.roundRect(62, 51, 22, 14, 5) : X.rect(62, 51, 22, 14); X.fill(); X.stroke();
    X.beginPath(); X.moveTo(58, 56); X.lineTo(62, 56); X.stroke();
    X.fillStyle = 'rgba(124,196,238,.75)'; X.beginPath(); X.moveTo(39, 62); X.lineTo(45, 53); X.lineTo(49, 53); X.lineTo(43, 62); X.closePath(); X.fill(); X.beginPath(); X.moveTo(65, 62); X.lineTo(71, 53); X.lineTo(75, 53); X.lineTo(69, 62); X.closePath(); X.fill();
  } else {
    X.fillStyle = '#fbfdff'; X.beginPath(); X.arc(49, 58, 8, 0, TAU); X.arc(71, 58, 8, 0, TAU); X.fill();
    const big = o.shock ? 2.6 : 4.2;
    X.fillStyle = '#11233a'; X.beginPath(); X.arc(50 + lx, 59 + ly, big, 0, TAU); X.arc(72 + lx, 59 + ly, big, 0, TAU); X.fill();
    X.fillStyle = '#fff'; X.beginPath(); X.arc(51.4 + lx, 57.3 + ly, 1.4, 0, TAU); X.arc(73.4 + lx, 57.3 + ly, 1.4, 0, TAU); X.fill();
    if (o.blink) { X.fillStyle = '#1a2944'; X.fillRect(40, 49, 40, 18); X.strokeStyle = '#fbfdff'; X.lineWidth = 2; X.beginPath(); X.moveTo(43, 59); X.lineTo(55, 59); X.moveTo(65, 59); X.lineTo(77, 59); X.stroke(); }
  }
  X.fillStyle = o.hot ? 'rgba(255,90,74,.9)' : 'rgba(244,163,163,.75)'; X.beginPath(); X.arc(41, 70, o.hot ? 5.5 : 4.2, 0, TAU); X.arc(79, 70, o.hot ? 5.5 : 4.2, 0, TAU); X.fill();
  X.fillStyle = '#f29a2e'; X.beginPath(); X.moveTo(53, 67); X.lineTo(67, 67); X.lineTo(60, o.shock ? 78 : 76); X.closePath(); X.fill();
  if (o.shock) { X.fillStyle = '#7a2a1a'; X.beginPath(); X.ellipse(60, 71, 3, 2, 0, 0, TAU); X.fill(); }
  /* Bram's navy-and-white striped scarf: the tail swings with o.scarf */
  const sw = o.scarf || 0, tx = 90 + sw * 18, ty = 116 - sw * 14, bx2 = 78 + sw * 20, by2 = 117 - sw * 10;
  const tail = () => { X.beginPath(); X.moveTo(78, 89); X.lineTo(tx, ty); X.lineTo(bx2, by2); X.lineTo(71, 92); X.closePath(); };
  X.fillStyle = '#fbfdff'; tail(); X.fill();
  X.save(); tail(); X.clip(); X.strokeStyle = '#2b4f93'; X.lineWidth = 4.5;
  const ax = 74.5, ay = 90.5, ex = (tx + bx2) / 2, ey = (ty + by2) / 2, dx = ex - ax, dy = ey - ay, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
  [.25, .52, .8].forEach(f => { const px = ax + dx * f, py = ay + dy * f; X.beginPath(); X.moveTo(px - nx * 20, py - ny * 20); X.lineTo(px + nx * 20, py + ny * 20); X.stroke(); });
  X.restore();
  X.strokeStyle = '#0f2a4a'; X.lineWidth = 1.6; X.lineJoin = 'round'; tail(); X.stroke();
  const band = () => { X.beginPath(); X.moveTo(27, 78); X.quadraticCurveTo(60, 92, 93, 78); X.lineTo(93, 88); X.quadraticCurveTo(60, 102, 27, 88); X.closePath(); };
  X.fillStyle = '#fbfdff'; band(); X.fill();
  X.save(); band(); X.clip(); X.fillStyle = '#2b4f93'; for (let k = 0; k < 7; k++) X.fillRect(31 + k * 9, 70, 4.5, 40); X.restore();
  X.strokeStyle = '#0f2a4a'; band(); X.stroke();
  /* and ice-blue earmuffs */
  X.strokeStyle = '#2a73b8'; X.lineWidth = 6; X.lineCap = 'round'; X.beginPath(); X.moveTo(25, 66); X.bezierCurveTo(23, 22, 97, 22, 95, 66); X.stroke();
  [24, 96].forEach(cx => { X.fillStyle = '#9fdcff'; X.strokeStyle = '#2a73b8'; X.lineWidth = 2.2; X.beginPath(); X.arc(cx, 66, 12.5, 0, TAU); X.fill(); X.stroke(); X.fillStyle = '#d8f2ff'; X.beginPath(); X.arc(cx, 66, 6.5, 0, TAU); X.fill(); });
  if (o.crown != null) {
    const cy = -lerp(260, 0, out(o.crown));
    X.save(); X.translate(0, cy + 22); X.fillStyle = 'rgba(190,232,255,.95)'; X.strokeStyle = '#fff'; X.lineWidth = 2;
    X.beginPath(); X.moveTo(34, 10); X.lineTo(36, -18); X.lineTo(46, -4); X.lineTo(52, -26); X.lineTo(60, -6); X.lineTo(68, -26); X.lineTo(74, -4); X.lineTo(84, -18); X.lineTo(86, 10); X.closePath(); X.fill(); X.stroke();
    X.fillStyle = '#7cc4ee'; [[52, -14], [68, -14], [60, 0]].forEach(p => { X.beginPath(); X.arc(p[0], p[1], 3.2, 0, TAU); X.fill(); });
    X.restore();
  }
  if (o.lantern) {
    X.save(); X.translate(104, 104); X.strokeStyle = '#3a3026'; X.lineWidth = 2.5; X.beginPath(); X.moveTo(-14, -18); X.lineTo(0, -6); X.stroke();
    X.fillStyle = '#5b4a36'; X.fillRect(-9, -6, 18, 4); X.fillRect(-9, 18, 18, 4);
    X.fillStyle = 'rgba(255,214,120,.95)'; X.fillRect(-7, -2, 14, 20); X.restore();
  }
  if (o.lolly) {
    X.save(); X.translate(102, 96); X.fillStyle = '#c9a26b'; X.fillRect(-2, 4, 4, 18);
    X.fillStyle = '#ff7a9c'; X.beginPath(); X.ellipse(0, -8, 10, 16, 0, 0, TAU); X.fill(); X.fillStyle = '#ffd1dd'; X.fillRect(-6, -18, 4, 14);
    X.fillStyle = '#ff7a9c'; X.beginPath(); X.arc(3, 10 + (o.lolly * 26) % 26, 2.4, 0, TAU); X.fill(); X.restore();
  }
  if (o.letter) { X.save(); X.translate(60, 104); X.rotate(Math.sin((o.letter || 0) * 3) * .04); X.fillStyle = '#fffaf0'; X.strokeStyle = '#d8c9a8'; X.lineWidth = 1.5; X.fillRect(-24, -16, 48, 32); X.strokeRect(-24, -16, 48, 32);
    X.strokeStyle = '#9aa7b4'; X.lineWidth = 2; for (let i = 0; i < 4; i++) { X.beginPath(); X.moveTo(-17, -9 + i * 6); X.lineTo(i === 3 ? 4 : 17, -9 + i * 6); X.stroke(); }
    X.fillStyle = '#2a73b8'; X.beginPath(); X.arc(13, 10, 4.5, 0, TAU); X.fill(); X.restore();
    X.fillStyle = '#1a2944'; X.beginPath(); X.ellipse(34, 104, 7, 10, -.4, 0, TAU); X.ellipse(86, 104, 7, 10, .4, 0, TAU); X.fill(); }
  if (o.flag != null) { const up = o.flag; X.save(); X.translate(20, 112); X.rotate(-.15 - up * .25); X.strokeStyle = '#7a520a'; X.lineWidth = 4; X.lineCap = 'round'; X.beginPath(); X.moveTo(0, 18); X.lineTo(0, -92); X.stroke();
    const w = Math.sin((o.wave || 0) * 9) * 4; X.fillStyle = '#7cc4ee'; X.strokeStyle = '#2a73b8'; X.lineWidth = 2; X.beginPath(); X.moveTo(0, -92); X.quadraticCurveTo(18, -88 + w, 36, -82); X.quadraticCurveTo(18, -76 - w, 0, -70); X.closePath(); X.fill(); X.stroke(); X.restore(); }
  if (o.sweat) { X.fillStyle = '#7cc4ee'; [[22, 48], [98, 44]].forEach((p, i) => { const k = (o.sweat * 1.2 + i * .5) % 1; X.globalAlpha = 1 - k; X.beginPath(); X.moveTo(p[0], p[1] + k * 14); X.quadraticCurveTo(p[0] + 4, p[1] + 7 + k * 14, p[0], p[1] + 9 + k * 14); X.quadraticCurveTo(p[0] - 4, p[1] + 7 + k * 14, p[0], p[1] + k * 14); X.fill(); }); X.globalAlpha = 1; }
  X.restore();
}
function hut(X, x, y, t){
  X.save(); X.translate(x, y);
  glow(X, 0, -70, 220, 'rgba(255,200,110,.22)', 'rgba(255,200,110,0)');
  X.fillStyle = '#6b4630'; X.fillRect(-110, -130, 220, 130);
  X.strokeStyle = 'rgba(0,0,0,.18)'; X.lineWidth = 3; for (let i = 1; i < 6; i++) { X.beginPath(); X.moveTo(-110, -130 + i * 22); X.lineTo(110, -130 + i * 22); X.stroke(); }
  X.fillStyle = '#ffcf7a'; X.fillRect(-70, -96, 54, 44); X.fillStyle = '#6b4630'; X.fillRect(-45, -96, 4, 44); X.fillRect(-70, -76, 54, 4);
  X.fillStyle = '#3f2a1d'; X.fillRect(30, -90, 50, 90);
  X.fillStyle = '#f7fbfe'; X.beginPath(); X.moveTo(-140, -124); X.lineTo(0, -210); X.lineTo(140, -124); X.quadraticCurveTo(0, -112, -140, -124); X.fill();
  X.fillStyle = '#5a5f6a'; X.fillRect(60, -230, 22, 60); X.fillStyle = '#f7fbfe'; X.fillRect(56, -236, 30, 10);
  for (let i = 0; i < 4; i++) { const k = ((t * .4 + i * .25) % 1); X.globalAlpha = (1 - k) * .5; X.fillStyle = '#dfe9f2'; X.beginPath(); X.arc(71 + Math.sin(k * 6 + i) * 14 + k * 40, -246 - k * 150, 12 + k * 26, 0, TAU); X.fill(); }
  X.globalAlpha = 1; X.restore();
}
function thermo(X, x, y, s, level, col){
  X.save(); X.translate(x, y); X.scale(s, s);
  X.fillStyle = '#f7fbfe'; X.strokeStyle = '#9cc3df'; X.lineWidth = 6;
  X.beginPath(); X.roundRect ? X.roundRect(-26, -380, 52, 380, 26) : X.rect(-26, -380, 52, 380); X.fill(); X.stroke();
  X.beginPath(); X.arc(0, 26, 42, 0, TAU); X.fillStyle = col; X.fill(); X.stroke();
  X.fillStyle = '#dbe9f4'; X.fillRect(-11, -356, 22, 356);
  const h = 356 * clamp(level); X.fillStyle = col; X.fillRect(-11, -h, 22, h + 4);
  X.strokeStyle = '#7aa6c8'; X.lineWidth = 4; for (let i = 0; i < 8; i++) { X.beginPath(); X.moveTo(26, -340 + i * 44); X.lineTo(44, -340 + i * 44); X.stroke(); }
  X.fillStyle = 'rgba(255,255,255,.45)'; X.beginPath(); X.arc(-14, 12, 10, 0, TAU); X.fill();
  X.restore();
}
function puffs(X, x, y, t, n, col){ for (let i = 0; i < n; i++) { const k = (t * .9 + i / n) % 1; X.globalAlpha = (1 - k) * .75; X.fillStyle = col || '#eef3f7'; X.beginPath(); X.arc(x + Math.sin(i * 2.1 + k * 4) * 30, y - k * 160, 14 + k * 34, 0, TAU); X.fill(); } X.globalAlpha = 1; }
function frostEdges(X, a){
  if (a <= 0) return;
  X.save(); X.globalAlpha = a;
  const g = X.createRadialGradient(800, 450, 300, 800, 450, 1000); g.addColorStop(0, 'rgba(200,236,255,0)'); g.addColorStop(1, 'rgba(200,236,255,.9)'); X.fillStyle = g; X.fillRect(-600, -100, 2800, 1100);
  X.strokeStyle = 'rgba(255,255,255,.8)'; X.lineWidth = 3; X.lineCap = 'round';
  for (let i = 0; i < 16; i++) { const ang = i / 16 * TAU, r0 = 900, x0 = 800 + Math.cos(ang) * r0, y0 = 450 + Math.sin(ang) * r0 * .7, len = 300 * a;
    X.beginPath(); X.moveTo(x0, y0); const x1 = x0 - Math.cos(ang) * len, y1 = y0 - Math.sin(ang) * len * .7; X.lineTo(x1, y1);
    for (let b = 1; b < 4; b++) { const bx = lerp(x0, x1, b / 4), by = lerp(y0, y1, b / 4); X.moveTo(bx, by); X.lineTo(bx + Math.cos(ang + 2.3) * 40 * a, by + Math.sin(ang + 2.3) * 40 * a); X.moveTo(bx, by); X.lineTo(bx + Math.cos(ang - 2.3) * 40 * a, by + Math.sin(ang - 2.3) * 40 * a); }
    X.stroke(); }
  X.restore();
}
function vignette(X, a){ const g = X.createRadialGradient(800, 420, 360, 800, 450, 1100); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,8,20,' + (a == null ? .55 : a) + ')'); X.fillStyle = g; X.fillRect(-600, -100, 2800, 1100); }

/* ---------- Cuthbert, the know-it-all walrus, and his Ice Palace ---------- */
function walrus(X, x, y, s, o){
  o = o || {};
  X.save(); X.translate(x, y); X.rotate(o.sway || 0); X.scale(s * (o.flip ? -1 : 1), s); X.translate(-80, -144);
  if (o.fluster) X.translate(Math.sin(o.fluster * 70) * 1.6, 0);
  X.fillStyle = 'rgba(10,30,50,.22)'; X.beginPath(); X.ellipse(80, 144, 52, 5, 0, 0, TAU); X.fill();
  X.fillStyle = '#8b5e3c'; X.beginPath(); X.moveTo(28, 144); X.bezierCurveTo(20, 100, 34, 50, 80, 46); X.bezierCurveTo(126, 50, 140, 100, 132, 144); X.closePath(); X.fill();
  X.fillStyle = '#6e4528'; X.beginPath(); X.moveTo(22, 132); X.bezierCurveTo(10, 128, 8, 140, 20, 144); X.lineTo(40, 144); X.closePath(); X.fill();
  const fl = o.flipper || 0; X.save(); X.translate(138, 134); X.rotate(-fl); X.beginPath(); X.moveTo(0, -2); X.bezierCurveTo(12, -6, 14, 6, 2, 10); X.lineTo(-18, 10); X.closePath(); X.fill(); X.restore();
  const lx = o.look ? o.look[0] : 0, ly = o.look ? o.look[1] : 0;
  X.fillStyle = '#11233a'; X.beginPath(); X.arc(66 + lx, 62 + ly, 4, 0, TAU); X.arc(94 + lx, 62 + ly, 4, 0, TAU); X.fill();
  X.strokeStyle = '#c98a12'; X.lineWidth = 2.4; X.beginPath(); X.moveTo(56, 66); X.lineTo(76, 66); X.arc(66, 66, 10, 0, Math.PI); X.moveTo(84, 66); X.lineTo(104, 66); X.arc(94, 66, 10, 0, Math.PI); X.moveTo(76, 66); X.lineTo(84, 66); X.stroke();
  const br = o.brow || 0; X.strokeStyle = '#3b2414'; X.lineWidth = 3; X.lineCap = 'round'; X.beginPath(); X.moveTo(60, 58 - br * 4); X.lineTo(72, 60 + br * 2); X.moveTo(100, 58 - br * 4); X.lineTo(88, 60 + br * 2); X.stroke();
  X.fillStyle = '#c79a74'; X.beginPath(); X.ellipse(70, 82, 14, 11, 0, 0, TAU); X.ellipse(90, 82, 14, 11, 0, 0, TAU); X.fill();
  X.fillStyle = '#3b2414'; X.beginPath(); X.arc(80, 74, 4, 0, TAU); X.fill();
  X.fillStyle = '#fbfdff'; X.strokeStyle = '#b9c6d2'; X.lineWidth = 1.2;
  X.beginPath(); X.moveTo(70, 90); X.bezierCurveTo(68, 104, 70, 112, 72, 116); X.bezierCurveTo(76, 110, 76, 100, 76, 92); X.closePath(); X.fill(); X.stroke();
  X.beginPath(); X.moveTo(90, 90); X.bezierCurveTo(92, 104, 90, 112, 88, 116); X.bezierCurveTo(84, 110, 84, 100, 84, 92); X.closePath(); X.fill(); X.stroke();
  X.fillStyle = '#2a73b8'; X.beginPath(); X.moveTo(66, 124); X.lineTo(80, 130); X.lineTo(94, 124); X.lineTo(94, 136); X.lineTo(80, 130); X.lineTo(66, 136); X.closePath(); X.fill();
  X.fillStyle = '#0f2a4a'; X.beginPath(); X.arc(80, 130, 3, 0, TAU); X.fill();
  if (o.glint) { X.save(); X.globalCompositeOperation = 'lighter'; glow(X, 98, 64, 26 * o.glint, 'rgba(255,240,200,.9)', 'rgba(255,240,200,0)'); X.restore(); }
  if (o.sweat) { X.fillStyle = '#7cc4ee'; [[30, 50], [130, 46]].forEach((p, i) => { const k = (o.sweat * 1.3 + i * .5) % 1; X.globalAlpha = 1 - k; X.beginPath(); X.moveTo(p[0], p[1] + k * 16); X.quadraticCurveTo(p[0] + 4, p[1] + 7 + k * 16, p[0], p[1] + 10 + k * 16); X.quadraticCurveTo(p[0] - 4, p[1] + 7 + k * 16, p[0], p[1] + k * 16); X.fill(); }); X.globalAlpha = 1; }
  X.restore();
}
function palace(X, cx, base, lit, t){
  const ice = '#e3f2fb', edge = '#7cc4ee';
  X.save(); X.globalCompositeOperation = 'lighter'; glow(X, cx, base - 200, 420, 'rgba(140,220,255,' + (.18 + .25 * lit) + ')', 'rgba(140,220,255,0)'); X.restore();
  const tower = (x, w, h, tip) => { X.fillStyle = ice; X.strokeStyle = edge; X.lineWidth = 4; X.beginPath(); X.moveTo(x - w / 2, base); X.lineTo(x - w / 2, base - h); X.lineTo(x, base - h - tip); X.lineTo(x + w / 2, base - h); X.lineTo(x + w / 2, base); X.closePath(); X.fill(); X.stroke(); X.fillStyle = 'rgba(255,255,255,.55)'; X.fillRect(x - w / 2 + 6, base - h + 6, w * .18, h - 12); };
  tower(cx - 190, 70, 230, 70); tower(cx + 190, 70, 230, 70); tower(cx - 95, 80, 300, 90); tower(cx + 95, 80, 300, 90); tower(cx, 110, 360, 120);
  X.fillStyle = ice; X.strokeStyle = edge; X.lineWidth = 4; X.beginPath(); X.rect(cx - 230, base - 150, 460, 150); X.fill(); X.stroke();
  for (let i = -2; i <= 2; i++) { const wx = cx + i * 90, wy = base - 110 - (i === 0 ? 150 : Math.abs(i) === 1 ? 110 : 60); X.fillStyle = 'rgba(255,214,120,' + (.55 + .35 * lit + .1 * Math.sin(t * 3 + i)) + ')'; X.beginPath(); X.moveTo(wx - 12, wy + 30); X.lineTo(wx - 12, wy); X.arc(wx, wy, 12, Math.PI, 0); X.lineTo(wx + 12, wy + 30); X.closePath(); X.fill(); }
  X.fillStyle = '#17375a'; X.beginPath(); X.moveTo(cx - 42, base); X.lineTo(cx - 42, base - 60); X.arc(cx, base - 60, 42, Math.PI, 0); X.lineTo(cx + 42, base); X.closePath(); X.fill();
  X.fillStyle = '#cfe6f4'; for (let k = 0; k < 3; k++) X.fillRect(cx - 120 + k * 20, base + k * 14, 240 - k * 40, 14);
}

/* ---------- the scenes ---------- */
const SCENES = {
  opening: { D: 6.4, at: 4.1, draw(X, t){
    const z = 1 + t * .01; X.save(); X.translate(800, 450); X.scale(z, z); X.translate(-800, -450);
    sky(X, ['#050d1d', '#0d2547', '#1f4e7d', '#5a93bf']); stars(X, t, 120);
    aurora(X, t, 300, 40, ['rgba(95,242,181,.8)', 'rgba(122,215,255,.6)', 'rgba(179,140,255,.45)'], .7);
    peaks(X, 560, '#9cc0da', '#eef6fc', 3); hills(X, 640, 30, 2, '#cfe3f1'); hills(X, 700, 18, 5, '#eaf4fb');
    X.fillStyle = '#f7fbfe'; X.fillRect(-600, 700, 2800, 400);
    hut(X, 1240, 700, t);
    const rise = back(seg(t, 1.5, 2.3)), up = out(seg(t, 2.35, 2.9)), down = ease(seg(t, 3.05, 3.9));
    const lvl = rise <= 0 ? 0 : clamp(.32 + up * .68 - down * .98);
    const col = down > 0 ? (down < .5 ? '#a9cfe0' : '#1f52a0') : up > 0 ? '#d63d22' : '#e2ad55';
    if (rise > 0) { X.save(); X.beginPath(); X.rect(0, -100, 1600, 812); X.clip(); thermo(X, 900, 712 + (1 - rise) * 520, .78, lvl, col); X.restore(); if (t < 2.6) { X.fillStyle = 'rgba(255,255,255,.9)'; for (let i = 0; i < 14; i++) { const k = seg(t, 1.5, 2.4), a = i / 14 * Math.PI; X.globalAlpha = 1 - k; X.beginPath(); X.arc(900 + Math.cos(a) * 160 * k * (i % 2 ? 1 : -1), 706 - Math.sin(a) * 120 * k + k * k * 80, 6, 0, TAU); X.fill(); } X.globalAlpha = 1; } }
    if (up > 0 && down < .3) puffs(X, 900, 380, t, 6);
    if (down > 0) {
      X.save(); X.strokeStyle = 'rgba(160,220,255,' + (.9 * down) + ')'; X.lineWidth = 4; X.lineCap = 'round';
      for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI + .1, L = 520 * down; X.beginPath(); X.moveTo(900, 740); const ex = 900 + Math.cos(a) * L * (i % 2 ? 1 : -1), ey = 740 + Math.sin(a) * 40 * down; X.lineTo(ex, ey); X.stroke(); }
      X.restore(); flake(X, 900, 300, 150 * out(seg(t, 3.5, 4.4)), t * .3, out(seg(t, 3.5, 4.4)), 'rgba(220,242,255,.9)', 7);
    }
    const wk = seg(t, .2, 1.6), px = lerp(470, 740, ease(wk)), walking = wk > 0 && wk < 1;
    const jump = Math.sin(Math.PI * seg(t, 4, 4.6)) * 60;
    pip(X, px, 712 - jump, 1.55, { walk: walking ? t : 0, sway: walking ? Math.sin(t * 10) * .06 : 0, look: t > 1.6 && t < 3.9 ? [3, -3] : [0, 0], shock: t > 2.4 && t < 3.1, shiver: t > 3.1 && t < 4 ? t : 0, flap: jump > 1 ? .5 : walking ? .12 : 0, blink: t > 5.2 && t < 5.32 });
    snowfall(X, t, 110, 30, 1.1);
    X.restore();
    frostEdges(X, ease(seg(t, 3.1, 4.2)) * .8); vignette(X, .5);
  } },
  easy: { D: 5, at: 2.7, draw(X, t){
    sky(X, ['#262a59', '#6b4f86', '#cf7c86', '#f6c28b']);
    glow(X, 1080, 430, 420, 'rgba(255,214,150,.75)', 'rgba(255,214,150,0)'); X.fillStyle = '#ffe2a8'; X.beginPath(); X.arc(1080, 430, 70, 0, TAU); X.fill();
    stars(X, t, 40);
    peaks(X, 640, '#b8a3c9', '#f4eaf5', 9); hills(X, 690, 40, 1, '#d9cfe6');
    for (let i = 0; i < 12; i++) pine(X, 80 + i * 140 + rnd(i) * 40, 700 + rnd(i + 4) * 20, .7 + rnd(i + 8) * .3, '#4f5f86', '#e8eef7');
    X.fillStyle = '#f5f8fc'; X.beginPath(); X.moveTo(-600, 330); X.quadraticCurveTo(700, 470, 2200, 980); X.lineTo(2200, 1000); X.lineTo(-600, 1000); X.closePath(); X.fill();
    X.fillStyle = 'rgba(160,170,210,.35)'; X.beginPath(); X.moveTo(-600, 342); X.quadraticCurveTo(700, 482, 2200, 992); X.lineTo(2200, 1020); X.quadraticCurveTo(700, 510, -600, 370); X.closePath(); X.fill();
    const slopeY = x => { const u = (x + 600) / 2800; return (1 - u) * (1 - u) * 330 + 2 * (1 - u) * u * 470 + u * u * 980; };
    for (let i = 0; i < 7; i++) { const px = 140 + i * 250; pine(X, px, slopeY(px) + 190 + rnd(i) * 40, 1.15 + rnd(i + 2) * .3, '#3c4c74', '#f5f8fc'); }
    X.save(); X.translate(1010, slopeY(1010) + 8); X.rotate(-.05); X.fillStyle = '#6b4630'; X.fillRect(-6, -160, 12, 168); X.fillStyle = '#8a5d3f'; X.beginPath(); X.moveTo(-70, -160); X.lineTo(60, -160); X.lineTo(80, -130); X.lineTo(60, -100); X.lineTo(-70, -100); X.closePath(); X.fill();
    X.fillStyle = '#fff'; X.font = '800 44px "Baloo 2", system-ui, sans-serif'; X.textAlign = 'center'; X.fillText('0°', 0, -114); X.fillStyle = '#fff'; X.fillRect(-72, -168, 154, 10); X.restore();
    const p = ease(seg(t, .1, 2.8)), x = lerp(240, 870, p), y = slopeY(x), ang = Math.atan2(slopeY(x + 5) - y, 5);
    for (let i = 1; i < 18; i++) { const k = i / 18, xb = x - 30 - i * 16, yb = slopeY(xb) - 6 - Math.abs(Math.sin(i * 1.7 + t * 9)) * 24 * (1 - k); X.globalAlpha = (1 - k) * (p < 1 ? .8 : Math.max(0, .8 - (t - 2.8) * 1.2)); X.fillStyle = '#fff'; X.beginPath(); X.arc(xb, yb, 9 * (1 - k) + 2, 0, TAU); X.fill(); }
    X.globalAlpha = 1;
    pip(X, x, y + 4, 1.25, { sled: true, sway: ang, scarf: .6 + Math.sin(t * 14) * .3, flap: p >= 1 ? Math.sin(t * 9) * .4 + .4 : -.2, look: [2, 0] });
    snowfall(X, t, 70, 40, .9);
    vignette(X, .45);
  } },
  medium: { D: 5, at: 2.9, draw(X, t){
    sky(X, ['#071530', '#123465', '#2e5f96', '#7fb0d6']); stars(X, t, 90);
    glow(X, 1040, 160, 160, 'rgba(235,245,255,.5)', 'rgba(235,245,255,0)'); X.fillStyle = '#f4f8ff'; X.beginPath(); X.arc(1040, 160, 46, 0, TAU); X.fill(); X.fillStyle = 'rgba(160,190,220,.5)'; X.beginPath(); X.arc(1028, 150, 9, 0, TAU); X.arc(1056, 176, 6, 0, TAU); X.fill();
    peaks(X, 470, '#3e6894', '#cfe2f3', 21);
    for (let i = 0; i < 18; i++) pine(X, -100 + i * 110 + rnd(i) * 30, 500, .55 + rnd(i + 3) * .3, '#16314f');
    X.fillStyle = lin(X, 0, 500, 0, 900, ['#9cc7e6', '#cfe6f5', '#e9f4fb']); X.fillRect(-600, 500, 2800, 500);
    X.save(); X.beginPath(); X.rect(-600, 500, 2800, 500); X.clip(); X.globalAlpha = .13; X.scale(1, -1); X.translate(0, -1000); peaks(X, 470, '#1d3d63', null, 21); X.restore(); X.globalAlpha = 1;
    X.strokeStyle = 'rgba(255,255,255,.55)'; X.lineWidth = 2; for (let i = 0; i < 14; i++) { const y = 540 + rnd(i) * 300; X.beginPath(); X.moveTo(rnd(i + 1) * 1600, y); X.lineTo(rnd(i + 1) * 1600 + 80 + rnd(i + 2) * 140, y + 4); X.stroke(); }
    const pos = u => [800 + Math.sin(u) * 230, 640 + Math.cos(u) * 70];
    const skating = Math.min(t, 2.45), u = skating * 2.5;
    X.strokeStyle = 'rgba(255,255,255,.95)'; X.lineWidth = 3; X.beginPath(); for (let k = 0; k <= 40; k++) { const q = pos(Math.max(0, u - 3 + k * 3 / 40)); k ? X.lineTo(q[0], q[1] + 6) : X.moveTo(q[0], q[1] + 6); } X.stroke();
    [[1.2, 0], [1.9, 2.1], [2.4, 4.2]].forEach(([at, seed]) => {
      const g = out(seg(t, at, at + .5)); if (g <= 0) return;
      X.strokeStyle = 'rgba(40,80,120,.85)'; X.lineWidth = 3.5; X.lineCap = 'round'; X.lineJoin = 'round';
      for (let b = 0; b < 5; b++) { const a = seed + b * 1.3; let cx = 800, cy = 650; X.beginPath(); X.moveTo(cx, cy); const n = Math.ceil(7 * g); for (let s = 0; s < n; s++) { cx += Math.cos(a + (rnd(b * 9 + s + seed) - .5) * 1.2) * 34; cy += Math.sin(a + (rnd(b * 7 + s + seed) - .5) * 1.2) * 12; X.lineTo(cx, cy); } X.stroke(); }
      X.globalAlpha = 1 - seg(t, at, at + .4); glow(X, 800, 650, 120, 'rgba(255,255,255,.9)', 'rgba(255,255,255,0)'); X.globalAlpha = 1;
    });
    const hop = seg(t, 2.45, 3.2), q = pos(u), hx = lerp(q[0], 820, ease(hop)), hy = lerp(q[1], 600, ease(hop)) - Math.sin(Math.PI * hop) * 150;
    if (t > 2.6) { X.fillStyle = '#e9f4fb'; X.strokeStyle = 'rgba(60,110,160,.6)'; X.lineWidth = 3; X.save(); X.translate(820, 612); X.rotate(Math.sin(t * 3) * .03 * seg(t, 3.1, 3.4)); X.beginPath(); X.moveTo(-120, 0); X.lineTo(-90, -24); X.lineTo(100, -20); X.lineTo(130, 4); X.lineTo(90, 22); X.lineTo(-100, 20); X.closePath(); X.fill(); X.stroke(); X.restore(); }
    const dir = Math.cos(u) >= 0 ? 1 : -1;
    pip(X, hx, hy, 1.25, { skate: true, flip: hop > 0 ? false : dir < 0, sway: hop > 0 ? 0 : Math.cos(u) * .12, flap: hop > 0 ? .9 : .35, shock: t > 1.2 && t < 3.1, scarf: .5 + Math.sin(t * 12) * .3 });
    snowfall(X, t, 50, 20, .8);
    vignette(X, .5);
  } },
  hard: { D: 5, at: 2.9, draw(X, t){
    X.fillStyle = '#04101c'; X.fillRect(-600, -100, 2800, 1100);
    const lx = lerp(520, 760, ease(seg(t, .1, 2))), ly = 560 - (t > 2.55 && t < 3.2 ? Math.sin(Math.PI * seg(t, 2.55, 3.2)) * 50 : 0);
    glow(X, 800, 380, 900, 'rgba(40,140,190,.55)', 'rgba(4,16,28,0)');
    X.fillStyle = '#0b2a40'; X.beginPath(); X.moveTo(-600, -100); for (let x = -600; x <= 2200; x += 60) X.lineTo(x, 70 + Math.sin(x * .013) * 30 + rnd(x) * 40); X.lineTo(2200, -100); X.closePath(); X.fill();
    for (let i = 0; i < 30; i++) { const x = rnd(i + 1) * 1700 - 50, L = 60 + rnd(i + 2) * 210, w = 14 + rnd(i + 3) * 26, sh = .6 + .4 * Math.sin(t * 2 + i);
      X.fillStyle = lin(X, x, 80, x, 80 + L, ['#9fdcff', '#5fb8e8', 'rgba(95,184,232,.2)']); X.beginPath(); X.moveTo(x - w, 70); X.lineTo(x + w, 70); X.lineTo(x, 80 + L); X.closePath(); X.fill();
      X.fillStyle = 'rgba(255,255,255,' + (.35 * sh) + ')'; X.beginPath(); X.moveTo(x - w * .4, 76); X.lineTo(x - w * .1, 76); X.lineTo(x - 1, 70 + L * .8); X.closePath(); X.fill(); }
    X.fillStyle = '#0d3550'; X.beginPath(); X.moveTo(-600, 1000); X.lineTo(-600, 300); X.lineTo(200, 420); X.lineTo(420, 560); X.lineTo(400, 1000); X.closePath(); X.fill();
    X.beginPath(); X.moveTo(2200, 1000); X.lineTo(2200, 300); X.lineTo(1400, 420); X.lineTo(1180, 580); X.lineTo(1200, 1000); X.closePath(); X.fill();
    X.fillStyle = lin(X, 0, 600, 0, 900, ['#1d5a7e', '#0c2e45']); X.beginPath(); X.moveTo(-600, 650); X.quadraticCurveTo(800, 560, 2200, 650); X.lineTo(2200, 1000); X.lineTo(-600, 1000); X.closePath(); X.fill();
    X.save(); X.globalCompositeOperation = 'lighter';
    [[640, 600, 1], [1010, 610, 1.3], [880, 650, .8], [470, 640, .9], [1180, 640, 1]].forEach(([x, y, s], i) => {
      const pulse = .75 + .25 * Math.sin(t * 2.2 + i);
      glow(X, x, y - 30 * s, 130 * s, 'rgba(110,230,255,' + (.35 * pulse) + ')', 'rgba(110,230,255,0)');
      X.fillStyle = 'rgba(150,240,255,.85)'; [[-22, 0, 14, 70], [0, 0, 18, 100], [20, 0, 13, 60]].forEach(([dx, , w, h]) => { X.beginPath(); X.moveTo(x + dx * s - w * s / 2, y); X.lineTo(x + dx * s, y - h * s); X.lineTo(x + dx * s + w * s / 2, y); X.closePath(); X.fill(); });
    });
    X.restore();
    X.save(); X.globalCompositeOperation = 'lighter'; glow(X, lx + 70, ly - 70, 260, 'rgba(255,200,110,.35)', 'rgba(255,200,110,0)'); X.restore();
    [.6, 1.5, 2.2, 3.1].forEach((at, i) => { const k = seg(t, at - .45, at); if (k <= 0 || k >= 1) return; const x = 700 + i * 90; X.fillStyle = '#bfeaff'; X.beginPath(); X.ellipse(x, lerp(160, 560, k * k), 4, 7, 0, 0, TAU); X.fill(); });
    [.6, 1.5, 2.2, 3.1].forEach((at, i) => { const k = seg(t, at, at + .5); if (k <= 0 || k >= 1) return; X.strokeStyle = 'rgba(190,234,255,' + (1 - k) + ')'; X.lineWidth = 2; X.beginPath(); X.ellipse(700 + i * 90, 600, 10 + k * 40, 3 + k * 8, 0, 0, TAU); X.stroke(); });
    const fall = seg(t, 2.15, 2.6), fx = 930;
    if (fall < 1) { const fy = lerp(90, 560, fall * fall); X.fillStyle = '#bfeaff'; X.beginPath(); X.moveTo(fx - 22, fy - 150); X.lineTo(fx + 22, fy - 150); X.lineTo(fx, fy); X.closePath(); X.fill(); }
    else { const k = seg(t, 2.6, 3.4); for (let i = 0; i < 16; i++) { const a = -Math.PI * (i / 15), d = 220 * out(k); X.globalAlpha = 1 - k; X.fillStyle = i % 2 ? '#e6f7ff' : '#7fd3ff'; X.save(); X.translate(fx + Math.cos(a) * d, 590 + Math.sin(a) * d * .7 + k * k * 120); X.rotate(i + k * 6); X.fillRect(-6, -14, 12, 28); X.restore(); } X.globalAlpha = 1; }
    pip(X, lx, ly, 1.3, { lantern: true, walk: t < 2 ? t : 0, sway: t < 2 ? Math.sin(t * 10) * .06 : 0, shock: t > 2.6 && t < 3.6, look: t > 2.1 && t < 3.6 ? [3, 0] : [1, -1], flap: t > 2.6 && t < 3.2 ? .7 : .1 });
    X.fillStyle = 'rgba(200,240,255,.6)'; for (let i = 0; i < 40; i++) { const x = rnd(i) * 1600, y = (rnd(i + 3) * 900 + t * 12) % 900; X.globalAlpha = .3 + .3 * Math.sin(t * 3 + i); X.beginPath(); X.arc(x, y, 1.6, 0, TAU); X.fill(); } X.globalAlpha = 1;
    vignette(X, .7);
  } },
  legends: { D: 5.6, at: 3.4, draw(X, t){
    sky(X, ['#01030a', '#050b1f', '#0b1838', '#142a55']);
    const still = ease(seg(t, .4, 3.4)); stars(X, t, 220, still);
    const g = ease(seg(t, .5, 3.2));
    X.save(); X.globalCompositeOperation = 'lighter'; glow(X, 800, 320, 520 * g + 60, 'rgba(120,200,255,' + (.35 * g) + ')', 'rgba(120,200,255,0)'); X.restore();
    for (let r = 0; r < 3; r++) { const k = seg(t, .8 + r * .55, 2.8 + r * .55); if (k <= 0 || k >= 1) continue; X.strokeStyle = 'rgba(170,225,255,' + (1 - k) * .7 + ')'; X.lineWidth = 3; X.beginPath(); X.ellipse(800, 320, 80 + k * 700, (80 + k * 700) * .6, 0, 0, TAU); X.stroke(); }
    flake(X, 800, 320, 250, t * .05 * (1 - still), g, 'rgba(225,245,255,.95)', 9);
    flake(X, 800, 320, 150, -t * .08 * (1 - still) + .5, ease(seg(t, 1.2, 3.4)), 'rgba(150,215,255,.85)', 5);
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .52, d = 250 * g; X.save(); X.translate(800 + Math.cos(a) * d, 320 + Math.sin(a) * d); X.rotate(a); X.fillStyle = 'rgba(225,245,255,' + g + ')'; X.beginPath(); X.moveTo(0, -12); X.lineTo(8, 0); X.lineTo(0, 12); X.lineTo(-8, 0); X.closePath(); X.fill(); X.restore(); }
    const speed = 1 - still;
    const spin = (t < 3.4 ? t * 2.2 - Math.pow(Math.max(0, t - .4), 2) * .37 : 3.4 * 2.2 - Math.pow(3, 2) * .37);
    for (let o = 0; o < 3; o++) { X.save(); X.translate(800, 320); X.rotate(o * TAU / 3); X.strokeStyle = 'rgba(150,215,255,' + (.25 + .2 * speed) + ')'; X.lineWidth = 2; X.beginPath(); X.ellipse(0, 0, 330, 110, 0, 0, TAU); X.stroke();
      const a = spin * (1 + o * .3) + o; X.fillStyle = '#e8f7ff'; X.beginPath(); X.arc(Math.cos(a) * 330, Math.sin(a) * 110, 9, 0, TAU); X.fill(); glow(X, Math.cos(a) * 330, Math.sin(a) * 110, 30, 'rgba(200,240,255,.6)', 'rgba(200,240,255,0)'); X.restore(); }
    X.fillStyle = lin(X, 0, 580, 0, 900, ['#cfeeff', '#6fb4e0', '#1d4f86']); X.beginPath(); X.moveTo(700, 900); X.lineTo(740, 640); X.lineTo(770, 600); X.lineTo(830, 600); X.lineTo(860, 640); X.lineTo(900, 900); X.closePath(); X.fill();
    X.fillStyle = 'rgba(255,255,255,.5)'; X.beginPath(); X.moveTo(772, 604); X.lineTo(790, 604); X.lineTo(752, 900); X.lineTo(720, 900); X.closePath(); X.fill();
    pip(X, 800, 604, .9, { look: [0, -3], shiver: t < 3.4 ? t * (1 - still) : 0, flap: t > 3.6 ? .3 + Math.sin(t * 8) * .3 : 0, blink: t > 4.6 && t < 4.72 });
    frostEdges(X, still * .6); vignette(X, .55);
  } },
  frozen: { D: 5.2, at: 2.6, draw(X, t){
    sky(X, ['#040c1c', '#0d2547', '#1d4c7c', '#4f8dbd']); stars(X, t, 120);
    aurora(X, t, 330, 46, ['rgba(95,242,181,.85)', 'rgba(122,215,255,.65)', 'rgba(255,140,220,.4)'], .8);
    hills(X, 700, 40, 3, '#cfe3f1'); X.fillStyle = '#f2f8fc'; X.fillRect(-600, 720, 2800, 400);
    X.fillStyle = lin(X, 0, 560, 0, 740, ['#e9f7ff', '#9fd0ef']); X.strokeStyle = 'rgba(255,255,255,.9)'; X.lineWidth = 3;
    [[800, 650, 200, 90], [800, 580, 140, 70]].forEach(([x, y, w, h]) => { X.beginPath(); X.rect(x - w / 2, y, w, h); X.fill(); X.stroke(); });
    [[.8, 690, 240, 90], [1.5, 380, 120, 130], [2.1, 1180, 210, 110], [2.6, 620, 150, 120], [3.2, 990, 140, 130], [3.7, 760, 160, 150]].forEach(([at, x, y, r], i) => {
      const k = seg(t, at, at + 1.4); if (k <= 0 || k >= 1) return; const R = r * out(k);
      X.globalAlpha = 1 - k * k; flake(X, x, y, R, i, 1, i % 2 ? '#bfe6ff' : '#ffffff', 4);
      X.fillStyle = '#fff'; for (let s = 0; s < 18; s++) { const a = s / 18 * TAU; X.beginPath(); X.arc(x + Math.cos(a) * R * 1.4, y + Math.sin(a) * R * 1.4 + k * k * 40, 3, 0, TAU); X.fill(); }
      X.globalAlpha = 1;
    });
    const land = seg(t, .3, 1.5);
    pip(X, 800, 582, 1.35, { crown: land, flap: t > 1.5 ? .35 + Math.sin(t * 9) * .35 : 0, look: t < 1.5 ? [0, -3] : [0, 0], blink: t > 3.9 && t < 4.02 });
    if (t > 1.5 && t < 2.3) { X.save(); X.globalCompositeOperation = 'lighter'; glow(X, 800, 380, 160, 'rgba(200,240,255,' + (1 - seg(t, 1.5, 2.3)) + ')', 'rgba(200,240,255,0)'); X.restore(); }
    snowfall(X, t, 80, 20, 1);
    vignette(X, .45);
  } },
  thaw: { D: 5.2, at: 2.6, draw(X, t){
    const w = ease(seg(t, 0, 2.4));
    sky(X, [mixc('#2b5d8c', '#7cc0ec', w), mixc('#6fa3cc', '#bfe4f7', w), mixc('#b9d6ea', '#fff1c4', w)]);
    const sy = lerp(520, 200, out(seg(t, 0, 2.2)));
    X.save(); X.globalCompositeOperation = 'lighter'; glow(X, 960, sy, 380, 'rgba(255,220,120,.6)', 'rgba(255,220,120,0)'); X.restore();
    X.save(); X.translate(960, sy); X.rotate(t * .3); X.fillStyle = 'rgba(255,214,107,.5)'; for (let i = 0; i < 12; i++) { X.rotate(TAU / 12); X.beginPath(); X.moveTo(0, -80); X.lineTo(14, -140); X.lineTo(-14, -140); X.closePath(); X.fill(); } X.restore();
    X.fillStyle = '#ffd36b'; X.beginPath(); X.arc(960, sy, 66, 0, TAU); X.fill();
    hills(X, 650, 40, 4, mixc('#d5e7f3', '#b9d79a', w * .6));
    X.fillStyle = mixc('#f2f8fc', '#dde9d6', w * .5); X.fillRect(-600, 700, 2800, 400);
    const m = ease(seg(t, .6, 4.6));
    X.fillStyle = 'rgba(120,180,220,.55)'; X.beginPath(); X.ellipse(680, 712, 60 + m * 150, 10 + m * 22, 0, 0, TAU); X.fill();
    const r1 = lerp(70, 40, m), r2 = lerp(52, 22, m), r3 = lerp(38, 16, m), bx = 680, by = 712;
    X.fillStyle = '#fbfdff';
    X.beginPath(); X.ellipse(bx, by - r1 * .8, r1 * (1 + m * .5), r1 * (1 - m * .3), 0, 0, TAU); X.fill();
    const y2 = by - r1 * 1.6 - r2 * .8 + m * 30, y3 = y2 - r2 - r3 * .9 + m * 20;
    if (m < .95) { X.beginPath(); X.ellipse(bx + m * 10, y2, r2, r2 * (1 - m * .2), 0, 0, TAU); X.fill(); X.beginPath(); X.arc(bx + m * 20, y3, r3, 0, TAU); X.fill();
      X.fillStyle = '#11233a'; X.beginPath(); X.arc(bx - 8 + m * 20, y3 - 4, 3, 0, TAU); X.arc(bx + 10 + m * 20, y3 - 4, 3, 0, TAU); X.fill();
      X.save(); X.translate(bx + 30 + m * 20, y3 - 30 + m * 10); X.rotate(.3 + m * 1.2); X.fillStyle = '#2a2a33'; X.fillRect(-22, 0, 44, 6); X.fillRect(-14, -26, 28, 26); X.restore(); }
    const nose = seg(t, 1.6, 2.2); X.save(); X.translate(bx + m * 20 + 4, nose > 0 ? lerp(y3 + 2, by - 6, nose * nose) : y3 + 2); X.rotate(nose * 1.4); X.fillStyle = '#f29a2e'; X.beginPath(); X.moveTo(0, -4); X.lineTo(26, 0); X.lineTo(0, 4); X.closePath(); X.fill(); X.restore();
    for (let i = 0; i < 5; i++) { const k = (t * 1.3 + i * .2) % 1; X.fillStyle = 'rgba(120,180,220,.8)'; X.beginPath(); X.arc(bx - 40 + i * 20, by - 40 + k * 40, 3, 0, TAU); X.fill(); }
    pip(X, 900, 712, 1.3, { shades: t > .9, hot: true, sweat: t, lolly: t, flap: t < .9 ? 0 : .15, sway: Math.sin(t * 2) * .03 });
    if (t < 1.1) { const k = seg(t, .6, 1.1); X.save(); X.translate(900, lerp(300, 595, back(k))); X.globalAlpha = 1 - seg(t, 1, 1.1); X.fillStyle = '#0b0f18'; X.strokeStyle = '#ffd36b'; X.lineWidth = 3; X.fillRect(-29, 0, 28, 18); X.strokeRect(-29, 0, 28, 18); X.fillRect(1, 0, 28, 18); X.strokeRect(1, 0, 28, 18); X.restore(); X.globalAlpha = 1; }
    X.save(); X.globalAlpha = .35 * w; X.strokeStyle = '#fff'; X.lineWidth = 2; for (let i = 0; i < 8; i++) { X.beginPath(); for (let x = 0; x <= 1600; x += 40) { const y = 760 + i * 18 + Math.sin(x / 50 + t * 4 + i) * 3; x ? X.lineTo(x, y) : X.moveTo(x, y); } X.stroke(); } X.restore();
    vignette(X, .3);
  } },

  /* the start of the journey: Cuthbert's challenge arrives by letter */
  setoff: { D: 6.6, at: 4.3, draw(X, t){
    sky(X, ['#2b2d63', '#71558f', '#d4869a', '#f8cf9a']); stars(X, t, 30);
    glow(X, 380, 520, 380, 'rgba(255,214,150,.6)', 'rgba(255,214,150,0)'); X.fillStyle = '#ffe2a8'; X.beginPath(); X.arc(380, 520, 58, 0, TAU); X.fill();
    peaks(X, 600, '#b8a3c9', '#f4eaf5', 4);
    X.save(); X.translate(930, 470); X.scale(.3, .3); palace(X, 0, 0, .6 + .4 * Math.sin(t * 2), t); X.restore();
    if (t > .8 && t < 1.6) { X.save(); X.globalCompositeOperation = 'lighter'; glow(X, 935, 425, 36, 'rgba(255,240,200,' + (1 - Math.abs(t - 1.2) / .4) + ')', 'rgba(255,240,200,0)'); X.restore(); }
    hills(X, 660, 30, 2, '#d9cfe6'); X.fillStyle = '#f5f8fc'; X.fillRect(-600, 700, 2800, 400);
    for (let i = 0; i < 6; i++) pine(X, 60 + i * 120 + rnd(i) * 30, 708, .8 + rnd(i + 3) * .3, '#4f5f86', '#e8eef7');
    X.save(); X.translate(900, 712); X.fillStyle = '#6b4630'; X.fillRect(-6, -150, 12, 152); X.fillStyle = '#8a5d3f'; X.beginPath(); X.moveTo(-60, -150); X.lineTo(70, -150); X.lineTo(92, -128); X.lineTo(70, -106); X.lineTo(-60, -106); X.closePath(); X.fill();
    X.fillStyle = '#fff'; X.font = '800 30px "Baloo 2", system-ui, sans-serif'; X.textAlign = 'center'; X.fillText('Ice Palace', 10, -118); X.fillRect(-62, -156, 134, 8); X.restore();
    const walk = out(seg(t, 0, 1.8)), bx = lerp(-140, 700, walk), read = seg(t, 2.6, 3.5), go = t > 3.8;
    const fall = seg(t, 1.5, 2.6), lx = lerp(1100, bx + 10, ease(fall)) + Math.sin(fall * 9) * 60 * (1 - fall), ly = lerp(-60, 640, fall);
    if (fall < 1) { X.save(); X.translate(lx, ly); X.rotate(Math.sin(fall * 11) * .6); X.fillStyle = '#fffaf0'; X.strokeStyle = '#d8c9a8'; X.lineWidth = 2; X.fillRect(-30, -20, 60, 40); X.strokeRect(-30, -20, 60, 40); X.fillStyle = '#2a73b8'; X.beginPath(); X.arc(0, 0, 7, 0, TAU); X.fill(); X.restore(); }
    pip(X, bx, 712, 1.3, { pack: true, flag: go ? 1 : 0, wave: t, walk: walk < 1 ? t : 0, sway: walk < 1 ? Math.sin(t * 10) * .06 : go ? Math.sin(t * 5) * .03 : 0, letter: fall >= 1 && !go ? t : 0, look: read > 0 && read < 1 ? [0, 3] : go ? [3, -2] : fall > 0 && fall < 1 ? [2, -3] : [2, 0], shock: t > 3.45 && t < 3.8, flap: go ? .4 + Math.sin(t * 8) * .25 : t > 3.45 && t < 3.8 ? .7 : 0, blink: t > 2.9 && t < 3.02, scarf: .3 + Math.sin(t * 4) * .2 });
    if (t > 3.45 && t < 3.9) { X.fillStyle = '#ffd36b'; X.font = '800 64px "Baloo 2", system-ui, sans-serif'; X.textAlign = 'center'; X.fillText('!', bx + 6, 470 - back(seg(t, 3.45, 3.7)) * 20); }
    snowfall(X, t, 40, 16, .9);
    vignette(X, .4);
  } },
  /* Blizzard Pass: Bram leans into the wind, and the snow piles up on his head */
  blizzard: { D: 5.2, at: 2.9, draw(X, t){
    sky(X, ['#3a4b63', '#5c6f88', '#8ea3b8', '#c3d1dd']);
    peaks(X, 560, '#7d93ab', '#dde7f0', 13); hills(X, 650, 26, 8, '#b7c8d8'); X.fillStyle = '#e4edf4'; X.fillRect(-600, 690, 2800, 400);
    X.save(); X.globalAlpha = .35; X.fillStyle = '#ffffff'; X.fillRect(-600, -100, 2800, 1100); X.restore();
    for (let i = 0; i < 22; i++) { const y = rnd(i) * 900, x = ((rnd(i + 4) * 2400 - t * 1400) % 2400 + 2400) % 2400 - 400; X.strokeStyle = 'rgba(255,255,255,.45)'; X.lineWidth = 2; X.beginPath(); X.moveTo(x, y); X.lineTo(x + 140, y - 18); X.stroke(); }
    const shake = seg(t, 2.25, 2.7), pile = shake > 0 ? 0 : ease(seg(t, .2, 2.2));
    pip(X, 800, 712, 1.35, { walk: t, sway: -.16 + Math.sin(t * 3) * .03, scarf: 1.1 + Math.sin(t * 16) * .25, flap: -.25, look: [-2, 1], shiver: shake > 0 && shake < 1 ? t : 0, blink: t > 3.6 && t < 3.72 });
    if (pile > 0) { X.fillStyle = '#ffffff'; X.beginPath(); X.ellipse(808, 562 - pile * 10, 20 + pile * 34, 6 + pile * 22, -.1, Math.PI, 0); X.fill(); X.beginPath(); X.ellipse(808, 562, 20 + pile * 34, 8, -.1, 0, TAU); X.fill(); }
    if (shake > 0 && shake < 1) { for (let i = 0; i < 14; i++) { const a = -Math.PI * rnd(i + 30), d = 140 * out(shake); X.globalAlpha = 1 - shake; X.fillStyle = '#fff'; X.beginPath(); X.arc(808 + Math.cos(a) * d, 540 + Math.sin(a) * d * .6 + shake * shake * 90, 6 + rnd(i) * 6, 0, TAU); X.fill(); } X.globalAlpha = 1; }
    snowfall(X, t, 260, -520, 1.2);
    vignette(X, .5);
  } },
  /* Glacier Library: ice shelves, a fallen book, and a portrait of Cuthbert that watches you */
  library: { D: 5.4, at: 3.1, draw(X, t){
    X.fillStyle = lin(X, 0, 0, 0, 900, ['#0d2a4a', '#1d4f7d', '#3f7fae']); X.fillRect(-600, -100, 2800, 1100);
    X.fillStyle = '#123a62'; X.beginPath(); X.moveTo(640, 360); X.lineTo(640, 150); X.arc(800, 150, 160, Math.PI, 0); X.lineTo(960, 360); X.closePath(); X.fill();
    X.save(); X.beginPath(); X.moveTo(640, 360); X.lineTo(640, 150); X.arc(800, 150, 160, Math.PI, 0); X.lineTo(960, 360); X.closePath(); X.clip(); stars(X, t, 40); aurora(X, t, 230, 20, ['rgba(95,242,181,.8)', 'rgba(122,215,255,.6)'], .8); X.restore();
    const cols = ['#2a73b8', '#c98a12', '#5ff2b5', '#d9694f', '#8a5cd6', '#e2ad55', '#1f9fb0'];
    [[60, 520], [1040, 520]].forEach(([x0, w]) => { for (let r = 0; r < 4; r++) { const y = 150 + r * 150; X.fillStyle = 'rgba(200,236,255,.35)'; X.fillRect(x0, y + 120, w - 60, 12); let x = x0 + 8; let k = 0; while (x < x0 + w - 80) { const bw = 18 + rnd(x + r) * 16, bh = 70 + rnd(x * 3 + r) * 46; X.fillStyle = cols[(k + r * 3 + (x0 > 600 ? 2 : 0)) % cols.length]; X.fillRect(x, y + 120 - bh, bw, bh); X.fillStyle = 'rgba(255,255,255,.35)'; X.fillRect(x + 3, y + 126 - bh, 3, bh - 16); x += bw + 3; k++; } } });
    X.fillStyle = '#c98a12'; X.fillRect(686, 380, 228, 200); X.fillStyle = '#e2ad55'; X.fillRect(698, 392, 204, 176);
    X.save(); X.beginPath(); X.rect(706, 400, 188, 160); X.clip(); X.fillStyle = '#5b2a3a'; X.fillRect(706, 400, 188, 160);
    const eyes = t < 1.8 ? [3, 0] : [lerp(3, -3, ease(seg(t, 1.8, 2.4))), 2]; walrus(X, 800, 634, 2, { look: eyes, brow: 1 }); X.restore();
    X.fillStyle = '#e2ad55'; X.fillRect(740, 584, 120, 26); X.fillStyle = '#5b3a0a'; X.font = '800 18px "Baloo 2", system-ui, sans-serif'; X.textAlign = 'center'; X.fillText('Sir Cuthbert', 800, 603);
    X.fillStyle = lin(X, 0, 700, 0, 900, ['#cfe8f7', '#9ccbe8']); X.fillRect(-600, 712, 2800, 400);
    const walk = out(seg(t, 0, 1.6)), bx = lerp(-120, 650, walk), drop = seg(t, 2.3, 2.75);
    const bkx = 600, bky = lerp(300, 700, drop * drop), bkx2 = lerp(640, 760, drop);
    pip(X, bx, 712, 1.3, { pack: true, walk: walk < 1 ? t : 0, sway: walk < 1 ? Math.sin(t * 10) * .06 : 0, look: t > 1.7 && t < 2.6 ? [2, -3] : t >= 2.75 ? [1, 3] : [2, 0], shock: t > 2.7 && t < 3.2, flap: t > 2.7 && t < 3.1 ? .7 : 0, blink: t > 4 && t < 4.12 });
    if (drop > 0) { if (drop < 1) { X.save(); X.translate(bkx2, bky); X.rotate(drop * 4); X.fillStyle = '#8a5cd6'; X.fillRect(-24, -32, 48, 64); X.restore(); }
      else { X.save(); X.translate(780, 712); X.fillStyle = '#8a5cd6'; X.fillRect(-52, -8, 104, 10); X.fillStyle = '#fffaf0'; const fl = Math.sin(t * 14) * .4; X.beginPath(); X.moveTo(0, -6); X.lineTo(-48, -14); X.lineTo(-48, -4); X.closePath(); X.fill(); X.beginPath(); X.moveTo(0, -6); X.lineTo(48, -14 - fl * 20 * (1 - seg(t, 2.8, 3.6))); X.lineTo(48, -4); X.closePath(); X.fill(); X.restore(); } }
    X.fillStyle = 'rgba(200,240,255,.7)'; for (let i = 0; i < 30; i++) { X.globalAlpha = .3 + .3 * Math.sin(t * 2 + i); X.beginPath(); X.arc(rnd(i) * 1600, (rnd(i + 2) * 700 + t * 10) % 700, 1.6, 0, TAU); X.fill(); } X.globalAlpha = 1;
    vignette(X, .5);
  } },
  /* Aurora Observatory: the lights swap the stars about, and Bram rubs his eyes */
  observatory: { D: 5.4, at: 3.2, draw(X, t){
    sky(X, ['#020818', '#061a36', '#0f3460', '#2a5d8f']); stars(X, t, 160);
    aurora(X, t, 300, 60, ['rgba(95,242,181,.95)', 'rgba(122,215,255,.75)', 'rgba(179,140,255,.6)'], 1.1);
    const swap = (a, b, k) => [lerp(a[0], b[0], ease(k)), lerp(a[1], b[1], ease(k)) - Math.sin(Math.PI * ease(k)) * 90];
    const A = [640, 170], B = [960, 210], k1 = seg(t, 1.2, 2.1) - seg(t, 2.7, 3.6), sA = swap(A, B, Math.max(0, k1)), sB = swap(B, A, Math.max(0, k1));
    [[sA, '#ffd36b'], [sB, '#9fdcff']].forEach(([q, c]) => { X.save(); X.globalCompositeOperation = 'lighter'; glow(X, q[0], q[1], 60, c, 'rgba(0,0,0,0)'); X.restore(); flake(X, q[0], q[1], 22, t, 1, c, 3); });
    hills(X, 700, 50, 12, '#1d3d63'); X.fillStyle = '#dceaf5'; X.beginPath(); X.moveTo(-600, 1000); X.lineTo(-600, 720); X.quadraticCurveTo(700, 640, 2200, 730); X.lineTo(2200, 1000); X.closePath(); X.fill();
    X.fillStyle = '#c8dcec'; X.fillRect(960, 520, 220, 170); X.beginPath(); X.arc(1070, 520, 110, Math.PI, 0); X.fillStyle = '#e8f2fa'; X.fill(); X.save(); X.translate(1070, 470); X.rotate(-.6); X.fillStyle = '#5d8db5'; X.fillRect(-10, -150, 30, 160); X.restore(); X.fillStyle = 'rgba(255,214,120,.8)'; X.fillRect(1050, 600, 40, 50);
    X.strokeStyle = '#5b4a36'; X.lineWidth = 5; X.beginPath(); X.moveTo(760, 700); X.lineTo(800, 600); X.lineTo(840, 700); X.moveTo(800, 600); X.lineTo(800, 700); X.stroke();
    X.save(); X.translate(800, 600); X.rotate(-.75); X.fillStyle = '#2a73b8'; X.fillRect(-12, -70, 24, 100); X.fillStyle = '#ffd36b'; X.fillRect(-14, -74, 28, 8); X.restore();
    const rub = t > 2.2 && t < 2.7;
    pip(X, 720, 708, 1.25, { look: rub ? [0, 0] : [3, -3], blink: rub || (t > 4.4 && t < 4.52), flap: rub ? .8 + Math.sin(t * 30) * .2 : 0, shock: t > 2.75 && t < 3.3, scarf: .3 + Math.sin(t * 3) * .2 });
    vignette(X, .5);
  } },
  /* between regions: Cuthbert pops up through the ice. o.r is the region just cleared; o.mood is 'gloat' (Bram stays cool) or 'smug' (Cuthbert won) */
  interlude: { D: 5.8, at: 3.3, draw(X, t, o){
    const r = clamp((o.r || 0) / 8), smug = o.mood === 'smug';
    sky(X, [mixc('#7cc0ec', '#030a18', r), mixc('#a9d6f2', '#0a1f3b', r), mixc('#d7ecf8', '#17456f', r), mixc('#fff1c4', '#4f93c4', r)]);
    if (r > .4) { stars(X, t, Math.round(150 * r)); aurora(X, t, 240, 30, ['rgba(95,242,181,.75)', 'rgba(122,215,255,.55)'], (r - .4) * 1.4); }
    else { glow(X, 1200, 220, 300, 'rgba(255,230,160,.5)', 'rgba(255,230,160,0)'); X.fillStyle = '#ffe9b0'; X.beginPath(); X.arc(1200, 220, 54, 0, TAU); X.fill(); }
    peaks(X, 610, mixc('#a8c6de', '#3e6894', r), '#eef6fc', 5 + (o.r || 0)); hills(X, 670, 20, 3 + (o.r || 0), mixc('#d5e7f3', '#9fc7e6', r));
    X.fillStyle = '#eef5fb'; X.fillRect(-600, 690, 2800, 400);
    X.fillStyle = '#17375a'; X.beginPath(); X.ellipse(940, 712, 120, 26, 0, 0, TAU); X.fill();
    const rise = back(seg(t, .5, 1.2)) - (smug ? 0 : ease(seg(t, 4.5, 5.1))), wy = 712 + 150 * (1 - rise);
    X.save(); X.beginPath(); X.rect(-600, -100, 2800, 818); X.clip();
    const wag = t > 1.3 && t < 3 ? .5 + Math.sin(t * 9) * .3 : 0;
    walrus(X, 940, wy, 1.3, { look: [-3, 0], flipper: smug ? (t > 1.3 ? .4 + Math.sin(t * 14) * .4 : 0) : wag, brow: smug ? 0 : t > 3.4 ? 1.2 : 0, sway: smug && t > 1.3 ? Math.sin(t * 7) * .07 : 0, glint: t > 1.2 && t < 1.7 ? 1 - Math.abs(t - 1.45) / .25 : 0, fluster: !smug && t > 3.6 && t < 4.4 ? t : 0 });
    X.restore();
    X.fillStyle = '#dceaf5'; X.beginPath(); X.ellipse(940, 722, 128, 18, 0, 0, Math.PI); X.fill();
    if (t > .5 && t < 1.3) { const k = seg(t, .5, 1.3); for (let i = 0; i < 12; i++) { const a = -Math.PI * (i / 11), d = 160 * out(k); X.globalAlpha = 1 - k; X.fillStyle = '#bfe6fb'; X.beginPath(); X.arc(940 + Math.cos(a) * d, 700 + Math.sin(a) * d * .7 + k * k * 120, 7, 0, TAU); X.fill(); } X.globalAlpha = 1; }
    if (!smug && t > 4.6 && t < 5.4) { const k = seg(t, 4.6, 5.4); for (let i = 0; i < 12; i++) { const a = -Math.PI * (i / 11), d = 140 * out(k); X.globalAlpha = 1 - k; X.fillStyle = '#bfe6fb'; X.beginPath(); X.arc(940 + Math.cos(a) * d, 700 + Math.sin(a) * d * .7 + k * k * 120, 7, 0, TAU); X.fill(); } X.globalAlpha = 1; }
    if (t > 1.3 && t < 3) { const b = back(seg(t, 1.3, 1.6)); X.save(); X.translate(830, 430); X.scale(b, b); X.fillStyle = '#ffffff'; X.beginPath(); X.ellipse(0, 0, 110, 56, 0, 0, TAU); X.fill(); X.beginPath(); X.moveTo(40, 40); X.lineTo(80, 92); X.lineTo(70, 36); X.closePath(); X.fill();
      X.fillStyle = '#5b3a0a'; X.font = '800 40px "Baloo 2", system-ui, sans-serif'; X.textAlign = 'center'; X.fillText(smug ? 'Ha ha!' : 'Harrumph!', 0, 14); X.restore(); }
    const cool = !smug && t > 2.6;
    pip(X, 650, 712, 1.3, { pack: true, look: [3, -1], shades: !smug && t > 2.95, sweat: smug && t > 1.6 ? t : 0, flap: cool ? .25 + Math.sin(t * 7) * .2 : smug ? -.1 : 0, sway: smug ? -.05 : cool ? Math.sin(t * 4) * .04 : 0, blink: t > 1 && t < 1.12, scarf: .3 + Math.sin(t * 4) * .2 });
    if (!smug && t > 2.6 && t < 2.95) { const k = seg(t, 2.6, 2.95); X.save(); X.translate(650, lerp(380, 640, back(k))); X.fillStyle = '#0b0f18'; X.strokeStyle = '#ffd36b'; X.lineWidth = 3; X.fillRect(-29, -9, 26, 17); X.fillRect(3, -9, 26, 17); X.strokeRect(-29, -9, 26, 17); X.strokeRect(3, -9, 26, 17); X.restore(); }
    snowfall(X, t, 50, 18, .9);
    vignette(X, .4);
  } },
  /* the Ice Palace: Cuthbert slides out to meet Bram */
  palace: { D: 5.6, at: 3.1, draw(X, t){
    sky(X, ['#030a18', '#0a1f3b', '#17456f', '#4f93c4']); stars(X, t, 140);
    aurora(X, t, 230, 36, ['rgba(95,242,181,.75)', 'rgba(122,215,255,.55)', 'rgba(179,140,255,.45)'], .8);
    peaks(X, 600, '#9cc0da', '#eef6fc', 7);
    palace(X, 900, 640, ease(seg(t, .2, 1.6)), t);
    hills(X, 690, 16, 3, '#dceaf5'); X.fillStyle = '#eef5fb'; X.fillRect(-600, 700, 2800, 400);
    const slide = back(seg(t, .5, 1.5)), cx = lerp(1500, 930, slide);
    walrus(X, cx, 650, 1.55, { look: t > 2.2 ? [-3, 0] : [-1, -1], sway: t > 1.5 && t < 2.4 ? Math.sin((t - 1.5) * 9) * .05 : t > 4.2 ? -.04 : 0, flipper: t > 2.3 && t < 3.6 ? .5 + Math.sin(t * 10) * .25 : t > 4.2 ? .2 : 0, brow: t > 2.6 ? 1 : 0, glint: t > 1.6 && t < 2.2 ? 1 - Math.abs(t - 1.9) / .3 : 0, fluster: t > 4.3 ? t : 0 });
    const walk = out(seg(t, .3, 2.6)), bx = lerp(-120, 690, walk);
    pip(X, bx, 712, 1.25, { pack: true, walk: walk < 1 ? t : 0, sway: walk < 1 ? Math.sin(t * 10) * .06 : 0, look: t > 2.4 ? [3, -2] : [2, 0], shock: t > 2.7 && t < 3.3, shades: t > 3.9, flap: t > 2.7 && t < 3.2 ? .6 : t > 4 ? .2 + Math.sin(t * 7) * .15 : 0, scarf: .3 + Math.sin(t * 6) * .2 });
    if (t > 3.6 && t < 3.9) { const k = seg(t, 3.6, 3.9); X.save(); X.translate(bx, lerp(420, 640, back(k))); X.fillStyle = '#0b0f18'; X.strokeStyle = '#ffd36b'; X.lineWidth = 3; X.fillRect(-29, -9, 26, 17); X.fillRect(3, -9, 26, 17); X.strokeRect(-29, -9, 26, 17); X.strokeRect(3, -9, 26, 17); X.restore(); }
    if (t > 3.9 && t < 4.3) { X.save(); X.globalCompositeOperation = 'lighter'; glow(X, bx + 22, 642, 50, 'rgba(255,240,200,' + (1 - seg(t, 3.9, 4.3)) + ')', 'rgba(255,240,200,0)'); X.restore(); }
    snowfall(X, t, 70, 14, 1);
    vignette(X, .5);
  } },
  /* the expedition won: Bram crowned at the palace, Cuthbert flustered */
  crowned: { D: 6, at: 3.2, draw(X, t){
    sky(X, ['#030a18', '#0a1f3b', '#17456f', '#4f93c4']); stars(X, t, 160);
    aurora(X, t, 220, 44, ['rgba(95,242,181,.9)', 'rgba(122,215,255,.7)', 'rgba(179,140,255,.55)'], 1);
    palace(X, 800, 600, 1, t);
    hills(X, 670, 16, 6, '#dceaf5'); X.fillStyle = '#eef5fb'; X.fillRect(-600, 680, 2800, 400);
    X.fillStyle = lin(X, 0, 600, 0, 720, ['#e6f6ff', '#9fd3f2']); X.fillRect(720, 660, 160, 60); X.fillRect(700, 700, 200, 30);
    const land = seg(t, .4, 1.6);
    pip(X, 800, 662, 1.35, { crown: land, flap: t > 1.6 ? .35 + Math.sin(t * 9) * .35 : 0, look: t < 1.6 ? [0, -3] : [0, 0], blink: t > 4.2 && t < 4.32, scarf: .4 + Math.sin(t * 5) * .2 });
    if (t > 1.6 && t < 2.4) { X.save(); X.globalCompositeOperation = 'lighter'; glow(X, 800, 470, 160, 'rgba(200,240,255,' + (1 - seg(t, 1.6, 2.4)) + ')', 'rgba(200,240,255,0)'); X.restore(); }
    for (let i = 0; i < 26; i++) { const k = seg(t, 1.6 + (i % 5) * .08, 3.6 + (i % 5) * .08); if (k <= 0 || k >= 1) continue; const a = -Math.PI * rnd(i), d = 340 * out(k); X.globalAlpha = 1 - k; flake(X, 800 + Math.cos(a) * d, 470 + Math.sin(a) * d * .8 + k * k * 160, 10 + rnd(i + 9) * 10, k * 4, 1, i % 2 ? '#ffffff' : '#9fdcff', 2.4); } X.globalAlpha = 1;
    const bow = seg(t, 3.9, 4.5) - seg(t, 4.9, 5.4);
    walrus(X, 990, 690, 1.3, { flip: true, fluster: t > 1.8 && t < 3.8 ? t : 0, sweat: t > 1.8 && t < 3.8 ? t : 0, brow: t < 3.8 ? -1 : 0, look: t < 3.8 ? [3, 1] : [3, 3], sway: -ease(bow) * .22, flipper: t > 2 && t < 3.8 ? .3 + Math.sin(t * 12) * .3 : t > 5.2 ? .4 + Math.sin(t * 22) * .35 : 0 });
    snowfall(X, t, 60, 10, 1);
    vignette(X, .45);
  } }
};
function mixc(a, b, t){ const h = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), A = h(a), B = h(b); t = clamp(t); return 'rgb(' + A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',') + ')'; }

function fit(cv, X){ const W = cv.width, H = cv.height, k = Math.max(W / 1600, H / 900), lift = H > W ? 110 * k : 0; X.setTransform(k, 0, 0, k, (W - 1600 * k) / 2, (H - 900 * k) / 2 - lift); }
function play(kind, host, o){
  const S = SCENES[kind]; const cv = document.createElement('canvas'); host.appendChild(cv);
  const X = cv.getContext('2d'); let raf = 0, stopped = false; const t0 = performance.now();
  function size(){ const d = Math.min(2, window.devicePixelRatio || 1); cv.width = Math.max(1, Math.round(host.clientWidth * d)); cv.height = Math.max(1, Math.round(host.clientHeight * d)); }
  size(); window.addEventListener('resize', size);
  function f(now){ if (stopped) return; const t = Math.min((now - t0) / 1000, S.D); X.setTransform(1, 0, 0, 1, 0, 0); X.clearRect(0, 0, cv.width, cv.height); fit(cv, X); S.draw(X, t, o || {}); raf = requestAnimationFrame(f); }
  raf = requestAnimationFrame(f);
  return { D: S.D, at: S.at, stop(){ stopped = true; cancelAnimationFrame(raf); window.removeEventListener('resize', size); } };
}
/* frame(kind, canvas, t): paint one moment, for checking the art */
function frame(kind, cv, t, o){ const X = cv.getContext('2d'); X.setTransform(1, 0, 0, 1, 0, 0); X.clearRect(0, 0, cv.width, cv.height); fit(cv, X); SCENES[kind].draw(X, t, o || {}); }
window.ColdScenes = { play, frame, kinds: Object.keys(SCENES), length: k => SCENES[k].D };
})();
