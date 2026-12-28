import * as T from 'three';
import { residents } from './villagers.js';

// Small wooden fixtures and ceramics share geometry and materials.
const sphere = new T.SphereGeometry(1, 18, 12);
const cylinder = new T.CylinderGeometry(1, 1, 1, 24);
const cube = new T.BoxGeometry();
const glazes = new Map();
const walnut = 0x542f21,
  cedar = 0x905336,
  cream = 0xffe5b0,
  indigo = 0x27485d;
function part(parent, shape, tint, x, y, z, w, h, d) {
  if (!glazes.has(tint)) glazes.set(tint, new T.MeshStandardMaterial({ color: tint, roughness: 0.66 }));
  const object = new T.Mesh(shape, glazes.get(tint));
  object.position.set(x, y, z);
  object.scale.set(w, h, d);
  object.castShadow = object.receiveShadow = true;
  parent.add(object);
  return object;
}
function round(parent, color, ...size) {
  return part(parent, sphere, color, ...size);
}
function plank(parent, color, ...size) {
  return part(parent, cube, color, ...size);
}
function pot(parent, color, x, y, z, r, h) {
  return part(parent, cylinder, color, x, y, z, r, h, r);
}
function assembly(parent, x, y, z) {
  const group = new T.Group();
  group.position.set(x, y, z);
  parent.add(group);
  return group;
}

export function cafe(scene, box, lettering, camera, path, ground, onEvent) {
  const updateResidents = residents(scene, camera, path, ground);
  round(scene, indigo, -1.81, 0.23, 9.05, 0.66, 0.124, 0.54);
  // The service counter faces the window. Its middle stays clear for a tray.
  box(3.51, 0.59, 5.75, 1.22, 0.95, 4.55, walnut, true);
  box(3.46, 1.11, 5.75, 1.42, 0.11, 4.67, cedar);
  for (let i = 0; i < 24; i++) plank(scene, cedar, 2.89, 0.61, 3.57 + i * 0.19, 0.046, 0.84, 0.044);
  for (let row = 0; row < 3; row++) {
    const y = 1.69 + row * 0.48;
    plank(scene, walnut, 4.06, y, 6.51, 0.4, 0.065, 2.77);
    for (let i = 0; i < 7; i++) {
      const z = 5.39 + i * 0.37;
      if ((row + i) % 5 === 1) continue;
      const glaze = [0x688578, cream, indigo, 0xa46547][(row + i) % 4];
      const height = 0.156 + 0.032 * ((row + i) % 4);
      if ((i + row) % 3 === 0) {
        for (let j = 0; j < 2 + (i % 2); j++) {
          part(
            scene,
            new T.CylinderGeometry(0.145, 0.064, 0.104, 24),
            j % 2 ? indigo : cream,
            4.04,
            y + 0.088 + j * 0.06,
            z,
            1,
            1,
            1,
          );
        }
        continue;
      }
      pot(scene, glaze, 4.04, y + 0.035 + height / 2, z, 0.109, height);
      pot(scene, cream, 4.04, y + 0.04 + height * 0.53, z, 0.111, 0.068);
      pot(scene, walnut, 4.04, y + 0.044 + height, z, 0.112, 0.028);
    }
  }
  const welcome = lettering('営業中', 2.89, 1.58, 1.81, 0.66, 0.32, '#793623', '#fff1ca');
  const closed = lettering('準備中', 2.89, 1.58, 1.81, 0.66, 0.32, '#283f48', '#fff1ca');
  for (const label of [closed, welcome]) {
    label.rotation.y = -0.62;
    label.visible = label === closed;
  }
  // Backlit paper screens and dark rails on the rear wall.
  for (let j = 0; j < 3; j++) {
    const px = 0.21 + j * 1.53;
    const paper = plank(scene, 0xe8af70, px, 1.76, 10.32, 1.51, 2.86, 0.04);
    paper.material.emissive.setRGB(0.42, 0.184, 0.055);
    for (let i = 0; i <= 4; i++)
      plank(scene, walnut, px - 0.76 + i * 0.38, 1.76, 10.27, i % 4 ? 0.023 : 0.068, 2.93, 0.05);
    for (let i = 0; i <= 7; i++) plank(scene, walnut, px, 0.34 + i * 0.405, 10.26, 1.52, 0.031, 0.06);
  }
  for (const end of [2.14, 9.89]) {
    for (let i = 0; i < 5; i++) plank(scene, walnut, -4.25, 2.15, end + (i - 2) * 0.252, 0.064, 2.27, 0.034);
    for (let i = 0; i < 7; i++) plank(scene, walnut, -4.25, 1.08 + i * 0.36, end, 0.064, 0.032, 1.06);
  }
  // A hanging glass wind bell with a hand-written paper strip.
  const chime = assembly(scene, -3.91, 3.2, 8.23);
  pot(chime, walnut, 0, -0.174, 0, 0.005, 0.35);
  const bell = round(chime, 0x4a9a96, 0, -0.41, 0, 0.095, 0.098, 0.095);
  bell.material.transparent = true;
  bell.material.opacity = 0.73;
  pot(chime, walnut, 0, -0.542, 0, 0.004, 0.14);
  const strip = lettering('紅葉', 0, 0, 0, 0.32, 0.089, '#f4deb5', '#234454');
  chime.add(strip);
  strip.position.set(0, -0.76, 0);
  strip.rotation.set(0, Math.PI / 2, -Math.PI / 2, 'YXZ');
  const stripWords = ['紅葉', '雪影', '花風', '涼風'];
  function updateStrip(index) {
    const canvas = document.createElement('canvas');
    canvas.width = 768;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#f4deb5';
    ctx.fillRect(0, 0, 768, 256);
    ctx.fillStyle = '#234454';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 112px serif';
    ctx.fillText(stripWords[index] || '涼風', 384, 134, 715);
    const oldMap = strip.material.map;
    const texture = new T.CanvasTexture(canvas);
    texture.colorSpace = T.SRGBColorSpace;
    strip.material.map = texture;
    strip.material.needsUpdate = true;
    oldMap?.dispose();
  }
  const tray = assembly(scene, 3.08, 1.18, 5.68);
  plank(tray, 0x843220, 0, 0, 0, 0.47, 0.034, 0.59);
  pot(tray, cream, 0, 0.04, 0, 0.184, 0.028);
  const ceramic = new T.CylinderGeometry(0.12, 0.101, 0.17, 32, 1, true);
  const mug = part(tray, ceramic, 0xb9cebb, 0, 0.131, 0, 1, 1, 1);
  mug.material.side = T.DoubleSide;
  const mugRim = part(tray, new T.TorusGeometry(0.117, 0.006, 8, 32), 0xb9cebb, 0, 0.215, 0, 1, 1, 1);
  mugRim.rotation.x = Math.PI / 2;
  const coffee = pot(tray, 0x432519, 0, 0.06, 0, 0.115, 0.005);
  // A brass stand holds the ceramic dripper just above the tray.
  const brewer = assembly(scene, 3.08, 1.18, 5.68);
  const brass = 0xb4844a;
  plank(brewer, walnut, 0.36, 0.003, 0, 0.22, 0.036, 0.38);
  pot(brewer, brass, 0.36, 0.226, 0, 0.022, 0.45);
  plank(brewer, brass, 0.224, 0.387, 0, 0.28, 0.024, 0.038);
  part(brewer, new T.TorusGeometry(0.117, 0.014, 6, 24), brass, 0, 0.387, 0, 1, 1, 1).rotation.x = Math.PI / 2;
  part(brewer, new T.CylinderGeometry(0.163, 0.055, 0.21, 24), indigo, 0, 0.409, 0, 1, 1, 1);
  pot(brewer, cream, 0, 0.517, 0, 0.166, 0.016);
  const groundsMesh = pot(brewer, 0x6f4a2e, 0, 0.526, 0, 0.138, 0.004);
  groundsMesh.material = new T.MeshStandardMaterial({ color: 0x6f4a2e, roughness: 0.96 });
  groundsMesh.visible = false;
  part(brewer, new T.TorusGeometry(0.053, 0.012, 8, 16), indigo, 0, 0.447, 0.159, 1, 1, 1).rotation.y = Math.PI / 2;
  const stream = pot(tray, 0x60361b, 0, 0.2, 0, 0.007, 0.22);
  for (let j = 0; j < 3; j++) {
    const jar = pot(scene, [0xc39256, indigo, 0x8c4c33][j], 3.59, 1.325, 7.18 + j * 0.32, 0.14, 0.307);
    pot(scene, walnut, jar.position.x, 1.49, jar.position.z, 0.145, 0.041);
    round(scene, cream, jar.position.x - 0.14, 1.324, jar.position.z, 0.007, 0.068, 0.065);
  }
  // A small seasonal branch on the counter.
  const vase = assembly(scene, 3.6, 1.18, 6.64);
  round(vase, 0x517974, 0, 0.15, 0, 0.145, 0.167, 0.145);
  pot(vase, 0x517974, 0, 0.294, 0, 0.067, 0.133);
  const bloomColors = [0xe56e31, 0xffedc5, 0xffbfc9, 0x93acd9];
  const blooms = [];
  for (let j = 0; j < 5; j++) {
    const sprig = assembly(vase, 0, 0.32, 0);
    sprig.rotation.x = (j - 2) * 0.33;
    sprig.rotation.z = Math.sin(j * 4) * 0.4;
    pot(sprig, 0x596641, 0, 0.21, 0, 0.006, 0.42);
    round(sprig, 0x627f51, 0.04, 0.22, 0, 0.062, 0.022, 0.026).rotation.z = 0.7;
    for (let k = 0; k < 5; k++) {
      const petal = round(
        sprig,
        bloomColors[0],
        0,
        0.441 + 0.032 * Math.sin(k * 1.257),
        0.032 * Math.cos(k * 1.257),
        0.031,
        0.037,
        0.03,
      );
      blooms.push(petal);
    }
  }
  const observations = [
    [
      'The maples by the bus stop turned red overnight.',
      'Nao says the valley mist smells like woodsmoke today.',
      'If you walk to the torii, keep an ear out for the wind.',
    ],
    [
      'I left your cup beside the stove to warm it.',
      'Snow keeps the cedars quieter than usual this morning.',
      'Nao brought thick wool gloves on the early run.',
    ],
    [
      'A petal landed in my tea this morning.',
      'The ridge trail clears up right around midday.',
      'I dusted off the veranda bench if you want the sun.',
    ],
    [
      'Hear that bell? The breeze is back.',
      'Rain collects in a mirror between the shops down below.',
      'The river sounds closer when the air turns damp.',
    ],
  ];
  let season = 0,
    chat = 0,
    lineIndex = 0,
    spokenLine = '';
  let cupsServed = 0;
  function talk() {
    if (stage === 'served') {
      spokenLine = 'Nao always finishes her cup before the climb back down.';
    } else {
      const lines = observations[season];
      spokenLine = lines[lineIndex % lines.length];
      lineIndex = (lineIndex + 1) % lines.length;
    }
    chat = 6.5;
    onEvent?.('chime');
  }
  function setSeason(index) {
    season = index;
    lineIndex = 0;
    chat = 0;
    updateStrip(index);
    for (const petal of blooms) petal.material.color.set(bloomColors[index]);
  }
  part(tray, new T.TorusGeometry(0.054, 0.012, 8, 16), 0xb9cebb, 0, 0.132, 0.135, 1, 1, 1).rotation.y = Math.PI / 2;
  tray.visible = false;
  const lamp = new T.PointLight(0xffbb70, 6, 4.1);
  lamp.position.set(2.94, 2.63, 5.97);
  scene.add(lamp);

  // Place the order slip when Nao reaches the counter and clear it at service.
  const ticket = assembly(scene, 3.07, 1.17, 6.24);
  plank(ticket, walnut, 0, 0.018, 0, 0.135, 0.036, 0.37);
  const slip = lettering('ナオ　・　珈琲', 0, 0, 0, 0.34, 0.135, '#ffedc6', '#573825');
  ticket.add(slip);
  slip.position.set(0, 0.101, 0);
  slip.rotation.set(-0.19, -Math.PI / 2, 0, 'YXZ');
  ticket.visible = false;
  let open = false,
    busBusy = false,
    stage = 'away',
    elapsed = 0,
    travel = 0,
    clock = 0;
  const walkTime = 30;
  function restore(saved) {
    cupsServed = saved.cupsServed || 0;
    setOpen(saved.open);
    const orders = ['waiting','cup','scooped','pouring','ready'];
    const activeOrder = saved.customer === 'nao' || saved.brewStep > 0;
    travel = activeOrder ? walkTime : 0;
    enter(activeOrder ? orders[saved.brewStep] || 'waiting' : open && !busBusy ? 'incoming' : 'away', true);
    if (stage === 'ready') {
      coffee.position.y = .205;
      coffee.scale.x = coffee.scale.z = .114;
    }
  }
  function enter(next, silent=false) {
    const prev = stage;
    stage = next;
    elapsed = 0;
    stream.visible = stage === 'pouring';
    tray.visible = stage === 'cup' || stage === 'scooped' || stream.visible || stage === 'ready' || stage === 'served';
    groundsMesh.visible = stage === 'scooped' || stream.visible || stage === 'ready';
    if (stage === 'scooped') groundsMesh.material.color.set(0x744d31);
    else if (stage === 'pouring') groundsMesh.material.color.set(0x3f2416);
    else if (stage === 'ready') groundsMesh.material.color.set(0x28160d);
    tray.scale.setScalar(1);
    tray.position.set(3.08, 1.18, stage === 'served' ? 5.18 : 5.68);
    ticket.visible = ['waiting', 'cup', 'scooped', 'pouring', 'ready'].includes(stage);
    if (silent) return;
    if (stage === 'waiting' && prev !== 'waiting') onEvent?.('arrived');
    if (stage === 'cup') onEvent?.('cup');
    if (stage === 'scooped') onEvent?.('scoop');
    if (stage === 'pouring') onEvent?.('kettle');
    if (stage === 'served') {
      cupsServed += 1;
      onEvent?.('served');
    }
    if (stage === 'ready' && prev === 'pouring') onEvent?.('ready');
  }
  function toggle() {
    open = !open;
    welcome.visible = open;
    closed.visible = !open;
    onEvent?.('door', open);
    if (open && stage === 'away' && !busBusy) enter('incoming');
    if (!open && stage === 'incoming') enter('leaving');
  }
  function setOpen(nextOpen) {
    if (open === nextOpen) return;
    open = nextOpen;
    welcome.visible = open;
    closed.visible = !open;
    if (!open && stage === 'incoming') enter('away');
  }
  function pour(hasBeans = true) {
    if (stage === 'waiting') {
      if (!hasBeans) {
        onEvent?.('nobeans');
        return false;
      }
      enter('cup');
      return 'cup';
    }
    if (stage === 'cup') {
      enter('scooped');
      return 'scooped';
    }
    if (stage === 'scooped') {
      enter('pouring');
      return 'pouring';
    }
    if (stage === 'pouring') {
      coffee.position.y = 0.205;
      coffee.scale.x = coffee.scale.z = 0.114;
      enter('ready');
      return 'ready';
    }
    if (stage === 'ready') {
      enter('served');
      return 'served';
    }
    return false;
  }
  function message(nearCounter, nearFumi) {
    if (nearFumi) return chat > 0 ? 'Fumi   “' + spokenLine + '”' : 'E  ·  Talk to Fumi';
    if (['waiting', 'cup', 'scooped', 'pouring', 'ready'].includes(stage)) {
      if (!nearCounter) return 'Nao’s order slip is clipped by the dripper';
      if (stage === 'waiting') return 'E  ·  Place a clean cup under the dripper';
      if (stage === 'cup') return 'E  ·  Scoop roasted grounds into the filter';
      if (stage === 'scooped') return 'E  ·  Pour hot water from the kettle';
      if (stage === 'pouring') return 'E  ·  Finish pour';
      return 'E  ·  Serve black coffee to Nao';
    }
    if (stage === 'served') return 'Nao　“ありがとう。 Just in time for the bus.”';
    if (stage === 'incoming') return 'Nao is walking up from the bus stop';
    return '';
  }
  const wetGroundsColor = new T.Color(0x24130b);
  function update(time, dt, morning) {
    chime.rotation.x = 0.09 * Math.sin(time * 2.2) + 0.03 * Math.sin(time * 3.6);
    elapsed += dt;
    clock += dt;
    chat = Math.max(0, chat - dt);
    if (stage === 'incoming') {
      travel = Math.min(walkTime, travel + dt);
      if (travel === walkTime) enter('waiting');
    } else if (stage === 'leaving') {
      travel = Math.max(0, travel - dt);
      if (!travel) enter('away');
    }
    if (stage === 'waiting' && elapsed < 2)
      chime.rotation.x += 0.28 * Math.sin(elapsed * 12) * Math.exp(-elapsed * 2);
    if (stage === 'pouring') {
      const progress = Math.min(elapsed / 3.2, 1);
      coffee.position.y = 0.06 + progress * 0.145;
      coffee.scale.x = coffee.scale.z = 0.101 + progress * 0.013;
      stream.position.y = (0.306 + coffee.position.y) * 0.5;
      stream.scale.y = 0.306 - coffee.position.y;
      groundsMesh.material.color.lerp(wetGroundsColor, Math.min(1, dt * 1.4));
      if (progress === 1) enter('ready');
    }
    if (stage === 'served') {
      if (elapsed > 12.8) {
        const pull = T.MathUtils.smoothstep(elapsed, 12.8, 14);
        tray.position.x = 3.08 - pull * 0.52;
        tray.position.y = 1.18 + Math.sin(pull * Math.PI) * 0.08;
        tray.scale.setScalar(Math.max(0.01, 1 - pull * 0.92));
      }
      if (elapsed > 14) enter('leaving');
    }
    if (stage === 'away' && open && !busBusy && elapsed > 25) enter('incoming');
    updateResidents(clock, stage, travel / walkTime, elapsed, chat > 5.7, morning);
  }
  function canPass(x, z) {
    return (!ticket.visible && stage !== 'served') || Math.hypot(x - 2.12, z - 5.14) > 0.63;
  }
  return {
    canPass,
    toggle,
    setOpen,
    setBusBusy(flag) { busBusy = Boolean(flag); },
    restore,
    pour,
    talk,
    message,
    update,
    setSeason,
    get open() {
      return open;
    },
    get stage() {
      return stage;
    },
    get cupsServed() {
      return cupsServed;
    },
    get isOrderActive() {
      return ['waiting', 'cup', 'scooped', 'pouring', 'ready'].includes(stage);
    },
  };
}
