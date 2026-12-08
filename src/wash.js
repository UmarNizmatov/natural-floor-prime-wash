// Prime Service car wash bay, measured from video IMG_6414 (sizes approximate, metres).
// x: 0 (glass wall) .. 13 (right wall); z: 0 (open front to the yard) .. 9 (back wall); y up.
import * as T from 'three';
import { makeTubeLight, bakeAO, occ } from './light.js';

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
  emblemSpots: [{ x: 3.35, z: 3.5, size: 2.3, rot: 0 }, { x: 10.0, z: 3.5, size: 2.3, rot: 0 }],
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
  for (const wx of [3.2, 9.3]) { const wg = new T.Mesh(new T.PlaneGeometry(0.8, 0.58), new T.MeshBasicMaterial({ color: 0xf3f6f8 })); wg.position.set(wx, 2.41, D - 0.005); wg.rotation.y = Math.PI; wg.userData.emit = true; group.add(wg); }
  // right wall
  const right = panelWall(D, H, { after: (g) => { g.fillStyle = '#7d8388'; g.fillRect(4.12, 2.05, 0.96, 0.72); g.fillStyle = '#f4f6f6'; g.fillRect(4.2, 2.12, 0.8, 0.58); } });
  m = new T.Mesh(subPlane(D, H), wallMat(right)); m.position.set(W, H / 2, D / 2); m.rotation.y = -Math.PI / 2; addAO(m); group.add(m);
  { const wg = new T.Mesh(new T.PlaneGeometry(0.8, 0.58), new T.MeshBasicMaterial({ color: 0xf3f6f8 })); wg.position.set(W - 0.005, 2.41, 4.6); wg.rotation.y = -Math.PI / 2; group.add(wg); }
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

  // ---------- equipment seen on the video: drive-on ramps, foam sprayer, a spare tyre ----------
  const powder = std({ color: 0x1b1c1f, roughness: 0.38, metalness: 0.55, envMapIntensity: 0.7 });
  const gridC = canvas(128, 256), gc = gridC.getContext('2d');
  gc.fillStyle = '#fff'; gc.fillRect(0, 0, 128, 256); gc.clearRect(0, 0, 0, 0);
  for (let y = 6; y < 256; y += 16) for (let x = 6; x < 128; x += 16) gc.clearRect(x, y, 10, 10);
  const gridT = new T.CanvasTexture(gridC); gridT.wrapS = gridT.wrapT = T.RepeatWrapping; gridT.anisotropy = aniso;
  const deckM = std({ color: 0x1b1c1f, roughness: 0.42, metalness: 0.55, alphaMap: gridT, alphaTest: 0.5, side: T.DoubleSide, envMapIntensity: 0.7 });
  const ramp = (x, z, rot) => {
    const g = new T.Group(), L = 1.45, Wd = 0.42, Hh = 0.36, flat = 0.42, slope = L - flat, ang = Math.atan2(Hh, slope), sl = Math.hypot(Hh, slope);
    const d1 = new T.Mesh(new T.PlaneGeometry(Wd, sl), deckM); d1.material.alphaMap.repeat.set(2, 6);
    d1.rotation.x = -Math.PI / 2 + ang; d1.position.set(0, Hh / 2, -slope / 2); g.add(d1);
    const d2 = new T.Mesh(new T.PlaneGeometry(Wd, flat), deckM); d2.rotation.x = -Math.PI / 2; d2.position.set(0, Hh, -slope - flat / 2); g.add(d2);
    for (const sx of [-1, 1]) {
      const r1 = new T.Mesh(new T.BoxGeometry(0.025, 0.06, sl), powder); r1.position.set(sx * Wd / 2, Hh / 2 + 0.02, -slope / 2); r1.rotation.x = ang; g.add(r1);
      const r2 = new T.Mesh(new T.BoxGeometry(0.025, 0.06, flat), powder); r2.position.set(sx * Wd / 2, Hh + 0.02, -slope - flat / 2); g.add(r2);
      for (const zz of [-slope, -L + 0.02]) { const leg = new T.Mesh(new T.BoxGeometry(0.035, Hh, 0.035), powder); leg.position.set(sx * (Wd / 2 - 0.02), Hh / 2, zz); g.add(leg); }
    }
    const stop = new T.Mesh(new T.BoxGeometry(Wd + 0.03, 0.1, 0.03), powder); stop.position.set(0, Hh + 0.05, -L + 0.015); g.add(stop);
    const foot = new T.Mesh(new T.BoxGeometry(Wd + 0.03, 0.02, 0.06), powder); foot.position.set(0, 0.01, 0); g.add(foot);
    g.position.set(x, 0, z); g.rotation.y = rot; group.add(g);
  };
  ramp(1.25, 7.05, Math.PI); ramp(11.75, 7.05, Math.PI);

  // foam sprayer: yellow tank with a funnel, gauge and handle
  const yellow = std({ color: 0xf5cf12, roughness: 0.32, envMapIntensity: 0.7 });
  const tankPts = [[0, 0], [0.16, 0], [0.18, 0.02], [0.18, 0.62], [0.16, 0.7], [0.11, 0.75], [0.05, 0.77], [0.05, 0.8], [0.0, 0.8]].map(([r, y]) => new T.Vector2(r, y));
  const tankG = new T.Group();
  tankG.add(new T.Mesh(new T.LatheGeometry(tankPts, 36), yellow));
  const fun = new T.Mesh(new T.LatheGeometry([[0.03, 0], [0.035, 0.05], [0.13, 0.17], [0.135, 0.18]].map(([r, y]) => new T.Vector2(r, y)), 32), std({ color: 0xf5cf12, roughness: 0.32, side: T.DoubleSide }));
  fun.position.y = 0.8; tankG.add(fun);
  const black = std({ color: 0x1a1b1d, roughness: 0.5 });
  const gauge = new T.Mesh(new T.CylinderGeometry(0.035, 0.035, 0.02, 20), std({ color: 0xe9eaea, roughness: 0.3 })); gauge.rotation.x = Math.PI / 2; gauge.position.set(0.09, 0.74, 0.12); tankG.add(gauge);
  const hcurve = new T.CatmullRomCurve3([new T.Vector3(-0.17, 0.55, 0), new T.Vector3(-0.24, 0.62, 0), new T.Vector3(-0.24, 0.7, 0), new T.Vector3(-0.15, 0.74, 0)]);
  tankG.add(new T.Mesh(new T.TubeGeometry(hcurve, 12, 0.015, 8), black));
  const hose = new T.CatmullRomCurve3([new T.Vector3(0.16, 0.3, 0.06), new T.Vector3(0.3, 0.05, 0.15), new T.Vector3(0.55, 0.012, 0.1), new T.Vector3(0.8, 0.012, -0.15), new T.Vector3(0.65, 0.012, -0.4), new T.Vector3(0.35, 0.012, -0.3)]);
  tankG.add(new T.Mesh(new T.TubeGeometry(hose, 60, 0.012, 8), black));
  tankG.position.set(8.4, 0, 8.35); group.add(tankG);

  // spare tyre standing by the glass wall
  const tyrePts = [[0.2, -0.1], [0.215, -0.112], [0.3, -0.112], [0.325, -0.1], [0.338, -0.06], [0.34, 0], [0.338, 0.06], [0.325, 0.1], [0.3, 0.112], [0.215, 0.112], [0.2, 0.1]].map(([r, y]) => new T.Vector2(r, y));
  const treadC = canvas(512, 32), tc = treadC.getContext('2d'); tc.fillStyle = '#4a4b4e'; tc.fillRect(0, 0, 512, 32); tc.fillStyle = '#1c1d1f'; for (let i = 0; i < 512; i += 12) tc.fillRect(i, 0, 5, 32);
  const treadT = new T.CanvasTexture(treadC); treadT.colorSpace = T.SRGBColorSpace; treadT.wrapS = T.RepeatWrapping;
  const tyre = new T.Group();
  tyre.add(new T.Mesh(new T.LatheGeometry(tyrePts, 48), std({ color: 0xffffff, map: treadT, roughness: 0.78, envMapIntensity: 0.6 })));
  const rimM = std({ color: 0xc4c8cc, roughness: 0.25, metalness: 0.85, envMapIntensity: 1 });
  const rim = new T.Mesh(new T.CylinderGeometry(0.2, 0.2, 0.17, 32, 1, true), rimM); tyre.add(rim);
  const faceM = std({ color: 0xb8bcc1, roughness: 0.3, metalness: 0.85, envMapIntensity: 1.1 });
  for (const s of [-1, 1]) {
    const face = new T.Mesh(new T.CircleGeometry(0.2, 32), faceM); face.rotation.x = -s * Math.PI / 2; face.position.y = s * 0.04; tyre.add(face);
    const hub = new T.Mesh(new T.CylinderGeometry(0.05, 0.06, 0.02, 20), black); hub.position.y = s * 0.05; tyre.add(hub);
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; const hole = new T.Mesh(new T.CircleGeometry(0.032, 16), black); hole.rotation.x = -s * Math.PI / 2; hole.position.set(Math.cos(a) * 0.125, s * 0.042, Math.sin(a) * 0.125); tyre.add(hole); }
  }
  tyre.rotation.set(Math.PI / 2, 0, 0.35); tyre.position.set(0.55, 0.34, 7.0); group.add(tyre);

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
    if (Math.hypot(x - 8.4, z - 8.35) < 0.25 + r) return false;
    if (z > 5.55 && (Math.abs(x - 1.25) < 0.3 + r || Math.abs(x - 11.75) < 0.3 + r)) return false;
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
