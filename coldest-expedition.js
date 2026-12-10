/* Coldest Answer: Bram's Expedition.
   The regions, the Glacier Library's shelves, the map art and Cuthbert, the know-it-all walrus who lives in the Ice Palace.
   The game itself (coldest-answer.html) plays the stages; this file only describes them. No answers live here:
   the shelves list questions by a short hash of their wording. */
(function(){
'use strict';

/* x and y place each region on the 1280 x 820 map */
const REGIONS = [
  { id: 'frost', name: 'Frost Line', tier: 1, x: 130, y: 670, scene: 'easy', line: 'Easy · 4 answers', intro: 'Four answers each. Find your feet on the ice.' },
  { id: 'lake', name: 'Frozen Lake', tier: 2, x: 340, y: 610, scene: 'medium', line: 'Medium · 5 answers', intro: 'Five answers, and the ice starts to crack.' },
  { id: 'blizzard', name: 'Blizzard Pass', tier: 2, twist: 'snow', x: 540, y: 655, scene: 'blizzard', line: 'Snow drifts over the answers', intro: 'Tap an answer to brush the snow off, then tap it again to pick it. The snow keeps coming.' },
  { id: 'library', name: 'Glacier Library', tier: 0, twist: 'shelf', x: 740, y: 600, scene: 'library', line: 'A shelf of questions on one subject', intro: 'Four shelves, one subject each. Know the subject, then run from it.' },
  { id: 'aurora', name: 'Aurora Observatory', tier: 2, twist: 'swap', x: 520, y: 440, scene: 'observatory', line: 'Answers swap places', intro: 'Under the lights the answers keep changing places. Keep your eye on the cold one.' },
  { id: 'caves', name: 'Ice Caves', tier: 3, x: 800, y: 410, scene: 'hard', line: 'Hard · 6 answers', intro: 'Six answers. The strangest may be the right one.' },
  { id: 'melt', name: 'Meltdown', tier: 3, twist: 'melt', x: 1040, y: 540, scene: 'thaw', line: 'Answers melt away, coldest first', intro: 'Every few seconds the coldest answer left melts away. Pick before yours goes.' },
  { id: 'zero', name: 'Absolute Zero', tier: 4, x: 1130, y: 320, scene: 'legends', line: 'Legends · 8 answers', intro: 'Eight answers. Every one of them looks likely.' },
  { id: 'palace', name: 'Ice Palace', tier: 4, boss: true, x: 900, y: 190, scene: 'palace', line: 'Beat Cuthbert, the know-it-all', intro: 'Cuthbert loves a right answer. Out-chill him to win the palace.' }
];
const STAGES = 4, PER_STAGE = 3;

/* Glacier Library: one shelf per stage, Medium and Hard questions on one subject */
const SHELVES = [
    { name: "Living things", h: ["15uki2t", "1dj331k", "18lpdul", "o77tj6", "8n7tfr", "4j4lbp", "4avnnz", "7to1t4", "1cbx9hr", "ywt9ky", "1nmw1j1", "1hd0qkk", "1ly6wrf", "16rfblr", "1hye46c", "vtzj28", "17x9vi7", "yqwzgs", "v5y8x0", "ogpezs", "j7z57m", "b8me7m", "1h1vlh3", "r6eeuw", "1mjnlwr", "13rqxrx", "1024kg", "1ac5iag", "16f7iwn", "1gfklvh", "ctp6a4", "1tr5qsb", "1khsmjy", "l0kpq6", "9lp4m", "1yatg4e", "dk9x76", "cqnq3", "1mx0byq"] },
    { name: "Space and science", h: ["xi7b2s", "v0x9di", "1gcj1st", "3e8r0k", "xf2sdf", "1kcss6k", "6tthv1", "ne1tny", "8begfy", "sllwoz", "5gdl1x", "1t05igw", "18mwyfe", "fguslb", "193vv55", "1e4qly4", "13dr7fb", "1v98p0l", "1ehzjht", "57hvn9", "1una28f", "1obza4e", "1vk8c96", "1f7sgk0", "bs78q4", "1tbt0ip", "1amlwsb", "qb2v4n", "gutvmc", "1aayxq9", "1f74oi8", "cmbfzy", "8ouen9", "15i9qq7", "yk6fr8", "1hj0k2s", "kioilb", "ivhlso", "1ync475", "1pwe0pq"] },
    { name: "History", h: ["1799cko", "1sdq1jx", "36zvnl", "1gyf3ze", "1yer4er", "1op69e6", "3hetvw", "srwc3i", "hbphbn", "4l3jrc", "v08yk7", "ynqfox", "1e17c39", "16gopku", "tkkz6l", "1pgd2cu", "1m0i3jj", "zp075", "7hhi58", "2l04af", "ft9uw4", "1r2qefi", "1b3hj2x", "o9zx24", "1y65jmc", "sem7kb", "1nb9dux", "n8f4ju", "148e2sm", "tz6xwl", "ge2lto", "174quqx", "nx1fjf", "qrbisi", "194u9et", "ssteu3", "jw8376", "1sns5bp", "lasj0o", "2sz3j0", "ng9tc3"] },
    { name: "Around the world", h: ["11a60ax", "1wccsl8", "nnlizi", "19yrsb9", "186rnle", "f8n9gm", "109rv8u", "xny7bo", "1vs18ft", "16t6zw9", "1ncnqgq", "16q9us9", "c7qnmx", "bvrvtx", "1jknnk2", "yb5nql", "7um3ip", "dgadgm", "1yf6x6", "m21npr", "flm7ep", "egtkv2", "ohnwk0", "16fgtrk", "17cvxb5", "m4c96j", "5jgzza", "1amddpq", "w8wip2", "xbk7pv", "zpcttd", "1hqb4wo", "16g60t", "17fhorw", "1pj50w9", "1ijg72o", "tch1r1"] }
];

/* snowflakes for a stage, from how far you beat a blind guess (0 is a blind guess, 1 is every pick the coldest) */
const flakesFor = skill => skill >= .6 ? 3 : skill >= .35 ? 2 : skill >= .1 ? 1 : 0;

/* ---------- the map ---------- */
/* the trail: one curve from each region to the next */
const leg = (a, b) => 'M' + a.x + ' ' + a.y + ' Q' + Math.round((a.x + b.x) / 2) + ' ' + (Math.min(a.y, b.y) - 50) + ' ' + b.x + ' ' + b.y;
const PATH = REGIONS.slice(1).map((b, i) => leg(REGIONS[i], b)).join(' ');
/* walked: the legs Bram has travelled; fresh: the newest leg, drawn in as he walks it */
function trailSVG(walked, fresh){
  let s = '';
  for (let i = 0; i < walked; i++) s += '<path class="trail' + (i === fresh ? ' fresh' : '') + '" pathLength="1" d="' + leg(REGIONS[i], REGIONS[i + 1]) + '"/>';
  return s;
}
function mapSVG(walked, fresh){
  let stars = ''; for (let i = 0; i < 70; i++) stars += '<circle cx="' + (i * 151) % 1280 + '" cy="' + (i * 67) % 300 + '" r="' + (i % 5 ? .9 : 1.6) + '"/>';
  let drift = ''; for (let i = 0; i < 26; i++) drift += '<circle cx="' + (470 + (i * 37) % 160) + '" cy="' + (600 + (i * 23) % 110) + '" r="' + (2 + i % 3) + '"/>';
  return '<svg class="exart" viewBox="0 0 1280 820" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>' +
    '<linearGradient id="xmSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a1f3b"/><stop offset=".42" stop-color="#17456f"/><stop offset=".62" stop-color="#4f93c4"/></linearGradient>' +
    '<linearGradient id="xmAu" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5ff2b5" stop-opacity="0"/><stop offset=".35" stop-color="#5ff2b5" stop-opacity=".55"/><stop offset=".7" stop-color="#7ad7ff" stop-opacity=".45"/><stop offset="1" stop-color="#b38cff" stop-opacity="0"/></linearGradient>' +
    '<linearGradient id="xmMelt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd9a8"/><stop offset="1" stop-color="#f6a65a"/></linearGradient></defs>' +
    '<rect width="1280" height="820" fill="url(#xmSky)"/><g fill="#fff" opacity=".7">' + stars + '</g>' +
    '<path class="xau" d="M260 150 C420 90 560 190 760 120 S1060 90 1280 150 L1280 180 C1060 130 900 180 760 160 S420 130 260 190Z" fill="url(#xmAu)"/>' +
    '<path d="M0 400 L140 310 L230 350 L360 295 L470 330 L600 250 L700 300 L820 180 L940 270 L1060 200 L1180 280 L1280 230 L1280 820 L0 820Z" fill="#9fc7e6"/>' +
    '<path d="M360 295 L338 316 L372 322 L386 310Z M820 180 L790 215 L830 222 L850 205Z M1060 200 L1035 228 L1075 236 L1090 220Z" fill="#eef5fb"/>' +
    '<path d="M0 470 C200 400 380 450 560 400 S940 330 1280 380 L1280 820 L0 820Z" fill="#dceaf5"/>' +
    '<path d="M0 600 C260 560 520 620 780 560 S1120 520 1280 560 L1280 820 L0 820Z" fill="#eef5fb"/>' +
    '<ellipse cx="350" cy="640" rx="150" ry="44" fill="#bfe6fb" stroke="#7cc4ee" stroke-width="3"/><path d="M280 630 l40 10 M360 650 l50 -8 M330 618 l30 4" stroke="#fff" stroke-width="3" stroke-linecap="round"/>' +
    '<g fill="#fff" opacity=".9">' + drift + '</g>' +
    '<path d="M740 430 C740 380 860 380 860 430 L860 450 L740 450Z" fill="#5d8db5"/><path d="M762 450 C762 405 838 405 838 450Z" fill="#17375a"/>' +
    '<path d="M640 610 L690 560 L700 610Z M790 612 L810 572 L830 612Z" fill="#cfe4f3" stroke="#7cc4ee" stroke-width="2"/>' +
    '<circle cx="520" cy="400" r="20" fill="#dceaf5" stroke="#5d8db5" stroke-width="3"/><rect x="505" y="400" width="30" height="34" fill="#dceaf5" stroke="#5d8db5" stroke-width="3"/><path d="M520 392 l24 -18" stroke="#5d8db5" stroke-width="6" stroke-linecap="round"/>' +
    '<ellipse cx="1040" cy="580" rx="120" ry="34" fill="url(#xmMelt)" opacity=".9"/><path d="M990 560 q8 20 0 30 M1040 556 q8 24 0 36 M1090 562 q8 18 0 28" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".8"/>' +
    '<path d="M1100 300 L1130 250 L1160 300Z" fill="#fff" stroke="#9fdcff" stroke-width="3"/>' +
    '<g fill="#eef5fb" stroke="#7cc4ee" stroke-width="3" stroke-linejoin="round"><path d="M840 200 L840 120 L860 90 L880 120 L880 200Z"/><path d="M920 200 L920 100 L945 60 L970 100 L970 200Z"/><path d="M1000 200 L1000 120 L1020 90 L1040 120 L1040 200Z"/><path d="M860 200 L860 150 L1020 150 L1020 200Z"/><path d="M928 200 C928 170 962 170 962 200Z" fill="#17375a"/></g>' +
    '<path d="' + PATH + '" fill="none" stroke="#0f2a4a" stroke-width="5" stroke-dasharray="2 12" stroke-linecap="round" opacity=".55"/>' +
    '<g fill="none" stroke="#ffffff" stroke-width="7" stroke-linecap="round" opacity=".9">' + trailSVG(walked || 0, fresh) + '</g></svg>';
}

/* ---------- Cuthbert ---------- */
function cuthbertSVG(){
  return '<svg class="cuthbert" viewBox="0 0 160 150" aria-hidden="true">' +
    '<ellipse cx="80" cy="144" rx="52" ry="5" fill="rgba(10,30,50,.18)"/>' +
    '<g class="cb">' +
    '<path d="M28 144 C20 100 34 50 80 46 C126 50 140 100 132 144Z" fill="#8b5e3c"/>' +
    '<path d="M22 132 C10 128 8 140 20 144 L40 144Z M138 132 C150 128 152 140 140 144 L120 144Z" fill="#6e4528"/>' +
    '<circle cx="66" cy="62" r="4" fill="#11233a"/><circle cx="94" cy="62" r="4" fill="#11233a"/>' +
    '<path d="M56 66 h20 a6 6 0 0 1 -20 0Z M84 66 h20 a6 6 0 0 1 -20 0Z" fill="none" stroke="#c98a12" stroke-width="2.4"/><path d="M76 66 h8" stroke="#c98a12" stroke-width="2.4"/>' +
    '<path class="brow" d="M60 58 l12 2 M100 58 l-12 2" stroke="#3b2414" stroke-width="3" stroke-linecap="round"/>' +
    '<ellipse cx="70" cy="82" rx="14" ry="11" fill="#c79a74"/><ellipse cx="90" cy="82" rx="14" ry="11" fill="#c79a74"/><circle cx="80" cy="74" r="4" fill="#3b2414"/>' +
    '<path d="M70 90 C68 104 70 112 72 116 C76 110 76 100 76 92Z M90 90 C92 104 90 112 88 116 C84 110 84 100 84 92Z" fill="#fbfdff" stroke="#b9c6d2" stroke-width="1.2"/>' +
    '<path d="M66 124 L80 130 L94 124 L94 136 L80 130 L66 136Z" fill="#2a73b8"/><circle cx="80" cy="130" r="3" fill="#0f2a4a"/>' +
    '</g><g class="cfx" fill="#7cc4ee"><path d="M30 50 q3 5 0 8 q-3-3 0-8z"/><path d="M130 46 q3 5 0 8 q-3-3 0-8z"/></g></svg>';
}
/* what Cuthbert says: on the map (by regions cleared), after each Ice Palace answer, and at the end of a palace stage */
const SAY = {
  map: [
    'A penguin who wants to be wrong? Off you toddle, then. I shall be in my palace, being right.',
    'The Frost Line? Child’s play. I knew every answer there before breakfast.',
    'You crossed the Frozen Lake. I could have told you the answers, of course. The right ones.',
    'Blizzard Pass. Snow in your eyes, and still you missed the truth. Remarkable.',
    'I have read every book in that library. Twice. Correctly.',
    'The lights swap the answers about, you know. I never lose track. I am never wrong.',
    'The Ice Caves. Dark, damp and full of wrong answers. Very you.',
    'I hear you kept your cool in the Meltdown. Pity about your accuracy.',
    'Absolute Zero? Absolute nonsense. Come up to the palace and lose properly.',
    'Very well. You are the coldest mind on the ice. I shall be checking my notes.'
  ],
  right: ['Correct! Splendid. Finally, some sense.', 'Quite right. I’d have said the same.', 'Spot on! You’re learning.'],
  coldest: ['Preposterous! That’s not even close!', 'How can anyone be that wrong? Astonishing.', 'Outrageous. My moustache is quivering.'],
  cold: ['Hmm. Rather wrong. I disapprove.', 'Wrong, and not even nearly. Harrumph.'],
  warm: ['Warmer, warmer. Almost respectable.', 'Nearly right. Do keep trying.'],
  win: 'Out-chilled. By a penguin. Most irregular.',
  letter: 'No penguin has ever out-chilled me, and none ever will. Yours, correctly, Sir Cuthbert.',
  final: 'One last round. Lose this and I shall never mention it again. Win it and I shall mention it constantly.',
  lose: 'Ha! Too warm. Do try again, if you must.',
  slow: 'Too slow! Thinking is not your strong suit.',
  done: 'Very well. The palace is yours. I shall be in the library, being right.'
};
const pick = a => a[Math.floor(Math.random() * a.length)];
function line(c){ return c === 0 ? pick(SAY.right) : c === 10 ? pick(SAY.coldest) : c >= 7 ? pick(SAY.cold) : pick(SAY.warm); }

window.ColdExpedition = { REGIONS, SHELVES, STAGES, PER_STAGE, flakesFor, mapSVG, cuthbertSVG, SAY, line };
})();
