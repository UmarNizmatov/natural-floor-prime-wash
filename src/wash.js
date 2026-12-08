// Prime Service car wash bay, measured from video IMG_6414 (sizes approximate, metres).
// x: 0 (glass wall) .. 13 (right wall); z: 0 (open front to the yard) .. 9 (back wall); y up.
import * as T from 'three';
import { makeTubeLight, bakeAO, occ } from './light.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export const W = 13, D = 9, H = 3.5;
const COL = { x0: 6.2, x1: 7.5, z0: -0.35, z1: 0.35 }; // freestanding grey column between the two gates
const GLASS = { z0: 1.4, z1: 6.6, y0: 0.12, y1: 2.9 };
const DOOR = { z0: 7.4, z1: 8.35, h: 2.1 };
const PIL = { x0: 6.15, x1: 6.75, d: 0.14 }; // beige pilaster on the back wall
export const DRAINS = [
  { x0: 0.9, x1: 9.8, z0: 6.84, z1: 6.98 }, // along the back wall
  { x0: 6.79, x1: 6.93, z0: 1.3, z1: 6.84 }, // between the bays, towards the gate column
];

export const layout = {
  name: 'wash', rect: { x0: 0, x1: W, z0: 0, z1: D }, W, D,
  bays: [{ x0: 0.7, x1: 6.0, z0: 0.5, z1: 6.55, cx: 3.35 }, { x0: 7.6, x1: 12.4, z0: 0.5, z1: 6.55, cx: 10.0 }],
  drains: DRAINS,
  emblemSpots: [{ x: 3.35, z: 3.5, size: 2.3, rot: Math.PI }, { x: 10.0, z: 3.5, size: 2.3, rot: Math.PI }], // read from the gate
};

// ceiling LED tubes, traced from the video: straight runs plus "<" chevrons
function tubeLayout() {
  const L = 1.5, y = H - 0.04, out = [];
  const seg = (x, z, ang, len = L) => {
    const dx = Math.cos(ang) * len / 2, dz = Math.sin(ang) * len / 2;
    out.push({ a: [x - dx, y, z - dz], b: [x + dx, y, z + dz] });
  };
  const chev = (x, z, open = 0.62, flip = 1) => { // two tubes meeting at a point
    for (const s of [-1, 1]) { const a = s * open / 2; const dx = Math.cos(a) * L / 2 * flip, dz = Math.sin(a) * L / 2;
      out.push({ a: [x, y, z], b: [x + dx * 2, y, z + dz * 2] }); }
  };
  const rows = [1.4, 3.0, 4.6, 6.2, 7.8];
  rows.forEach((z, r) => {
    const off = r % 2 ? 0.9 : 0;
    for (let x = 1.4 + off, k = 0; x < W - 1; x += 3.1, k++) {
      const v = (k + r) % 3;
      if (v === 0) seg(x + 0.5, z, 0);
      else if (v === 1) chev(x - 0.2, z, 0.62, 1);
      else seg(x + 0.4, z, r % 2 ? 0.22 : -0.22);
    }
  });
  return out;
}

function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

// White composite panels: 1.1 m modules, base row, diagonal grooves in the upper band (as on the video)
function panelWall(len, h, opts = {}) {
  const ppm = opts.ppm || 128, c = canvas(Math.round(len * ppm), Math.round(h * ppm)), g = c.getContext('2d');
  g.setTransform(ppm, 0, 0, -ppm, 0, h * ppm); // metres, y up
  const grd = g.createLinearGradient(0, 0, 0, h);
  grd.addColorStop(0, '#e4e6e4'); grd.addColorStop(1, '#eceeec');
  g.fillStyle = grd; g.fillRect(0, 0, len, h);
  // gentle sheet-to-sheet tone change
  const mod = opts.mod || 1.1;
  for (let x = 0, i = 0; x < len; x += mod, i++) { g.fillStyle = `rgba(${i % 2 ? '255,255,255' : '190,195,198'},0.06)`; g.fillRect(x, 0, mod, h); }
  g.strokeStyle = 'rgba(120,126,132,0.75)'; g.lineWidth = 0.012;
  const y1 = 0.42, y2 = 1.62;
  g.beginPath();
  for (let x = 0; x <= len + 0.01; x += mod) { g.moveTo(x, 0); g.lineTo(x, h); }
  g.moveTo(0, y1); g.lineTo(len, y1); g.moveTo(0, y2); g.lineTo(len, y2);
  g.stroke();
  // diagonal grooves: big X across pairs of upper panels
  g.strokeStyle = 'rgba(140,146,152,0.38)'; g.lineWidth = 0.007; g.beginPath();
  for (let x = 0; x < len; x += mod * 2) {
    g.moveTo(x, y2); g.lineTo(x + mod * 2, h - 0.25); g.moveTo(x + mod * 2, y2); g.lineTo(x, h - 0.25);
    g.moveTo(x, y2 + 0.85); g.lineTo(x + mod, y2 + 0.2);
  }
  g.stroke();
  // fine speckle so the white does not look flat
  const n = Math.round(len * h * 900);
  for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '150,150,150'},${Math.random() * 0.05})`; g.fillRect(Math.random() * len, Math.random() * h, 0.01, 0.01); }
  if (opts.after) opts.after(g);
  return c;
}

function tex(c, aniso) { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = aniso; return t; }

function subPlane(w, h, step = 0.25) { return new T.PlaneGeometry(w, h, Math.max(1, Math.round(w / step)), Math.max(1, Math.round(h / step))); }

export function buildWash(ctx) {
  const { aniso } = ctx;
  const group = new T.Group();
  const tubes = tubeLayout();
  const tube = makeTubeLight(tubes, 0xf3f6ff, 4.6);

  const ao = (x, y, z, _nx, ny, nz) => {
    let a = 1;
    if (ny > 0.5) { // floor
      a *= occ(z > 0.2 ? D - z : 9, 0.9) * occ(x, 0.9) * occ(W - x, 0.9);
      if (z < 1) a *= occ(Math.hypot(Math.max(COL.x0 - x, 0, x - COL.x1), Math.max(z - COL.z1, 0)), 0.6, 0.35);
    } else if (ny < -0.5) a *= occ(Math.min(x, W - x, D - z), 0.8, 0.35);
    else { a *= occ(y, 0.6, 0.35) * occ(H - y, 0.5, 0.3);
      if (Math.abs(nz) > 0.5) a *= occ(Math.min(x, W - x), 0.6, 0.3); else a *= occ(Math.min(D - z, Math.max(z, 0) + 9), 0.6, 0.3); }
    return a;
  };
  const std = (p) => tube.patch(new T.MeshStandardMaterial({ roughness: 0.6, metalness: 0, vertexColors: true, envMapIntensity: 0.5, ...p }));
  const addAO = (mesh) => { bakeAO(mesh.geometry, mesh, ao); return mesh; };

  // ---------- floor (material set by main) ----------
  const floorGeo = new T.PlaneGeometry(W, D, 130, 90); floorGeo.rotateX(-Math.PI / 2); floorGeo.translate(W / 2, 0, D / 2);
  const floor = new T.Mesh(floorGeo, new T.MeshBasicMaterial());
  bakeAO(floorGeo, floor, ao); group.add(floor);

  // drains: dark slot + stainless grating
  const grateC = canvas(64, 256), gg = grateC.getContext('2d');
  gg.fillStyle = '#111'; gg.fillRect(0, 0, 64, 256); gg.fillStyle = '#9aa0a6';
  for (let i = 0; i < 256; i += 12) gg.fillRect(0, i, 64, 5);
  gg.fillRect(0, 0, 6, 256); gg.fillRect(58, 0, 6, 256);
  const grateT = new T.CanvasTexture(grateC); grateT.wrapT = T.RepeatWrapping; grateT.colorSpace = T.SRGBColorSpace; grateT.anisotropy = aniso;
  for (const d of DRAINS) {
    const along = d.x1 - d.x0 > d.z1 - d.z0, len = along ? d.x1 - d.x0 : d.z1 - d.z0, w = along ? d.z1 - d.z0 : d.x1 - d.x0;
    const t = grateT.clone(); t.repeat.set(1, len / 0.18); t.needsUpdate = true;
    const m = new T.Mesh(new T.PlaneGeometry(w, len), new T.MeshStandardMaterial({ map: t, metalness: 0.7, roughness: 0.35, envMapIntensity: 0.9 }));
    m.rotation.x = -Math.PI / 2; if (along) m.rotation.z = Math.PI / 2;
    m.position.set((d.x0 + d.x1) / 2, 0.003, (d.z0 + d.z1) / 2); group.add(m);
  }

  // ---------- walls ----------
  const wallMat = (c) => std({ map: tex(c, aniso), roughness: 0.42, envMapIntensity: 0.25 });
  // back wall with two windows
  const back = panelWall(W, H, { after: (g) => {
    for (const w of [3.2, 9.3]) { const wx = W - w; g.fillStyle = '#7d8388'; g.fillRect(wx - 0.48, 2.05, 0.96, 0.72); g.fillStyle = '#f4f6f6'; g.fillRect(wx - 0.4, 2.12, 0.8, 0.58); }
    g.fillStyle = '#2b2d30'; g.fillRect(W - 1.95, 1.3, 0.09, 0.12); // switch box (canvas x is mirrored on this wall)
  } });
  let m = new T.Mesh(subPlane(W, H), wallMat(back)); m.position.set(W / 2, H / 2, D); m.rotation.y = Math.PI; addAO(m); group.add(m);
  // window glow (unlit) so they read as daylight
  // right wall
  const right = panelWall(D, H, { after: (g) => { g.fillStyle = '#7d8388'; g.fillRect(4.12, 2.05, 0.96, 0.72); g.fillStyle = '#f4f6f6'; g.fillRect(4.2, 2.12, 0.8, 0.58); } });
  m = new T.Mesh(subPlane(D, H), wallMat(right)); m.position.set(W, H / 2, D / 2); m.rotation.y = -Math.PI / 2; addAO(m); group.add(m);
  // left wall: panels around the glass partition and the door
  const left = panelWall(D, H, { after: (g) => {
    const m = (z) => D - z; // canvas x runs against world z on this wall
    g.clearRect(m(GLASS.z1), GLASS.y0, GLASS.z1 - GLASS.z0, GLASS.y1 - GLASS.y0);
    g.fillStyle = '#868b90'; g.fillRect(m(DOOR.z1) - 0.05, 0, DOOR.z1 - DOOR.z0 + 0.1, DOOR.h + 0.05);
    g.fillStyle = '#9da2a6'; g.fillRect(m(DOOR.z1), 0, DOOR.z1 - DOOR.z0, DOOR.h);
    g.fillStyle = '#c8ccd0'; g.fillRect(m(DOOR.z1) + 0.08, 1.0, 0.12, 0.03);
  } });
  const lt = tex(left, aniso);
  m = new T.Mesh(subPlane(D, H), std({ map: lt, roughness: 0.42, alphaTest: 0.5, envMapIntensity: 0.25 }));
  m.position.set(0, H / 2, D / 2); m.rotation.y = Math.PI / 2; addAO(m); group.add(m);
  // windows and the door stand out of the wall: deep frames, sills, a door leaf with casing and lever handle
  const at = (geo, x, y, z) => { geo.translate(x, y, z); return geo.index ? geo.toNonIndexed() : geo; };
  const winM = std({ color: 0x7f858a, roughness: 0.38, metalness: 0.25, envMapIntensity: 0.6 });
  const dayC = canvas(64, 64), dg = dayC.getContext('2d'), dgr = dg.createLinearGradient(0, 0, 0, 64);
  dgr.addColorStop(0, '#f7f9fa'); dgr.addColorStop(0.7, '#eef2f4'); dgr.addColorStop(1, '#d9dfe2'); dg.fillStyle = dgr; dg.fillRect(0, 0, 64, 64);
  const dayM = new T.MeshBasicMaterial({ map: tex(dayC, aniso) });
  const windowAt = (x, z, ry) => {
    const g = new T.Group(), fw = 0.96, fh = 0.72, b = 0.08, dpt = 0.07;
    const P = [
      at(new T.BoxGeometry(fw, b, dpt), 0, fh / 2 - b / 2, dpt / 2), at(new T.BoxGeometry(fw, b, dpt), 0, -fh / 2 + b / 2, dpt / 2),
      at(new T.BoxGeometry(b, fh - 2 * b, dpt), -fw / 2 + b / 2, 0, dpt / 2), at(new T.BoxGeometry(b, fh - 2 * b, dpt), fw / 2 - b / 2, 0, dpt / 2),
      at(new T.BoxGeometry(fw - 2 * b + 0.02, 0.025, 0.025), 0, fh / 2 - b - 0.0125, 0.02), at(new T.BoxGeometry(fw - 2 * b + 0.02, 0.025, 0.025), 0, -fh / 2 + b + 0.0125, 0.02), // glazing beads
      at(new T.BoxGeometry(fw + 0.1, 0.03, 0.14), 0, -fh / 2 - 0.015, 0.07), // sill
    ];
    const fm = new T.Mesh(mergeGeometries(P), winM); g.add(fm);
    const gl = new T.Mesh(new T.PlaneGeometry(fw - 2 * b, fh - 2 * b), dayM); gl.position.z = 0.012; gl.userData.emit = true; g.add(gl);
    g.position.set(x, 2.41, z); g.rotation.y = ry; group.add(g);
  };
  windowAt(3.2, D, Math.PI); windowAt(9.3, D, Math.PI); windowAt(W, 4.6, -Math.PI / 2);
  {
    const dw = DOOR.z1 - DOOR.z0, dh = DOOR.h, g = new T.Group();
    const caseM = std({ color: 0x80858a, roughness: 0.4, metalness: 0.3, envMapIntensity: 0.6 });
    const leafM = std({ color: 0x9ea3a8, roughness: 0.32, metalness: 0.35, envMapIntensity: 0.7 });
    const handleM = std({ color: 0xc9ccd0, roughness: 0.22, metalness: 0.9, envMapIntensity: 1 });
    const C = [at(new T.BoxGeometry(0.07, dh + 0.07, 0.03), -dw / 2 - 0.035, (dh + 0.07) / 2, 0.015), at(new T.BoxGeometry(0.07, dh + 0.07, 0.03), dw / 2 + 0.035, (dh + 0.07) / 2, 0.015), at(new T.BoxGeometry(dw + 0.14, 0.07, 0.03), 0, dh + 0.035, 0.015)];
    g.add(new T.Mesh(mergeGeometries(C), caseM));
    const leaf = new T.Mesh(new T.BoxGeometry(dw - 0.01, dh - 0.008, 0.045, 2, 10, 1), leafM); leaf.position.set(0, dh / 2, 0.0225); g.add(leaf);
    const hx = -dw / 2 + 0.08;
    const Hd = [at(new T.CylinderGeometry(0.026, 0.026, 0.012, 20).rotateX(Math.PI / 2), hx, 1.0, 0.051), at(new T.CylinderGeometry(0.009, 0.009, 0.05, 12).rotateX(Math.PI / 2), hx, 1.0, 0.07),
      at(new T.BoxGeometry(0.13, 0.018, 0.02), hx + 0.06, 1.0, 0.09), at(new T.CylinderGeometry(0.018, 0.018, 0.01, 16).rotateX(Math.PI / 2), hx, 0.88, 0.05)];
    g.add(new T.Mesh(mergeGeometries(Hd), handleM));
    g.position.set(0, 0, (DOOR.z0 + DOOR.z1) / 2); g.rotation.y = Math.PI / 2; group.add(g);
  }

  // frosted glass partition, as on the video: milky, lit from the room behind, only soft shapes show through.
  // One opaque glossy panel (no see-through room) so nothing behind it can peek through gaps.
  const fz = GLASS.z1 - GLASS.z0 + 0.12, fy = GLASS.y1 - GLASS.y0 + 0.12;
  const lo = canvas(64, 36), lg = lo.getContext('2d');
  const lgr = lg.createLinearGradient(0, 0, 0, 36); lgr.addColorStop(0, '#e9eef1'); lgr.addColorStop(0.45, '#f4f7f8'); lgr.addColorStop(1, '#d9dfe2');
  lg.fillStyle = lgr; lg.fillRect(0, 0, 64, 36);
  lg.fillStyle = '#ffffff'; for (let i = 0; i < 5; i++) lg.fillRect(4 + i * 13, 2 + (i % 2), 8, 2); // ceiling lights of the room behind
  lg.fillStyle = 'rgba(150,160,166,0.35)'; lg.fillRect(9, 19, 10, 14); lg.fillRect(41, 15, 5, 18); lg.fillRect(50, 22, 9, 11); // furniture, blurred
  lg.fillStyle = 'rgba(170,178,184,0.5)'; lg.fillRect(0, 31, 64, 5);
  const fc = canvas(512, 288), fg2 = fc.getContext('2d'); fg2.imageSmoothingQuality = 'high'; fg2.drawImage(lo, 0, 0, 512, 288); // upscaling blurs it like frosted glass
  const frostT = tex(fc, aniso);
  const glass = new T.Mesh(new T.PlaneGeometry(fz, fy), new T.MeshStandardMaterial({ color: 0x1c1e20, emissive: 0xffffff, emissiveMap: frostT, emissiveIntensity: 0.92, roughness: 0.06, metalness: 0, envMapIntensity: 0.9 }));
  glass.position.set(-0.005, (GLASS.y0 + GLASS.y1) / 2, (GLASS.z0 + GLASS.z1) / 2); glass.rotation.y = Math.PI / 2; group.add(glass);
  // glass frame
  const frameM = std({ color: 0x9ea3a8, roughness: 0.35, metalness: 0.5 });
  const fr = (w, h, x, y, z) => { const b = new T.Mesh(new T.BoxGeometry(0.06, h, w), frameM); b.position.set(x, y, z); group.add(b); };
  fr(GLASS.z1 - GLASS.z0 + 0.1, 0.06, 0.02, GLASS.y1, (GLASS.z0 + GLASS.z1) / 2);
  fr(GLASS.z1 - GLASS.z0 + 0.1, 0.06, 0.02, GLASS.y0, (GLASS.z0 + GLASS.z1) / 2);
  fr(0.06, GLASS.y1 - GLASS.y0, 0.02, (GLASS.y0 + GLASS.y1) / 2, GLASS.z0); fr(0.06, GLASS.y1 - GLASS.y0, 0.02, (GLASS.y0 + GLASS.y1) / 2, GLASS.z1);
  fr(0.04, GLASS.y1 - GLASS.y0, 0.02, (GLASS.y0 + GLASS.y1) / 2, (GLASS.z0 + GLASS.z1) / 2);

  // beige pilaster on the back wall
  const pc = canvas(128, 512), pg = pc.getContext('2d');
  pg.fillStyle = '#d6cfc4'; pg.fillRect(0, 0, 128, 512);
  for (let i = 0; i < 40; i++) { pg.strokeStyle = `rgba(${Math.random() < 0.5 ? '255,255,250' : '170,160,150'},${0.06 + Math.random() * 0.1})`; pg.lineWidth = 1 + Math.random() * 3; pg.beginPath(); const x = Math.random() * 128; pg.moveTo(x, 0); pg.bezierCurveTo(x + 40 * (Math.random() - 0.5), 170, x + 60 * (Math.random() - 0.5), 340, x + 30 * (Math.random() - 0.5), 512); pg.stroke(); }
  m = new T.Mesh(new T.BoxGeometry(PIL.x1 - PIL.x0, H, PIL.d, 2, 14, 1), std({ map: tex(pc, aniso), roughness: 0.35 }));
  m.position.set((PIL.x0 + PIL.x1) / 2, H / 2, D - PIL.d / 2); addAO(m); group.add(m);

  // ---------- front: two gate openings, grey column, dark soffit ----------
  const greyC = panelWall(1.3, H, { ppm: 96, mod: 0.65 });
  const gctx = greyC.getContext('2d'); gctx.globalCompositeOperation = 'multiply'; gctx.fillStyle = '#9ca1a6'; gctx.fillRect(0, 0, greyC.width, greyC.height);
  const greyMat = std({ map: tex(greyC, aniso), roughness: 0.4 });
  m = new T.Mesh(new T.BoxGeometry(COL.x1 - COL.x0, H, COL.z1 - COL.z0, 4, 14, 2), greyMat);
  m.position.set((COL.x0 + COL.x1) / 2, H / 2, 0); addAO(m); group.add(m);
  // electrical boxes on the column
  const boxM = std({ color: 0x3a3d40, roughness: 0.5 });
  for (const [x, y, s] of [[6.55, 1.75, 0.22], [7.05, 1.8, 0.12], [7.2, 1.8, 0.1]]) { const b = new T.Mesh(new T.BoxGeometry(s, s * 1.2, 0.08), boxM); b.position.set(x, y, COL.z1 + 0.04); group.add(b); }
  // corner posts and lintel band
  const darkM = std({ color: 0x2a2c30, roughness: 0.55 });
  for (const [x0, x1] of [[-0.05, 0.35], [12.65, 13.05]]) { const p = new T.Mesh(new T.BoxGeometry(x1 - x0, H, 0.5, 1, 6, 1), greyMat); p.position.set((x0 + x1) / 2, H / 2, 0); addAO(p); group.add(p); }
  const lintel = new T.Mesh(new T.BoxGeometry(W + 0.1, 0.42, 0.5), darkM); lintel.position.set(W / 2, H - 0.21, 0); group.add(lintel);
  for (const [x0, x1] of [[0.35, 6.2], [7.5, 12.65]]) { // rolled-up shutter boxes
    const r = new T.Mesh(new T.CylinderGeometry(0.15, 0.15, x1 - x0, 20, 1), darkM); r.rotation.z = Math.PI / 2; r.position.set((x0 + x1) / 2, H - 0.58, 0.12); group.add(r);
    for (const x of [x0 + 0.04, x1 - 0.04]) { const g = new T.Mesh(new T.BoxGeometry(0.08, H - 0.4, 0.1), greyMat); g.position.set(x, (H - 0.4) / 2, 0.12); group.add(g); }
  }

  // ---------- ceiling: black open-cell grid ----------
  const ceilMat = new T.ShaderMaterial({
    uniforms: { uCell: { value: 0.15 }, uLight: { value: 0.0 } },
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 vW; uniform float uCell;
      void main(){
        vec2 p = vW.xz / uCell; vec2 f = abs(fract(p) - 0.5); vec2 fw = fwidth(p);
        float lw = 0.09; vec2 l = 1.0 - smoothstep(vec2(0.5 - lw) - fw, vec2(0.5 - lw) + fw, 0.5 - f);
        float line = max(l.x, l.y);
        vec2 q = vW.xz / 0.6; vec2 fq = abs(fract(q) - 0.5); vec2 fwq = fwidth(q);
        vec2 l2 = 1.0 - smoothstep(vec2(0.5 - 0.04) - fwq, vec2(0.5 - 0.04) + fwq, 0.5 - fq);
        float main = max(l2.x, l2.y);
        float depth = smoothstep(0.0, 0.5, min(f.x, f.y));
        vec3 cell = mix(vec3(0.012), vec3(0.004), depth);
        vec3 col = mix(cell, vec3(0.075, 0.078, 0.085), line);
        col = mix(col, vec3(0.11, 0.113, 0.12), main * 0.5);
        // far away the cells get smaller than a pixel: fade to their average colour instead of shimmering
        float fade = smoothstep(0.18, 0.45, max(fw.x, fw.y));
        col = mix(col, vec3(0.032, 0.033, 0.036), fade);
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const ceil = new T.Mesh(new T.PlaneGeometry(W, D + 0.25), ceilMat); ceil.rotation.x = Math.PI / 2; ceil.position.set(W / 2, H, D / 2 + 0.12); group.add(ceil);

  // tubes: one instanced mesh, emissive, plus a thin aluminium body
  const tubeGeo = new T.BoxGeometry(1, 0.045, 0.06);
  const tubeMat = new T.MeshBasicMaterial({ color: new T.Color(0xfff8ef).multiplyScalar(ctx.mobile ? 1.6 : 3.2) });
  const inst = new T.InstancedMesh(tubeGeo, tubeMat, tubes.length);
  const q = new T.Quaternion(), s = new T.Vector3(), p = new T.Vector3(), mtx = new T.Matrix4();
  tubes.forEach((t, i) => {
    const dx = t.b[0] - t.a[0], dz = t.b[2] - t.a[2], len = Math.hypot(dx, dz);
    q.setFromAxisAngle(new T.Vector3(0, 1, 0), -Math.atan2(dz, dx)); s.set(len, 1, 1); p.set((t.a[0] + t.b[0]) / 2, t.a[1], (t.a[2] + t.b[2]) / 2);
    inst.setMatrixAt(i, mtx.compose(p, q, s));
  });
  inst.userData.emit = true; group.add(inst);

  // ---------- equipment seen on the video, at real sizes ----------
  // parts of one object are merged into one mesh per material, so detail does not cost draw calls
  const part = (geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { geo.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(1, 1, 1))); return geo; };
  const solid = (parts, mat, pos, ry = 0) => { const g = mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p))); const m = new T.Mesh(g, mat); m.position.copy(pos); m.rotation.y = ry; group.add(m); return m; };
  const steel = std({ color: 0x18191b, roughness: 0.45, metalness: 0.6, envMapIntensity: 0.8 });
  const rubber = std({ color: 0x141516, roughness: 0.75, envMapIntensity: 0.4 });

  // drive-on ramps (black steel ladder ramps): 1.9 m long, 0.34 m wide, 0.30 m high, flat top 0.55 m
  const ramp = (x, zLow) => {
    const L = 1.9, Wd = 0.34, Hh = 0.30, flat = 0.55, slope = L - flat, ang = Math.atan2(Hh, slope), sl = Math.hypot(Hh, slope), P = [];
    for (const sx of [-1, 1]) {
      const xs = sx * (Wd / 2 - 0.006);
      P.push(part(new T.BoxGeometry(0.012, 0.055, sl), xs, Hh / 2 - 0.015, slope / 2, -ang)); // side channel along the slope
      P.push(part(new T.BoxGeometry(0.012, 0.055, flat), xs, Hh - 0.0275, slope + flat / 2)); // side channel on the top
      for (const zz of [slope + 0.03, L - 0.03]) P.push(part(new T.BoxGeometry(0.03, Hh - 0.03, 0.03), sx * (Wd / 2 - 0.02), (Hh - 0.03) / 2, zz)); // legs
      P.push(part(new T.BoxGeometry(0.02, 0.02, flat - 0.06), sx * (Wd / 2 - 0.02), 0.04, slope + flat / 2)); // bottom brace
      P.push(part(new T.BoxGeometry(0.012, 0.012, 0.42), sx * (Wd / 2 - 0.02), Hh * 0.45, slope - 0.14, -0.62)); // diagonal strut to the slope
    }
    for (let t = 0.04; t < sl - 0.02; t += 0.065) P.push(part(new T.BoxGeometry(Wd - 0.024, 0.012, 0.028), 0, Math.sin(ang) * t + 0.006, Math.cos(ang) * t, -ang)); // rungs on the slope
    for (let t = 0.03; t < flat - 0.02; t += 0.065) P.push(part(new T.BoxGeometry(Wd - 0.024, 0.012, 0.028), 0, Hh - 0.006, slope + t));
    P.push(part(new T.BoxGeometry(Wd, 0.07, 0.012), 0, Hh + 0.03, L - 0.006)); // wheel stop
    for (const zz of [slope + 0.03, L - 0.03]) P.push(part(new T.BoxGeometry(Wd - 0.06, 0.02, 0.02), 0, 0.04, zz)); // cross braces
    P.push(part(new T.BoxGeometry(Wd, 0.008, 0.05), 0, 0.004, 0.02)); // toe plate
    solid(P, steel, new T.Vector3(x, 0, zLow));
  };
  ramp(1.25, D - 1.95); ramp(11.75, D - 1.95);

  // foam generator (as on the video): tall yellow tank on a two-wheel trolley, yellow funnel on top, long black hose
  const yellow = std({ color: 0xf2cd10, roughness: 0.3, envMapIntensity: 0.75 });
  const tankR = 0.18, tankH = 0.86;
  const body = [[0, 0.06], [tankR - 0.01, 0.06], [tankR, 0.075], [tankR, tankH - 0.08], [tankR - 0.02, tankH - 0.03], [tankR - 0.07, tankH], [0.04, tankH + 0.01], [0, tankH + 0.01]].map(([r, y]) => new T.Vector2(r, y));
  const TY = [part(new T.LatheGeometry(body, 40))];
  TY.push(part(new T.LatheGeometry([[0.022, 0], [0.025, 0.05], [0.1, 0.15], [0.104, 0.16], [0.098, 0.16], [0.02, 0.055]].map(([r, y]) => new T.Vector2(r, y)), 32), 0, tankH + 0.01)); // funnel
  TY.push(part(new T.CylinderGeometry(tankR + 0.006, tankR + 0.006, 0.02, 40), 0, tankH * 0.35)); TY.push(part(new T.CylinderGeometry(tankR + 0.006, tankR + 0.006, 0.02, 40), 0, tankH * 0.72)); // rolled ribs
  const tank = solid(TY, yellow, new T.Vector3(8.4, 0, 8.4));
  const BK = [];
  for (const sx of [-1, 1]) {
    BK.push(part(new T.CylinderGeometry(0.075, 0.075, 0.035, 24), sx * (tankR + 0.03), 0.075, 0.1, 0, 0, Math.PI / 2)); // wheels
    BK.push(part(new T.BoxGeometry(0.022, 0.86, 0.022), sx * 0.11, 0.53, tankR + 0.03)); // trolley handle uprights
    for (const yy of [0.3, 0.7]) BK.push(part(new T.BoxGeometry(0.018, 0.018, 0.05), sx * 0.11, yy, tankR + 0.005)); // brackets to the tank
  }
  BK.push(part(new T.CylinderGeometry(0.012, 0.012, 2 * tankR + 0.1, 10), 0, 0.075, 0.1, 0, 0, Math.PI / 2)); // axle
  BK.push(part(new T.CylinderGeometry(0.016, 0.016, 0.26, 12), 0, 0.96, tankR + 0.03, 0, 0, Math.PI / 2)); // handle grip
  BK.push(part(new T.CylinderGeometry(tankR - 0.01, tankR - 0.01, 0.06, 32), 0, 0.03)); // base ring
  const coil = []; // hose loops lying on the floor
  for (let i = 0; i <= 90; i++) { const t = i / 90, a = t * Math.PI * 2 * 3.2; const rr = 0.26 + 0.12 * Math.sin(t * 7.0); coil.push(new T.Vector3(-0.75 + Math.cos(a) * rr + t * 0.25, 0.012, 0.15 + Math.sin(a) * rr * 0.75)); }
  const hosePath = [new T.Vector3(0.07, tankH + 0.06, -0.07), new T.Vector3(0.16, tankH + 0.1, -0.16), new T.Vector3(0.32, tankH - 0.05, -0.3), new T.Vector3(0.38, 0.4, -0.38), new T.Vector3(0.3, 0.05, -0.45), new T.Vector3(0.1, 0.013, -0.5), ...coil.map((v) => v.clone().add(new T.Vector3(0.1, 0, -0.55)))];
  BK.push(new T.TubeGeometry(new T.CatmullRomCurve3(hosePath), 260, 0.011, 7));
  // brass outlet fitting with a pressure gauge on the top of the tank (where the hose leaves)
  const fitM = std({ color: 0xb8bcc0, roughness: 0.25, metalness: 0.9, envMapIntensity: 1 });
  const FT = [part(new T.CylinderGeometry(0.018, 0.022, 0.07, 16), 0.07, tankH + 0.03, -0.07), part(new T.CylinderGeometry(0.014, 0.014, 0.05, 12), 0.07, tankH + 0.06, -0.07, 0, 0, Math.PI / 2),
    part(new T.CylinderGeometry(0.042, 0.042, 0.022, 24), -0.07, tankH + 0.05, -0.07, -(Math.PI / 2 - 0.5)), part(new T.CylinderGeometry(0.01, 0.01, 0.05, 10), -0.07, tankH + 0.02, -0.07)];
  const fit = solid(FT, fitM, tank.position.clone());
  const face = new T.Mesh(new T.CircleGeometry(0.036, 24), new T.MeshBasicMaterial({ color: 0xf1f1ee })); face.position.set(-0.07, tankH + 0.05 + 0.48 * 0.0125, -0.07 - 0.88 * 0.0125); face.rotation.x = Math.PI + 0.5;
  const faceG = new T.Group(); faceG.add(face); faceG.position.copy(tank.position); group.add(faceG);
  const tankB = solid(BK, rubber, tank.position.clone(), 0); tank.rotation.y = tankB.rotation.y = fit.rotation.y = faceG.rotation.y = 0.5;

  // spare tyre by the glass wall: CC0 scanned model (Poly Haven "Old Tyre", 0.6 m), scaled to a 0.66 m car tyre
  new GLTFLoader().load('models/tyre/old_tyre.gltf', (gl) => {
    const t = gl.scene; t.scale.setScalar(1.1); t.position.set(0.52, 0.33, 7.0); t.rotation.y = 0.95;
    t.traverse((o) => { if (o.isMesh) { const mm = o.material; mm.envMapIntensity = 0.5; tube.patch(mm); } });
    group.add(t); tube.bake(t); ctx.dirty();
  });

  // ---------- outside: the yard photo from the same video, wrapped on a far cylinder and blended into sky and asphalt ----------
  const R = 24, ARC = Math.PI * 1.25, Y0 = -9, YH = 26, cx = W / 2, cz = 1.0;
  const pano = canvas(4096, 1024), pg2 = pano.getContext('2d');
  const panoT = new T.CanvasTexture(pano); panoT.colorSpace = T.SRGBColorSpace; panoT.wrapS = T.RepeatWrapping; panoT.repeat.x = -1; panoT.offset.x = 1;
  const yardMat = new T.MeshBasicMaterial({ map: panoT, side: T.BackSide, toneMapped: false, fog: false });
  const yardCyl = new T.Mesh(new T.CylinderGeometry(R, R, YH, 64, 1, true, Math.PI - ARC / 2, ARC), yardMat);
  yardCyl.position.set(cx, Y0 + YH / 2, cz); group.add(yardCyl);
  const ngC = canvas(256, 256), ng = ngC.getContext('2d'), rg = ng.createRadialGradient(128, 128, 0, 128, 128, 128);
  rg.addColorStop(0, '#fff'); rg.addColorStop(9 / (R + 1), '#fff'); rg.addColorStop(17 / (R + 1), '#000'); rg.addColorStop(1, '#000'); // alphaMap reads the green channel
  ng.fillStyle = rg; ng.fillRect(0, 0, 256, 256);
  const nearGround = new T.Mesh(new T.CircleGeometry(R + 1, 64), new T.MeshBasicMaterial({ color: 0x9c9d9b, toneMapped: false, alphaMap: new T.CanvasTexture(ngC), transparent: true, depthWrite: false }));
  nearGround.rotation.x = -Math.PI / 2; nearGround.position.set(cx, -0.012, cz); group.add(nearGround);
  const img = new Image(); img.src = 'tex/yard.jpg?v=2';
  img.onload = () => {
    // sample sky (top rows) and asphalt (bottom rows) so the fills match the photo
    const sm = canvas(64, 64), sx = sm.getContext('2d'); sx.drawImage(img, 0, 0, 64, 64);
    const avg = (y0, y1) => { const d = sx.getImageData(8, y0, 48, y1 - y0).data; let r = 0, g = 0, b = 0; for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; } const n = d.length / 4; return [r / n, g / n, b / n].map(Math.round); };
    const skyC = avg(0, 6), grC = avg(50, 58);
    const v = (y) => (1 - (y - Y0) / YH) * pano.height; // canvas y for world height y on the cylinder
    const grd = pg2.createLinearGradient(0, 0, 0, pano.height);
    grd.addColorStop(0, `rgb(${skyC.map((c) => Math.min(255, c + 8))})`); grd.addColorStop(v(1.7) / pano.height, `rgb(${skyC})`);
    grd.addColorStop(v(1.2) / pano.height, `rgb(${grC})`); grd.addColorStop(1, `rgb(${grC.map((c) => c - 6)})`);
    pg2.fillStyle = grd; pg2.fillRect(0, 0, pano.width, pano.height);
    // photo: horizon about 62% down; top 15 deg above, bottom 25 deg below eye level
    const BASE = 0.72, top = 10.5, bot = -top * (1 - BASE) / BASE; // building base of the photo sits on the ground line
    const ph = v(bot) - v(top), pw = ph * img.width / img.height, px = (pano.width - pw) / 2 + pano.width * 0.02;
    // a clean copy for the side tiles: no sign, car or people, so repeats do not read as copies
    const cl = canvas(img.width, img.height), c2 = cl.getContext('2d'); c2.drawImage(img, 0, 0);
    const sx2 = img.width / 1600, sy2 = img.height / 857, R2 = (x, y, w, h) => [x * sx2, y * sy2, w * sx2, h * sy2];
    c2.drawImage(img, ...R2(520, 520, 330, 337), ...R2(0, 520, 330, 337)); // car and people at the left edge would be cut at the tile seam
    const noCar = canvas(img.width, img.height); noCar.getContext('2d').drawImage(cl, 0, 0);
    const wallPx = c2.getImageData(...R2(1150, 400, 40, 40)).data; let wr = 0, wg = 0, wb = 0; for (let i = 0; i < wallPx.length; i += 4) { wr += wallPx[i]; wg += wallPx[i + 1]; wb += wallPx[i + 2]; }
    const wn = wallPx.length / 4; c2.fillStyle = `rgb(${Math.round(wr / wn)},${Math.round(wg / wn)},${Math.round(wb / wn)})`; c2.fillRect(...R2(955, 392, 135, 56));
    const tile = (src) => {
      const tmp = canvas(Math.round(pw), Math.round(ph)), t2 = tmp.getContext('2d');
      t2.drawImage(src, 0, 0, tmp.width, tmp.height);
      t2.globalCompositeOperation = 'destination-in';
      const fy = t2.createLinearGradient(0, 0, 0, tmp.height); fy.addColorStop(0, 'rgba(0,0,0,0)'); fy.addColorStop(0.1, '#000'); fy.addColorStop(1, '#000');
      t2.fillStyle = fy; t2.fillRect(0, 0, tmp.width, tmp.height);
      return tmp;
    };
    const main = tile(noCar), side = tile(cl);
    // mirror-tile the photo across the whole arc so the yard never ends in an empty field
    for (let k = -4; k <= 4; k++) {
      const x = px + k * pw; if (x > pano.width || x + pw < 0) continue;
      const t = k ? side : main;
      pg2.save();
      if (k % 2) { pg2.translate(x + pw, 0); pg2.scale(-1, 1); pg2.drawImage(t, 0, v(top)); } else pg2.drawImage(t, x, v(top));
      pg2.restore();
    }
    panoT.needsUpdate = true;
    nearGround.material.color.setRGB(...grC.map((c) => c / 255)).convertSRGBToLinear(); apron.material.color.copy(nearGround.material.color);
    // the near ground fades out where the photo's own asphalt takes over
    ctx.dirty(); ctx.onYard?.();
  };
  // trench drain across the entrance, as on the video: light galvanised grate with narrow dark slots
  const gtC = canvas(256, 64), g3 = gtC.getContext('2d');
  g3.fillStyle = '#b4b7b9'; g3.fillRect(0, 0, 256, 64);
  g3.fillStyle = '#3a3c3e'; for (let x = 4; x < 256; x += 16) g3.fillRect(x, 9, 7, 46);
  g3.fillStyle = '#8c8f91'; g3.fillRect(0, 0, 256, 4); g3.fillRect(0, 60, 256, 4);
  const gT = new T.CanvasTexture(gtC); gT.colorSpace = T.SRGBColorSpace; gT.wrapS = T.RepeatWrapping; gT.anisotropy = aniso; gT.repeat.set((W - 0.2) / 0.8, 1);
  const gutter = new T.Mesh(new T.PlaneGeometry(W - 0.2, 0.26), new T.MeshBasicMaterial({ map: gT, toneMapped: false, color: 0xd8d8d8 }));
  gutter.rotation.x = -Math.PI / 2; gutter.position.set(W / 2, 0.002, -0.9); group.add(gutter);
  // concrete apron right outside the gates, like on the video
  const apron = new T.Mesh(new T.PlaneGeometry(W + 6, 2.6), new T.MeshBasicMaterial({ color: 0x9c9d9b, toneMapped: false })); apron.rotation.x = -Math.PI / 2; apron.position.set(W / 2, -0.004, -1.3); group.add(apron);

  group.updateMatrixWorld(true);
  group.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && o.material.vertexColors && !o.geometry.attributes.color) bakeAO(o.geometry, o, ao); });
  const walk = (x, z, r = 0.3) => {
    if (x < r || x > W - r || z > D - r || z < 0.25) return false;
    if (x > COL.x0 - r && x < COL.x1 + r && z < COL.z1 + r) return false;
    if (Math.hypot(x - 8.4, z - 8.4) < 0.3 + r) return false;
    if (z > D - 2.0 - r && (Math.abs(x - 1.25) < 0.17 + r || Math.abs(x - 11.75) < 0.17 + r)) return false;
    if (Math.hypot(x - 0.55, z - 7.0) < 0.4 + r) return false;
    return true;
  };
  const stops = [
    { name: 'Въезд', p: [6.4, 1.0], yaw: 0, pitch: -12 },
    { name: 'Первый бокс', p: [3.0, 1.0], yaw: 15, pitch: -16 },
    { name: 'Второй бокс', p: [10.0, 1.4], yaw: 10, pitch: -8 },
    { name: 'У задней стены', p: [11.6, 7.9], yaw: -120, pitch: -8 },
    { name: 'У стекла', p: [1.4, 6.8], yaw: -150, pitch: -6 },
  ];
  return { group, floor, layout, tube, walk, stops, center: new T.Vector3(W / 2, 1.5, D / 2), bounds: { x0: 0, x1: W, z0: 0, z1: D, h: H },
    top: { target: new T.Vector3(W / 2, 0, D / 2), dist: 13 }, hideTop: [ceil, inst] };
}
