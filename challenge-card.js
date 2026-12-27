
'use strict';
/* Challenge Card engine, shared by challenge-card.html and the Bible Challenge Card. Everything about a card lives in its link. */
const $ = id => document.getElementById(id);
const ROUND = 5, LIMITS = { name: 20, msg: 200 };

/* ---------- card fronts (original art; Bram and Cuthbert from Coldest Answer). 'season' limits when a front is offered, 'sets' which questions it suits ---------- */
function snowDots(seed, n, w, h, col){ let s = seed, o = ''; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) o += `<circle cx="${(r() * w).toFixed(1)}" cy="${(r() * h).toFixed(1)}" r="${(1 + r() * 2.2).toFixed(1)}" fill="${col}" opacity="${(.5 + r() * .5).toFixed(2)}"/>`; return o; }
const TITLE = (fill, y, text = 'Merry Christmas') => `<text x="150" y="${y}" text-anchor="middle" font-family="Fraunces, Georgia, serif" font-style="italic" font-weight="700" font-size="30" fill="${fill}">${text}</text>`;
const BFOOT = (fill) => `<text x="150" y="378" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="900" font-size="13" letter-spacing="3" fill="${fill}" opacity=".75">A CHALLENGE CARD</text>`;
const BTITLE = (fill, y) => `<text x="150" y="${y}" text-anchor="middle" font-family="Fraunces, Georgia, serif" font-style="italic" font-weight="700" font-size="30" fill="${fill}">Bible Challenge</text>`;
const BLINE = (fill, y, text) => `<text x="150" y="${y}" text-anchor="middle" font-family="Fraunces, Georgia, serif" font-style="italic" font-size="14" fill="${fill}">${text}</text>`;
function burst(cx, cy, r, col, n, rot){ let o = '';
  for (let i = 0; i < n; i++){ const a = (i / n) * Math.PI * 2 + (rot || 0), x1 = cx + Math.cos(a) * r * .28, y1 = cy + Math.sin(a) * r * .28, x2 = cx + Math.cos(a) * r, y2 = cy + Math.sin(a) * r;
    o += `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)}" stroke="${col}" stroke-width="2.6" stroke-linecap="round"/><circle cx="${(cx + Math.cos(a) * r * 1.12).toFixed(1)}" cy="${(cy + Math.sin(a) * r * 1.12).toFixed(1)}" r="2.2" fill="${col}"/>`; }
  return `<g opacity=".95">${o}<circle cx="${cx}" cy="${cy}" r="${(r * .12).toFixed(1)}" fill="#fff4c9"/></g>`; }
const FOOT = (fill, y = 378) => `<text x="150" y="${y}" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="900" font-size="13" letter-spacing="3" fill="${fill}" opacity=".8">A CHALLENGE CARD</text>`;
function confetti(seed, n, x0, y0, w, h){ let s = seed, o = ''; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, cols = ['#f2d27a', '#d9694f', '#86bf9d', '#6fa8dc', '#c58bd6'];
  for (let i = 0; i < n; i++){ const x = (x0 + r() * w).toFixed(1), y = (y0 + r() * h).toFixed(1), c = cols[Math.floor(r() * 5)], a = Math.round(r() * 180);
    o += r() < .5 ? `<rect x="${x}" y="${y}" width="7" height="3.5" rx="1" fill="${c}" transform="rotate(${a} ${x} ${y})"/>` : `<circle cx="${x}" cy="${y}" r="2.6" fill="${c}"/>`; } return o; }
/* Bram and Cuthbert, drawn once and reused on several fronts */
const BRAM = '<ellipse cx="60" cy="145" rx="34" ry="4.5" fill="rgba(10,30,50,.18)"/><g class="bod"><ellipse cx="44" cy="139" rx="13" ry="5.5" fill="#f29a2e"/><ellipse cx="76" cy="139" rx="13" ry="5.5" fill="#f29a2e"/><path class="wingL" d="M28 76 C12 92 10 112 16 124 C24 116 30 104 32 92Z" fill="#1a2944"/><path class="wingR" d="M92 76 C108 92 110 112 104 124 C96 116 90 104 88 92Z" fill="#1a2944"/><ellipse cx="60" cy="90" rx="37" ry="50" fill="#1a2944"/><ellipse cx="60" cy="102" rx="26" ry="35" fill="#fbfdff"/><circle cx="49" cy="58" r="8" fill="#fbfdff"/><circle cx="71" cy="58" r="8" fill="#fbfdff"/><circle cx="50" cy="59" r="4.2" fill="#11233a"/><circle cx="72" cy="59" r="4.2" fill="#11233a"/><circle cx="51.4" cy="57.3" r="1.5" fill="#fff"/><circle cx="73.4" cy="57.3" r="1.5" fill="#fff"/><rect class="lid" x="40" y="50" width="40" height="17" fill="#1a2944"/><circle class="blush" cx="41" cy="70" r="4.2" fill="#f4a3a3" opacity=".75"/><circle class="blush" cx="79" cy="70" r="4.2" fill="#f4a3a3" opacity=".75"/><path d="M53 67 L67 67 L60 76Z" fill="#f29a2e"/><path d="M78 89 L90 118 L77 119 L71 92Z" fill="#fbfdff" stroke="#0f2a4a" stroke-width="1.6" stroke-linejoin="round"/><path d="M71.7 95L80.5 95L82.1 99L72.6 99ZM73.4 103L83.8 103L85.4 107L74.3 107ZM75.2 111L87.1 111L88.8 115L76.1 115Z" fill="#2b4f93"/><path d="M27 78 Q60 92 93 78 L93 88 Q60 102 27 88Z" fill="#fbfdff"/><path d="M31 79.6L35.5 81.1L35.5 91.1L31 89.6ZM40 82.4L44.5 83.5L44.5 93.5L40 92.4ZM49 84.2L53.5 84.7L53.5 94.7L49 94.2ZM58 85.0L62.5 85.0L62.5 95.0L58 95.0ZM67 84.7L71.5 84.1L71.5 94.1L67 94.7ZM76 83.4L80.5 82.3L80.5 92.3L76 93.4ZM85 81.0L89.5 79.4L89.5 89.4L85 91.0Z" fill="#2b4f93"/><path d="M27 78 Q60 92 93 78 L93 88 Q60 102 27 88Z" fill="none" stroke="#0f2a4a" stroke-width="1.6" stroke-linejoin="round"/><path d="M25 66 C23 22 97 22 95 66" fill="none" stroke="#2a73b8" stroke-width="6" stroke-linecap="round"/><circle cx="24" cy="66" r="12.5" fill="#9fdcff" stroke="#2a73b8" stroke-width="2.2"/><circle cx="24" cy="66" r="6.5" fill="#d8f2ff"/><circle cx="96" cy="66" r="12.5" fill="#9fdcff" stroke="#2a73b8" stroke-width="2.2"/><circle cx="96" cy="66" r="6.5" fill="#d8f2ff"/></g>';
const CUTHBERT = '<ellipse cx="80" cy="144" rx="52" ry="5" fill="rgba(10,30,50,.18)"/><g class="cb"><path d="M28 144 C20 100 34 50 80 46 C126 50 140 100 132 144Z" fill="#8b5e3c"/><path d="M22 132 C10 128 8 140 20 144 L40 144Z M138 132 C150 128 152 140 140 144 L120 144Z" fill="#6e4528"/><circle cx="66" cy="62" r="4" fill="#11233a"/><circle cx="94" cy="62" r="4" fill="#11233a"/><path d="M56 66 h20 a6 6 0 0 1 -20 0Z M84 66 h20 a6 6 0 0 1 -20 0Z" fill="none" stroke="#c98a12" stroke-width="2.4"/><path d="M76 66 h8" stroke="#c98a12" stroke-width="2.4"/><path class="brow" d="M60 58 l12 2 M100 58 l-12 2" stroke="#3b2414" stroke-width="3" stroke-linecap="round"/><ellipse cx="70" cy="82" rx="14" ry="11" fill="#c79a74"/><ellipse cx="90" cy="82" rx="14" ry="11" fill="#c79a74"/><circle cx="80" cy="74" r="4" fill="#3b2414"/><path d="M70 90 C68 104 70 112 72 116 C76 110 76 100 76 92Z M90 90 C92 104 90 112 88 116 C84 110 84 100 84 92Z" fill="#fbfdff" stroke="#b9c6d2" stroke-width="1.2"/><path d="M66 124 L80 130 L94 124 L94 136 L80 130 L66 136Z" fill="#2a73b8"/><circle cx="80" cy="130" r="3" fill="#0f2a4a"/></g>';
const SANTA_HAT = '<path d="M50 52 C54 26 92 14 112 30 L104 48 Z" fill="#c8352b"/><path d="M46 50 C70 42 96 42 116 48" stroke="#fff" stroke-width="9" stroke-linecap="round"/><circle cx="114" cy="28" r="8" fill="#fff"/>';
const ROBIN_L = '<defs><radialGradient id="rbla" cx=".66" cy=".34" r=".8"><stop offset="0" stop-color="#f9884e"/><stop offset=".6" stop-color="#e2582c"/><stop offset="1" stop-color="#c8431d"/></radialGradient><linearGradient id="rblb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a07b54"/><stop offset="1" stop-color="#75563a"/></linearGradient><clipPath id="rblc"><ellipse cx="102" cy="108" rx="66" ry="60"/></clipPath></defs><g><path d="M46 116 Q6 108 2 136 Q30 140 54 132 Z" fill="#6e5236"/><path d="M52 124 Q18 130 12 152 Q40 148 60 136 Z" fill="#5c432c"/></g><path d="M92 160 L86 193 M112 160 L116 193 M76 194 L97 194 M107 194 L128 194" stroke="#8a6248" stroke-width="5" stroke-linecap="round" fill="none"/><g><ellipse cx="102" cy="108" rx="66" ry="60" fill="url(#rblb)"/><g clip-path="url(#rblc)"><ellipse cx="134" cy="102" rx="48" ry="50" fill="url(#rbla)"/><ellipse cx="108" cy="162" rx="56" ry="28" fill="#f7f1e6"/><ellipse cx="84" cy="66" rx="40" ry="18" fill="#fff" opacity=".1"/></g><g><path d="M58 96 Q86 86 106 112 Q94 142 58 138 Q44 116 58 96 Z" fill="#735638"/><path d="M64 110 Q84 110 97 123 M62 121 Q78 122 89 131" stroke="#5a4129" stroke-width="3" fill="none" stroke-linecap="round"/></g><g><circle cx="138" cy="76" r="9.5" fill="#1d130e"/><circle cx="141.5" cy="72.5" r="3.2" fill="#fff"/></g><path d="M162 81 L186 87 L162 89 Z" fill="#4a3526"/><path d="M162 88 L182 89 L162 95 Z" fill="#33241a"/><path d="M74 132 Q104 150 152 128 L156 142 Q106 166 72 146 Z" fill="#c8352b"/><path d="M74 132 Q104 150 152 128" stroke="rgba(255,255,255,.35)" stroke-width="2.5" fill="none"/><g><path d="M84 142 L78 178 L93 178 L97 146 Z" fill="#c8352b"/><path d="M80 168 L94 168 M80.5 173 L93.5 173" stroke="rgba(0,0,0,.28)" stroke-width="2"/></g></g>', ROBIN_R = '<defs><radialGradient id="rbra" cx=".66" cy=".34" r=".8"><stop offset="0" stop-color="#f9884e"/><stop offset=".6" stop-color="#e2582c"/><stop offset="1" stop-color="#c8431d"/></radialGradient><linearGradient id="rbrb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a07b54"/><stop offset="1" stop-color="#75563a"/></linearGradient><clipPath id="rbrc"><ellipse cx="102" cy="108" rx="66" ry="60"/></clipPath></defs><g><path d="M46 116 Q6 108 2 136 Q30 140 54 132 Z" fill="#6e5236"/><path d="M52 124 Q18 130 12 152 Q40 148 60 136 Z" fill="#5c432c"/></g><path d="M92 160 L86 193 M112 160 L116 193 M76 194 L97 194 M107 194 L128 194" stroke="#8a6248" stroke-width="5" stroke-linecap="round" fill="none"/><g><ellipse cx="102" cy="108" rx="66" ry="60" fill="url(#rbrb)"/><g clip-path="url(#rbrc)"><ellipse cx="134" cy="102" rx="48" ry="50" fill="url(#rbra)"/><ellipse cx="108" cy="162" rx="56" ry="28" fill="#f7f1e6"/><ellipse cx="84" cy="66" rx="40" ry="18" fill="#fff" opacity=".1"/></g><g><path d="M58 96 Q86 86 106 112 Q94 142 58 138 Q44 116 58 96 Z" fill="#735638"/><path d="M64 110 Q84 110 97 123 M62 121 Q78 122 89 131" stroke="#5a4129" stroke-width="3" fill="none" stroke-linecap="round"/></g><g><circle cx="138" cy="76" r="9.5" fill="#1d130e"/><circle cx="141.5" cy="72.5" r="3.2" fill="#fff"/></g><path d="M162 81 L186 87 L162 89 Z" fill="#4a3526"/><path d="M162 88 L182 89 L162 95 Z" fill="#33241a"/><path d="M74 132 Q104 150 152 128 L156 142 Q106 166 72 146 Z" fill="#1f6b45"/><path d="M74 132 Q104 150 152 128" stroke="rgba(255,255,255,.35)" stroke-width="2.5" fill="none"/><g><path d="M84 142 L78 178 L93 178 L97 146 Z" fill="#1f6b45"/><path d="M80 168 L94 168 M80.5 173 L93.5 173" stroke="rgba(0,0,0,.28)" stroke-width="2"/></g></g>';
const FRONTS = [
  { name: 'Robin', season: 'xmas', sets: ['xmas', 'gk'], svg: () => `<svg viewBox="0 0 300 400" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="A robin on a snowy holly branch">
    <defs><linearGradient id="rb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbf4e6"/><stop offset="1" stop-color="#efe0c6"/></linearGradient></defs>
    <rect width="300" height="400" fill="url(#rb)"/>${snowDots(7, 40, 300, 400, '#d9c7a8')}
    <rect x="12" y="12" width="276" height="376" rx="14" fill="none" stroke="#c8352b" stroke-width="3" opacity=".5"/>
    ${TITLE('#a32a22', 74)}
    <path d="M20 300 C90 280 170 268 290 236" stroke="#6b4429" stroke-width="12" stroke-linecap="round" fill="none"/>
    <path d="M30 293 C90 276 160 266 280 236" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none" opacity=".95"/>
    <g transform="translate(70 300) rotate(-20)"><path d="M0 0 C-20 -6 -34 4 -46 0 C-38 10 -40 16 -32 20 C-36 26 -30 30 -32 36 C-16 32 -6 18 0 0Z" fill="#1f6b45"/></g>
    <g transform="translate(232 252) rotate(10)"><path d="M0 0 C20 -6 34 4 46 0 C38 10 40 16 32 20 C36 26 30 30 32 36 C16 32 6 18 0 0Z" fill="#2a8457"/></g>
    <circle cx="74" cy="306" r="8" fill="#c8352b"/><circle cx="86" cy="312" r="7" fill="#d7463a"/><circle cx="228" cy="258" r="8" fill="#c8352b"/>
    <g transform="translate(150 196)">
      <path d="M-46 64 L-74 92 L-58 70Z" fill="#6b4429"/>
      <ellipse cx="0" cy="40" rx="52" ry="46" fill="#8a5a36"/>
      <ellipse cx="6" cy="50" rx="34" ry="32" fill="#f3e6d2"/>
      <path d="M-14 6 C10 -4 40 10 42 40 C40 64 18 70 4 64 C-12 56 -24 30 -14 6Z" fill="#e2582f"/>
      <circle cx="6" cy="-2" r="30" fill="#8a5a36"/>
      <path d="M-8 6 C6 -2 28 4 34 22 C24 30 6 28 -4 20Z" fill="#e2582f"/>
      <circle cx="14" cy="-8" r="5.5" fill="#1c0f0a"/><circle cx="16" cy="-10" r="1.8" fill="#fff"/>
      <path d="M33 -4 L50 0 L33 5Z" fill="#3a2614"/>
      <path d="M-40 30 C-60 40 -62 60 -50 74 C-40 64 -30 50 -30 38Z" fill="#6b4429"/>
      <path d="M-6 84 L-6 100 M12 84 L12 100" stroke="#3a2614" stroke-width="3" stroke-linecap="round"/>
    </g>
    <text x="150" y="364" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="900" font-size="13" letter-spacing="3" fill="#a32a22" opacity=".75">A CHALLENGE CARD</text></svg>` },
  { name: 'Snowy cottage', season: 'xmas', sets: ['xmas', 'gk'], svg: () => `<svg viewBox="0 0 300 400" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="A snowy cottage at night with glowing windows">
    <defs><linearGradient id="cs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d1a3a"/><stop offset=".7" stop-color="#253f73"/><stop offset="1" stop-color="#3b5f95"/></linearGradient>
    <radialGradient id="cg" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffd77a" stop-opacity=".7"/><stop offset="1" stop-color="#ffd77a" stop-opacity="0"/></radialGradient></defs>
    <rect width="300" height="400" fill="url(#cs)"/>${snowDots(11, 46, 300, 260, '#ffffff')}
    <circle cx="238" cy="132" r="20" fill="#f6efd4"/><circle cx="238" cy="132" r="30" fill="#f6efd4" opacity=".12"/>
    ${TITLE('#fbf1e2', 76)}
    <path d="M0 300 C70 270 150 286 300 262 L300 400 L0 400Z" fill="#dbe8f6"/>
    <path d="M0 330 C90 312 200 330 300 312 L300 400 L0 400Z" fill="#f4f8fd"/>
    <g transform="translate(40 232)"><path d="M0 70 L22 0 L44 70Z" fill="#163b2a"/><path d="M8 40 L22 2 L36 40Z" fill="#1f5038"/><path d="M14 18 L22 0 L30 18Z" fill="#f4f8fd"/><rect x="18" y="70" width="8" height="10" fill="#4a2e1c"/></g>
    <g transform="translate(222 244)"><path d="M0 60 L18 0 L36 60Z" fill="#163b2a"/><path d="M12 16 L18 0 L24 16Z" fill="#f4f8fd"/></g>
    <circle cx="150" cy="268" r="90" fill="url(#cg)"/>
    <rect x="96" y="236" width="108" height="76" fill="#b5653e"/>
    <path d="M86 240 L150 186 L214 240Z" fill="#6a2f24"/>
    <path d="M82 242 L150 182 L218 242 L210 246 L150 194 L90 246Z" fill="#fff"/>
    <rect x="176" y="194" width="16" height="30" fill="#7d3c2c"/><rect x="173" y="190" width="22" height="8" rx="3" fill="#fff"/>
    <path d="M184 186 C176 172 192 164 184 150 C180 142 190 134 186 124" stroke="#c9d6ea" stroke-width="5" fill="none" stroke-linecap="round" opacity=".6"/>
    <rect x="108" y="254" width="26" height="24" rx="3" fill="#ffd77a"/><path d="M121 254v24M108 266h26" stroke="#b5653e" stroke-width="3"/>
    <rect x="166" y="254" width="26" height="24" rx="3" fill="#ffd77a"/><path d="M179 254v24M166 266h26" stroke="#b5653e" stroke-width="3"/>
    <rect x="140" y="270" width="20" height="42" rx="3" fill="#3b2216"/>
    <circle cx="150" cy="262" r="7" fill="none" stroke="#2a8457" stroke-width="4"/><circle cx="150" cy="268" r="2" fill="#c8352b"/>
    <text x="150" y="372" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="900" font-size="13" letter-spacing="3" fill="#3b5f95" opacity=".85">A CHALLENGE CARD</text></svg>` },
  { name: 'Bram and Cuthbert', season: 'xmas', sets: ['xmas', 'gk'], svg: () => `<svg viewBox="0 0 300 400" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Bram the penguin and Cuthbert the walrus by a Christmas tree">
    <defs><linearGradient id="bc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fd0ee"/><stop offset="1" stop-color="#e3f2fb"/></linearGradient></defs>
    <rect width="300" height="400" fill="url(#bc)"/>${snowDots(5, 44, 300, 300, '#ffffff')}
    ${TITLE('#0f2a4a', 72)}
    <path d="M0 318 C80 302 210 312 300 300 L300 400 L0 400Z" fill="#fbfdff"/>
    <g transform="translate(150 112)">
      <path d="M0 0 L-58 96 L58 96Z" fill="#1f6b45"/><path d="M0 40 L-72 156 L72 156Z" fill="#2a8457"/><path d="M0 90 L-86 210 L86 210Z" fill="#1f6b45"/>
      <rect x="-12" y="210" width="24" height="18" fill="#6b4429"/>
      <path d="M0 -16 L5 -4 L18 -4 L8 4 L12 17 L0 9 L-12 17 L-8 4 L-18 -4 L-5 -4Z" fill="#f2d27a"/>
      <circle cx="-20" cy="78" r="7" fill="#c8352b"/><circle cx="24" cy="70" r="6" fill="#f2d27a"/><circle cx="-36" cy="140" r="7" fill="#f2d27a"/><circle cx="30" cy="132" r="7" fill="#c8352b"/><circle cx="-4" cy="118" r="6" fill="#2b4f93"/><circle cx="-52" cy="196" r="7" fill="#c8352b"/><circle cx="48" cy="190" r="7" fill="#2b4f93"/><circle cx="6" cy="176" r="7" fill="#f2d27a"/>
      <path d="M-50 100 Q0 124 50 100 M-64 160 Q0 186 64 160" stroke="#f2d27a" stroke-width="3" fill="none" opacity=".8"/>
    </g>
    <rect x="128" y="318" width="44" height="30" rx="3" fill="#c8352b"/><rect x="146" y="318" width="8" height="30" fill="#f2d27a"/>
    <g transform="translate(14 222) scale(.86)">${BRAM}</g>
    <g transform="translate(160 236) scale(.84)">${CUTHBERT}${SANTA_HAT}</g>
    <text x="150" y="384" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="900" font-size="13" letter-spacing="3" fill="#2b4f93" opacity=".8">A CHALLENGE CARD</text></svg>` },
  { name: 'Night Express', season: 'xmas', sets: ['xmas', 'gk'], svg: () => `<svg viewBox="0 0 300 400" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="A steam train with glowing windows crossing snowy hills under a big moon">
    <defs><linearGradient id="nx" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b0f2a"/><stop offset=".75" stop-color="#1b2440"/><stop offset="1" stop-color="#2f4a6e"/></linearGradient></defs>
    <rect width="300" height="400" fill="url(#nx)"/>${snowDots(13, 40, 300, 300, '#f3e6c8')}
    <circle cx="150" cy="178" r="82" fill="#f3e6c8" opacity=".12"/><circle cx="150" cy="178" r="62" fill="#f3e6c8"/><circle cx="150" cy="178" r="62" fill="none" stroke="#f2a93b" stroke-width="4" opacity=".6"/>
    ${TITLE('#f3e6c8', 70)}
    <text x="150" y="96" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="900" font-size="11" letter-spacing="2" fill="#f2a93b">ALL ABOARD THE NIGHT EXPRESS</text>
    <path d="M0 262 C60 236 120 250 170 238 C220 226 260 236 300 226 L300 400 L0 400Z" fill="#2f7f7a"/>
    <path d="M0 262 C60 236 120 250 170 238 C220 226 260 236 300 226 L300 236 C260 246 220 238 170 248 C120 258 60 246 0 272Z" fill="#f3e6c8"/>
    <g fill="#16304a"><path d="M30 262 L42 222 L54 262Z"/><path d="M246 236 L258 198 L270 236Z"/><path d="M268 232 L278 204 L288 232Z"/></g>
    <g fill="#f3e6c8"><path d="M36 242 L42 222 L48 242Z"/><path d="M252 216 L258 198 L264 216Z"/></g>
    <path d="M0 312 C80 296 200 300 300 286 L300 400 L0 400Z" fill="#e9eef5"/>
    <path d="M0 300 C80 284 200 288 300 274" stroke="#3a2a22" stroke-width="4" fill="none"/>
    <path d="M0 307 C80 291 200 295 300 281" stroke="#3a2a22" stroke-width="2" fill="none" opacity=".6"/>
    <g transform="translate(40 246) rotate(-4)">
      <path d="M163 -4 C152 -24 136 -18 124 -34 C108 -50 88 -40 70 -54 C58 -62 44 -58 34 -66" stroke="#9fb3cf" stroke-width="13" stroke-linecap="round" fill="none" opacity=".95"/>
      <rect x="0" y="8" width="52" height="34" rx="5" fill="#1b2440" stroke="#f2a93b" stroke-width="2"/>
      <rect x="58" y="8" width="52" height="34" rx="5" fill="#1b2440" stroke="#f2a93b" stroke-width="2"/>
      <g fill="#ffd98a"><rect x="6" y="15" width="11" height="11" rx="2"/><rect x="21" y="15" width="11" height="11" rx="2"/><rect x="36" y="15" width="11" height="11" rx="2"/><rect x="64" y="15" width="11" height="11" rx="2"/><rect x="79" y="15" width="11" height="11" rx="2"/><rect x="94" y="15" width="11" height="11" rx="2"/></g>
      <rect x="116" y="-2" width="28" height="44" rx="4" fill="#d6452c"/><rect x="112" y="-7" width="36" height="7" rx="3" fill="#21160c"/><rect x="122" y="6" width="16" height="12" rx="2" fill="#ffd98a"/>
      <rect x="140" y="14" width="40" height="28" rx="12" fill="#d6452c"/><rect x="158" y="2" width="10" height="14" rx="2" fill="#21160c"/><rect x="155" y="-1" width="16" height="5" rx="2" fill="#21160c"/>
      <circle cx="150" cy="13" r="5" fill="#f2a93b"/><circle cx="178" cy="24" r="4" fill="#ffd98a"/><path d="M178 34 L192 42 L178 42Z" fill="#21160c"/>
      <g fill="#21160c"><circle cx="14" cy="44" r="6"/><circle cx="40" cy="44" r="6"/><circle cx="72" cy="44" r="6"/><circle cx="98" cy="44" r="6"/><circle cx="132" cy="43" r="8"/><circle cx="164" cy="43" r="8"/></g>
      <path d="M132 43 L164 43" stroke="#f2a93b" stroke-width="3"/>
    </g>
    <text x="150" y="372" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="900" font-size="13" letter-spacing="3" fill="#2f4a6e" opacity=".9">A CHALLENGE CARD</text></svg>` },
  { name: 'Stable under the star', season: 'xmas', sets: ['xmas', 'gk', 'bible'], svg: () => `<svg viewBox="0 0 300 400" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="A stable glowing under a bright star">
    <defs><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a1030"/><stop offset=".7" stop-color="#24305e"/><stop offset="1" stop-color="#3d3a6a"/></linearGradient>
    <radialGradient id="sg" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffd98a" stop-opacity=".9"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient>
    <linearGradient id="sb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff4c9" stop-opacity=".55"/><stop offset="1" stop-color="#fff4c9" stop-opacity="0"/></linearGradient></defs>
    <rect width="300" height="400" fill="url(#sk)"/>${snowDots(17, 50, 300, 260, '#fff4c9')}
    ${TITLE('#fbf1e2', 64)}
    <text x="150" y="88" text-anchor="middle" font-family="Fraunces, Georgia, serif" font-style="italic" font-size="14" fill="#f2d27a">Glory to God in the highest</text>
    <path d="M150 140 L96 300 L204 300Z" fill="url(#sb)"/>
    <g transform="translate(150 132)"><circle r="26" fill="#fff4c9" opacity=".18"/>
      <path d="M0 -40 L5 -6 L40 0 L5 6 L0 46 L-5 6 L-40 0 L-5 -6Z" fill="#fff4c9"/><path d="M0 -18 L14 -14 L18 0 L14 14 L0 18 L-14 14 L-18 0 L-14 -14Z" fill="#fff4c9" opacity=".7" transform="rotate(22)"/></g>
    <path d="M0 330 C80 306 220 312 300 300 L300 400 L0 400Z" fill="#2a2148"/>
    <path d="M0 346 C90 330 210 336 300 326 L300 400 L0 400Z" fill="#1c1636"/>
    <circle cx="150" cy="290" r="78" fill="url(#sg)"/>
    <path d="M84 240 L150 206 L216 240 L210 246 L150 216 L90 246Z" fill="#b98a4a"/>
    <path d="M80 242 L150 204 L220 242" stroke="#d9b779" stroke-width="5" fill="none" stroke-linecap="round"/>
    <rect x="96" y="242" width="8" height="78" fill="#6b4429"/><rect x="196" y="242" width="8" height="78" fill="#6b4429"/>
    <rect x="104" y="244" width="92" height="76" fill="#ffd98a" opacity=".22"/>
    <g transform="translate(124 278)"><path d="M0 42 C0 14 8 2 18 0 C28 2 34 14 34 42Z" fill="#2b4f93"/><circle cx="17" cy="-4" r="9" fill="#e9c9a3"/><path d="M6 -4 C6 -18 28 -18 28 -4 C30 8 26 24 30 34 L4 34 C8 24 4 8 6 -4Z" fill="#4b6fb5" opacity=".9"/></g>
    <g transform="translate(164 272)"><path d="M0 48 C0 16 8 4 18 2 C28 4 36 16 36 48Z" fill="#7a5233"/><circle cx="18" cy="-4" r="9" fill="#d9b28a"/><path d="M8 -8 C10 -16 26 -16 28 -8Z" fill="#a37a52"/></g>
    <g transform="translate(138 300)"><path d="M0 0 L24 0 L20 12 L4 12Z" fill="#8a5a36"/><path d="M2 16 L-4 22 M22 16 L28 22" stroke="#6b4429" stroke-width="3" stroke-linecap="round"/><path d="M2 0 Q12 -4 22 0" stroke="#e8c96a" stroke-width="3" fill="none"/><ellipse cx="12" cy="-2" rx="8" ry="4.5" fill="#fbf1e2"/><circle cx="17" cy="-3" r="2.6" fill="#e9c9a3"/></g>
    <text x="150" y="378" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="900" font-size="13" letter-spacing="3" fill="#f2d27a" opacity=".75">A CHALLENGE CARD</text></svg>` },
  { name: 'Robins and a cracker', season: 'xmas', sets: ['xmas', 'gk'], svg: () => `<svg viewBox="0 0 300 400" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Two robins in scarves pulling a Christmas cracker">
    <defs><linearGradient id="dk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a3a72"/><stop offset=".55" stop-color="#8a5f8e"/><stop offset="1" stop-color="#e6a98a"/></linearGradient></defs>
    <rect width="300" height="400" fill="url(#dk)"/>${snowDots(23, 46, 300, 320, '#ffffff')}
    ${TITLE('#fff4e3', 70)}
    <path d="M0 300 C90 286 210 292 300 282 L300 400 L0 400Z" fill="#f4f8fd"/>
    <rect x="44" y="262" width="26" height="70" rx="3" fill="#7a5233"/><rect x="40" y="256" width="34" height="10" rx="5" fill="#fff"/>
    <rect x="230" y="262" width="26" height="70" rx="3" fill="#7a5233"/><rect x="226" y="256" width="34" height="10" rx="5" fill="#fff"/>
    <g transform="translate(4 150) scale(.58)">${ROBIN_L}</g>
    <g transform="translate(296 150) scale(-.58 .58)">${ROBIN_R}</g>
    <g transform="translate(150 202) rotate(-6)">
      <rect x="-22" y="-8" width="44" height="16" rx="3" fill="#c8352b"/><rect x="-22" y="-8" width="44" height="16" rx="3" fill="none" stroke="#f2d27a" stroke-width="1.5"/>
      <path d="M-22 -8 L-32 -13 L-36 -4 L-32 4 L-36 12 L-32 13 L-22 8Z" fill="#c8352b"/><path d="M22 -8 L32 -13 L36 -4 L32 4 L36 12 L32 13 L22 8Z" fill="#c8352b"/>
      <path d="M-10 -8 V8 M10 -8 V8" stroke="#f2d27a" stroke-width="3"/><path d="M-3 -4 L3 4 M3 -4 L-3 4" stroke="#f2d27a" stroke-width="2"/>
    </g>
    <g fill="#f2d27a"><path d="M150 168 l3 7 7 1 -5 5 1 7 -6 -3 -6 3 1 -7 -5 -5 7 -1Z"/><circle cx="130" cy="178" r="2.5"/><circle cx="172" cy="174" r="2.5"/></g>
    <text x="150" y="374" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="900" font-size="13" letter-spacing="3" fill="#8a5f8e" opacity=".9">A CHALLENGE CARD</text></svg>` },
  /* Bible fronts, added December 2026. Cards store a front by its number, so only ever add to the end. */
  { name: 'Ark and rainbow', sets: ['bible'], svg: () => `<svg viewBox="0 0 300 400" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Noah's ark on calm water under a rainbow">
    <defs><linearGradient id="ak" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fb6d9"/><stop offset=".6" stop-color="#cfe6ef"/><stop offset="1" stop-color="#f6efd9"/></linearGradient>
    <linearGradient id="aw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3f8fb0"/><stop offset="1" stop-color="#1f5f84"/></linearGradient>
    <linearGradient id="ah" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a86a3c"/><stop offset="1" stop-color="#6e3f22"/></linearGradient></defs>
    <rect width="300" height="400" fill="url(#ak)"/>
    <g fill="none" stroke-width="9" opacity=".85">
      <path d="M14 300 A136 136 0 0 1 286 300" stroke="#e5484d"/><path d="M23 300 A127 127 0 0 1 277 300" stroke="#f08a3c"/>
      <path d="M32 300 A118 118 0 0 1 268 300" stroke="#f3cd4a"/><path d="M41 300 A109 109 0 0 1 259 300" stroke="#62b85c"/>
      <path d="M50 300 A100 100 0 0 1 250 300" stroke="#3f8fd4"/><path d="M59 300 A91 91 0 0 1 241 300" stroke="#5a5fb8"/><path d="M68 300 A82 82 0 0 1 232 300" stroke="#8e5bb0"/></g>
    <g fill="#ffffff" opacity=".95"><ellipse cx="38" cy="168" rx="34" ry="14"/><ellipse cx="62" cy="160" rx="22" ry="14"/><ellipse cx="258" cy="176" rx="36" ry="14"/><ellipse cx="236" cy="168" rx="20" ry="13"/></g>
    ${BTITLE('#123a5c', 70)}
    ${BLINE('#1f5f84', 94, 'I do set my bow in the cloud')}
    <path d="M196 300 L226 262 L262 300Z" fill="#8a9a6a"/><path d="M216 300 L238 272 L270 300Z" fill="#6f8556"/>
    <g transform="translate(0 4)">
      <rect x="104" y="236" width="88" height="30" rx="3" fill="#c9915a"/><path d="M96 238 L148 214 L200 238Z" fill="#7a4a2a"/>
      <rect x="120" y="244" width="12" height="11" rx="2" fill="#4a2c18"/><rect x="142" y="244" width="12" height="11" rx="2" fill="#4a2c18"/><rect x="164" y="244" width="12" height="11" rx="2" fill="#4a2c18"/>
      <g transform="translate(176 228)"><path d="M0 16 L4 -18 L9 -18 L8 16Z" fill="#e8b14a"/><ellipse cx="7" cy="-21" rx="7" ry="4.5" fill="#e8b14a"/><circle cx="4" cy="-14" r="1.6" fill="#7a4a2a"/><circle cx="6" cy="2" r="2" fill="#a86a2a"/></g>
      <g transform="translate(110 236)"><circle cx="0" cy="0" r="8" fill="#9b9b9b"/><path d="M-8 -2 Q-12 8 -6 10" stroke="#9b9b9b" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="2" cy="-2" r="1.4" fill="#333"/></g>
      <path d="M62 266 L238 266 Q228 304 196 312 L104 312 Q72 304 62 266Z" fill="url(#ah)"/>
      <path d="M70 278 L230 278 M80 292 L222 292" stroke="#5a3219" stroke-width="2" opacity=".6"/></g>
    <path d="M0 304 C40 296 70 312 110 304 C150 296 190 312 230 304 C260 298 280 306 300 302 L300 400 L0 400Z" fill="url(#aw)"/>
    <path d="M20 326 q14 -8 28 0 M120 340 q14 -8 28 0 M220 324 q14 -8 28 0 M70 356 q14 -8 28 0 M180 358 q14 -8 28 0" stroke="#bfe3ef" stroke-width="3" fill="none" stroke-linecap="round" opacity=".7"/>
    ${BFOOT('#f6efd9')}</svg>` },
  { name: 'Lamp and scroll', sets: ['bible'], svg: () => `<svg viewBox="0 0 300 400" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="An oil lamp glowing beside an open scroll">
    <defs><linearGradient id="lk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c1410"/><stop offset="1" stop-color="#3a2618"/></linearGradient>
    <radialGradient id="lg" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffcf6a" stop-opacity=".75"/><stop offset=".5" stop-color="#ffb347" stop-opacity=".22"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/></radialGradient>
    <linearGradient id="lp" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e9d3a4"/><stop offset=".5" stop-color="#f7e9c8"/><stop offset="1" stop-color="#e2c894"/></linearGradient>
    <linearGradient id="lc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c8743c"/><stop offset="1" stop-color="#8a4622"/></linearGradient></defs>
    <rect width="300" height="400" fill="url(#lk)"/>
    <circle cx="112" cy="250" r="120" fill="url(#lg)"/>
    ${BTITLE('#f7e9c8', 70)}
    ${BLINE('#ffcf6a', 94, 'Thy word is a lamp unto my feet')}
    <text x="150" y="112" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="800" font-size="11" letter-spacing="1.5" fill="#ffcf6a" opacity=".7">PSALM 119:105</text>
    <path d="M0 300 L300 300 L300 400 L0 400Z" fill="#2a1a10"/><path d="M0 300 L300 300" stroke="#5a3a22" stroke-width="3"/>
    <g transform="translate(188 282) scale(.82)">
      <path d="M-20 -60 L110 -60 L110 6 L-20 6Z" fill="url(#lp)"/>
      <path d="M45 -60 L45 6" stroke="#cfae74" stroke-width="1.5"/>
      <g stroke="#9a7a4a" stroke-width="2" stroke-linecap="round" opacity=".6"><path d="M-8 -48 H34 M-8 -38 H30 M-8 -28 H34 M-8 -18 H26 M-8 -8 H32"/><path d="M56 -48 H98 M56 -38 H94 M56 -28 H98 M56 -18 H90 M56 -8 H96"/></g>
      <rect x="-30" y="-66" width="14" height="78" rx="7" fill="#d2b27a"/><rect x="106" y="-66" width="14" height="78" rx="7" fill="#d2b27a"/>
      <rect x="-27" y="-74" width="8" height="94" rx="3" fill="#6b4429"/><rect x="109" y="-74" width="8" height="94" rx="3" fill="#6b4429"/></g>
    <g transform="translate(58 294)">
      <path d="M-34 0 C-34 -22 30 -24 40 -8 L58 -10 C62 -9 62 -3 58 -2 L36 6 C20 14 -34 16 -34 0Z" fill="url(#lc)"/>
      <ellipse cx="0" cy="-12" rx="12" ry="4" fill="#5a2c14"/>
      <path d="M-34 0 C-30 8 20 10 36 6" stroke="#6e3416" stroke-width="2" fill="none"/>
      <path d="M-40 -6 C-50 -6 -50 8 -38 6" stroke="#8a4622" stroke-width="5" fill="none" stroke-linecap="round"/>
      <g transform="translate(56 -10)"><path d="M0 0 C-9 -10 -4 -24 2 -34 C6 -24 12 -12 0 0Z" fill="#ffb347"/><path d="M0 -2 C-4 -8 -2 -16 1 -22 C4 -16 6 -8 0 -2Z" fill="#fff4c9"/></g></g>
    ${BFOOT('#ffcf6a')}</svg>` },
  { name: 'Dove and olive leaf', sets: ['bible'], svg: () => `<svg viewBox="0 0 300 400" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="A white dove carrying an olive leaf over calm water">
    <defs><linearGradient id="dk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4b77e"/><stop offset=".55" stop-color="#f9dcb0"/><stop offset="1" stop-color="#fdf1dc"/></linearGradient>
    <radialGradient id="ds" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff7dc"/><stop offset="1" stop-color="#fff7dc" stop-opacity="0"/></radialGradient>
    <linearGradient id="dw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fa7b8"/><stop offset="1" stop-color="#4f7a92"/></linearGradient></defs>
    <rect width="300" height="400" fill="url(#dk)"/>
    <circle cx="150" cy="300" r="110" fill="url(#ds)"/>
    ${BTITLE('#6a3418', 70)}
    ${BLINE('#9a4e22', 94, 'Lo, in her mouth was an olive leaf')}
    <path d="M0 304 C50 296 80 300 120 290 C150 284 170 296 210 300 C250 304 280 298 300 300 L300 400 L0 400Z" fill="#a89a6c" opacity=".55"/>
    <path d="M0 316 C60 310 120 320 180 314 C230 310 270 318 300 314 L300 400 L0 400Z" fill="url(#dw)"/>
    <path d="M30 340 q14 -7 28 0 M140 352 q14 -7 28 0 M230 336 q14 -7 28 0" stroke="#d7eaf0" stroke-width="3" fill="none" stroke-linecap="round" opacity=".7"/>
    <g transform="translate(150 206)">
      <path d="M-14 -6 C-40 -70 -96 -86 -118 -74 C-96 -60 -78 -40 -66 -22 C-82 -26 -96 -22 -104 -14 C-80 -8 -50 0 -20 8Z" fill="#ffffff" stroke="#d9cbb4" stroke-width="2"/>
      <path d="M-60 -58 C-56 -46 -48 -36 -40 -28 M-86 -70 C-78 -56 -68 -44 -58 -36" stroke="#d9cbb4" stroke-width="2" fill="none"/>
      <path d="M-70 18 C-54 2 -18 -12 20 -14 C44 -16 58 -8 64 2 C54 10 36 18 10 22 C-14 26 -40 28 -70 18Z" fill="#ffffff" stroke="#d9cbb4" stroke-width="2"/>
      <path d="M-70 18 L-100 10 L-96 26 L-104 36 L-66 26Z" fill="#f4efe6" stroke="#d9cbb4" stroke-width="2"/>
      <path d="M6 -10 C10 -44 40 -86 92 -96 C82 -74 66 -52 44 -36 C60 -40 74 -38 84 -32 C62 -20 36 -12 14 -6Z" fill="#ffffff" stroke="#d9cbb4" stroke-width="2"/>
      <path d="M46 -72 C40 -60 34 -50 28 -42 M70 -86 C62 -72 52 -60 44 -50" stroke="#d9cbb4" stroke-width="2" fill="none"/>
      <circle cx="52" cy="-6" r="2.6" fill="#2a1a10"/>
      <path d="M62 0 L74 2 L62 6Z" fill="#e39a4a"/>
      <g transform="translate(72 3) rotate(18)"><path d="M0 0 C10 2 22 4 34 2" stroke="#5f7a3a" stroke-width="2" fill="none"/>
        <path d="M10 1 C14 -8 22 -10 26 -8 C22 -2 16 0 10 1Z" fill="#7a9a4a"/><path d="M18 3 C24 10 32 12 36 10 C32 4 26 3 18 3Z" fill="#6a8a3e"/><path d="M26 2 C30 -5 38 -6 42 -4 C38 1 32 2 26 2Z" fill="#88a85a"/></g></g>
    ${BFOOT('#fdf1dc')}</svg>` },
  /* Year-round fronts for general knowledge cards, added December 2026. Only ever add to the end. */
  { name: 'Bram and Cuthbert on the ice', sets: ['gk'], svg: () => `<svg viewBox="0 0 300 400" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Bram the penguin skating and Cuthbert the walrus on the ice">
    <defs><linearGradient id="ik" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe3f7"/><stop offset="1" stop-color="#eef8fd"/></linearGradient>
    <linearGradient id="ii" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d6eefa"/><stop offset="1" stop-color="#a9d6ee"/></linearGradient></defs>
    <rect width="300" height="400" fill="url(#ik)"/>
    ${TITLE('#0f2a4a', 72, 'Fancy a challenge?')}
    <path d="M0 214 L40 170 L70 196 L112 150 L160 204 L196 176 L236 210 L270 182 L300 206 L300 240 L0 240Z" fill="#ffffff"/>
    <path d="M112 150 L128 168 L118 166 L112 176 L104 164 L96 168Z M40 170 L52 184 L40 180 L32 186Z M270 182 L282 196 L270 192 L262 198Z" fill="#e3f2fb"/>
    <ellipse cx="150" cy="306" rx="168" ry="86" fill="url(#ii)"/>
    <path d="M30 296 C80 280 120 322 176 300 M90 338 C140 322 190 352 250 330" stroke="#ffffff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".8"/>
    <path d="M4 236 C20 226 50 226 70 236" stroke="#9fd0ee" stroke-width="2" fill="none"/>
    <g transform="translate(16 196) scale(.9) rotate(-8 60 90)">${BRAM}</g>
    <path d="M22 334 h40 M74 330 h32" stroke="#2a73b8" stroke-width="3" stroke-linecap="round" opacity=".5"/>
    <g transform="translate(156 210) scale(.86)">${CUTHBERT}</g>
    ${FOOT('#2b4f93', 386)}</svg>` },
  { name: 'Big brain', sets: ['gk'], svg: () => `<svg viewBox="0 0 300 400" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="A big striped TierBrain brain in a shower of confetti">
    <defs><linearGradient id="gk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a1830"/><stop offset="1" stop-color="#4a2440"/></linearGradient>
    <clipPath id="gc"><path d="M22.3 9C15 6 6 10 6 20C3 24 4 32 9 34C10 40 18 42 22.3 38Z"/><path d="M25.7 9C33 6 42 10 42 20C45 24 44 32 39 34C38 40 30 42 25.7 38Z"/></clipPath>
    <radialGradient id="gg" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#f2d27a" stop-opacity=".35"/><stop offset="1" stop-color="#f2d27a" stop-opacity="0"/></radialGradient></defs>
    <rect width="300" height="400" fill="url(#gk)"/>
    ${confetti(29, 64, 6, 96, 288, 250)}
    ${TITLE('#f2d27a', 72, 'Beat my brain!')}
    <circle cx="150" cy="236" r="130" fill="url(#gg)"/>
    <g transform="translate(42 132) scale(4.5)"><g clip-path="url(#gc)"><rect y="5" width="48" height="11.07" fill="#f2d27a"/><rect y="19.47" width="48" height="9.07" fill="#d9694f"/><rect y="31.93" width="48" height="10.07" fill="#86bf9d"/></g></g>
    <g fill="#fff4e3"><circle cx="122" cy="226" r="9"/><circle cx="178" cy="226" r="9"/></g><g fill="#2a1830"><circle cx="124" cy="228" r="4.5"/><circle cx="180" cy="228" r="4.5"/></g>
    <path d="M134 252 Q150 264 166 252" stroke="#2a1830" stroke-width="4" fill="none" stroke-linecap="round"/>
    ${FOOT('#f2d27a')}</svg>` },
  { name: 'Robins in the ring', sets: ['gk'], svg: () => `<svg viewBox="0 0 300 400" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Two robins in boxing gloves squaring up in a boxing ring">
    <defs><linearGradient id="rk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b2140"/><stop offset="1" stop-color="#3a2a4a"/></linearGradient>
    <radialGradient id="rs" cx=".5" cy="0" r="1"><stop offset="0" stop-color="#fff4c9" stop-opacity=".45"/><stop offset="1" stop-color="#fff4c9" stop-opacity="0"/></radialGradient></defs>
    <rect width="300" height="400" fill="url(#rk)"/>
    <path d="M150 0 L40 330 L260 330Z" fill="url(#rs)"/>
    ${TITLE('#fff4e3', 72, 'Round one!')}
    <path d="M0 330 L300 330 L300 400 L0 400Z" fill="#2b2238"/>
    <path d="M10 300 L290 300 L300 334 L0 334Z" fill="#3f6fb0"/><path d="M0 334 L300 334 L300 348 L0 348Z" fill="#2c5087"/>
    <rect x="18" y="186" width="10" height="120" rx="3" fill="#c8352b"/><rect x="272" y="186" width="10" height="120" rx="3" fill="#2b4f93"/>
    <g stroke-width="4" stroke-linecap="round"><path d="M28 202 L272 202" stroke="#f4f0e6"/><path d="M28 232 L272 232" stroke="#d9d2c2"/><path d="M28 262 L272 262" stroke="#f4f0e6"/></g>
    <g transform="translate(14 158) scale(.6)">${ROBIN_L}</g>
    <g transform="translate(286 158) scale(-.6 .6)">${ROBIN_R}</g>
    <g><circle cx="122" cy="226" r="13" fill="#c8352b"/><path d="M114 218 q8 -6 16 2" stroke="#fff" stroke-width="2" fill="none" opacity=".6"/><rect x="104" y="230" width="12" height="10" rx="3" fill="#f4f0e6"/></g>
    <g><circle cx="178" cy="226" r="13" fill="#2b4f93"/><path d="M170 218 q8 -6 16 2" stroke="#fff" stroke-width="2" fill="none" opacity=".6"/><rect x="184" y="230" width="12" height="10" rx="3" fill="#f4f0e6"/></g>
    <g fill="#f2d27a"><path d="M150 200 l4 9 10 1 -7 7 2 10 -9 -5 -9 5 2 -10 -7 -7 10 -1Z"/></g>
    ${FOOT('#f2d27a', 376)}</svg>` },
  { name: 'Birthday cake', sets: ['gk'], svg: () => `<svg viewBox="0 0 300 400" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="A birthday cake with candles, balloons and confetti">
    <defs><linearGradient id="hk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd9e2"/><stop offset="1" stop-color="#fff3e6"/></linearGradient></defs>
    <rect width="300" height="400" fill="url(#hk)"/>
    ${confetti(41, 40, 8, 100, 284, 230)}
    ${TITLE('#a8325e', 72, 'Happy Birthday')}
    <g transform="translate(0 46)"><path d="M48 110 v120" stroke="#b9a0a8" stroke-width="1.5"/><ellipse cx="48" cy="96" rx="22" ry="27" fill="#6fa8dc"/><path d="M44 122 L52 122 L48 128Z" fill="#6fa8dc"/><ellipse cx="40" cy="88" rx="5" ry="8" fill="#fff" opacity=".45"/></g>
    <g transform="translate(0 44)"><path d="M256 118 v110" stroke="#b9a0a8" stroke-width="1.5"/><ellipse cx="256" cy="104" rx="22" ry="27" fill="#f2b541"/><path d="M252 130 L260 130 L256 136Z" fill="#f2b541"/><ellipse cx="248" cy="96" rx="5" ry="8" fill="#fff" opacity=".45"/></g>
    <g transform="translate(0 50)"><path d="M232 128 v100" stroke="#b9a0a8" stroke-width="1.5"/><ellipse cx="228" cy="120" rx="17" ry="21" fill="#86bf9d"/><path d="M225 140 L231 140 L228 145Z" fill="#86bf9d"/></g>
    <ellipse cx="150" cy="330" rx="104" ry="14" fill="#e9c9d2"/>
    <rect x="62" y="274" width="176" height="54" rx="10" fill="#f6a3b8"/><path d="M62 284 q11 14 22 0 q11 14 22 0 q11 14 22 0 q11 14 22 0 q11 14 22 0 q11 14 22 0 q11 14 22 0 q11 14 22 0" fill="#fff8f0"/>
    <rect x="84" y="224" width="132" height="54" rx="10" fill="#fff8f0"/><path d="M84 234 q11 12 22 0 q11 12 22 0 q11 12 22 0 q11 12 22 0 q11 12 22 0 q11 12 22 0" fill="#d9694f"/>
    <g fill="#d9694f"><circle cx="96" cy="306" r="4"/><circle cx="150" cy="310" r="4"/><circle cx="204" cy="306" r="4"/><circle cx="120" cy="258" r="3.5" fill="#6fa8dc"/><circle cx="180" cy="258" r="3.5" fill="#6fa8dc"/></g>
    <g><rect x="116" y="192" width="8" height="32" rx="2" fill="#6fa8dc"/><rect x="146" y="188" width="8" height="36" rx="2" fill="#86bf9d"/><rect x="176" y="192" width="8" height="32" rx="2" fill="#f2b541"/>
      <g fill="#f29a2e"><path d="M120 190 c-6 -8 -2 -16 0 -20 c2 4 6 12 0 20Z"/><path d="M150 186 c-6 -8 -2 -16 0 -20 c2 4 6 12 0 20Z"/><path d="M180 190 c-6 -8 -2 -16 0 -20 c2 4 6 12 0 20Z"/></g>
      <g fill="#fff4c9"><path d="M120 188 c-3 -4 -1 -9 0 -11 c1 2 3 7 0 11Z"/><path d="M150 184 c-3 -4 -1 -9 0 -11 c1 2 3 7 0 11Z"/><path d="M180 188 c-3 -4 -1 -9 0 -11 c1 2 3 7 0 11Z"/></g></g>
    ${FOOT('#a8325e', 376)}</svg>` },
  /* New Year front, added December 2026: offered 27 December to 6 January. Only ever add to the end. */
  { name: 'Fireworks', season: 'ny', sets: ['xmas', 'gk'], svg: () => `<svg viewBox="0 0 300 400" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Fireworks bursting over a village at midnight">
    <defs><linearGradient id="nk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b0f2a"/><stop offset=".7" stop-color="#25224f"/><stop offset="1" stop-color="#3d2a5a"/></linearGradient>
    <radialGradient id="ng" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#f2d27a" stop-opacity=".35"/><stop offset="1" stop-color="#f2d27a" stop-opacity="0"/></radialGradient></defs>
    <rect width="300" height="400" fill="url(#nk)"/>
    <g fill="#fff4e3">${[[22,120],[58,104],[270,128],[248,96],[140,112],[200,150],[34,190],[284,206],[110,168]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.2" opacity=".7"/>`).join('')}</g>
    ${TITLE('#f2d27a', 72, 'Happy New Year')}
    <circle cx="96" cy="178" r="62" fill="url(#ng)"/><circle cx="214" cy="150" r="54" fill="url(#ng)"/>
    ${burst(96, 178, 46, '#f2d27a', 16)}
    ${burst(214, 150, 38, '#d9694f', 14, .2)}
    ${burst(236, 236, 26, '#86bf9d', 12, .1)}
    ${burst(52, 252, 22, '#c58bd6', 10, .3)}
    ${burst(160, 232, 18, '#6fa8dc', 10)}
    <path d="M96 300 C94 270 97 240 96 214 M214 300 C215 260 212 220 214 186" stroke="#fff4c9" stroke-width="1.4" stroke-dasharray="2 5" opacity=".5" fill="none"/>
    <path d="M0 316 C40 300 80 306 120 296 C170 284 220 300 300 290 L300 400 L0 400Z" fill="#1b1638"/>
    <g fill="#120f28">
      <path d="M18 318 h40 v-24 l-20 -16 l-20 16Z"/><path d="M70 312 h34 v-30 l-17 -14 l-17 14Z"/><rect x="88" y="264" width="6" height="12"/>
      <path d="M190 308 h46 v-26 l-23 -18 l-23 18Z"/><path d="M246 306 h36 v-22 l-18 -14 l-18 14Z"/>
      <path d="M120 304 h56 v-20 l-28 -22 l-28 22Z"/><rect x="144" y="250" width="8" height="16"/><path d="M148 238 l4 12 h-8Z"/></g>
    <g fill="#f2d27a">
      <rect x="30" y="298" width="6" height="7" rx="1"/><rect x="42" y="298" width="6" height="7" rx="1" opacity=".6"/><rect x="80" y="292" width="6" height="7" rx="1"/>
      <rect x="200" y="290" width="6" height="7" rx="1"/><rect x="220" y="290" width="6" height="7" rx="1" opacity=".6"/><rect x="258" y="290" width="6" height="7" rx="1"/>
      <rect x="134" y="288" width="6" height="7" rx="1" opacity=".7"/><rect x="156" y="288" width="6" height="7" rx="1"/></g>
    <path d="M0 336 C70 326 150 340 300 330 L300 400 L0 400Z" fill="#2a2150"/>
    ${FOOT('#f2d27a', 378)}</svg>` }
];

let svgN = 0;
function art(i){ const n = ++svgN; return FRONTS[i].svg().replace(/id="([a-z]+)"/g, (m, k) => `id="${k}${n}"`).replace(/url\(#([a-z]+)\)/g, (m, k) => `url(#${k}${n})`); }



/* ---------- the Christmas set. First cards named these by number, so NEVER reorder or remove them; only add to the end ---------- */
const BANK = [
  { q: "In the carol, what did 'my true love' send on the first day of Christmas?", a: ['A partridge in a pear tree', 'Two turtle doves', 'Three French hens', 'A golden ring'], f: 'The carol was first printed in England in 1780.' },
  { q: "Counting every repeat, how many gifts are given in 'The Twelve Days of Christmas'?", a: ['364', '78', '144', '365'], f: 'One for nearly every day of the year.' },
  { q: 'Which country has sent a Christmas tree to Trafalgar Square every year since 1947?', a: ['Norway', 'Sweden', 'Denmark', 'Finland'], f: 'It is a thank-you for Britain’s help during the Second World War.' },
  { q: 'Which prince helped make the Christmas tree popular in Victorian Britain?', a: ['Prince Albert', 'Prince Edward', 'Prince George', 'Prince Frederick'], f: 'A picture of the royal family round their tree appeared in 1848.' },
  { q: "Who wrote 'A Christmas Carol'?", a: ['Charles Dickens', 'Jane Austen', 'Thomas Hardy', 'Lewis Carroll'], f: 'It was published in December 1843 and sold out by Christmas Eve.' },
  { q: "What is Scrooge's first name in 'A Christmas Carol'?", a: ['Ebenezer', 'Jacob', 'Bob', 'Nathaniel'], f: 'Jacob is his late business partner, Marley.' },
  { q: "In 'A Christmas Carol', who says 'God bless us, every one!'?", a: ['Tiny Tim', 'Bob Cratchit', 'Scrooge', 'Fred'], f: 'Tiny Tim is the youngest son of Bob Cratchit, Scrooge’s clerk.' },
  { q: 'Who sent the first commercial Christmas card, in 1843?', a: ['Henry Cole', 'Charles Dickens', 'Tom Smith', 'Prince Albert'], f: 'Henry Cole also helped found the Victoria and Albert Museum.' },
  { q: 'Who invented the Christmas cracker?', a: ['Tom Smith', 'Henry Cole', 'Thomas Edison', 'Isambard Kingdom Brunel'], f: 'He was a London sweet maker who started with wrapped sweets.' },
  { q: 'What, besides a joke and a small toy, does a Christmas cracker usually contain?', a: ['A paper hat', 'A candle', 'A coin', 'A balloon'], f: 'The bang comes from a thin strip of card called a snap.' },
  { q: "Which reindeer does NOT appear in the 1823 poem 'A Visit from St Nicholas'?", a: ['Rudolph', 'Dasher', 'Comet', 'Cupid'], f: 'Rudolph first appeared in a story written in 1939.' },
  { q: 'What do people traditionally kiss under at Christmas?', a: ['Mistletoe', 'Holly', 'Ivy', 'A poinsettia'], f: 'The custom was popular in England by the 1700s.' },
  { q: 'What colour are the berries of mistletoe?', a: ['White', 'Red', 'Black', 'Orange'], f: 'Holly has the red berries.' },
  { q: 'Where does the poinsettia plant originally come from?', a: ['Mexico', 'Brazil', 'Spain', 'India'], f: 'It is named after Joel Poinsett, who brought it to the USA.' },
  { q: 'In the Bible, in which town was Jesus born?', a: ['Bethlehem', 'Nazareth', 'Jerusalem', 'Jericho'], f: '“Jesus was born in Bethlehem of Judaea” (Matthew 2:1).' },
  { q: 'Where did Mary lay the baby Jesus, “because there was no room for them in the inn”?', a: ['In a manger', 'In a cradle', 'In a basket', 'In a boat'], f: 'Luke 2:7. A manger is a feeding trough for animals.' },
  { q: 'What gifts did the wise men bring?', a: ['Gold, frankincense and myrrh', 'Silver, spices and oil', 'Gold, silver and pearls', 'Bread, wine and honey'], f: 'Matthew 2:11. The Bible never actually says there were three wise men.' },
  { q: "Who praised God saying 'Glory to God in the highest, and on earth peace, good will toward men'?", a: ['A multitude of the heavenly host', 'The shepherds', 'The wise men', 'Mary and Joseph'], f: 'Luke 2:13 to 14.' },
  { q: 'Which song was the UK Christmas number one in 1984, 1989 and 2004?', a: ["Do They Know It's Christmas?", 'Last Christmas', 'Fairytale of New York', 'Merry Xmas Everybody'], f: "In 1984, 'Last Christmas' was kept at number two." },
  { q: "Which band released 'Merry Xmas Everybody' in 1973?", a: ['Slade', 'Wizzard', 'Mud', 'The Pogues'], f: 'It went straight in at number one.' },
  { q: "'Fairytale of New York' was recorded by The Pogues with which singer?", a: ['Kirsty MacColl', 'Kate Bush', 'Siouxsie Sioux', 'Bonnie Tyler'], f: 'It came out in 1987 and reached number two.' },
  { q: "Which film, first shown on British TV in 1982, features the song 'Walking in the Air'?", a: ['The Snowman', 'The Polar Express', 'Arthur Christmas', 'Frozen'], f: "It is based on Raymond Briggs's picture book, which has no words." },
  { q: 'In which film is young Kevin McCallister left behind at Christmas?', a: ['Home Alone', 'Elf', 'The Santa Clause', 'Jingle All the Way'], f: 'It came out in 1990.' },
  { q: "In 'Home Alone', which city is Kevin's family flying to?", a: ['Paris', 'New York', 'Rome', 'London'], f: 'In the second film, he ends up in New York.' },
  { q: "What is the name of Will Ferrell's character in the film 'Elf'?", a: ['Buddy', 'Walter', 'Bernard', 'Scott'], f: 'Walter is the name of Buddy’s dad.' },
  { q: "In 'It's a Wonderful Life', what happens every time a bell rings?", a: ['An angel gets his wings', 'It starts to snow', 'A wish comes true', 'A star falls'], f: 'The angel in the film is called Clarence.' },
  { q: "What is the name of the Grinch's dog?", a: ['Max', 'Spot', 'Rex', 'Buster'], f: 'The Grinch makes Max pull the sleigh, wearing a single antler.' },
  { q: "Who composed the music for the ballet 'The Nutcracker'?", a: ['Tchaikovsky', 'Mozart', 'Beethoven', 'Vivaldi'], f: 'It was first performed in St Petersburg in 1892.' },
  { q: 'How many points does a snowflake usually have?', a: ['Six', 'Five', 'Eight', 'Four'], f: 'It comes from the way water molecules fit together as they freeze.' },
  { q: 'What was traditionally hidden in a Christmas pudding for luck?', a: ['A silver coin', 'A ring', 'A dried bean', 'A button'], f: 'Usually a silver sixpence.' },
  { q: "When is 'Stir-up Sunday', the traditional day for making the Christmas pudding?", a: ['The Sunday before Advent', 'Christmas Eve', 'The first Sunday in December', 'The Sunday after Christmas'], f: 'Everyone in the house takes a turn to stir and make a wish.' },
  { q: "Which saint's feast day is 26 December?", a: ['St Stephen', 'St Nicholas', 'St Andrew', 'St David'], f: "It is 'the feast of Stephen' in the carol 'Good King Wenceslas'." },
  { q: 'St Nicholas was a bishop in a town that is now in which country?', a: ['Turkey', 'Italy', 'Greece', 'The Netherlands'], f: 'He was Bishop of Myra. His bones were later taken to Bari, in Italy.' },
  { q: 'Which fruit bread is a traditional German Christmas treat?', a: ['Stollen', 'Panettone', 'Strudel', 'Brioche'], f: 'Dresden is famous for it, and holds a stollen festival every December.' },
  { q: 'Panettone, the tall Christmas cake, comes from which Italian city?', a: ['Milan', 'Rome', 'Naples', 'Venice'], f: 'Pandoro, its star-shaped cousin, comes from Verona.' },
  { q: 'In which country is it a popular tradition to eat fried chicken at Christmas?', a: ['Japan', 'South Korea', 'Australia', 'Brazil'], f: 'It began with an advertising campaign in the 1970s.' },
  { q: "Which carol service is broadcast from King's College, Cambridge, every Christmas Eve?", a: ['A Festival of Nine Lessons and Carols', 'Songs of Praise', 'Carols by Candlelight', 'The Twelve Readings'], f: 'It has been on the radio almost every year since 1928.' },
  { q: "Which Shakespeare play is named after the last night of the Christmas season?", a: ['Twelfth Night', "The Winter's Tale", 'Much Ado About Nothing', 'As You Like It'], f: 'Twelfth Night was once a night of parties, games and topsy-turvy fun.' },
  { q: "Victorian postmen were nicknamed 'robins'. Why?", a: ['Their red uniforms', 'Their early starts', 'Their whistling', 'Their small size'], f: 'It is one reason robins appear on so many Christmas cards.' },
  { q: 'What is the Scottish name for New Year’s Eve?', a: ['Hogmanay', 'Burns Night', 'Ne’erday', 'Up Helly Aa'], f: 'Ne’erday is New Year’s Day itself.' }
];

/* ---------- question sets: Christmas lives in this file; the others come from the site's own banks ---------- */
const PAGE = document.body.dataset;
const SETS = {
  xmas:  { name: 'Christmas', noun: 'Christmas', card: 'Christmas Challenge Card', levels: null, season: 'xmas' },
  gk:    { name: 'General knowledge', noun: 'general knowledge', card: 'Challenge Card', src: 'questions.js', levels: ['Easy', 'Medium', 'Hard', 'Fiendish'] },
  bible: { name: 'Bible', noun: 'Bible', card: 'Bible Challenge Card', src: 'bible-bank.js', levels: ['Easy', 'Medium', 'Hard'] }
};
const PAGE_SETS = String(PAGE.sets || 'xmas,gk,bible').split(',').filter(id => SETS[id]);
/* The Christmas set and the Christmas card fronts are offered from 1 November to Twelfth Night (6 January), the New Year front from 27 December. Cards already sent always work. */
function inSeason(name, now){ const d = now || new Date(), m = d.getMonth(), day = d.getDate();
  if (name === 'xmas') return m === 10 || m === 11 || (m === 0 && day <= 6);
  if (name === 'ny') return (m === 11 && day >= 27) || (m === 0 && day <= 6);
  return true; }
/* A card names its questions by a short fingerprint of the wording, so adding or reordering questions never breaks it. */
function fp(text){ let x = 0; const s = String(text).trim(); for (let i = 0; i < s.length; i++) x = (Math.imul(x, 31) + s.charCodeAt(i)) >>> 0; return x.toString(36); }
const POOLS = {};
function poolFrom(levels){ const out = {}; Object.keys(levels).forEach(k => { out[k] = levels[k].map(x => ({ q: String(x.q), a: [String(x.correct), ...x.wrong.slice(0, 3).map(String)], f: '' })); }); return out; }
function loadSet(id){
  if (POOLS[id]) return Promise.resolve(POOLS[id]);
  if (id === 'xmas'){ POOLS.xmas = { 1: BANK.map(b => ({ q: b.q, a: b.a, f: b.f })) }; return Promise.resolve(POOLS.xmas); }
  return new Promise((resolve, reject) => {
    const s = document.createElement('script'); s.src = SETS[id].src;
    s.onload = () => { try { POOLS[id] = poolFrom(id === 'gk' ? window.TB_BANK.gk : window.TB_BIBLE); resolve(POOLS[id]); } catch (e) { reject(e); } };
    s.onerror = () => reject(new Error('load')); document.head.appendChild(s);
  });
}
/* Turn a card's five fingerprints into questions. If one has since been removed, everyone gets the same stand-in from the same level. */
function resolveQuestions(card, pool){
  const all = [].concat(...Object.values(pool)), byFp = new Map(all.map(q => [fp(q.q), q]));
  const level = pool[card.l] || all, used = new Set();
  return card.h.map(code => {
    let q = byFp.get(code);
    if (!q || used.has(q)){ let i = parseInt(code, 36) % level.length; while (used.has(level[i]) || card.h.includes(fp(level[i].q))) i = (i + 1) % level.length; q = level[i]; }
    used.add(q); return q;
  });
}

/* ---------- the link: front, set, level, names, score, question fingerprints and greeting. It lives after the #, so it never reaches a server ---------- */
function clip(v, n){ return String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n); }
function clipMsg(v, n){ return String(v == null ? '' : v).replace(/\r/g, '').replace(/\n{3,}/g, '\n\n').trim().slice(0, n); }
function encodeCard(card){
  const bytes = new TextEncoder().encode(JSON.stringify(card)); let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function decodeCard(code){
  try {
    const b64 = String(code).replace(/-/g, '+').replace(/_/g, '/'); const pad = b64 + '==='.slice((b64.length + 3) % 4);
    const bin = atob(pad); const bytes = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return cleanCard(JSON.parse(new TextDecoder().decode(bytes)));
  } catch (e) { return null; }
}
/* Never trust a link: rebuild the card from known fields and limits only. Version 1 cards (Christmas, December 2026) named questions by number. */
function cleanCard(raw){
  if (!raw || typeof raw !== 'object') return null;
  let d, l, h;
  if (raw.v === 1){
    if (!Array.isArray(raw.k)) return null;
    const k = raw.k.filter(n => Number.isInteger(n) && n >= 0 && n < BANK.length);
    if (k.length !== ROUND || new Set(k).size !== ROUND) return null;
    d = 'xmas'; l = 1; h = k.map(i => fp(BANK[i].q));
  } else if (raw.v === 2){
    d = raw.d; if (typeof d !== 'string' || !Object.prototype.hasOwnProperty.call(SETS, d)) return null;
    const max = SETS[d].levels ? SETS[d].levels.length : 1; l = raw.l; if (!Number.isInteger(l) || l < 1 || l > max) return null;
    if (!Array.isArray(raw.h)) return null;
    h = raw.h.filter(x => typeof x === 'string' && /^[0-9a-z]{1,8}$/.test(x));
    if (h.length !== ROUND || new Set(h).size !== ROUND) return null;
  } else return null;
  const m = clip(raw.m, LIMITS.name); if (!m) return null;
  const s = Number.isInteger(raw.s) && raw.s >= 0 && raw.s <= ROUND ? raw.s : null; if (s === null) return null;
  return { v: 2, d, l, f: Number.isInteger(raw.f) && raw.f >= 0 && raw.f < FRONTS.length ? raw.f : 0, m, t: clip(raw.t, LIMITS.name), s, h, x: clipMsg(raw.x, LIMITS.msg) };
}
function cardLink(card){ return location.origin + location.pathname + '#c=' + encodeCard(card); }
function setLabel(card){ const S = SETS[card.d]; return S.noun + ' questions' + (S.levels ? ', on ' + S.levels[card.l - 1] : ''); }

/* ---------- snow ---------- */
const reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
(function snow(){
  const cv = $('snow'), x = cv.getContext && cv.getContext('2d'); if (!x || reduced || !inSeason('xmas')) return;
  let flakes = [], W = 0, H = 0;
  function size(){ const d = Math.min(2, window.devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; x.setTransform(d, 0, 0, d, 0, 0);
    flakes = Array.from({ length: Math.round(W * H / 14000) }, () => ({ x: Math.random() * W, y: Math.random() * H, r: .8 + Math.random() * 2.2, s: .3 + Math.random() * .8, w: Math.random() * 6.28 })); }
  size(); addEventListener('resize', size);
  (function tick(){ x.clearRect(0, 0, W, H); x.fillStyle = 'rgba(255,255,255,.75)';
    for (const f of flakes){ f.y += f.s; f.w += .01; f.x += Math.sin(f.w) * .3; if (f.y > H + 4){ f.y = -4; f.x = Math.random() * W; } x.beginPath(); x.arc(f.x, f.y, f.r, 0, 6.283); x.fill(); }
    requestAnimationFrame(tick); })();
})();


/* ---------- shared question player: used by the sender first, then by everyone they challenge ---------- */
let round = null, at = 0, score = 0, marks = [], afterRound = null;
const shuffle = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
function deal(pool, l){ return shuffle(pool[l] || pool[1]).slice(0, ROUND); }
function playRound(questions, done){
  round = questions.map(q => ({ q: q.q, right: q.a[0], f: q.f, opts: shuffle(q.a) }));
  at = 0; score = 0; marks = []; afterRound = done;
  show('playView'); ['envView', 'introView', 'endView'].forEach(id => { $(id).hidden = true; }); $('qView').hidden = false; drawQ(); scrollTo(0, 0);
}
function drawQ(){
  const item = round[at];
  $('progress').innerHTML = round.map((_, i) => `<i class="${i < at ? (marks[i] ? 'good' : 'on') : i === at ? 'on' : ''}"></i>`).join('');
  $('qNum').textContent = 'Question ' + (at + 1) + ' of ' + round.length; $('qText').textContent = item.q;
  const box = $('opts'); box.textContent = ''; $('reveal').textContent = ''; $('nextBtn').hidden = true;
  item.opts.forEach(o => { const b = document.createElement('button'); b.type = 'button'; b.className = 'opt'; b.textContent = o; b.addEventListener('click', () => answer(b, o)); box.appendChild(b); });
}
const YES = ['Spot on!', 'Correct!', 'You know your stuff!', 'Yes! Well done.'], NO = ['Not quite!', 'Oh dear!', 'Close, but no.', 'Wrong! Shocking.'];
function answer(btn, picked){
  const item = round[at], ok = picked === item.right; marks[at] = ok; if (ok) score++;
  [...$('opts').children].forEach(b => { b.disabled = true; if (b.textContent === item.right) b.classList.add('right'); else if (b === btn) b.classList.add('wrong'); else b.classList.add('dim'); });
  const r = $('reveal'); r.textContent = '';
  const v = document.createElement('p'); v.className = 'verdict ' + (ok ? 'yes' : 'no'); v.textContent = (ok ? YES : NO)[Math.floor(Math.random() * 4)] + (ok ? '' : ' It was ' + item.right + (/[.!?]$/.test(item.right) ? '' : '.')); r.appendChild(v);
  if (item.f){ const s = document.createElement('p'); s.className = 'story'; s.textContent = item.f; r.appendChild(s); }
  const nb = $('nextBtn'); nb.textContent = at === round.length - 1 ? 'See my score' : 'Next question'; nb.hidden = false; nb.focus();
}
function nextQ(){ at++; if (at < round.length) drawQ(); else afterRound(score); }

/* ---------- making a challenge ---------- */
let front = null, mine = null, chosen = { d: null, l: 2 };
function frontsFor(d){ const all = FRONTS.map((f, i) => i), suits = all.filter(i => !FRONTS[i].sets || FRONTS[i].sets.includes(d)), now = suits.filter(i => !FRONTS[i].season || inSeason(FRONTS[i].season));
  now.sort((x, y) => (FRONTS[y].season === 'ny') - (FRONTS[x].season === 'ny'));   /* the New Year card leads in its week */
  return now.length ? now : suits.length ? suits : all; }
function drawFronts(){
  const box = $('fronts'); box.textContent = ''; const list = frontsFor(chosen.d); if (!list.includes(front)) front = list[0];
  list.forEach(i => { const f = FRONTS[i], b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-pressed', String(i === front)); b.setAttribute('aria-label', f.name);
    b.innerHTML = art(i); b.addEventListener('click', () => { front = i; drawFronts(); }); box.appendChild(b); });
}
function drawSets(){
  const sets = PAGE_SETS.filter(id => inSeason(SETS[id].season)), box = $('setBtns'); box.textContent = '';
  if (!sets.includes(chosen.d)) chosen.d = sets[0];
  $('setRow').hidden = sets.length < 2;
  sets.forEach(id => { const b = document.createElement('button'); b.type = 'button'; b.className = 'pick'; b.textContent = SETS[id].name; b.setAttribute('aria-pressed', String(id === chosen.d));
    b.addEventListener('click', () => { chosen.d = id; drawSets(); drawFronts(); }); box.appendChild(b); });
  const lv = SETS[chosen.d].levels, lb = $('levelBtns'); lb.textContent = ''; $('levelRow').hidden = !lv;
  if (lv){ if (chosen.l > lv.length) chosen.l = 2;
    lv.forEach((name, k) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'pick'; b.textContent = name; b.setAttribute('aria-pressed', String(k + 1 === chosen.l));
      b.addEventListener('click', () => { chosen.l = k + 1; drawSets(); }); lb.appendChild(b); }); }
}
async function startMaking(){
  const err = $('makeErr'); err.hidden = true;
  const m = clip($('fromName').value, LIMITS.name);
  if (!m){ err.textContent = 'Add your name so they know who to beat.'; err.hidden = false; $('fromName').focus(); return; }
  const btn = $('playMineBtn'), d = chosen.d, l = SETS[d].levels ? chosen.l : 1; document.body.dataset.deck = d; btn.disabled = true; btn.textContent = 'Getting your questions…';
  let pool;
  try { pool = await loadSet(d); } catch (e) { err.textContent = 'The questions didn\'t load. Check your connection and try again.'; err.hidden = false; return; }
  finally { btn.disabled = false; btn.textContent = 'Play my five questions'; }
  const qs = deal(pool, l);
  playRound(qs, s => { mine = { v: 2, d, l, f: front, m, t: clip($('toName').value, LIMITS.name), s, h: qs.map(q => fp(q.q)), x: '' }; showReady(); });
}
function showReady(){
  show('readyView'); $('readyFront').innerHTML = art(mine.f);
  $('readyTitle').innerHTML = ''; $('readyTitle').append('You scored ' + mine.s + ' out of ' + ROUND + '. '); const em = document.createElement('em'); em.textContent = 'Can they beat you?'; $('readyTitle').appendChild(em);
  $('copyMsg').hidden = true; scrollTo(0, 0);
}
function readyCard(){ return Object.assign({}, mine, { x: clipMsg($('closing').value, LIMITS.msg) }); }
function challengeText(card){ return (card.t ? card.t + ', I' : 'I') + ' scored ' + card.s + ' out of ' + ROUND + ' on this ' + SETS[card.d].card + '. Can you beat me? ' + (card.d === 'xmas' ? '🎄' : '🧠'); }
async function shareCard(card, msgEl){
  const url = cardLink(card), text = challengeText(card);
  if (navigator.share){ try { await navigator.share({ title: 'A ' + SETS[card.d].card, text, url }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
  copyText(url, msgEl, 'Link copied. Paste it into WhatsApp, a text or an email.');
}
async function copyText(text, msgEl, note){
  try { await navigator.clipboard.writeText(text); msgEl.textContent = note; }
  catch (e) { window.prompt('Copy this link:', text); msgEl.textContent = 'Paste the link into a message.'; }
  msgEl.hidden = false;
}

/* ---------- taking a challenge ---------- */
let card = null, cardQs = null;
function openCard(c){
  card = c; cardQs = null; document.body.dataset.deck = c.d; show('playView'); ['introView', 'qView', 'endView'].forEach(id => { $(id).hidden = true; }); $('envView').hidden = false;
  $('envCard').innerHTML = art(c.f); $('envName').textContent = c.t ? 'For ' + c.t : 'For you';
  $('envelope').classList.remove('open', 'out'); $('openBtn').hidden = false; $('openBtn').focus();
  document.title = 'A challenge from ' + c.m + ' | TierBrain';
  loadSet(c.d).then(pool => { cardQs = resolveQuestions(c, pool); readyToStart(); }, () => { $('loadErr').hidden = false; });
}
const reducedNow = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
function openEnvelope(){
  $('openBtn').hidden = true; const env = $('envelope'), quick = reducedNow();
  env.classList.add('open');
  setTimeout(() => env.classList.add('out'), quick ? 0 : 650);
  setTimeout(showIntro, quick ? 0 : 1900);
}
function showIntro(){
  $('envView').hidden = true; $('introView').hidden = false;
  $('introTitle').textContent = card.m + ' scored ' + card.s + ' out of ' + ROUND + '. Can you beat ' + card.m + '?';
  $('introSub').textContent = 'Five ' + setLabel(card) + '. The same five ' + card.m + ' answered.';
  readyToStart(); $('startBtn').focus();
}
function readyToStart(){ const b = $('startBtn'); b.disabled = !cardQs; b.textContent = cardQs ? 'Take the challenge' : 'Getting the questions…'; }
let myScore = 0;
function finishChallenge(s){
  myScore = s; show('playView'); $('qView').hidden = true; $('endView').hidden = false;
  $('score').textContent = ''; $('score').append(String(s)); const sm = document.createElement('small'); sm.textContent = ' out of ' + ROUND; $('score').appendChild(sm);
  $('endVerdict').textContent = s > card.s ? 'You beat ' + card.m + '! ' + card.m + ' scored ' + card.s + '.' : s === card.s ? 'A draw! You both scored ' + s + '.' : card.m + ' wins this time, with ' + card.s + '.';
  $('endMessage').textContent = card.x || ''; $('endMessage').hidden = !card.x;
  $('endSign').textContent = 'From ' + card.m;
  $('tellBtn').textContent = 'Tell ' + card.m + ' your score';
  ['passErr', 'passMsg'].forEach(id => { $(id).hidden = true; });
  scrollTo(0, 0);
  /* Once played, take the card out of the address bar so a refresh or the back button won't reopen it here. */
  try { history.replaceState(null, '', location.pathname); } catch (e) {}
}
async function tellScore(){
  const how = myScore > card.s ? 'Beat you! ' : myScore === card.s ? 'Same as you! ' : 'You win this time. ';
  const text = 'I got ' + myScore + ' out of ' + ROUND + ' on your ' + SETS[card.d].card + ', ' + card.m + '. ' + how + (card.d === 'xmas' ? '🎄' : '🧠');
  if (navigator.share){ try { await navigator.share({ text }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
  location.href = 'https://wa.me/?text=' + encodeURIComponent(text);
}
function passItOn(){
  const name = clip($('passName').value, LIMITS.name), err = $('passErr'); err.hidden = true;
  if (!name){ err.textContent = 'Add your name so they know who to beat.'; err.hidden = false; $('passName').focus(); return; }
  shareCard({ v: 2, d: card.d, l: card.l, f: card.f, m: name, t: '', s: myScore, h: card.h.slice(), x: '' }, $('passMsg'));
}

/* ---------- routing ---------- */
function show(id){ ['makeView', 'readyView', 'playView', 'badView'].forEach(v => { $(v).hidden = v !== id; }); }
function route(){
  const h = location.hash.slice(1);
  if (h.startsWith('c=')){ const c = decodeCard(h.slice(2)); if (c) openCard(c); else show('badView'); return; }
  drawSets(); drawFronts(); show('makeView'); scrollTo(0, 0);
}
$('playMineBtn').addEventListener('click', startMaking);
$('sendBtn').addEventListener('click', () => shareCard(readyCard(), $('copyMsg')));
$('waBtn').addEventListener('click', () => { const c = readyCard(); location.href = 'https://wa.me/?text=' + encodeURIComponent(challengeText(c) + ' ' + cardLink(c)); });
$('mailBtn').addEventListener('click', () => { const c = readyCard(); location.href = 'mailto:?subject=' + encodeURIComponent('A challenge for you') + '&body=' + encodeURIComponent(challengeText(c) + '\n\n' + cardLink(c)); });
$('copyBtn').addEventListener('click', () => copyText(cardLink(readyCard()), $('copyMsg'), 'Link copied. Paste it into a message.'));
$('againBtn').addEventListener('click', () => { mine = null; $('closing').value = ''; drawSets(); drawFronts(); show('makeView'); scrollTo(0, 0); });
$('openBtn').addEventListener('click', openEnvelope);
$('startBtn').addEventListener('click', () => { if (cardQs) playRound(cardQs, finishChallenge); });
$('nextBtn').addEventListener('click', nextQ);
$('tellBtn').addEventListener('click', tellScore);
$('passBtn').addEventListener('click', passItOn);
addEventListener('hashchange', route);
route();
