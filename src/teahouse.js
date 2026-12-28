import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const wood = 0x845b43,
  beam = 0x543326;
const half = Math.PI / 2;
function painted(w, h, color, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext('2d');
  c.fillStyle = color;
  c.fillRect(0, 0, w, h);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  paint(c);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
function vertical(c, text, x, y, size, color) {
  c.fillStyle = color;
  c.font = 'bold ' + size + 'px "Hiragino Mincho ProN","Yu Mincho",serif';
  Array.from(text).forEach((glyph, i) => c.fillText(glyph, x, y + i * size * 1.1));
}
function waves(c, y, w, h, r, ink) {
  c.strokeStyle = ink;
  c.lineWidth = 2;
  for (let j = 0; j < h; j++) {
    for (let x = (j % 2) * r; x <= w + r; x += 2 * r) {
      for (let i = 1; i <= 4; i++) {
        c.beginPath();
        c.arc(x, y + j * r * 0.6, (r * i) / 4, Math.PI, Math.PI * 2);
        c.stroke();
      }
    }
  }
}
// A sun between two ridges. Used on the split curtain and the window bar.
function crest(c, x, y, r) {
  c.save();
  c.translate(x, y);
  c.scale(r / 100, r / 100);
  c.lineWidth = 6;
  c.strokeStyle = '#ffe9b5';
  c.beginPath();
  c.arc(0, 0, 96, 0, Math.PI * 2);
  c.stroke();
  c.clip();
  c.fillStyle = '#e67c4e';
  c.beginPath();
  c.arc(23, -38, 23, 0, Math.PI * 2);
  c.fill();
  c.lineWidth = 11;
  c.beginPath();
  c.moveTo(-110, 46);
  c.lineTo(-25, -34);
  c.lineTo(51, 45);
  c.moveTo(8, -1);
  c.lineTo(38, -16);
  c.lineTo(106, 35);
  c.stroke();
  waves(c, 67, 200, 5, 26, '#ffe9b5');
  c.scale(-1, 1);
  waves(c, 67, 200, 5, 26, '#ffe9b5');
  c.restore();
}
export function norenPrint(panel) {
  return painted(512, 384, '#214858', (c) => {
    waves(c, 342, 512, 5, 32, '#a1c6bb');
    if (panel === 0) {
      vertical(c, '喫', 154, 176, 170, '#ffebc0');
      vertical(c, '茶', 358, 176, 170, '#ffebc0');
    }
    if (Math.abs(panel) === 1) crest(c, 256, 163, 103);
    for (let x = 0; x < 512; x += 32) {
      const fold = c.createLinearGradient(x, 0, x + 32, 0);
      fold.addColorStop(0, '#0d182400');
      fold.addColorStop(0.57, '#0d18242a');
      fold.addColorStop(1, '#0d182400');
      c.fillStyle = fold;
      c.fillRect(x, 0, 32, 384);
    }
  });
}
function inkScroll() {
  return painted(384, 768, '#eed6a8', (c) => {
    c.fillStyle = '#c75138';
    c.beginPath();
    c.arc(228, 318, 75, 0, 2 * Math.PI);
    c.fill();
    for (let i = 0; i < 5; i++) {
      c.fillStyle = ['#bca985', '#939684', '#676e61', '#425352', '#253934'][i];
      c.beginPath();
      c.moveTo(0, 768);
      for (let x = 0; x <= 384; x += 4)
        c.lineTo(
          x,
          393 + i * 74 + Math.sin(x * 0.013 + 2 * i) * 59 + Math.sin(x * 0.04 + i) * 12 + Math.sin(x * 73) * 3,
        );
      c.lineTo(384, 768);
      c.fill();
    }
    for (let j = 0; j < 12; j++) {
      const x = 14 + 29 * j,
        y = 651 + 50 * Math.sin(j * 0.54);
      for (let k = 0; k < 6; k++) {
        const v = y - k * 18,
          r = (7 - k) * 4;
        c.beginPath();
        c.moveTo(x - r, v);
        c.lineTo(x, v - 45);
        c.lineTo(x + r, v);
        c.fill();
      }
    }
    vertical(c, '山の朝', 75, 64, 47, '#3f362f');
    c.fillStyle = '#b54528';
    c.fillRect(59, 205, 33, 33);
    vertical(c, '春', 75, 223, 25, '#edcf92');
  });
}
function lanternMap(red) {
  return painted(1024, 512, red ? '#c84021' : '#ffc777', (c) => {
    for (let y = 0; y < 512; y += 16) {
      c.fillStyle = '#57271876';
      c.fillRect(0, y, 1024, 3);
      c.fillStyle = '#ffefd455';
      c.fillRect(0, y + 3, 1024, 2);
    }
    for (const x of [0, 512, 1024]) {
      vertical(c, red ? '喫茶' : '珈琲', x, 194, 115, red ? '#fff4c6' : '#452318');
    }
  });
}

// Bake soft contact shadows into the existing floor pass. Canvas Y follows +Z.
export function cafeFloorAO(width, depth, centerZ) {
  const map = painted(512, 512, '#fff', c => {
    c.translate(256,256);
    c.scale(512/width,512/depth);
    c.translate(0,-centerZ);
    for (const [x,z,w,d] of [
      [-2.1,4.41,.92,2.75], [-1.17,3.87,.45,.44], [-1.17,4.97,.45,.44],
      [.4,8.94,.58,.52], [.4,9.79,1.23,.72], [1.69,9.78,.94,.69], [-.64,9.74,.4,.4],
    ]) {
      c.save();
      c.translate(x,z);
      c.scale(w,d);
      const shade = c.createRadialGradient(0,0,.16,0,0,1);
      shade.addColorStop(0,'rgba(0,0,0,.67)');
      shade.addColorStop(1,'rgba(0,0,0,0)');
      c.fillStyle = shade;
      c.fillRect(-1,-1,2,2);
      c.restore();
    }
  });
  map.colorSpace = T.NoColorSpace;
  return map;
}

export function furnish(scene, box, cafeFallback) {
  function panel(map, x, y, z, w, h, angle = 0, light = 0.35) {
    const m = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshStandardMaterial({
        map,
        emissiveMap: map,
        emissive: 0xffffff,
        emissiveIntensity: light,
        roughness: 1,
      }),
    );
    m.rotation.y = angle;
    m.position.set(x, y, z);
    scene.add(m);
    return m;
  }
  const lanterns = [lanternMap(false), lanternMap(true)];
  function lantern(x, y, z, r, red) {
    const map = lanterns[+red];
    const points = [
      [0.52, -1.53],
      [0.84, -1.34],
      [0.97, -1.12],
      [1, -0.81],
      [1, 0.81],
      [0.97, 1.12],
      [0.84, 1.34],
      [0.52, 1.53],
    ];
    const shape = new T.LatheGeometry(
      points.map(([w, h]) => new T.Vector2(w * r, h * r)),
      32,
    );
    // Equal spacing along the paper, including the tightly spaced shoulder rings.
    const { uv, position } = shape.attributes;
    for (let i = 0; i < uv.count; i++) uv.setY(i, 0.5 + position.getY(i) / (3.06 * r));
    const lamp = new T.Mesh(
      shape,
      new T.MeshStandardMaterial({
        map,
        emissiveMap: map,
        emissive: 0xffffff,
        emissiveIntensity: red ? 1.1 : 1.55,
      }),
    );
    if (!red) lamp.rotation.y = -half;
    scene.add(lamp);
    lamp.position.set(x, y, z);
    for (const side of [-1, 1]) {
      const ring = new T.Mesh(
        new T.CylinderGeometry(0.61 * r, 0.61 * r, 0.18 * r, 24),
        new T.MeshStandardMaterial({ color: 0x301d1a }),
      );
      ring.position.set(x, y + side * r * 1.55, z);
      scene.add(ring);
    }
    box(x, (y + 3.91) / 2, z, 0.019, 3.91 - y, 0.019, beam);
  }

  // Tenoned posts, cross rails and a narrow clerestory over the tea window.
  for (const z of [1.94, 5.02, 8.05, 10.21]) box(4.15, 2, z, 0.2, 4, 0.17, beam);
  for (const y of [0.26, 1.13, 3.22, 3.75]) box(4.14, y, 6, 0.17, 0.14, 8.67, beam);
  for (const x of [-4.17, -0.61, 4.15]) box(x, 2, 10.21, 0.2, 4, 0.22, beam);
  for (const y of [0.24, 3.23, 3.76]) box(0, y, 10.2, 8.62, 0.17, 0.18, beam);
  for (const y of [3.35, 3.82]) box(-4.18, y, 6, 0.17, 0.14, 8.7, beam);
  const lattice = painted(1024, 128, '#ffda92', (c) => {
    c.lineWidth = 6;
    c.strokeStyle = '#613c28';
    for (let x = 0; x <= 1024; x += 64) {
      c.strokeRect(x, 0, 64, 128);
      c.beginPath();
      c.moveTo(x, 64);
      c.lineTo(x + 32, 10);
      c.lineTo(x + 64, 64);
      c.lineTo(x + 32, 118);
      c.closePath();
      c.stroke();
    }
  });
  for (const side of [-1, 1]) panel(lattice, side * 4.13, 3.53, 6, 8.54, 0.48, -side * half, 0.6);
  panel(lattice, 0, 3.52, 10.17, 8.32, 0.46, Math.PI, 0.53);
  for (const z of [2.63, 9.34]) box(-4.15, 2.14, z, 0.18, 2.36, 0.14, beam);
  // Menu boards in the order a guest reads them, starting on the right.
  box(4.085, 2.24, 3.51, 0.21, 1.77, 2.73, beam);
  const items = [
    ['珈琲', '四百円'],
    ['抹茶', '五百円'],
    ['煎茶', '三百円'],
    ['おにぎり', '二百円'],
    ['団子', '三百円'],
    ['羊羹', '三百円'],
  ];
  items.forEach(([name, price], i) => {
    const z = 4.58 - i * 0.426;
    const map = painted(180, 768, i % 2 ? '#eac488' : '#f4d293', (c) => {
      for (let k = 0; k < 180; k += 4) {
        c.strokeStyle = 'rgba(132,70,28,' + (0.065 + 0.038 * Math.cos(k)) + ')';
        c.beginPath();
        c.moveTo(k, 0);
        c.quadraticCurveTo(k + 14, 310, k, 768);
        c.stroke();
      }
      c.fillStyle = '#6c482c';
      c.beginPath();
      c.arc(90, 41, 9, 0, Math.PI * 2);
      c.fill();
      vertical(c, name, 90, 136, 87, '#3e271b');
      vertical(c, price, 90, 553, 52, '#8e3322');
    });
    box(3.95, 2.24, z, 0.075, 1.45, 0.35, wood);
    panel(map, 3.91, 2.24, z, 0.342, 1.44, -half, 0.42);
  });
  lantern(3.21, 2.61, 7.56, 0.253, false);
  for (const x of [-3.28, 3.28]) lantern(x, 2.47, 0.62, 0.255, true);
  // Front eave beam, slatted sidelights and the bench out on the veranda.
  box(0, 4.15, 0.83, 8.92, 0.22, 0.22, beam);
  for (const side of [-1, 1]) {
    box(3.6 * side, 1.83, 1.45, 1.28, 2.26, 0.04, beam);
    const lightbox = painted(256, 512, '#f1aa57', (c) => {
      c.fillStyle = '#572c1f';
      for (let x = 0; x < 256; x += 25) c.fillRect(x, 0, 8, 512);
      for (let y = 0; y < 512; y += 101) c.fillRect(0, y, 256, 9);
    });
    panel(lightbox, 3.6 * side, 1.84, 1.42, 1.17, 2.1, Math.PI, 0.65);
    for (const y of [0.73, 2.97]) box(3.6 * side, y, 1.39, 1.32, 0.092, 0.12, wood);
    box(4.21 * side, 3.94, 0.05, 0.45, 0.24, 1.1, beam);
    box(4.21 * side, 3.94, -0.512, 0.27, 0.13, 0.03, 0xbc894b);
  }
  box(-3.75, 0.49, -1.22, 0.64, 0.105, 2.19, wood, true);
  for (const z of [-0.46, -2]) box(-3.75, 0.264, z, 0.47, 0.41, 0.16, beam);
  box(-3.75, 0.567, -1.22, 0.59, 0.057, 2.14, 0x9d3b32);
  // Hand-lettered specials board with a little rice ball illustration.
  const board = painted(384, 512, '#24413a', (c) => {
    c.fillStyle = '#ffeac1';
    c.font = 'bold 51px serif';
    c.fillText('本日の品', 192, 70);
    c.fillRect(35, 115, 314, 3);
    c.beginPath();
    c.moveTo(101, 296);
    c.quadraticCurveTo(158, 119, 215, 162);
    c.quadraticCurveTo(332, 289, 267, 311);
    c.quadraticCurveTo(82, 330, 101, 296);
    c.fill();
    c.fillStyle = '#182123';
    c.fillRect(159, 235, 64, 87);
    c.fillStyle = '#ffeac1';
    c.font = '43px serif';
    c.fillText('おにぎり', 192, 391);
    c.fillStyle = '#ffad78';
    c.font = '35px serif';
    c.fillText('二百円', 192, 455);
  });
  box(3, 0.81, -1.86, 0.98, 1.28, 0.094, wood, true);
  panel(board, 3, 0.81, -1.914, 0.84, 1.15, Math.PI, 0.75);
  for (const x of [2.57, 3.43]) box(x, 0.54, -1.72, 0.08, 1.06, 0.12, beam).rotation.x = -0.35;
  // Tea bar fascia and a woven indigo runner.
  for (let j = 0; j < 23; j++) cafeFallback.add(box(-1.67, 0.54, 2.79 + j * 0.147, 0.041, 0.74, 0.048, wood));
  const run = painted(1024, 256, '#214655', (c) => {
    waves(c, 218, 1024, 5, 24, '#97b7ab');
    waves(c, 26, 1024, 4, 24, '#97b7ab');
  });
  panel(run, -2.08, 1.008, 4.48, 3.15, 0.61, half).rotation.set(-half, 0, -half);
  const banner = painted(512, 384, '#1b4350', (c) => {
    crest(c, 256, 159, 120);
    waves(c, 344, 512, 5, 30, '#b5ccba');
  });
  panel(banner, -1.63, 0.598, 4.45, 0.87, 0.66, half);
  const scroll = inkScroll();
  for (const [x, z, a] of [
    [-1.49, 10.17, Math.PI],
    [4.08, 9.09, -half],
  ]) {
    const s = new T.Group();
    scene.add(s);
    s.position.set(x, 2.03, z);
    s.rotation.y = a;
    const mat = panel(scroll, 0, 0, 0.025, 0.75, 1.53);
    s.add(mat);
    const cloth = panel(run, 0, 0, 0, 1.01, 2.19);
    s.add(cloth);
    for (const y of [-1.1, 1.1]) s.add(box(0, y, 0, 1.15, 0.05, 0.07, beam));
  }
  // A narrow shoji-side bench plus a woven mat below the window table.
  cafeFallback.add(box(1.79, 0.34, 9.77, 4.32, 0.43, 0.78, wood, true));
  // Make all solid furniture visible even while the detailed models stream in.
  for (const [x,z,size,color] of [[-1.17,3.87,.4,0x344b3a],[-1.17,4.97,.4,0x344b3a],[.4,8.94,.74,wood]]) {
    cafeFallback.add(box(x,.80,z,size,.08,size,color,true),box(x,.44,z,.11,.64,.11,beam));
  }
  const tatami = painted(512, 512, '#d5b777', (c) => {
    for (let y = 0; y < 512; y += 4) {
      c.fillStyle = y % 12 ? '#b29a61' : '#ac955e';
      c.fillRect(0, y, 512, 1);
    }
    for (const x of [0, 252, 503]) {
      c.fillStyle = '#2b5047';
      c.fillRect(x, 0, 9, 512);
      for (let y = 0; y < 512; y += 9) {
        c.fillStyle = '#cdb578';
        c.fillRect(x + 4, y, 2, 3);
      }
    }
  });
  panel(tatami, -1.91, 0.129, 7.52, 2.9, 2.62, 0, 0.08).rotation.x = -half;
  const padGeo = new RoundedBoxGeometry(0.66, 0.115, 0.61, 3, 0.055);
  for (const [x, y, z, col] of [
    [0.38, 0.61, 9.74, 0x344b5a],
    [1.76, 0.61, 9.74, 0x9f3f28],
    [3.11, 0.61, 9.74, 0x344b5a],
    [-0.87, 0.19, 7.52, 0x963831],
    [-2.97, 0.19, 7.43, 0x274553],
  ]) {
    const pad = new T.Mesh(padGeo, new T.MeshStandardMaterial({ color: col, roughness: 1 }));
    pad.position.set(x, y, z);
    pad.rotation.y = x * 0.082;
    (z > 9 ? cafeFallback : scene).add(pad);
  }
}
