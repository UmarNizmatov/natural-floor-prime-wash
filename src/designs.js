// 45 epoxy designs for the Prime Service wash (red with a little white).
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
  { name: 'Пит-лейн: боксы с номерами', base: RED, draw: (p, L) => { bayFrame(p, L, 0.12); L.bays.forEach((b, i) => { p.text(`P${i + 1}`, b.cx, 0.95, 0.55, 'white', Math.PI); p.line([[b.x0, 1.5], [b.x1, 1.5]], 0.06, 'white', [0.3, 0.2]); }); }, emblemShift: 0.4 },
  { name: 'Белый точечный узор', base: RED, draw: (p, L) => { for (let x = 0.5; x < L.W; x += 0.5) for (let z = 0.5; z < L.D; z += 0.5) p.circle(x, z, 0.025, 'white'); } },
  { name: 'Бордо, белые гоночные полосы', base: WINE, draw: (p, L) => { racing(p, L, ['white', 'white'], 0.3, 0.14); } },
  { name: 'Контур машины, как рисунки Prime', base: CHERRY, draw: (p, L) => { L.bays.forEach((b) => carOutline(p, b)); bayFrame(p, L, 0.05); }, emblem: false },
  // ---------- second set: 20 more ----------
  { name: 'Клетчатая кромка боксов', base: RED, draw: (p, L) => { L.bays.forEach((b) => { for (const x of [b.x0, b.x1 - 0.3]) checker(p, x, b.z0, x + 0.3, b.z1, 0.15, 'white'); }); } },
  { name: 'Синий круг под эмблему', base: RED, draw: (p, L) => { L.emblemSpots.forEach((s) => { p.circle(s.x, s.z, 1.62, 'navy'); p.circle(s.x, s.z, 1.62, 'white', 0.08); }); bayFrame(p, L, 0.05); } },
  { name: 'Номера боксов у въезда', base: SIG, draw: (p, L) => { L.bays.forEach((b, i) => p.text(`0${i + 1}`, b.cx, 1.25, 1.1, 'white', Math.PI)); bayFrame(p, L, 0.08); }, emblemShift: 0.5 },
  { name: 'Белая штриховка у стен', base: RED, draw: (p, L) => { const band = 0.45; for (const [x0, z0, x1, z1] of [[0, 0, L.W, band], [0, L.D - band, L.W, L.D], [0, 0, band, L.D], [L.W - band, 0, L.W, L.D]]) p.clip((c) => c.rect(x0, z0, x1 - x0, z1 - z0), () => { for (let t = -L.D; t < L.W + L.D; t += 0.3) p.line([[t, 0], [t + L.D, L.D]], 0.08, 'white'); }); } },
  { name: 'Гоночная траектория', base: RED, draw: (p, L) => { L.bays.forEach((b) => { const pts = []; for (let z = b.z0 + 0.2; z <= b.z1 - 0.2; z += 0.1) pts.push([b.cx + Math.sin((z - b.z0) / (b.z1 - b.z0) * Math.PI * 1.5) * 1.3, z]); p.line(pts, 0.12, 'white', null, 'round'); }); bayFrame(p, L, 0.05); } },
  { name: 'Поребрик F1 по краям', base: RED, draw: (p, L) => { L.bays.forEach((b) => { for (const x of [b.x0, b.x1 - 0.22]) for (let z = b.z0, i = 0; z < b.z1 - 0.01; z += 0.35, i++) p.rectF(x, z, x + 0.22, Math.min(z + 0.35, b.z1), i % 2 ? WINE : 'white'); }); } },
  { name: 'Рамка белый, синий, белый', base: RED, draw: (p, L) => { bayFrame(p, L, 0.05); bayFrame(p, L, 0.07, 'navy', 0.05); bayFrame(p, L, 0.05, 'white', 0.12); } },
  { name: 'Пузыри пены', base: RED, draw: (p, L) => { L.bays.forEach((b) => { for (let i = 0; i < 22; i++) { const a = i * 2.399, r = 0.15 + Math.sqrt(i) * 0.22; p.circle(b.x0 + 0.9 + Math.cos(a) * r * 1.4, b.z1 - 0.9 + Math.sin(a) * r, 0.05 + (i % 4) * 0.04, 'white', 0.035); } }); bayFrame(p, L, 0.05); } },
  { name: 'Веер струи воды', base: RED, draw: (p, L) => { L.bays.forEach((b) => { for (let i = -5; i <= 5; i++) { const a = i * 0.11; p.line([[b.cx, b.z1 - 0.3], [b.cx + Math.sin(a) * 2.4, b.z1 - 0.3 - Math.cos(a) * 2.4]], 0.04, 'white', [0.25, 0.12]); } }); bayFrame(p, L, 0.05); } },
  { name: 'Следы шин', base: RED, draw: (p, L) => { L.bays.forEach((b) => { for (const sx of [-0.78, 0.78]) for (let z = b.z0 + 0.2; z < b.z1 - 0.3; z += 0.22) { p.poly([[b.cx + sx - 0.11, z], [b.cx + sx + 0.11, z], [b.cx + sx + 0.06, z + 0.12], [b.cx + sx - 0.06, z + 0.12]], 'white'); } }); }, emblem: false },
  { name: 'Белая крошка по красному', base: RED, flake: { colors: ['#f2f1ec', '#f2f1ec', '#d9dcdf', '#8f1d24'], size: 0.006, density: 0.28 }, gloss: 0.88, draw: (p, L) => { perimeter(p, L, 0.3, 0.06); } },
  { name: 'Два оттенка красного', base: RED, base2: WINE, draw: (p, L) => { p.rectF(L.W / 2 + 0.36, 0, L.W, L.D, 'base2'); p.line([[L.W / 2 + 0.36, 0], [L.W / 2 + 0.36, L.D]], 0.08, 'white'); bayFrame(p, L, 0.05); } },
  { name: 'Белый пит-лейн между боксами', base: RED, draw: (p, L) => { const x0 = L.bays[0].x1 + 0.15, x1 = L.bays[1].x0 - 0.15; p.rectF(x0, 0.4, x1, L.D - 0.4, 'white'); p.rectF(x0 + 0.12, 0.4, x0 + 0.2, L.D - 0.4, 'navy'); p.rectF(x1 - 0.2, 0.4, x1 - 0.12, L.D - 0.4, 'navy'); } },
  { name: 'Белый ромб тонкой линией', base: RED, draw: (p, L) => { for (let t = -L.D; t < L.W + L.D; t += 0.9) { p.line([[t, 0], [t + L.D, L.D]], 0.015, 'white'); p.line([[t, L.D], [t + L.D, 0]], 0.015, 'white'); } } },
  { name: 'Соты в центре боксов', base: RED, draw: (p, L) => { const r = 0.32; L.bays.forEach((b) => p.clip((c) => { c.arc(b.cx, 3.5, 2.2, 0, Math.PI * 2); }, () => { for (let q = -8; q < 9; q++) for (let k = -8; k < 9; k++) { const x = b.cx + q * r * 1.5, z = 3.5 + (k + (q % 2 ? 0.5 : 0)) * r * Math.sqrt(3); const pts = []; for (let i = 0; i <= 6; i++) pts.push([x + Math.cos(i * Math.PI / 3) * r * 0.95, z + Math.sin(i * Math.PI / 3) * r * 0.95]); p.line(pts, 0.025, 'white'); } })); bayFrame(p, L, 0.05); }, emblem: false },
  { name: 'Стартовая решётка F1', base: RED, draw: (p, L) => { L.bays.forEach((b) => { for (const [dx, z] of [[-0.9, 1.4], [0.9, 2.6], [-0.9, 3.8], [0.9, 5.0]]) p.line([[b.cx + dx - 0.6, z + 0.25], [b.cx + dx - 0.6, z], [b.cx + dx + 0.6, z], [b.cx + dx + 0.6, z + 0.25]], 0.09, 'white'); checker(p, b.x0 + 0.2, 0.55, b.x1 - 0.2, 0.85, 0.15, 'white'); }); }, emblem: false },
  { name: 'Вишнёвый металлик, белые уголки', base: '#7f141b', metal: { c: '#c8323a', scale: 0.8 }, draw: (p, L) => { L.bays.forEach((b) => cornerMarks(p, b, 0.8, 0.12)); } },
  { name: 'Тройная тонкая рамка', base: RED, draw: (p, L) => { for (const i of [0, 0.14, 0.28]) bayFrame(p, L, 0.03, 'white', i); } },
  { name: 'Точки остановки колёс', base: SIG, draw: (p, L) => { L.bays.forEach((b) => { for (const sx of [-0.8, 0.8]) for (const z of [2.0, 4.75]) p.circle(b.cx + sx, z, 0.2, 'white', 0.06); p.rectF(b.cx - 1.1, 5.4, b.cx + 1.1, 5.52, 'white'); }); bayFrame(p, L, 0.05); }, emblem: false },
  { name: 'Красный мрамор, тонкий кант', base: '#a3222a', metal: { c: '#d65a5f', scale: 1.6, amount: 0.8 }, gloss: 0.92, draw: (p, L) => { perimeter(p, L, 0.3, 0.04); } },
];
