import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const wool = 0x293654,
  navy = 0x192339,
  pine = 0x20534a,
  sage = 0x526b48,
  earth = 0x8b6244,
  slate = 0x3b4d5a,
  terracotta = 0xb5593b;
const linen = 0xf3d297,
  cherry = 0xb73827,
  leather = 0x87452d,
  gold = 0xe9a750;
const skin = 0xe79b72,
  hair = 0x342124,
  warmHair = 0x45292a;
const sphere = new T.SphereGeometry(1, 24, 16);
const paints = new Map();
function matte(color) {
  if (color.isMaterial) return color;
  if (!paints.has(color)) {
    const m = new T.MeshLambertMaterial({ color, emissive: color, emissiveIntensity: 0.21, side: T.DoubleSide });
    paints.set(color, m);
  }
  return paints.get(color);
}
function put(parent, object, x = 0, y = 0, z = 0) {
  object.position.set(x, y, z);
  parent.add(object);
  return object;
}
function joint(parent, ...xyz) {
  return put(parent, new T.Group(), ...xyz);
}
function piece(parent, g, c, ...xyz) {
  const part = put(parent, new T.Mesh(g, matte(c)), ...xyz);
  part.receiveShadow = true;
  return part;
}
function oval(parent, c, x, y, z, a, b, d) {
  const part = piece(parent, sphere, c, x, y, z);
  part.scale.set(a, b, d);
  return part;
}
function cord(parent, c, r, points) {
  const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
  return piece(parent, new T.TubeGeometry(curve, 16, r, 8), c);
}

// Cross sections in metres, from hem to collar. The optional arc cuts a front
// panel out of a garment, with its own repeatable UVs for printed cotton.
function tailor(parent, c, rows, arc = Math.PI, fold = 0) {
  const xyz = [],
    uv = [],
    index = [],
    count = 40;
  const low = rows[0][0],
    high = rows.at(-1)[0];
  rows.forEach(([y, rx, rz, oz = 0, ox = 0], i) => {
    for (let j = 0; j <= count; j++) {
      const a = arc * ((j / count) * 2 - 1);
      const dr = 1 + (fold * Math.cos(14 * a) * (high - y)) / (high - low);
      xyz.push(ox + Math.sin(a) * rx * dr, y, oz + Math.cos(a) * rz * dr);
      uv.push(j / count, (y - low) / (high - low));
      const k = i * (count + 1) + j;
      if (i && j) index.push(k - count - 2, k - count - 1, k, k - count - 2, k, k - 1);
    }
  });
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return piece(parent, geo, c);
}
function fabric(w, h, paint) {
  const cloth = document.createElement('canvas');
  cloth.width = w;
  cloth.height = h;
  paint(cloth.getContext('2d'));
  const map = new T.CanvasTexture(cloth);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return new T.MeshLambertMaterial({
    map,
    side: T.DoubleSide,
    emissiveMap: map,
    emissive: 0xffffff,
    emissiveIntensity: 0.28,
  });
}

// Facial painting follows the curved cheek mesh. Both expressions share
// the same skin gradients, so blinking only changes the lids and the smile.
function portrait(closed, driver) {
  return fabric(1024, 400, (c) => {
    const blush = driver ? '#ee996b' : '#eb9264';
    c.fillStyle = blush;
    c.fillRect(0, 0, 1024, 400);
    const grad = c.createRadialGradient(512, 224, 36, 512, 224, 256);
    grad.addColorStop(0, '#ffcc94');
    grad.addColorStop(0.47, '#f8b486');
    grad.addColorStop(1, '#b76651');
    c.fillStyle = grad;
    c.fillRect(0, 0, 1024, 400);
    function oval2(x, y, w, h, color) {
      c.fillStyle = color;
      c.beginPath();
      c.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
      c.fill();
    }
    function curve(color, width, ...p) {
      c.beginPath();
      c.moveTo(p[0], p[1]);
      c.quadraticCurveTo(...p.slice(2));
      c.strokeStyle = color;
      c.lineWidth = width;
      c.lineCap = 'round';
      c.stroke();
    }
    for (const s of [-1, 1]) {
      c.save();
      c.translate(512, 0);
      c.scale(s, 1);
      const cheek = c.createRadialGradient(91, 277, 2, 91, 277, 52);
      cheek.addColorStop(0, '#dc624dab');
      cheek.addColorStop(1, '#ea654000');
      oval2(91, 277, 60, 37, cheek);
      curve('#5a3029', 8, 35, 199, 59, 183, 94, 197);
      if (closed) curve('#382228', 7, 34, 240, 60, 255, 91, 232);
      else {
        oval2(61, 237, 27, 14, '#fff0d3');
        oval2(58, 236, 16, 18, '#452128');
        oval2(59, 241, 11, 10, '#9c4e28');
        oval2(58, 234, 10, 13, '#261925');
        oval2(52, 230, 5, 5, '#fffce9');
        curve('#37202a', 7, 33, 232, 57, 209, 91, 232);
        curve('#37202a', 5, 82, 227, 90, 231, 98, 222);
      }
      c.restore();
    }
    curve('#9e4b3e', 4, 503, 274, 512, 277, 518, 274);
    curve('#8a3d35', 5, 488, 305, 512, closed ? 329 : 322, 536, 303);
    curve('#ffe1ae', 3, 504, 320, 512, 322, 519, 319);
  });
}
const cotton = fabric(512, 512, (c) => {
  c.fillStyle = '#367466';
  c.fillRect(0, 0, 512, 512);
  for (let y = 32; y < 512; y += 64)
    for (let x = 24; x < 512; x += 64) {
      c.save();
      c.translate(x + (y % 128 === 32 ? 25 : 0), y);
      c.fillStyle = '#8db18b';
      for (let i = 0; i < 5; i++) {
        c.rotate(Math.PI * 0.4);
        c.beginPath();
        c.ellipse(0, 8, 4, 7, 0, 0, Math.PI * 2);
        c.fill();
      }
      c.fillStyle = '#ffe5ae';
      c.fillRect(-2, -2, 4, 4);
      c.restore();
    }
});

function headDetails(head, role) {
  const driver = role === 'nao';
  const eyes = [portrait(false, driver), portrait(true, driver)];
  const face = tailor(head, eyes[0], [
    [-0.169, 0.008, 0.02, 0.043],
    [-0.159, 0.052, 0.064, 0.039],
    [-0.135, 0.089, 0.1, 0.024],
    [-0.098, 0.122, 0.127, 0.012],
    [-0.055, 0.14, 0.141, 0.005],
    [0.016, 0.147, 0.146],
    [0.07, 0.145, 0.144],
    [0.125, 0.118, 0.122],
    [0.156, 0.077, 0.082],
    [0.176, 0.002, 0.002],
  ]);
  oval(head, 0xf2ab7b, 0, -0.058, 0.142, 0.012, 0.012, 0.012);
  for (const s of [-1, 1]) {
    oval(head, skin, s * 0.143, -0.042, 0.004, 0.024, 0.037, 0.022);
    oval(head, gold, s * 0.15, -0.074, 0.017, 0.008, 0.011, 0.008);
  }
  // Dark backing, swept cap of hair, and tapered locks by the ears.
  oval(head, hair, 0, 0.014, -0.038, 0.166, 0.177, 0.15);
  oval(head, warmHair, 0, 0.117, -0.015, 0.157, 0.084, 0.163);
  for (const side of [-1, 1]) {
    const lock = joint(head);
    lock.scale.x = side;
    tailor(lock, hair, [
      [-0.138, 0.002, 0.004, 0.066, 0.125],
      [-0.093, 0.018, 0.024, 0.07, 0.137],
      [-0.014, 0.024, 0.051, 0.061, 0.136],
      [0.074, 0.041, 0.068, 0.045, 0.121],
      [0.133, 0.033, 0.065, 0.033, 0.098],
    ]);
    if (driver) {
      tailor(lock, warmHair, [
        [-0.171, 0.016, 0.016, -0.027, 0.116],
        [-0.144, 0.052, 0.068, -0.05, 0.116],
        [-0.064, 0.062, 0.09, -0.068, 0.11],
        [0.05, 0.056, 0.092, -0.055, 0.104],
        [0.116, 0.025, 0.05, -0.05, 0.11],
      ]);
    }
  }
  for (const [x, y, z, w, h, d, angle] of [
    [-0.057, 0.106, 0.105, 0.112, 0.061, 0.053, 0.46],
    [0.088, 0.095, 0.098, 0.083, 0.055, 0.052, -0.64],
    [-0.095, 0.063, 0.108, 0.081, 0.028, 0.037, 0.61],
    [0.006, 0.085, 0.139, 0.07, 0.022, 0.022, 0.66],
  ]) {
    oval(head, warmHair, x, y, z, w, h, d).rotation.z = angle;
  }
  if (driver) {
    const cap = joint(head, 0, 0.122, 0);
    cap.rotation.x = 0.08;
    tailor(cap, wool, [
      [-0.045, 0.15, 0.147],
      [-0.026, 0.174, 0.164],
      [0.023, 0.183, 0.175],
      [0.057, 0.198, 0.19, 0.016],
      [0.079, 0.178, 0.174, 0.016],
      [0.095, 0.0001, 0.0001, 0.016],
    ]);
    tailor(cap, navy, [
      [-0.029, 0.178, 0.17],
      [0.011, 0.185, 0.18],
    ]);
    tailor(cap, gold, [
      [-0.018, 0.18, 0.176],
      [-0.013, 0.182, 0.177],
    ]);
    oval(cap, navy, 0, -0.03, 0.138, 0.145, 0.017, 0.097).rotation.x = 0.12;
    oval(cap, gold, 0, 0.014, 0.185, 0.023, 0.025, 0.006);
    oval(cap, navy, 0, 0.014, 0.19, 0.013, 0.014, 0.005);
    cord(cap, gold, 0.0025, [
      [-0.012, 0.01, 0.195],
      [0, 0.019, 0.196],
      [0.012, 0.01, 0.195],
    ]);
  } else if (role === 'emi') {
    const brim = oval(head, 0xd8bd86, 0, 0.145, -0.01, 0.255, 0.016, 0.245);
    brim.rotation.x = -0.08;
    tailor(head, 0xcfaf72, [
      [0.142, 0.148, 0.145],
      [0.195, 0.142, 0.138],
      [0.238, 0.105, 0.102],
      [0.248, 0.004, 0.004],
    ]);
    tailor(head, terracotta, [
      [0.15, 0.151, 0.148],
      [0.175, 0.15, 0.147],
    ]);
  } else if (role === 'jun') {
    tailor(head, 0xf2e4c7, [
      [0.09, 0.158, 0.159],
      [0.125, 0.157, 0.158],
    ]);
    oval(head, 0xf2e4c7, -0.09, 0.11, -0.13, 0.055, 0.022, 0.032).rotation.z = 0.4;
    oval(head, 0x3b4d5a, 0, 0.148, -0.02, 0.145, 0.048, 0.142);
  } else {
    // Thin bronze reading glasses rest just in front of the cheeks.
    for (const s of [-1, 1]) {
      const rim = piece(head, new T.TorusGeometry(0.042, 0.0035, 6, 32), 0x66392b, s * 0.057, -0.034, 0.139);
      rim.rotation.y = s * 0.32;
      cord(head, 0x66392b, 0.003, [
        [s * 0.095, -0.028, 0.127],
        [s * 0.132, -0.015, 0.074],
        [s * 0.151, -0.02, 0.002],
      ]);
    }
    cord(head, 0x66392b, 0.0035, [
      [-0.018, -0.031, 0.151],
      [0, -0.026, 0.156],
      [0.018, -0.031, 0.151],
    ]);
    oval(head, hair, 0.016, 0.133, -0.16, 0.106, 0.099, 0.097);
    oval(head, 0x62342d, 0.019, 0.175, -0.158, 0.087, 0.055, 0.077);
    cord(head, gold, 0.004, [
      [0.045, 0.087, -0.169],
      [-0.174, 0.179, -0.082],
    ]);
    for (let n = 0; n < 5; n++) {
      const a = (n * 2 * Math.PI) / 5;
      oval(head, cherry, -0.145 + 0.023 * Math.sin(a), 0.098 + 0.023 * Math.cos(a), 0.044, 0.017, 0.017, 0.014);
    }
    oval(head, gold, -0.145, 0.098, 0.059, 0.011, 0.011, 0.009);
  }
  return (shut) => {
    face.material = eyes[+shut];
  };
}

function clothes(body, role) {
  const driver = role === 'nao';
  const topColor = role === 'nao' ? wool : role === 'emi' ? 0xe7d6b5 : role === 'jun' ? slate : cotton;
  tailor(body, skin, [
    [0.385, 0.066, 0.064],
    [0.54, 0.059, 0.059],
  ]);
  tailor(body, topColor, [
    [-0.048, 0.188, 0.137],
    [0.046, 0.18, 0.13],
    [0.168, 0.152, 0.117],
    [0.276, 0.18, 0.14, 0.014],
    [0.344, 0.198, 0.126],
    [0.393, 0.175, 0.1],
    [0.421, 0.105, 0.088],
    [0.43, 0.065, 0.066],
  ]);
  if (driver) {
    // Double-breasted work coat and soft scarf
    tailor(
      body,
      wool,
      [
        [-0.18, 0.219, 0.156],
        [-0.17, 0.218, 0.158],
        [0.04, 0.181, 0.134],
        [0.121, 0.164, 0.125],
      ],
      Math.PI,
      0.022,
    );
    for (const s of [-1, 1]) {
      for (const y of [-0.092, 0.023, 0.14, 0.247]) {
        const z = y < 0 ? 0.153 : y < 0.04 ? 0.132 : y < 0.2 ? 0.116 : 0.146;
        oval(body, gold, s * 0.043, y, z, 0.011, 0.011, 0.005);
      }
    }
    for (let i = 0; i < 3; i++) {
      const wrap = oval(body, i === 1 ? 0xb53824 : 0xcf4b30, 0, 0.4 + i * 0.031, 0.01, 0.148 - i * 0.009, 0.051, 0.131);
      wrap.rotation.z = (i % 2 ? 1 : -1) * 0.143;
    }
    const scarf = joint(body, -0.103, 0.382, 0.096);
    scarf.rotation.z = -0.23;
    tailor(scarf, cherry, [
      [-0.247, 0.036, 0.012, 0.037],
      [-0.15, 0.039, 0.015, 0.029],
      [-0.06, 0.042, 0.027, 0.012],
      [0, 0.035, 0.032],
    ]);
    tailor(scarf, 0xf28c46, [
      [-0.225, 0.037, 0.013, 0.036],
      [-0.216, 0.037, 0.013, 0.035],
    ]);
    // Satchel sits against the outside hip.
    cord(body, leather, 0.014, [
      [0.136, 0.39, 0.045],
      [0.103, 0.315, 0.137],
      [0, 0.188, 0.142],
      [-0.14, 0.047, 0.095],
      [-0.197, -0.036, 0.025],
    ]);
    cord(body, leather, 0.014, [
      [0.136, 0.39, 0.045],
      [0.14, 0.39, -0.076],
      [0, 0.171, -0.13],
      [-0.151, 0.048, -0.092],
      [-0.197, -0.036, 0.025],
    ]);
    const bag = joint(body, -0.197, -0.055, 0.04);
    bag.rotation.z = -0.1;
    piece(bag, new RoundedBoxGeometry(0.111, 0.171, 0.196, 3, 0.019), leather);
    piece(bag, new RoundedBoxGeometry(0.12, 0.077, 0.2, 3, 0.012), 0xb76639, 0, 0.043, 0);
    oval(bag, gold, -0.061, 0.01, 0, 0.005, 0.016, 0.015);
  } else if (role === 'emi') {
    tailor(
      body,
      sage,
      [
        [-0.63, 0.232, 0.195],
        [-0.35, 0.214, 0.168],
        [-0.05, 0.195, 0.142],
        [0.16, 0.168, 0.126],
      ],
      Math.PI,
      0.032,
    );
    cord(body, earth, 0.014, [
      [0.085, 0.41, 0.05],
      [0.05, 0.34, 0.14],
      [-0.01, 0.26, 0.16],
    ]);
    tailor(body, 0x8d4e34, [
      [-0.12, 0.21, 0.152],
      [-0.05, 0.198, 0.145],
    ]);
    piece(body, new RoundedBoxGeometry(0.14, 0.11, 0.04, 2, 0.012), 0xb78852, 0.08, -0.02, 0.155);
  } else if (role === 'jun') {
    tailor(
      body,
      slate,
      [
        [-0.24, 0.214, 0.16],
        [-0.08, 0.2, 0.145],
        [0.16, 0.17, 0.126],
      ],
      Math.PI,
      0.02,
    );
    tailor(body, 0x7b4c32, [
      [-0.04, 0.205, 0.149],
      [0.03, 0.195, 0.142],
    ]);
    oval(body, 0xf2e8cf, 0.115, 0.36, 0.085, 0.055, 0.095, 0.045).rotation.z = -0.25;
  } else {
    tailor(
      body,
      pine,
      [
        [-0.695, 0.238, 0.21],
        [-0.458, 0.227, 0.182],
        [-0.12, 0.204, 0.143],
        [0.1, 0.17, 0.124],
      ],
      Math.PI,
      0.045,
    );
    cord(body, linen, 0.015, [
      [0.09, 0.413, 0.058],
      [0.053, 0.342, 0.14],
      [-0.032, 0.247, 0.161],
      [-0.084, 0.161, 0.108],
    ]);
    cord(body, linen, 0.013, [
      [-0.087, 0.413, 0.057],
      [-0.054, 0.34, 0.14],
      [0.003, 0.284, 0.158],
    ]);
    tailor(
      body,
      0xd7af77,
      [
        [-0.57, 0.256, 0.214],
        [-0.294, 0.228, 0.184],
        [-0.061, 0.206, 0.154],
        [0.122, 0.173, 0.13],
      ],
      1.46,
      0.046,
    );
    tailor(body, 0x914038, [
      [0.068, 0.184, 0.14],
      [0.14, 0.171, 0.132],
    ]);
    tailor(body, gold, [
      [0.109, 0.178, 0.14],
      [0.119, 0.176, 0.139],
    ]);
    tailor(
      body,
      pine,
      [
        [-0.543, 0.26, 0.216],
        [-0.532, 0.26, 0.216],
      ],
      1.46,
      0.045,
    );
  }
}

export function villager(scene, roleOrDriver) {
  const role = typeof roleOrDriver === 'string' ? roleOrDriver : roleOrDriver ? 'nao' : 'fumi';
  const driver = role === 'nao';
  const root = joint(scene);
  const hips = joint(root, 0, 0.816, 0);
  const body = joint(hips);
  const head = joint(body, 0, 0.605, 0.015);
  const expression = headDetails(head, role);
  clothes(body, role);
  const limbs = [];
  for (const side of [-1, 1]) {
    const shoulder = joint(body, 0.18 * side, 0.34, 0);
    const elbow = joint(shoulder, 0, -0.248, 0);
    const cloth = role === 'nao' ? wool : role === 'emi' ? 0xe7d6b5 : role === 'jun' ? slate : cotton;
    tailor(shoulder, cloth, [
      [-0.288, 0.068, 0.069],
      [-0.242, 0.077, 0.078],
      [-0.132, 0.072, 0.077],
      [-0.018, 0.076, 0.084],
      [0.042, 0.056, 0.063],
      [0.061, 0.003, 0.005],
    ]);
    tailor(elbow, cloth, [
      [-0.215, 0.06, 0.062],
      [-0.158, 0.065, 0.073],
      [-0.07, 0.078, 0.079],
      [0, 0.072, 0.074],
      [0.05, 0.044, 0.05],
    ]);
    tailor(elbow, driver ? navy : linen, [
      [-0.23, 0.056, 0.058],
      [-0.185, 0.066, 0.069],
    ]);
    if (driver)
      tailor(elbow, gold, [
        [-0.208, 0.063, 0.065],
        [-0.202, 0.064, 0.066],
      ]);
    oval(elbow, skin, 0, -0.267, 0, 0.038, 0.066, 0.043);
    oval(elbow, skin, -side * 0.032, -0.261, 0.024, 0.018, 0.033, 0.019).rotation.x = -0.42;
    const leg = joint(hips, 0.092 * side, 0, 0);
    const knee = joint(leg, 0, -0.359, 0);
    if (driver || role === 'jun') {
      const pant = role === 'jun' ? 0x26323b : navy;
      tailor(leg, pant, [
        [-0.387, 0.073, 0.076],
        [-0.327, 0.071, 0.084],
        [-0.14, 0.09, 0.101],
        [0.026, 0.091, 0.114],
      ]);
      tailor(knee, pant, [
        [-0.327, 0.063, 0.064],
        [-0.189, 0.066, 0.069, -0.008],
        [-0.091, 0.079, 0.085],
        [0, 0.073, 0.074],
        [0.038, 0.06, 0.06],
      ]);
    }
    const foot = joint(knee, 0, -0.384, 0);
    tailor(foot, 0x4a302a, [
      [-0.036, 0.072, 0.101, 0.012],
      [0.028, 0.071, 0.085],
      [0.129, 0.076, 0.08],
    ]);
    oval(foot, 0x54352c, 0, -0.021, 0.043, 0.078, 0.051, 0.132);
    oval(foot, 0x312126, 0, -0.058, 0.045, 0.079, 0.015, 0.134);
    limbs.push({ leg, knee, foot, shoulder, elbow, side });
  }
  // A soft contact shadow stays with the feet during the walk.
  for (let n = 0; n < 4; n++) {
    const shadow = piece(
      root,
      new T.CircleGeometry(0.19 + 0.041 * n, 24),
      new T.MeshBasicMaterial({
        color: 0x271621,
        transparent: true,
        opacity: 0.15,
        depthWrite: false,
      }),
      0,
      0.013,
      0,
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.scale.y = 0.74;
  }
  let bow = 0,
    lastTime = 0,
    weight = 0,
    started = false;
  function draw(camera, time, moving, thanks, forward) {
    const dt = time - lastTime;
    lastTime = time;
    const aim = Math.atan2(camera.position.x - root.position.x, camera.position.z - root.position.z);
    const facing = moving ? Math.atan2(forward.x, forward.z) : driver ? -0.94 : 1.38;
    const angle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
    root.rotation.y += angle(facing - root.rotation.y) * (started ? 1 - Math.exp(-8 * dt) : 1);
    started = true;
    weight = T.MathUtils.damp(weight, +moving, 11, dt);
    bow = T.MathUtils.damp(bow, +thanks, 6, dt);
    const step = time * 9.7;
    const breathe = Math.sin(time * 2.27);
    hips.position.y = 0.816 - weight * (0.006 + 0.043 * Math.sin(step) ** 2);
    body.rotation.set(0.035 + bow * 0.37 + 0.012 * breathe, weight * 0.054 * Math.sin(step), 0.012 * breathe);
    head.rotation.set(
      0.026 + 0.19 * bow + 0.019 * breathe,
      (1 - weight) * T.MathUtils.clamp(angle(aim - facing), -0.68, 0.68),
      0.035 * Math.sin(time * 1.26),
    );
    expression(bow > 0.42 || time % 4.1 < 0.14);
    for (const { leg, knee, foot, shoulder, elbow, side } of limbs) {
      const swing = Math.sin(step) * side * weight;
      leg.rotation.x = -0.39 * swing - 0.055 * weight;
      knee.rotation.x = weight * (0.1 + 0.48 * Math.max(0, side * Math.cos(step)));
      foot.rotation.x = -(leg.rotation.x + knee.rotation.x) * 0.82;
      shoulder.rotation.z = side * (0.112 + weight * 0.045);
      shoulder.rotation.x = 0.31 * swing - (1 - weight) * 0.09;
      shoulder.rotation.y = -side * (1 - weight) * 0.24;
      elbow.rotation.x = -0.19 - (1 - weight) * (driver ? 0.54 : 1.02);
      elbow.rotation.z = -(1 - weight) * side * 0.74;
    }
  }
  return { root, draw };
}

export function residents(scene, camera, path, ground) {
  const fumi = villager(scene, 'fumi'),
    nao = villager(scene, 'nao');
  fumi.root.position.set(-3.12, 0.124, 4.54);
  const route = new T.CatmullRomCurve3([
    new T.Vector3(3.1, -9, -46.4),
    ...Array.from({ length: 23 }, (_, i) => {
      const z = -44 + i * 2;
      return new T.Vector3(path(z), ground(path(z), z), z);
    }),
    new T.Vector3(0.68, 0.12, 2.46),
    new T.Vector3(1.94, 0.12, 4.35),
    new T.Vector3(2.12, 0.12, 5.14),
  ]);
  const tangent = new T.Vector3();
  let passSide = 0;
  function update(time, stage, progress, elapsed, greeting, morning) {
    fumi.root.visible = morning;
    if (morning) fumi.draw(camera, time + 1.7, false, greeting || (stage === 'served' && elapsed < 1.2) || time % 15 < 0.65);
    nao.root.visible = stage !== 'away';
    if (!nao.root.visible) return;
    const p = route.getPointAt(progress, nao.root.position);
    p.y = ground(p.x, p.z) + (p.z > 1.5 ? 0.125 : p.z > -3 ? 0.073 : 0.037);
    const walking = stage === 'incoming' || stage === 'leaving';
    route.getTangentAt(progress, tangent);
    // Step around the player on the open trail and through the entrance.
    const dx = camera.position.x - p.x,
      dz = camera.position.z - p.z;
    const distance = Math.hypot(dx, dz);
    if (!walking || distance > 2.5 || p.z > 3.9) passSide = 0;
    else {
      if (!passSide) passSide = dx > 0 ? -1 : 1;
      const width = 1 - T.MathUtils.smoothstep(distance, 0.8, 2.5);
      p.x += passSide * width * (1 - T.MathUtils.smoothstep(p.z, 2.35, 3.9));
    }
    if (stage === 'leaving') tangent.negate();
    nao.draw(camera, time, walking, stage === 'served' && elapsed < 1.6, tangent);
  }
  return update;
}
