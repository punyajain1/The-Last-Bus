import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { buildBulletins, RECORD_TRACKS } from './radio.js';

export const DECOR_ITEMS = {
  'mashiko-cup': { kind: 'shelf', label: 'Mashiko teacup' },
  'moss-pot': { kind: 'shelf', label: 'Small moss pot' },
  'kokeshi': { kind: 'shelf', label: 'Cedar kokeshi doll' },
  'hanami-vase': { kind: 'shelf', label: 'Hanami bud vase' },
  'yuzu-dish': { kind: 'shelf', label: 'Yuzu ceramic dish' },
  'pass-card': { kind: 'wall', label: 'Harunoki pass postcard' },
  'autumn-card': { kind: 'wall', label: 'Autumn maple postcard' },
  'shrine-charm': { kind: 'wall', label: 'Shrine cedar charm' },
};

export const HOME_PLACES = {
  slippers: { x: 2.02, z: 6.02 },
  laundry: { x: 9.2, z: 9.05 },
  griddle: { x: 3.42, z: 2.98 },
  curry: { x: 3.42, z: 2.42 },
  omurice: { x: 3.42, z: 1.96 },
  matcha: { x: -2.05, z: 3.22 },
  recordPlayer: { x: 3.38, z: 7.88 },
  radio: { x: -2.05, z: 6.24 },
  shelfSlots: [
    { x: 4.10, z: 7.7 },
    { x: 4.10, z: 8.5 },
    { x: 4.10, z: 9.3 },
  ],
  wallSlots: [
    { x: 4.24, z: 7.7 },
    { x: 4.24, z: 8.5 },
    { x: 4.24, z: 9.3 },
  ],
};

function quiltTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const c = canvas.getContext('2d');
  c.fillStyle = '#233f52';
  c.fillRect(0, 0, 256, 256);
  c.strokeStyle = '#d7c299';
  c.lineWidth = 4;
  for (let i = 0; i <= 256; i += 64) {
    c.beginPath();
    c.moveTo(i, 0);
    c.lineTo(i, 256);
    c.moveTo(0, i);
    c.lineTo(256, i);
    c.stroke();
  }
  c.fillStyle = '#9e3e2b';
  for (let y = 32; y < 256; y += 64) {
    for (let x = 32; x < 256; x += 64) {
      c.fillRect(x - 10, y - 10, 20, 20);
      c.fillStyle = '#e7cf9e';
      c.fillRect(x - 4, y - 4, 8, 8);
      c.fillStyle = '#9e3e2b';
    }
  }
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

export function postcardTexture(title, season=0) {
  const [sky, sunset, hill]=[
    ['#5a7ea4','#f3b982','#2d4b4a'],['#768ab4','#e3c4c1','#536e87'],
    ['#e0a2a3','#ffdca4','#647451'],['#55a7b8','#ffe9b5','#2b6659']
  ][season];
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 176;
  const c = canvas.getContext('2d');
  c.fillStyle = '#f8efd6';
  c.fillRect(0, 0, 256, 176);
  const grad = c.createLinearGradient(0, 14, 0, 132);
  grad.addColorStop(0, sky);
  grad.addColorStop(1, sunset);
  c.fillStyle = grad;
  c.fillRect(14, 14, 228, 118);
  c.fillStyle = hill;
  c.beginPath();
  c.moveTo(14, 132);
  c.lineTo(84, 58);
  c.lineTo(148, 108);
  c.lineTo(202, 66);
  c.lineTo(242, 132);
  c.closePath();
  c.fill();
  c.fillStyle = '#fff0cc';
  c.beginPath();
  c.arc(178, 44, 14, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#3c2e22';
  c.font = 'italic 16px Georgia, serif';
  c.textAlign = 'center';
  c.fillText(title, 128, 156);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

function makeDecorMesh(id, matFn) {
  const g = new T.Group();
  if (id === 'mashiko-cup') {
    const body = new T.Mesh(new T.CylinderGeometry(0.085, 0.064, 0.14, 18), matFn(0x6e8b7d, 0.35));
    body.position.y = 0.07;
    const band = new T.Mesh(new T.CylinderGeometry(0.087, 0.081, 0.04, 18), matFn(0xe6d3a6, 0.45));
    band.position.y = 0.095;
    g.add(body, band);
  } else if (id === 'moss-pot') {
    const pot = new T.Mesh(new T.CylinderGeometry(0.085, 0.062, 0.11, 16), matFn(0xa26547, 0.8));
    pot.position.y = 0.055;
    const moss = new T.Mesh(new T.SphereGeometry(0.082, 12, 10), matFn(0x4b7c47, 0.95));
    moss.scale.set(1, 0.62, 1);
    moss.position.y = 0.115;
    const sprout = new T.Mesh(new T.BoxGeometry(0.02, 0.12, 0.02), matFn(0x659952, 0.85));
    sprout.position.y = 0.18;
    const leaf = new T.Mesh(new T.SphereGeometry(0.048, 8, 6), matFn(0x5b9149, 0.85));
    leaf.scale.set(1.2, 0.38, 0.8);
    leaf.position.set(0.04, 0.23, 0);
    g.add(pot, moss, sprout, leaf);
  } else if (id === 'kokeshi') {
    const body = new T.Mesh(new T.CylinderGeometry(0.048, 0.042, 0.16, 14), matFn(0xdcb486, 0.65));
    body.position.y = 0.08;
    const head = new T.Mesh(new T.SphereGeometry(0.056, 12, 10), matFn(0xeed4ae, 0.6));
    head.position.y = 0.19;
    const sash = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 0.05, 14), matFn(0xb83c28, 0.7));
    sash.position.y = 0.1;
    g.add(body, head, sash);
  } else if (id === 'hanami-vase') {
    const vase = new T.Mesh(new T.CylinderGeometry(0.05, 0.072, 0.17, 16), matFn(0xe8d9cb, 0.4));
    vase.position.y = 0.085;
    const stem = new T.Mesh(new T.CylinderGeometry(0.008, 0.008, 0.15, 6), matFn(0x5b4232, 0.8));
    stem.position.y = 0.21;
    const bloom = new T.Mesh(new T.SphereGeometry(0.055, 10, 8), matFn(0xffb5c8, 0.75));
    bloom.position.set(0.02, 0.27, 0);
    g.add(vase, stem, bloom);
  } else if (id === 'yuzu-dish') {
    const dish = new T.Mesh(new T.CylinderGeometry(0.11, 0.07, 0.032, 18), matFn(0x365162, 0.35));
    dish.position.y = 0.016;
    const yuzu = new T.Mesh(new T.SphereGeometry(0.048, 12, 10), matFn(0xf2c94c, 0.6));
    yuzu.position.y = 0.055;
    g.add(dish, yuzu);
  } else if (id === 'pass-card' || id === 'autumn-card' || id === 'shrine-charm') {
    const label = id === 'autumn-card' ? 'Maple Lane' : id === 'shrine-charm' ? 'Harunoki Shrine' : 'Harunoki Pass';
    const back = new T.Mesh(new T.BoxGeometry(0.022, 0.3, 0.42), matFn(id === 'shrine-charm' ? 0x8f3928 : 0x4a3123, 0.78));
    const card = new T.Mesh(
      new T.PlaneGeometry(0.38, 0.26),
      new T.MeshStandardMaterial({ map: postcardTexture(label), roughness: 0.78 }),
    );
    card.position.x = -0.013;
    card.rotation.y = -Math.PI / 2;
    g.add(back, card);
  }
  return g;
}

export function buildHome({ scene, box, ground, state, streamer }) {
  const mats = new Map();
  const mat = (color, roughness = 0.78) => {
    const key = `${color}_${roughness}`;
    if (!mats.has(key)) mats.set(key, new T.MeshStandardMaterial({ color, roughness }));
    return mats.get(key);
  };
  const add = (parent, geo, material, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const m = new T.Mesh(geo, material.isMaterial ? material : mat(material));
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  // --- 1. Winter kotatsu around the window tea table (-1.86, 7.38) ---
  const kotatsu = new T.Group();
  const tx = -1.86, tz = 7.38;
  const qMat = new T.MeshStandardMaterial({ map: quiltTexture(), roughness: 0.94 });
  const skirt = add(kotatsu, new RoundedBoxGeometry(2.04, 0.74, 2.04, 3, 0.14), qMat, tx, 0.50, tz);
  skirt.castShadow = true;
  // Soft inner ember glow visible just along the bottom fold of the quilt (zero extra PointLight).
  const glowStrip = add(
    kotatsu,
    new T.BoxGeometry(1.76, 0.045, 1.76),
    new T.MeshStandardMaterial({ color: 0xff8c42, emissive: 0xff5a1a, emissiveIntensity: 0.85, roughness: 1 }),
    tx,
    0.155,
    tz,
  );
  glowStrip.castShadow = false;
  // Woven bamboo basket of mikan oranges on the kotatsu tabletop.
  const basketX = -2.26, basketZ = 7.66;
  add(kotatsu, new T.CylinderGeometry(0.22, 0.18, 0.06, 20), 0x8f6239, basketX, 0.975, basketZ);
  add(kotatsu, new T.CylinderGeometry(0.20, 0.19, 0.02, 20), 0x5f3e24, basketX, 0.995, basketZ);
  const mikanOffsets = [
    [0, 0.04, 0],
    [-0.08, 0.032, -0.05],
    [0.085, 0.032, -0.04],
    [-0.05, 0.032, 0.075],
    [0.07, 0.032, 0.07],
  ];
  for (const [ox, oy, oz] of mikanOffsets) {
    const o = add(kotatsu, new T.SphereGeometry(0.052, 12, 10), 0xed7b21, basketX + ox, 0.995 + oy, basketZ + oz);
    o.scale.set(1, 0.82, 1);
    add(kotatsu, new T.CylinderGeometry(0.008, 0.006, 0.014, 6), 0x3b6334, basketX + ox, 1.042 + oy, basketZ + oz);
  }
  kotatsu.visible = state.seasonIndex === 1;
  scene.add(kotatsu);

  // --- 2. Upstairs threshold slippers (by stair landing at [2.02, 4.22, 6.02]) ---
  const upY = 4.22;
  const thresholdMat = add(
    scene,
    new T.BoxGeometry(0.68, 0.025, 0.56),
    mat(0xbfa06c, 0.95),
    HOME_PLACES.slippers.x,
    upY + 0.02,
    HOME_PLACES.slippers.z,
  );
  thresholdMat.castShadow = false;
  const thresholdSlippers = new T.Group();
  for (const offZ of [-0.11, 0.11]) {
    const sole = add(thresholdSlippers, new RoundedBoxGeometry(0.28, 0.04, 0.125, 2, 0.02), 0x6f4b32, 0, 0.02, offZ);
    add(thresholdSlippers, new RoundedBoxGeometry(0.15, 0.048, 0.12, 2, 0.02), 0x2a4e62, -0.02, 0.044, offZ);
    sole.castShadow = false;
  }
  thresholdSlippers.position.set(HOME_PLACES.slippers.x, upY + 0.032, HOME_PLACES.slippers.z);
  thresholdSlippers.visible = !state.home?.slippersWorn;
  scene.add(thresholdSlippers);

  // --- 3. Weather-sensitive laundry line in the back kitchen garden ([6.8..11.6, 9.05]) ---
  const lx1 = 6.8, lx2 = 11.6, lz = 9.05;
  const ly1 = ground(lx1, lz), ly2 = ground(lx2, lz);
  box(lx1, ly1 + 0.98, lz, 0.1, 1.96, 0.1, 0x5c3c2e, true);
  box(lx2, ly2 + 0.98, lz, 0.1, 1.96, 0.1, 0x5c3c2e, true);
  const ropeCurve = new T.CatmullRomCurve3([
    new T.Vector3(lx1, ly1 + 1.82, lz),
    new T.Vector3((lx1 + lx2) / 2, (ly1 + ly2) / 2 + 1.62, lz),
    new T.Vector3(lx2, ly2 + 1.82, lz),
  ]);
  add(scene, new T.TubeGeometry(ropeCurve, 18, 0.014, 6, false), 0xa8926d, 0, 0, 0);
  const cloths = [];
  const clothSpecs = [
    { t: 0.18, w: 0.56, h: 0.66, color: 0xf1e6ca },
    { t: 0.39, w: 0.62, h: 0.82, color: 0x2a4d61 },
    { t: 0.62, w: 0.52, h: 0.64, color: 0xc26e52 },
    { t: 0.82, w: 0.44, h: 0.54, color: 0xe6d4a8 },
  ];
  for (const spec of clothSpecs) {
    const p = ropeCurve.getPoint(spec.t);
    const pivot = new T.Group();
    pivot.position.set(p.x, p.y, p.z);
    const cMat = new T.MeshStandardMaterial({ color: spec.color, roughness: 0.92, side: T.DoubleSide });
    const fabric = add(pivot, new T.PlaneGeometry(spec.w, spec.h), cMat, 0, -spec.h / 2 - 0.02, 0);
    fabric.castShadow = true;
    for (const px of [-spec.w * 0.3, spec.w * 0.3]) {
      add(pivot, new T.BoxGeometry(0.032, 0.075, 0.03), 0xb89058, px, 0.01, 0);
    }
    scene.add(pivot);
    cloths.push({ pivot, mat: cMat, dryColor: new T.Color(spec.color), wetColor: new T.Color(spec.color).multiplyScalar(0.58) });
  }

  // --- 4. Kitchen expansion stations (compact cedar side counter + tea bar matcha corner) ---
  // Fits flush at the north end of the service counter (x = 3.42, z ∈ [1.76, 3.30]).
  box(3.42, 0.45, 2.53, 1.02, 0.90, 1.54, 0x542f21, true);
  box(3.40, 0.92, 2.53, 1.12, 0.08, 1.60, 0x905336);
  const topY = 0.96;

  // 4a. Griddle pancakes (3.42, 0.96, 2.98)
  const griddle = new T.Group();
  griddle.position.set(HOME_PLACES.griddle.x, topY, HOME_PLACES.griddle.z);
  add(griddle, new T.BoxGeometry(0.46, 0.04, 0.46), 0x2c2827, 0, 0.02, 0);
  const batter = add(griddle, new T.CylinderGeometry(0.14, 0.14, 0.022, 18), 0xf3dfad, 0, 0.052, 0);
  const stackTop = add(griddle, new T.CylinderGeometry(0.135, 0.14, 0.036, 18), 0xd48e48, 0, 0.084, 0);
  const butterPat = add(griddle, new T.BoxGeometry(0.055, 0.022, 0.055), 0xffdb78, 0, 0.112, 0);
  scene.add(griddle);

  // 4b. Curry rice pot (3.42, 0.96, 2.42)
  const curryPot = new T.Group();
  curryPot.position.set(HOME_PLACES.curry.x, topY, HOME_PLACES.curry.z);
  add(curryPot, new T.CylinderGeometry(0.17, 0.155, 0.16, 20), 0x6b3a29, 0, 0.08, 0);
  const curryFill = add(curryPot, new T.CylinderGeometry(0.148, 0.148, 0.018, 18), 0xc47e34, 0, 0.162, 0);
  const curryLid = new T.Group();
  curryLid.position.set(0, 0.175, 0);
  add(curryLid, new T.CylinderGeometry(0.178, 0.178, 0.025, 20), 0x514742, 0, 0, 0);
  add(curryLid, new T.SphereGeometry(0.026, 8, 6), 0x3b332e, 0, 0.025, 0);
  curryPot.add(curryLid);
  scene.add(curryPot);

  // 4c. Omurice skillet (3.42, 0.96, 1.96)
  const omuPan = new T.Group();
  omuPan.position.set(HOME_PLACES.omurice.x, topY, HOME_PLACES.omurice.z);
  add(omuPan, new T.CylinderGeometry(0.16, 0.145, 0.055, 18), 0x32302e, 0, 0.028, 0);
  add(omuPan, new T.BoxGeometry(0.22, 0.022, 0.035), 0x5d3d28, -0.22, 0.055, 0, 0, 0, -0.22);
  const riceMound = add(omuPan, new T.SphereGeometry(0.115, 14, 10), 0xda6948, 0, 0.06, 0);
  riceMound.scale.set(1.1, 0.45, 0.8);
  const eggFold = add(omuPan, new T.SphereGeometry(0.125, 14, 10), 0xf6cf55, 0, 0.072, 0);
  eggFold.scale.set(1.15, 0.48, 0.82);
  const ketchupSwirl = add(omuPan, new T.BoxGeometry(0.11, 0.012, 0.022), 0xb82e24, 0, 0.125, 0);
  scene.add(omuPan);

  // 4d. Whisked matcha station on north end of west tea bar (-2.05, 1.005, 3.22)
  const matchaSet = new T.Group();
  matchaSet.position.set(HOME_PLACES.matcha.x, 1.005, HOME_PLACES.matcha.z);
  add(matchaSet, new T.CylinderGeometry(0.095, 0.072, 0.11, 20), 0x2b3c39, 0, 0.055, 0);
  const matchaLiquid = add(matchaSet, new T.CylinderGeometry(0.082, 0.082, 0.012, 18), 0x4c7c32, 0, 0.112, 0);
  add(matchaSet, new T.CylinderGeometry(0.048, 0.048, 0.095, 14), 0x3f6944, -0.17, 0.048, -0.06); // matcha tin
  add(matchaSet, new T.CylinderGeometry(0.032, 0.018, 0.08, 12), 0xdcb97b, 0.15, 0.04, 0.06); // bamboo whisk
  scene.add(matchaSet);

  // --- 4e. Record player beside the counter shelves & Japanese village radio on tea bar ---
  const recordPlayer = new T.Group();
  recordPlayer.position.set(HOME_PLACES.recordPlayer.x, 1.18, HOME_PLACES.recordPlayer.z);
  add(recordPlayer, new T.BoxGeometry(0.42, 0.09, 0.38), 0x5c3824, 0, 0.045, 0);
  const vinylDisc = add(recordPlayer, new T.CylinderGeometry(0.145, 0.145, 0.012, 24), 0x1c1c1e, -0.02, 0.098, 0);
  add(vinylDisc, new T.CylinderGeometry(0.046, 0.046, 0.014, 16), 0xc75438, 0, 0.002, 0);
  add(recordPlayer, new T.BoxGeometry(0.18, 0.012, 0.018), 0xb8a172, 0.10, 0.12, 0.06, 0, 0.45, 0);
  scene.add(recordPlayer);

  const radioSet = new T.Group();
  radioSet.position.set(HOME_PLACES.radio.x, 1.005, HOME_PLACES.radio.z);
  add(radioSet, new RoundedBoxGeometry(0.28, 0.22, 0.18, 2, 0.02), 0x6b452d, 0, 0.11, 0);
  const radioDial = add(
    radioSet,
    new T.BoxGeometry(0.012, 0.07, 0.12),
    new T.MeshStandardMaterial({ color: 0xffe4ad, emissive: 0xffb14d, emissiveIntensity: 0.2 }),
    0.142,
    0.145,
    0,
  );
  add(radioSet, new T.CylinderGeometry(0.022, 0.022, 0.02, 12), 0x2a2422, 0.146, 0.06, -0.045, 0, 0, Math.PI / 2);
  add(radioSet, new T.CylinderGeometry(0.022, 0.022, 0.02, 12), 0x2a2422, 0.146, 0.06, 0.045, 0, 0, Math.PI / 2);
  scene.add(radioSet);

  // --- 5. Dedicated upstairs shelf & postcard wall rail (east wall x = 4.10..4.26, z = 7.7/8.5/9.3) ---
  const shelfY = upY + 0.96;
  const railY = upY + 1.56;
  box(4.10, shelfY, 8.5, 0.34, 0.055, 2.35, 0x7c4a31);
  box(4.24, railY - 0.13, 8.5, 0.055, 0.045, 2.35, 0x543326);
  const shelfMounts = HOME_PLACES.shelfSlots.map(({ x, z }) => {
    const pad = add(scene, new T.CylinderGeometry(0.11, 0.11, 0.012, 16), 0x3d2a20, x, shelfY + 0.034, z);
    pad.castShadow = false;
    const holder = new T.Group();
    holder.position.set(x, shelfY + 0.04, z);
    scene.add(holder);
    return { holder, key: null };
  });
  const wallMounts = HOME_PLACES.wallSlots.map(({ x, z }) => {
    const pin = add(scene, new T.BoxGeometry(0.03, 0.045, 0.045), 0xb48a54, x - 0.01, railY + 0.215, z);
    pin.castShadow = false;
    const holder = new T.Group();
    holder.position.set(x, railY + 0.04, z);
    scene.add(holder);
    return { holder, key: null };
  });

  function syncVisuals(curState) {
    const h = curState.home;
    const k = h.kitchen;
    kotatsu.visible = curState.seasonIndex === 1;
    thresholdSlippers.visible = !h.slippersWorn;

    const showCloth = h.laundry !== 'brought_in';
    const isDamp = h.laundry === 'damp';
    for (const c of cloths) {
      c.pivot.visible = showCloth;
      c.mat.color.copy(isDamp ? c.wetColor : c.dryColor);
    }

    batter.visible = k.griddle >= 1;
    batter.material.color.set(k.griddle >= 2 ? 0xdca052 : 0xf3dfad);
    stackTop.visible = k.griddle >= 2;
    butterPat.visible = k.griddle >= 2;

    curryFill.visible = k.curry >= 1;
    curryFill.material.color.set(k.curry === 1 ? 0xdfa24a : 0x99521a);
    curryLid.visible = k.curry === 0;

    riceMound.visible = k.omurice === 1;
    eggFold.visible = k.omurice >= 2;
    ketchupSwirl.visible = k.omurice >= 2;

    matchaLiquid.visible = k.matcha >= 1;
    matchaLiquid.material.color.set(k.matcha === 1 ? 0x3b6928 : k.matcha === 2 ? 0x4f7f38 : 0x84b862);

    h.decor.shelf.forEach((itemId, i) => {
      const m = shelfMounts[i];
      if (!m || m.key === itemId) return;
      m.holder.clear();
      m.key = itemId;
      if (itemId) m.holder.add(makeDecorMesh(itemId, mat));
    });
    h.decor.wall.forEach((itemId, i) => {
      const m = wallMounts[i];
      if (!m || m.key === itemId) return;
      m.holder.clear();
      m.key = itemId;
      if (itemId) m.holder.add(makeDecorMesh(itemId, mat));
    });
  }
  syncVisuals(state);

  let wasWet = false;
  function update(time, curState, weather) {
    const cafeActive = streamer ? streamer.isSectorActive('cafe') : true;
    const wet = weather.rain > 0.15 || weather.snow > 0;
    const h = curState.home;
    if (h.laundry === 'hung' && wet) {
      h.laundry = 'damp';
      syncVisuals(curState);
    } else if (h.laundry === 'damp' && !wet && weather.rain < 0.05) {
      h.laundry = 'hung';
      syncVisuals(curState);
    }
    wasWet = wet;
    if (!cafeActive) return;
    if (h.laundry !== 'brought_in') {
      const gust = 0.08 + weather.wind * 0.28;
      cloths.forEach((c, i) => {
        c.pivot.rotation.x = Math.sin(time * (1.8 + weather.wind * 1.4) + i * 1.1) * gust;
      });
    }
    if (kotatsu.visible) {
      glowStrip.material.emissiveIntensity = 0.72 + 0.14 * Math.sin(time * 2.1);
    }
    if (curState.audio?.record && curState.audio.record !== 'off') {
      vinylDisc.rotation.y += 0.045;
    }
    radioDial.material.emissiveIntensity = curState.audio?.radioOn ? 1.55 + 0.15 * Math.sin(time * 3.1) : 0.12;
  }

  function cycleDecor(curState, zone, slotIndex, persist, announce, play) {
    const owned = (curState.home.decorOwned || []).filter((id) => DECOR_ITEMS[id]?.kind === zone);
    const options = [null, ...owned];
    const current = curState.home.decor[zone][slotIndex] ?? null;
    const next = options[(options.indexOf(current) + 1) % options.length];
    curState.home.decor[zone][slotIndex] = next;
    syncVisuals(curState);
    play?.('ui');
    announce?.(
      next
        ? `Placed ${DECOR_ITEMS[next].label} on ${zone === 'shelf' ? 'shelf' : 'wall'} slot ${slotIndex + 1}`
        : `Cleared ${zone === 'shelf' ? 'shelf' : 'wall'} slot ${slotIndex + 1}`,
    );
    persist?.();
  }

  function getInteractable({ x, z, floor, curState, announce, play, persist, syncGuide, onRecord, onRadio }) {
    const h = curState.home;
    const k = h.kitchen;
    if (floor === 'upstairs') {
      if (Math.hypot(x - HOME_PLACES.slippers.x, z - HOME_PLACES.slippers.z) < 1.10) {
        return {
          prompt: h.slippersWorn ? 'E  ·  Leave slippers at the threshold' : 'E  ·  Slip on house slippers',
          action: () => {
            h.slippersWorn = !h.slippersWorn;
            syncVisuals(curState);
            play?.('step-wood');
            announce?.(h.slippersWorn ? 'Slipped on the warm felt slippers' : 'Set the slippers neatly by the stairs');
            persist?.();
          },
        };
      }
      if (x > 3.0 && z > 7.1 && z < 9.9) {
        let best = 0;
        let bestD = Infinity;
        HOME_PLACES.shelfSlots.forEach((s, i) => {
          const d = Math.abs(z - s.z);
          if (d < bestD) { bestD = d; best = i; }
        });
        // Alternate gently: standing closer south-east near rail vs lower shelf uses shelf/wall slots cleanly.
        const slot = best + 1;
        const shelfItem = h.decor.shelf[best];
        const wallItem = h.decor.wall[best];
        return {
          prompt: `E  ·  Shelf slot ${slot} (${shelfItem ? DECOR_ITEMS[shelfItem].label : 'empty'})     L  ·  Wall slot ${slot} (${wallItem ? DECOR_ITEMS[wallItem].label : 'empty'})`,
          action: () => cycleDecor(curState, 'shelf', best, persist, announce, play),
          altWall: () => cycleDecor(curState, 'wall', best, persist, announce, play),
        };
      }
      return null;
    }

    // Back garden laundry line.
    if (z > 8.3 && z < 10.0 && x > 6.3 && x < 12.0) {
      return {
        prompt:
          h.laundry === 'brought_in'
            ? 'E  ·  Hang out the laundry'
            : h.laundry === 'damp'
              ? 'E  ·  Bring in the damp laundry'
              : 'E  ·  Bring in the laundry',
        action: () => {
          if (h.laundry === 'brought_in') {
            h.laundry = wasWet ? 'damp' : 'hung';
            announce?.('Hung the linen out in the valley air');
          } else {
            const damp = h.laundry === 'damp';
            h.laundry = 'brought_in';
            announce?.(damp ? 'Brought the damp towels inside to dry by the stove' : 'Folded the dry towels inside');
          }
          syncVisuals(curState);
          play?.('paper');
          persist?.();
        },
      };
    }

    // Record player beside counter shelves (cycles off → jazz → guitar → off).
    if (Math.hypot(x - HOME_PLACES.recordPlayer.x, z - HOME_PLACES.recordPlayer.z) < 1.25) {
      const rec = curState.audio?.record || 'off';
      const curMeta = RECORD_TRACKS.find((t) => t.id === rec) || RECORD_TRACKS[0];
      return {
        prompt: `E  ·  Record player (${curMeta.label})`,
        action: () => {
          const idx = RECORD_TRACKS.findIndex((t) => t.id === rec);
          const next = RECORD_TRACKS[(idx + 1) % RECORD_TRACKS.length];
          curState.audio.record = next.id;
          onRecord?.(next.id);
          play?.('ui');
          announce?.(next.id === 'off' ? 'Lifted the needle · Ambience only' : `Spinning: ${next.label}`);
          persist?.();
        },
      };
    }

    // Tabletop Japanese village radio (subtitled bulletins, readable muted).
    if (Math.hypot(x - HOME_PLACES.radio.x, z - HOME_PLACES.radio.z) < 1.35) {
      return {
        prompt: curState.audio?.radioOn ? 'E  ·  Tune next radio bulletin     L  ·  Turn radio off' : 'E  ·  Turn on village radio',
        action: () => {
          const bulletins = buildBulletins(curState);
          if (!curState.audio.radioOn) {
            curState.audio.radioOn = true;
            curState.audio.radioIndex = 0;
          } else {
            curState.audio.radioIndex = (curState.audio.radioIndex + 1) % bulletins.length;
          }
          const b = bulletins[curState.audio.radioIndex];
          onRadio?.(b);
          persist?.();
        },
        altWall: () => {
          curState.audio.radioOn = false;
          onRadio?.(null);
          play?.('ui');
          announce?.('Village radio clicked off');
          persist?.();
        },
      };
    }

    // Kitchen expansion stations (forgiving, zero timers, zero burnt meals).
    if (x > 1.7 && x < 4.2 && z > 1.55 && z < 3.38) {
      const stations = [
        { id: 'griddle', z: HOME_PLACES.griddle.z, key: 'griddle', inv: 'pancakes', labels: ['Pour pancake batter', 'Flip pancakes gently', 'Plate warm pancakes'], notes: ['Batter sizzles softly on the iron griddle', 'Flipped golden — plate whenever you like', 'Warm pancakes added to your pantry'], sounds: ['scoop', 'scoop', 'serve'] },
        { id: 'curry', z: HOME_PLACES.curry.z, key: 'curry', inv: 'curry', labels: ['Simmer vegetables for curry', 'Stir in curry roux', 'Bowl hot curry rice'], notes: ['Carrots and potatoes simmer gently', 'Rich curry thickens in the pot', 'Hot curry rice added to your pantry'], sounds: ['soup', 'soup', 'serve'] },
        { id: 'omurice', z: HOME_PLACES.omurice.z, key: 'omurice', inv: 'omurice', labels: ['Warm ketchup rice', 'Fold soft omelette', 'Plate omurice'], notes: ['Warm ketchup rice fills the skillet', 'Soft yellow omelette folded over top', 'Omurice plate added to your pantry'], sounds: ['scoop', 'scoop', 'serve'] },
      ];
      const st = stations.reduce((a, b) => (Math.abs(z - a.z) <= Math.abs(z - b.z) ? a : b));
      return {
        prompt: `E  ·  ${st.labels[k[st.key]]}`,
        action: () => {
          if (k[st.key] < 2) {
            k[st.key] += 1;
            play?.(st.sounds[k[st.key] - 1]);
            announce?.(st.notes[k[st.key] - 1]);
          } else {
            k[st.key] = 0;
            curState.inventory[st.inv] = (curState.inventory[st.inv] || 0) + 1;
            play?.('serve');
            announce?.(st.notes[2]);
            syncGuide?.();
          }
          syncVisuals(curState);
          persist?.();
        },
      };
    }
    if (Math.hypot(x - HOME_PLACES.matcha.x, z - HOME_PLACES.matcha.z) < 1.55) {
      const labels = ['Sift matcha powder', 'Add warm water', 'Whisk matcha until frothy'];
      return {
        prompt: `E  ·  ${labels[k.matcha]}`,
        action: () => {
          if (k.matcha < 2) {
            k.matcha += 1;
            play?.(k.matcha === 1 ? 'scoop' : 'water');
            announce?.(k.matcha === 1 ? 'Fine jade matcha sifted into the bowl' : 'Warm water poured around the rim');
          } else {
            k.matcha = 0;
            curState.inventory.matcha = (curState.inventory.matcha || 0) + 1;
            play?.('serve');
            announce?.('Whisked matcha added to your pantry');
            syncGuide?.();
          }
          syncVisuals(curState);
          persist?.();
        },
      };
    }
    return null;
  }

  return {
    update,
    sync: syncVisuals,
    getInteractable,
  };
}
