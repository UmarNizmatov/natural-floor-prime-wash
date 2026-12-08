// 25 epoxy designs for the wash (red with a little white) and 25 for the parking (grey with white).
// All drawing is in metres on the room's floor plan.
const G = '#c9ccd0';
const RED = '#b3262f', SIG = '#c3161f', RUBY = '#9a1a22', WINE = '#6c1218', CHERRY = '#a8121c';

// ---------- wash helpers ----------
const bayFrame = (p, L, w = 0.1, kind = 'white', inset = 0) => L.bays.forEach((b) => p.frame(b.x0 + inset, b.z0 + inset, b.x1 - inset, b.z1 - inset, w, kind));
const perimeter = (p, L, off = 0.35, w = 0.07, kind = 'white') => p.frame(off, off, L.W - off, L.D - off, w, kind);
const racing = (p, L, kinds = ['white', 'white'], w = 0.28, gap = 0.12) => L.bays.forEach((b) => {
  kinds.forEach((k, i) => { const x = b.cx + (i - (kinds.length - 1) / 2) * (w + gap); p.rectF(x - w / 2, b.z0, x + w / 2, b.z1, k); });
});
const chevrons = (p, L, n = 3, kind = 'white') => L.bays.forEach((b) => {
  const w = (b.x1 - b.x0) * 0.55;
  for (let i = 0; i < n; i++) { const z = b.z0 + 0.5 + i * 0.55; p.line([[b.cx - w / 2, z + 0.45], [b.cx, z], [b.cx + w / 2, z + 0.45]], 0.16, kind); }
});
const cornerMarks = (p, b, len = 0.6, w = 0.1, kind = 'white', inset = 0.35) => {
  const x0 = b.x0 + inset, x1 = b.x1 - inset, z0 = b.z0 + inset, z1 = b.z1 - inset;
  for (const [x, z, sx, sz] of [[x0, z0, 1, 1], [x1, z0, -1, 1], [x0, z1, 1, -1], [x1, z1, -1, -1]]) p.line([[x + sx * len, z], [x, z], [x, z + sz * len]], w, kind);
};
const checker = (p, x0, z0, x1, z1, s, k1 = 'white', k2 = null) => { for (let x = x0, i = 0; x < x1 - 1e-6; x += s, i++) for (let z = z0, j = 0; z < z1 - 1e-6; z += s, j++) if ((i + j) % 2 === 0) p.rectF(x, z, Math.min(x + s, x1), Math.min(z + s, z1), k1); else if (k2) p.rectF(x, z, Math.min(x + s, x1), Math.min(z + s, z1), k2); };
const ring = (p, L, r = 1.45, w = 0.08, kind = 'white') => L.emblemSpots.forEach((s) => p.circle(s.x, s.z, r, kind, w));
const carOutline = (p, b, kind = 'white', w = 0.06) => { // top view car silhouette, line art like the Prime walls
  const cx = b.cx, z0 = b.z0 + 1.0, len = 4.6, hw = 0.92;
  const pts = []; const k = (t) => [cx, z0 + t * len];
  for (let i = 0; i <= 24; i++) { const t = i / 24; const s = Math.sin(Math.PI * Math.min(1, t * 1.15 + 0.05)); pts.push([cx - hw * (0.78 + 0.22 * s), z0 + t * len]); }
  for (let i = 24; i >= 0; i--) { const t = i / 24; const s = Math.sin(Math.PI * Math.min(1, t * 1.15 + 0.05)); pts.push([cx + hw * (0.78 + 0.22 * s), z0 + t * len]); }
  pts.push(pts[0]); p.line(pts, w, kind);
  p.line([[cx - hw * 0.7, z0 + len * 0.3], [cx + hw * 0.7, z0 + len * 0.3]], w, kind); p.line([[cx - hw * 0.66, z0 + len * 0.72], [cx + hw * 0.66, z0 + len * 0.72]], w, kind);
  for (const [sx, t] of [[-1, 0.18], [1, 0.18], [-1, 0.8], [1, 0.8]]) p.rectF(cx + sx * hw * 1.02 - 0.1, z0 + len * t - 0.33, cx + sx * hw * 1.02 + 0.1, z0 + len * t + 0.33, kind);
  void k;
};
const waves = (p, x0, x1, z, amp, n, w, kind) => { for (let r = 0; r < n; r++) { const pts = []; for (let x = x0; x <= x1 + 1e-6; x += 0.1) pts.push([x, z + r * 0.28 + Math.sin(x * 2.2 + r) * amp]); p.line(pts, w, kind, null, 'round'); } };
const drops = (p, cx, cz, n, kind) => { for (let i = 0; i < n; i++) { const a = i * 2.399, r = 0.25 + Math.sqrt(i) * 0.33; const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r, s = 0.07 + (i % 3) * 0.03; p.circle(x, z, s, kind); p.poly([[x - s * 0.9, z - s * 0.3], [x, z - s * 2.4], [x + s * 0.9, z - s * 0.3]], kind); } };
const stripeDiag = (p, L, kinds, w = 0.35) => { // angled racing stripe across the room, as on the Prime walls
  kinds.forEach((k, i) => { const o = i * (w + 0.1); p.poly([[0, 7.4 - o], [0, 7.4 - o - w], [L.W, 1.6 - o - w], [L.W, 1.6 - o]], k); });
};

const flakesRW = { colors: ['#f2f1ec', '#d9dcdf', '#1d1e20', '#7d1a20'], size: 0.0075, density: 0.42 };

export const WASH = [
  { name: 'Красный глянец, белая рамка боксов', base: RED, draw: (p, L) => { bayFrame(p, L, 0.1); } },
  { name: 'Красный, белый кант вдоль стен', base: RED, draw: (p, L) => { perimeter(p, L, 0.35, 0.08); bayFrame(p, L, 0.05); } },
  { name: 'Гоночные полосы Prime', base: RED, draw: (p, L) => { racing(p, L, ['white', 'navy', 'white'], 0.22, 0.07); } },
  { name: 'Белые шевроны на въезде', base: SIG, draw: (p, L) => { chevrons(p, L, 3); bayFrame(p, L, 0.06); } },
  { name: 'Красная крошка, белые линии', base: RED, flake: flakesRW, gloss: 0.85, draw: (p, L) => { bayFrame(p, L, 0.08); } },
  { name: 'Красный металлик', base: RUBY, metal: { c: '#e04a4f', scale: 0.9 }, draw: (p, L) => { perimeter(p, L, 0.3, 0.05); } },
  { name: 'Бордо, двойная белая линия', base: WINE, draw: (p, L) => { bayFrame(p, L, 0.05); bayFrame(p, L, 0.05, 'white', 0.18); } },
  { name: 'Клетчатый финиш у въезда', base: RED, draw: (p, L) => { L.bays.forEach((b) => checker(p, b.x0 + 0.4, 0.45, b.x1 - 0.4, 0.95, 0.25, 'white')); bayFrame(p, L, 0.06); } },
  { name: 'Красные боксы, серые проходы', base: G, base2: RED, draw: (p, L) => { L.bays.forEach((b) => p.rectF(b.x0, b.z0, b.x1, b.z1, 'base2')); bayFrame(p, L, 0.07); } },
  { name: 'Диагональ как на стенах Prime', base: RED, draw: (p, L) => { p.clip((c) => c.rect(0.3, 0.3, L.W - 0.6, L.D - 0.6), () => stripeDiag(p, L, ['white', 'navy'], 0.32)); } },
  { name: 'Красный, белая сетка 1 м', base: RED, draw: (p, L) => { for (let x = 1; x < L.W; x += 1) p.line([[x, 0], [x, L.D]], 0.02, 'white'); for (let z = 1; z < L.D; z += 1) p.line([[0, z], [L.W, z]], 0.02, 'white'); } },
  { name: 'Белые уголки места машины', base: RED, draw: (p, L) => { L.bays.forEach((b) => cornerMarks(p, b, 0.7, 0.1)); } },
  { name: 'Круг под эмблему', base: RED, draw: (p, L) => { ring(p, L, 1.5, 0.09); ring(p, L, 1.68, 0.03); bayFrame(p, L, 0.05); } },
  { name: 'Рубин, белая и синяя окантовка', base: RUBY, draw: (p, L) => { perimeter(p, L, 0.28, 0.12); perimeter(p, L, 0.46, 0.05, 'navy'); } },
  { name: 'Красный, серая крошка по краю', base: RED, base2: '#8f9397', flake: { colors: ['#f2f1ec', '#c9ccd0', '#2a2c2f', '#6d7176'], size: 0.007, density: 0.5 }, flakeOn: 'base2', draw: (p, L) => {
    p.rectF(0, 0, L.W, L.D, 'base2'); p.rectF(0.6, 0.6, L.W - 0.6, L.D - 0.6, 'white'); p.rectF(0.68, 0.68, L.W - 0.68, L.D - 0.68, 'base');
  } },
  { name: 'Красный кварц, сатин', base: '#ad2a31', flake: { colors: ['#d23b42', '#7d1a20', '#e8e0dc', '#4a0d12'], size: 0.0022, density: 0.9, mix: 0.55 }, gloss: 0.62, draw: (p, L) => { bayFrame(p, L, 0.05); } },
  { name: 'Сигнальный красный, стрелки въезда', base: SIG, draw: (p, L) => { L.bays.forEach((b) => { for (const z of [1.2, 3.0]) { p.rectF(b.cx - 0.12, z, b.cx + 0.12, z + 0.9, 'white'); p.poly([[b.cx - 0.38, z + 0.9], [b.cx + 0.38, z + 0.9], [b.cx, z + 1.45]], 'white'); } }); } },
  { name: 'Белая волна воды у стены', base: RED, draw: (p, L) => { waves(p, 0.4, L.W - 0.4, 7.5, 0.08, 3, 0.05, 'white'); bayFrame(p, L, 0.05); } },
  { name: 'Капли воды', base: RED, draw: (p, L) => { L.bays.forEach((b) => drops(p, b.cx, 5.3, 9, 'white')); bayFrame(p, L, 0.05); } },
  { name: 'Металлик и белая рамка', base: '#8e1820', metal: { c: '#d3383f', scale: 0.55 }, draw: (p, L) => { bayFrame(p, L, 0.1); } },
  { name: 'Ёлочка вдоль лотка', base: RED, draw: (p, L) => { const d = L.drains[1]; for (let z = d.z0; z < d.z1 - 0.2; z += 0.35) { p.line([[d.x0 - 0.5, z + 0.25], [d.x0 - 0.12, z]], 0.06, 'white'); p.line([[d.x1 + 0.5, z + 0.25], [d.x1 + 0.12, z]], 0.06, 'white'); } bayFrame(p, L, 0.05); } },
  { name: 'Пит-лейн: боксы с номерами', base: RED, draw: (p, L) => { bayFrame(p, L, 0.12); L.bays.forEach((b, i) => { p.text(`P${i + 1}`, b.cx, 0.95, 0.55, 'white'); p.line([[b.x0, 1.5], [b.x1, 1.5]], 0.06, 'white', [0.3, 0.2]); }); }, emblemShift: 0.4 },
  { name: 'Белый точечный узор', base: RED, draw: (p, L) => { for (let x = 0.5; x < L.W; x += 0.5) for (let z = 0.5; z < L.D; z += 0.5) p.circle(x, z, 0.025, 'white'); } },
  { name: 'Бордо, белые гоночные полосы', base: WINE, draw: (p, L) => { racing(p, L, ['white', 'white'], 0.3, 0.14); } },
  { name: 'Контур машины, как рисунки Prime', base: CHERRY, draw: (p, L) => { L.bays.forEach((b) => carOutline(p, b)); bayFrame(p, L, 0.05); }, emblem: false },
];

// ---------- parking ----------
const P1 = '#c3c6c6', P2 = '#a3a8ab', P3 = '#868b8f', P4 = '#5e6368', P5 = '#43474c', SILVER = '#b2b6ba';
const stallLines = (p, L, w = 0.12, kind = 'white', opts = {}) => {
  for (const r of L.rows) {
    const zIn = r.dir > 0 ? r.z1 : r.z0, zOut = r.dir > 0 ? r.z0 + 0.3 : r.z1 - 0.3;
    const xs = new Set(); L.stalls.filter((s) => s.dir === r.dir).forEach((s) => { xs.add(+s.x0.toFixed(2)); xs.add(+s.x1.toFixed(2)); });
    for (const x of xs) p.line([[x, zOut], [x, zIn]], w, kind, opts.dash);
    if (opts.stop) p.line([[0.3, zOut + r.dir * 0.4], [L.W - 0.3, zOut + r.dir * 0.4]], w * 0.6, kind);
    if (opts.closed) p.line([[0.3, zIn], [L.W - 0.3, zIn]], w, kind);
  }
};
const doubleLines = (p, L, w = 0.08, gap = 0.12) => { for (const r of L.rows) { const zIn = r.dir > 0 ? r.z1 : r.z0, zOut = r.dir > 0 ? r.z0 + 0.3 : r.z1 - 0.3; const xs = new Set(); L.stalls.filter((s) => s.dir === r.dir).forEach((s) => { xs.add(s.x0); xs.add(s.x1); }); for (const x of xs) for (const o of [-gap / 2 - w / 2, gap / 2 + w / 2]) p.line([[x + o, zOut], [x + o, zIn]], w, 'white'); } };
const numbers = (p, L, size = 0.5, kind = 'white') => L.stalls.forEach((s, i) => p.text(String(i + 1), (s.x0 + s.x1) / 2, s.dir > 0 ? s.z0 + 1.0 : s.z1 - 1.0, size, kind, s.dir > 0 ? 0 : Math.PI));
const laneArrows = (p, L, kind = 'white') => { const zc = (L.lane.z0 + L.lane.z1) / 2; for (const x of [4.5, 13.5, 22.5]) for (const [z, d] of [[zc - 1.6, -1], [zc + 1.6, 1]]) { const dir = d; const x0 = x - dir * 0.9; p.rectF(Math.min(x0, x0 + dir * 1.2), z - 0.12, Math.max(x0, x0 + dir * 1.2), z + 0.12, kind); p.poly([[x0 + dir * 1.2, z - 0.4], [x0 + dir * 1.2, z + 0.4], [x0 + dir * 1.9, z]], kind); } };
const centerDash = (p, L, kind = 'white', w = 0.1) => { const zc = (L.lane.z0 + L.lane.z1) / 2; p.line([[0.8, zc], [L.W - 0.5, zc]], w, kind, [1.0, 0.8]); };
const colHatch = (p, L, kind = 'white') => L.cols.forEach(([x, z]) => { p.clip((c) => c.rect(x - 0.7, z - 0.7, 1.4, 1.4), () => { for (let t = -1.5; t < 1.5; t += 0.24) p.line([[x + t - 0.8, z + 0.8], [x + t + 0.8, z - 0.8]], 0.08, kind); }); p.frame(x - 0.72, z - 0.72, x + 0.72, z + 0.72, 0.06, kind); });
const zebra = (p, L, kind = 'white') => { const g = L.gate; for (let z = g.z0 - 1.5; z < g.z1 + 1.5; z += 0.6) p.rectF(L.W - 3.2, z, L.W - 1.4, z + 0.3, kind); };
const walkway = (p, L, kind = 'white', w = 0.08) => p.frame(0.25, 0.25, L.W - 0.25, L.D - 0.25, w, kind);
const lane2 = (p, L, kind = 'base2') => p.rectF(0, L.lane.z0, L.W, L.lane.z1, kind);
const herringLane = (p, L, kind = 'white') => { const zc = (L.lane.z0 + L.lane.z1) / 2; for (let x = 1; x < L.W - 1; x += 0.6) { p.line([[x, zc - 0.4], [x + 0.3, zc]], 0.06, kind); p.line([[x, zc + 0.4], [x + 0.3, zc]], 0.06, kind); } };
const flakesG = { colors: ['#f2f1ec', '#2b2d30', '#9ea3a8', '#d5d8da'], size: 0.0075, density: 0.4 };

export const PARK = [
  { name: 'Светло-серый, белая разметка мест', base: P1, draw: (p, L) => { stallLines(p, L, 0.12); } },
  { name: 'Серый, разметка и номера мест', base: P2, draw: (p, L) => { stallLines(p, L, 0.12); numbers(p, L); } },
  { name: 'Графит, белые линии', base: P5, draw: (p, L) => { stallLines(p, L, 0.12); centerDash(p, L); } },
  { name: 'Два тона: проезд темнее', base: P1, base2: P3, draw: (p, L) => { lane2(p, L); stallLines(p, L, 0.12); } },
  { name: 'Серый, белые стрелки движения', base: P2, draw: (p, L) => { stallLines(p, L, 0.12); laneArrows(p, L); } },
  { name: 'Серая крошка, белые линии', base: '#9a9fa3', flake: flakesG, gloss: 0.85, draw: (p, L) => { stallLines(p, L, 0.12); } },
  { name: 'Закрытые места П-образно', base: P2, draw: (p, L) => { stallLines(p, L, 0.12, 'white', { closed: true }); } },
  { name: 'Зебра у въезда', base: P3, draw: (p, L) => { stallLines(p, L, 0.12); zebra(p, L); } },
  { name: 'Штриховка вокруг колонн', base: P2, draw: (p, L) => { stallLines(p, L, 0.1); colHatch(p, L); } },
  { name: 'Серый с красной осевой', base: P2, draw: (p, L) => { stallLines(p, L, 0.12); centerDash(p, L, '#b3262f', 0.12); } },
  { name: 'Светлый кварц, сатин', base: '#b9bcbd', flake: { colors: ['#e9eaea', '#8f9497', '#5b5f63', '#cfd2d3'], size: 0.0022, density: 0.9, mix: 0.5 }, gloss: 0.62, draw: (p, L) => { stallLines(p, L, 0.12); } },
  { name: 'Серебристый металлик', base: '#8a8f94', metal: { c: '#d7dade', scale: 1.1 }, draw: (p, L) => { stallLines(p, L, 0.12); } },
  { name: 'Антрацит, широкие белые линии', base: '#383c41', draw: (p, L) => { stallLines(p, L, 0.18); walkway(p, L, 'white', 0.12); } },
  { name: 'Серый, белая рамка по периметру', base: P2, draw: (p, L) => { walkway(p, L, 'white', 0.1); stallLines(p, L, 0.12); } },
  { name: 'Крупные номера и стоп-линии', base: P3, draw: (p, L) => { stallLines(p, L, 0.12, 'white', { stop: true }); numbers(p, L, 0.85); } },
  { name: 'Ёлочка по проезду', base: P2, draw: (p, L) => { stallLines(p, L, 0.12); herringLane(p, L); } },
  { name: 'Светлый серый, плитка 1 м', base: P1, draw: (p, L) => { for (let x = 1; x < L.W; x += 1) p.line([[x, 0], [x, L.D]], 0.015, '#a9adb0'); for (let z = 1; z < L.D; z += 1) p.line([[0, z], [L.W, z]], 0.015, '#a9adb0'); stallLines(p, L, 0.12); } },
  { name: 'Белые уголки вместо линий', base: P3, draw: (p, L) => { L.stalls.forEach((s) => cornerMarks(p, s, 0.5, 0.1, 'white', 0.08)); } },
  { name: 'Шахматка у въезда', base: P2, draw: (p, L) => { stallLines(p, L, 0.12); checker(p, L.W - 3.0, L.lane.z0 + 0.4, L.W - 0.4, L.lane.z1 - 0.4, 0.5, 'white'); } },
  { name: 'Двойные линии между местами', base: P2, draw: (p, L) => { doubleLines(p, L); } },
  { name: 'Крошка, линии и номера', base: '#8d9296', flake: flakesG, draw: (p, L) => { stallLines(p, L, 0.12); numbers(p, L, 0.5); } },
  { name: 'Тёмные места, светлый проезд', base: P4, base2: P2, draw: (p, L) => { lane2(p, L); stallLines(p, L, 0.12); laneArrows(p, L); } },
  { name: 'Серебро, белые и красные стрелки', base: SILVER, draw: (p, L) => { stallLines(p, L, 0.12); laneArrows(p, L, '#b3262f'); centerDash(p, L, 'white', 0.08); } },
  { name: 'Серый, пунктир по осям', base: P3, draw: (p, L) => { stallLines(p, L, 0.1, 'white', { dash: [0.5, 0.3] }); centerDash(p, L); } },
  { name: 'Под шлифованный бетон', base: '#a7a39d', metal: { c: '#c2beb7', scale: 2.4, amount: 0.7 }, gloss: 0.7, micro: 0.09, draw: (p, L) => { stallLines(p, L, 0.12); } },
];
