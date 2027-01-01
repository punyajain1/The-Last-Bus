import {landscape} from './surfaces.js';
import {addChannel} from './water.js';
import {postcardTexture} from './home.js';
import {busAt} from './clock.js';
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { villager } from './villagers.js';
import { tileRoof, steam } from './evening.js';

// Closed scenic road loop shared across geometry, bus motion, and the bus-route map.
export const LOOP_WAYPOINTS = [
  [0, -2.8],
  [2.2, -13],
  [6.0, -24],
  [4.8, -36],
  [0.5, -47], // Bus turnaround & shelter
  [6.5, -53],
  [16.0, -49],
  [21.4, -37],
  [21.2, -25], // Hillside greenhouse pull-off
  [24.4, -13],
  [27.0, -3.5], // Cedar ridge overlook
  [19.0, 0.5],
  [9.5, -0.5],
];

export const PLACES = {
  stairsDown: { x: 3.3, z: 5.8 },
  stairsUp: { x: 3.4, z: 9.1 },
  futon: { x: 2.35, z: 8.4 },
  backStep: { x: 4.5, z: 8.95 },
  sink: { x: 6.1, z: 2.75 },
  gardenCenter: { x: 9.0, z: 5.7 },
  bedCoords: [
    [7.6, 4.2],
    [10.7, 4.2],
    [7.6, 7.3],
    [10.7, 7.3],
  ],
  favorBoard: { x: 6.2, z: -46.8 },
  busStop: { x: 3.1, z: -47 },
  bridge: { x: -9.5, z: -64.8 },
  bathhouse: { x: -16.5, z: -69.5 },
  jun: { x: -13.3, z: -69.2 },
  creekBench: { x: -7.2, z: -62.5 },
  greenhouse: { x: 25.0, z: -26.0 },
  emiHome: { x: 21.8, z: -26.0 },
  overlook: { x: 29.0, z: -4.0 },
  stovePot: { x: -3.35, z: 9.62 },
  till: { x: 3.2, z: 7.4 },
};

function makeTextTexture(lines, w, h, bg, ink, font = 'bold 56px Georgia, serif') {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext('2d');
  c.fillStyle = bg;
  c.fillRect(0, 0, w, h);
  c.fillStyle = ink;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = font;
  const step = h / (lines.length + 1);
  lines.forEach((line, i) => c.fillText(line, w / 2, step * (i + 1), w - 24));
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

export function buildRoadLoop(ground) {
  const pts = LOOP_WAYPOINTS.map(([x, z]) => new T.Vector3(x, ground(x, z), z));
  return new T.CatmullRomCurve3(pts, true, 'catmullrom', 0.45);
}

export function distToRoadLoop(loopSamples, x, z) {
  let best = Infinity;
  for (const p of loopSamples) {
    const d = Math.hypot(p.x - x, p.z - z);
    if (d < best) best = d;
  }
  return best;
}

export function buildWorld({ scene, box, lettering, ground, blocks, camera, roadCurve, state, streamer }) {
  const bark = 0x5c3c2e;
  const wood = 0x845b43;
  const cream = 0xf4e4c1;
  const red = 0xb83c28;
  const indigo = 0x244658;
  const bridgeBlue = 0x3b7196;

  // Helper for solid/decorative mesh blocks with clean shadows.
  const stdMats = new Map();
  function mat(color, roughness = 0.85, metalness = 0) {
    const key = `${color}_${roughness}_${metalness}`;
    if (!stdMats.has(key)) {
      stdMats.set(key, new T.MeshStandardMaterial({ color, roughness, metalness }));
    }
    return stdMats.get(key);
  }
  function msh(geo, material, x, y, z, rx = 0, ry = 0, rz = 0, parent = scene) {
    const m = new T.Mesh(geo, material.isMaterial ? material : mat(material));
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  // --- 1. Loop road ribbon (connecting turnaround -> greenhouse -> ridge overlook -> café) ---
  const loopSamples = roadCurve.getSpacedPoints(180);
  const roadVerts = [];
  const halfW = 2.05;
  // Both adjoining segments must share exactly the same cross-section at a
  // bend. Otherwise the chipped edges reveal wedges through the paving.
  const sides=loopSamples.slice(0,-1).map((p,i,loop)=>{
    const prev=loop[(i+loop.length-1)%loop.length],next=loop[(i+1)%loop.length];
    const dx=next.x-prev.x,dz=next.z-prev.z,scale=halfW/Math.hypot(dx,dz);
    return [1,-1].map(sign=>{
      const x=p.x-sign*dz*scale,z=p.z+sign*dx*scale;
      return [x,ground(x,z)+.04,z];
    });
  });
  for (let i = 0; i < loopSamples.length - 1; i++) {
    const a = loopSamples[i];
    // Skip duplicating the existing cedar trail stretch (handled by lane in game.js).
    if (a.x < 9 && a.z > -46 && a.z < -2.5) continue;
    const [left,right]=sides[i], [nextLeft,nextRight]=sides[(i+1)%sides.length];
    const quad=[left,right,nextRight,nextLeft];
    for (const k of [0, 1, 2, 0, 2, 3]) roadVerts.push(...quad[k]);
  }
  const roadGeo = new T.BufferGeometry();
  roadGeo.setAttribute('position', new T.Float32BufferAttribute(roadVerts, 3));
  roadGeo.computeVertexNormals();
  const loopRoadMesh = new T.Mesh(
    roadGeo,
    new T.MeshStandardMaterial({ color: 0xb9a27f, roughness: 0.96, side: T.DoubleSide }),
  );
  landscape(loopRoadMesh,true);
  scene.add(loopRoadMesh);

  // --- 2. Upstairs café loft (second story over z ∈ [4.9, 10.5]) ---
  const upY = 4.22;
  // Loft floor & front eaves step.
  box(0, upY - 0.06, 7.65, 9.0, 0.14, 5.7, wood);
  // Lower front tiled eave (hisashi) sloping cleanly downward away from the north window.
  const frontEave = box(0, 4.18, 2.9, 9.4, 0.16, 4.25, 0x903e30);
  frontEave.rotation.x = 0.17;
  for (let i = 0; i < 6; i++) {
    const beamX = -4.0 + i * 1.6;
    box(beamX, 4.02, 2.9, 0.12, 0.14, 4.2, bark).rotation.x = 0.17;
  }
  // Upstairs timber walls with open west valley window and north bus-turnaround window.
  // East wall
  box(4.4, upY + 1.35, 7.7, 0.24, 2.7, 5.6, 0xcab08a);
  // South wall (solid, framed photos hang here)
  box(0, upY + 1.35, 10.45, 9.0, 2.7, 0.24, 0xc3a37e);
  // West wall framed open window (x = -4.4)
  box(-4.4, upY + 0.42, 7.7, 0.22, 0.84, 5.6, 0xba936c);
  box(-4.4, upY + 2.32, 7.7, 0.22, 0.76, 5.6, 0xc8a47c);
  for (const z of [5.15, 10.25]) box(-4.4, upY + 1.38, z, 0.24, 1.35, 0.55, bark);
  box(-4.3, upY + 0.86, 7.7, 0.42, 0.09, 5.2, wood); // window sill
  // North wall framed window overlooking the bus turnaround below (z = 4.95)
  box(-2.9, upY + 1.35, 4.95, 3.2, 2.7, 0.22, 0xc9a882);
  box(2.9, upY + 1.35, 4.95, 3.2, 2.7, 0.22, 0xc9a882);
  box(0, upY + 0.42, 4.95, 2.8, 0.84, 0.22, 0xba936c);
  box(0, upY + 2.34, 4.95, 2.8, 0.72, 0.22, 0xc8a47c);
  box(0, upY + 0.87, 4.95, 2.9, 0.08, 0.4, wood);
  // Soft warm glowing shoji accent in gable & amber upstairs window glow visible from afar
  const upLight = new T.PointLight(0xffbe74, 6.2, 7.8);
  upLight.position.set(-0.2, upY + 2.1, 7.4);
  scene.add(upLight);
  streamer?.registerLight('cafe', upLight);
  const upLantern = msh(new T.SphereGeometry(0.24, 14, 10), new T.MeshStandardMaterial({
    color: 0xffd292,
    emissive: 0xff9b40,
    emissiveIntensity: 1.8,
  }), -0.2, upY + 2.18, 7.4);
  upLantern.scale.y = 1.25;
  box(-0.2, upY + 2.55, 7.4, 0.02, 0.55, 0.02, bark);
  // Upper ceiling & raised rear pitched roof.
  box(0, upY + 2.74, 7.7, 9.2, 0.18, 5.9, bark);
  for (const side of [-1, 1]) {
    const upRoof = box(side * 2.4, upY + 3.55, 7.7, 5.75, 0.22, 6.5, 0x903e30);
    upRoof.rotation.z = -side * 0.36;
    tileRoof(scene, upRoof, true);
  }
  for (const endZ of [4.88, 10.52]) {
    const g = new T.BufferGeometry();
    g.setAttribute(
      'position',
      new T.Float32BufferAttribute([-4.6, upY + 2.7, endZ, 4.6, upY + 2.7, endZ, 0, upY + 4.42, endZ], 3),
    );
    g.computeVertexNormals();
    scene.add(new T.Mesh(g, new T.MeshStandardMaterial({ color: 0x6f402d, side: T.DoubleSide })));
  }
  // Upstairs furniture: futon, slippers, desk, stair hatch.
  // Wooden tatami mat under futon.
  box(2.25, upY + 0.03, 8.35, 2.2, 0.06, 2.7, 0xcab072);
  msh(new RoundedBoxGeometry(1.45, 0.16, 2.1, 3, 0.06), cream, 2.25, upY + 0.12, 8.35);
  msh(new RoundedBoxGeometry(1.48, 0.14, 1.5, 3, 0.05), indigo, 2.25, upY + 0.2, 8.65);
  msh(new RoundedBoxGeometry(0.62, 0.12, 0.36, 3, 0.05), 0xe6d4af, 2.25, upY + 0.25, 7.52);
  // Pair of slippers near the west window (puppy naps on one on arrival!).
  msh(new RoundedBoxGeometry(0.14, 0.045, 0.3, 2, 0.02), 0x8f4e32, -1.65, upY + 0.03, 6.42, 0, 0.3);
  msh(new RoundedBoxGeometry(0.14, 0.045, 0.3, 2, 0.02), 0x8f4e32, -1.38, upY + 0.03, 6.52, 0, -0.15);
  // Desk & lamp.
  box(-2.85, upY + 0.42, 9.45, 1.5, 0.08, 0.78, wood);
  for (const sx of [-3.48, -2.22]) box(sx, upY + 0.2, 9.45, 0.08, 0.4, 0.68, bark);
  msh(new T.CylinderGeometry(0.12, 0.15, 0.08, 16), 0x4b4238, -3.2, upY + 0.5, 9.35);
  msh(new T.SphereGeometry(0.09, 12, 10), new T.MeshStandardMaterial({ color: 0xffd796, emissive: 0xffa64a, emissiveIntensity: 1.5 }), -3.2, upY + 0.62, 9.35);
  // Prominent warm stairwell landing & visible descending steps in the east corner (階段 ↓).
  box(3.25, upY + 0.02, 5.95, 1.65, 0.06, 1.65, 0x261811);
  for (let s = 0; s < 5; s++) {
    box(3.25, upY - 0.14 - s * 0.24, 5.45 + s * 0.24, 1.35, 0.1, 0.28, wood);
  }
  // Glowing wooden railing & warm lantern guiding the eye right to the stairs.
  for (const sx of [2.42, 4.08]) box(sx, upY + 0.55, 5.95, 0.1, 1.05, 0.1, bark);
  box(2.42, upY + 0.98, 5.95, 0.1, 0.09, 1.6, wood);
  const stairGlow = new T.PointLight(0xffcb80, 5.5, 4.8);
  stairGlow.position.set(3.25, upY + 1.05, 5.95);
  scene.add(stairGlow);
  streamer?.registerLight('cafe', stairGlow);
  const downSign = lettering('↓ Café', 2.42, upY + 1.38, 6.2, 0.92, 0.3, '#b83c28', '#fff4dc');
  downSign.rotation.y = -Math.PI / 2;
  lettering('階段 ↓', 3.25, upY + 0.72, 5.14, 0.92, 0.28, '#39281d', '#fce3bc');
  // Downstairs stair corner marker.
  box(3.55, 0.4, 9.45, 0.9, 0.8, 0.75, 0x4d3123);
  lettering('↑ Loft', 3.55, 1.55, 9.95, 0.88, 0.27, '#39281d', '#fce3bc').rotation.y = Math.PI;

  // Framed photo slots on the upstairs south wall.
  const photoFrames = [];
  for (let i = 0; i < 4; i++) {
    const px = -2.25 + i * 1.5;
    box(px, upY + 1.58, 10.29, 1.12, 0.84, 0.05, bark);
    const canvasMesh = msh(
      new T.PlaneGeometry(0.96, 0.68),
      new T.MeshBasicMaterial({ color: 0xd9cbb0, side: T.DoubleSide }),
      px,
      upY + 1.58,
      10.255,
      0,
      Math.PI,
    );
    photoFrames.push(canvasMesh);
  }
  function updatePhotos(photos) {
    photoFrames.forEach((mesh, i) => {
      const p = photos[i];
      if (!p || !p.dataUrl) {
        mesh.userData.url = null;
        // A seasonal print fills each frame until the player hangs a photograph.
        if (mesh.material.map && mesh.material.map === mesh.userData.print) return;
        mesh.material.map?.dispose();
        mesh.userData.print=postcardTexture(['紅葉','初雪','桜の朝','夏の雲'][i],i);
        mesh.material.map=mesh.userData.print;
        mesh.material.color.set(0xffffff);
        mesh.material.needsUpdate = true;
        return;
      }
      if (mesh.userData.url === p.dataUrl) return;
      mesh.userData.url = p.dataUrl;
      const img = new Image();
      img.onload = () => {
        if (mesh.userData.url !== p.dataUrl) return;
        mesh.material.map?.dispose();
        mesh.userData.print=null;
        const tex = new T.Texture(img);
        tex.colorSpace = T.SRGBColorSpace;
        tex.needsUpdate = true;
        mesh.material.map = tex;
        mesh.material.color.set(0xffffff);
        mesh.material.needsUpdate = true;
      };
      img.src = p.dataUrl;
    });
  }
  updatePhotos(state.photos || []);

  // --- 3. Downstairs story details: till, tin of roasted coffee, clean cups, soup pot, back step, rewards ---
  // Wooden till / cash register with Fumi's note tucked underneath.
  box(3.38, 1.32, 7.36, 0.44, 0.34, 0.56, 0x3b3532);
  box(3.17, 1.24, 7.36, 0.06, 0.14, 0.38, 0xcab082);
  msh(new T.BoxGeometry(0.28, 0.015, 0.2), 0xf6e6bd, 3.05, 1.18, 7.36, 0, 0.22); // tucked note corner
  // Roasted coffee tin & two clean cups left by Fumi.
  msh(new T.CylinderGeometry(0.11, 0.11, 0.25, 20), 0x7e3726, 3.32, 1.3, 4.92);
  msh(new T.CylinderGeometry(0.115, 0.115, 0.04, 20), 0xc59a55, 3.32, 1.43, 4.92);
  const cupPair = [0, 1].map((i) => {
    const g = new T.Group();
    const col = i === 0 ? 0xf5e8cb : 0x2e5063;
    msh(new T.CylinderGeometry(0.08, 0.065, 0.12, 20), col, 0, 0.06, 0, 0, 0, 0, g);
    msh(new T.TorusGeometry(0.036, 0.008, 6, 14), col, 0.085, 0.06, 0, 0, 0, 0, g);
    g.position.set(3.26, 1.17, 4.28 + i * 0.28);
    scene.add(g);
    return g;
  });
  // Personal mug reward on shelf behind counter.
  const personalMug = new T.Group();
  msh(new T.CylinderGeometry(0.095, 0.08, 0.16, 20), 0xb74b30, 0, 0.08, 0, 0, 0, 0, personalMug);
  msh(new T.TorusGeometry(0.042, 0.01, 6, 14), 0xb74b30, 0.095, 0.08, 0, 0, 0, 0, personalMug);
  personalMug.position.set(4.02, 2.21, 5.75);
  personalMug.visible = Boolean(state.rewards?.personalMug);
  scene.add(personalMug);

  // Little coffee plant reward beside the tea window (from Emi).
  const windowPlant = new T.Group();
  msh(new T.CylinderGeometry(0.16, 0.12, 0.24, 16), 0xa86446, 0, 0.12, 0, 0, 0, 0, windowPlant);
  msh(new T.CylinderGeometry(0.025, 0.032, 0.42, 8), 0x5c3e2b, 0, 0.36, 0, 0, 0, 0, windowPlant);
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    const leaf = msh(new T.SphereGeometry(0.14, 10, 8), 0x356947, Math.cos(a) * 0.13, 0.42 + (i % 2) * 0.11, Math.sin(a) * 0.13, 0, 0, 0, windowPlant);
    leaf.scale.set(1.2, 0.38, 0.85);
    if (i % 2 === 0) msh(new T.SphereGeometry(0.035, 8, 6), 0xc53c28, Math.cos(a) * 0.17, 0.39 + (i % 2) * 0.11, Math.sin(a) * 0.17, 0, 0, 0, windowPlant);
  }
  windowPlant.position.set(-4.05, 1.01, 6.22);
  windowPlant.visible = Boolean(state.rewards?.coffeePlant);
  scene.add(windowPlant);

  // Soup pot on the cast-iron stove.
  const soupPot = new T.Group();
  msh(new T.CylinderGeometry(0.24, 0.22, 0.24, 24), 0x2a2523, 0, 0.12, 0, 0, 0, 0, soupPot);
  msh(new T.CylinderGeometry(0.22, 0.22, 0.03, 24), 0xdcb97b, 0, 0.22, 0, 0, 0, 0, soupPot);
  msh(new T.CylinderGeometry(0.26, 0.25, 0.03, 24), 0x47413c, 0, 0.25, 0, 0, 0, 0, soupPot);
  soupPot.position.set(-3.35, 1.32, 9.62);
  scene.add(soupPot);
  const soupSteam = steam(scene, -3.35, 1.62, 9.62);

  // Back door & sticky step leading east to the kitchen garden.
  box(4.42, 0.12, 8.95, 0.9, 0.16, 1.4, wood);
  box(4.82, 0.06, 8.95, 0.65, 0.12, 1.35, 0x6f4a34); // sticky wooden step!
  const doorSign = lettering('裏口', 4.25, 2.25, 8.95, 0.48, 0.24, '#3e2c22', '#fae4b9');
  doorSign.rotation.y = -Math.PI / 2;

  // Bowl of pickles reward sitting on the back step.
  const pickleBowl = new T.Group();
  msh(new T.CylinderGeometry(0.16, 0.1, 0.11, 20), 0x2f5363, 0, 0.055, 0, 0, 0, 0, pickleBowl);
  msh(new T.CylinderGeometry(0.135, 0.135, 0.03, 18), 0xede2b6, 0, 0.095, 0, 0, 0, 0, pickleBowl);
  for (let i = 0; i < 4; i++) {
    msh(new T.CylinderGeometry(0.032, 0.032, 0.02, 10), 0xdcb44a, (i - 1.5) * 0.045, 0.115, (i % 2 - 0.5) * 0.04, 0, 0, 0, pickleBowl);
  }
  pickleBowl.position.set(4.85, 0.12, 8.95);
  pickleBowl.visible = Boolean(state.npcs?.picklesReady);
  scene.add(pickleBowl);

  // Clear sightline check helper for veranda/garden/overlook trees (verandaTrees handled in trail.js).
  // Low cedar picket fence with open gate at z ≈ 8.95.
  for (const fx of [5.5, 13.0]) {
    for (let z = 2.0; z <= 9.6; z += 1.2) {
      if (fx === 5.5 && z > 7.8 && z < 9.9) continue; // open narrow gate behind kitchen
      box(fx, 0.42, z, 0.1, 0.84, 0.1, bark);
    }
    if (fx === 13.0) {
      box(fx, 0.55, 5.8, 0.08, 0.1, 7.6, wood, true);
    } else {
      box(fx, 0.55, 4.9, 0.08, 0.1, 5.8, wood, true);
    }
  }
  box(9.25, 0.55, 9.65, 7.5, 0.1, 0.08, wood, true);
  box(9.9, 0.55, 2.0, 6.2, 0.1, 0.08, wood, true);
  // Outdoor stone sink & faucet.
  box(6.1, 0.46, 2.75, 0.85, 0.92, 0.62, 0x8e8c84, true);
  box(6.1, 0.93, 2.75, 0.62, 0.06, 0.44, 0x5c7c82);
  box(6.1, 1.15, 2.52, 0.06, 0.45, 0.06, 0x625a4d);
  box(6.1, 1.32, 2.66, 0.05, 0.05, 0.28, 0xa88652);
  lettering('洗い場', 6.1, 1.62, 2.48, 0.62, 0.24, '#47362b', '#fae7c2');

  // Share the same three meshes across the beds. Preserve each plant's
  // pivot when it grows, and only rewrite matrices on a stage change.
  const sproutLeaf=new T.BoxGeometry(.08,.18,.03);
  const ripeLeaf=new T.BoxGeometry(.07,.34,.035);
  const daikon=new T.CylinderGeometry(.085,.06,.22,12);
  const stamp=new T.Object3D();
  function leaves(batch,scale,young){
    const count=young?4:6;
    const radius=young ? .04 : .08;
    let index=0;
    for(const r of [-1,1])for(const c of [-1,0,1]){
      for(let l=0;l<count;l++){
        const a=young?l*1.57:l*Math.PI/3;
        stamp.position.set(c*.5+Math.cos(a)*radius*scale,(young ? .08 : .28)*scale,r*.32+Math.sin(a)*radius*scale);
        stamp.rotation.set(young ? .35 : Math.sin(a)*.45,a,young?0:-Math.cos(a)*.45);
        stamp.scale.setScalar(scale);
        stamp.updateMatrix();
        batch.setMatrixAt(index++,stamp.matrix);
      }
    }
    batch.instanceMatrix.needsUpdate=true;
    batch.computeBoundingSphere();
  }
  const bedVisuals=PLACES.bedCoords.map(([bx,bz])=>{
    box(bx,.2,bz,2,.4,1.6,wood,true);
    const soil=msh(new T.BoxGeometry(1.78,.1,1.38),new T.MeshStandardMaterial({color:0x5f422c,roughness:1}),bx,.37,bz);
    function crop(geometry,color,count){
      const mesh=new T.InstancedMesh(geometry,mat(color),count);
      mesh.position.set(bx,.42,bz);
      mesh.castShadow=mesh.receiveShadow=true;
      scene.add(mesh);
      return mesh;
    }
    const sprouts=crop(sproutLeaf,0x5a8c46,24);
    const ripe=crop(ripeLeaf,0x457d3b,36);
    const roots=crop(daikon,0xf6f0dc,6);
    leaves(ripe,1,false);
    let index=0;
    const matrix=new T.Matrix4();
    for(const r of [-1,1])for(const c of [-1,0,1]){
      roots.setMatrixAt(index++,matrix.makeTranslation(c*.5,.07,r*.32));
    }
    return {soil,sprouts,ripe,roots,scale:0};
  });
  function updateBeds(beds){
    beds.forEach((bed,i)=>{
      const v=bedVisuals[i];
      if(!v)return;
      v.soil.material.color.set(bed.watered?0x3b2618:0x6b4b32);
      v.ripe.visible=v.roots.visible=bed.stage==='ripe';
      v.sprouts.visible=bed.stage==='seeded'||bed.stage==='growing';
      const scale=bed.stage==='growing'?1.35:.72;
      if(v.sprouts.visible&&scale!==v.scale){
        v.scale=scale;
        leaves(v.sprouts,scale,true);
      }
    });
  }
  updateBeds(state.beds);

  // --- 5. Bus Turnaround: Convex Mirror, Favor Board & Red Rural Bus ---
  const turnY = ground(3.1, -47);
  // Convex road mirror pole (reveals red bus coming around bend).
  const mX = 5.4, mZ = -41.5, mY = ground(mX, mZ);
  msh(new T.CylinderGeometry(0.06, 0.06, 3.2, 10), 0xc4562d, mX, mY + 1.6, mZ);
  msh(new T.CylinderGeometry(0.45, 0.45, 0.08, 28), 0xd85c2b, mX, mY + 3.05, mZ, Math.PI / 2, -0.7, 0);
  const mirrorGlass = msh(
    new T.SphereGeometry(0.41, 24, 16),
    new T.MeshStandardMaterial({ color: 0xe6eef2, roughness: 0.06, metalness: 0.92 }),
    mX - 0.05,
    mY + 3.05,
    mZ + 0.05,
  );
  mirrorGlass.scale.set(0.95, 0.95, 0.25);
  mirrorGlass.rotation.y = -0.7;

  // Village favor board with handwritten slips.
  const bX = PLACES.favorBoard.x, bZ = PLACES.favorBoard.z, bY = ground(bX, bZ);
  for (const sx of [-0.7, 0.7]) box(bX + sx, bY + 1.0, bZ, 0.12, 2.0, 0.12, bark, true);
  box(bX, bY + 1.45, bZ, 1.75, 1.15, 0.1, wood);
  box(bX, bY + 2.08, bZ, 2.0, 0.12, 0.35, bark);
  lettering('回覧板', bX, bY + 1.88, bZ + 0.06, 0.78, 0.24, '#39281d', '#fae4b9');
  const slips = [0, 1, 2].map((i) =>
    msh(new T.PlaneGeometry(0.42, 0.56), new T.MeshBasicMaterial({ color: 0xf9edd1, side: T.DoubleSide }), bX - 0.48 + i * 0.48, bY + 1.38, bZ + 0.06),
  );
  function updateBoard(boardIds) {
    slips.forEach((s, i) => (s.visible = i < boardIds.length));
  }
  updateBoard(state.boardIds || []);

  // Red rural bus (animated around the lower loop & pausing at the shelter!).
  const bus = new T.Group();
  msh(new RoundedBoxGeometry(2.35, 1.15, 6.2, 3, 0.12), cream, 0, 1.72, 0, 0, 0, 0, bus);
  msh(new RoundedBoxGeometry(2.38, 1.05, 6.24, 3, 0.12), red, 0, 0.85, 0, 0, 0, 0, bus);
  msh(new RoundedBoxGeometry(2.3, 0.26, 6.1, 3, 0.1), cream, 0, 2.38, 0, 0, 0, 0, bus);
  // Windows.
  const winMat = new T.MeshStandardMaterial({ color: 0xffd185, emissive: 0xffa64d, emissiveIntensity: 0.7, roughness: 0.2 });
  msh(new T.BoxGeometry(2.4, 0.72, 4.9), winMat, 0, 1.76, -0.1, 0, 0, 0, bus);
  msh(new T.BoxGeometry(2.05, 0.82, 0.08), winMat, 0, 1.76, 3.12, 0, 0, 0, bus);
  // Destination sign.
  const destSign = new T.Mesh(
    new T.PlaneGeometry(1.1, 0.28),
    new T.MeshBasicMaterial({ map: makeTextTexture(['春ノ木'], 256, 64, '#242b2a', '#ffe7a6', 'bold 38px serif') }),
  );
  destSign.position.set(0, 2.26, 3.15);
  bus.add(destSign);
  // Headlights & red taillights.
  for (const sx of [-0.75, 0.75]) {
    msh(new T.CylinderGeometry(0.14, 0.14, 0.08, 16), new T.MeshStandardMaterial({ color: 0xfff3c8, emissive: 0xffe49c, emissiveIntensity: 2.2 }), sx, 0.82, 3.12, Math.PI / 2, 0, 0, bus);
    msh(new T.CylinderGeometry(0.1, 0.1, 0.06, 12), new T.MeshStandardMaterial({ color: 0xff3b22, emissive: 0xcc2411, emissiveIntensity: 1.5 }), sx, 0.82, -3.12, Math.PI / 2, 0, 0, bus);
  }
  // Wheels.
  for (const sx of [-1.15, 1.15]) {
    for (const sz of [-1.95, 1.85]) {
      msh(new T.CylinderGeometry(0.46, 0.46, 0.28, 18), 0x262626, sx, 0.46, sz, 0, 0, Math.PI / 2, bus);
      msh(new T.CylinderGeometry(0.24, 0.24, 0.3, 14), 0xc8c8c0, sx, 0.46, sz, 0, 0, Math.PI / 2, bus);
    }
  }
  // Raised flask wave visible in driver window when player completed Nao's flask favor.
  const busFlask = msh(new T.CylinderGeometry(0.08, 0.08, 0.3, 12), 0x3b7684, -0.82, 1.65, 2.55, 0, 0, 0.2, bus);
  busFlask.visible = false;
  scene.add(bus);

  // --- 6. Creek, Blue Footbridge, Harunoki Bathhouse & Jun ---
  const creekPts = [
    new T.Vector3(6.5, -8.94, -65.8),
    new T.Vector3(-2.5, -8.94, -65.2),
    new T.Vector3(-9.5, -8.94, -64.8),
    new T.Vector3(-15.5, -8.94, -64.5),
    new T.Vector3(-22.5, -8.94, -63.8),
  ];
  const creekCurve = new T.CatmullRomCurve3(creekPts);
  const cs = creekCurve.getSpacedPoints(48);
  const creekMesh=addChannel(scene,cs,1.35);
  // Stepping stones along creek bank.
  const stones=new T.InstancedMesh(new T.DodecahedronGeometry(1,0),mat(0x6f6c64),16);
  for(let i=0;i<stones.count;i++){
    const p=cs[(i*3)%cs.length],radius=.32+i%3*.1;
    stamp.position.set(p.x,-8.88,p.z+(i%2?1.55:-1.55));
    stamp.rotation.set(0,i,0);
    stamp.scale.set(radius*1.2,radius*.55,radius);
    stamp.updateMatrix();
    stones.setMatrixAt(i,stamp.matrix);
  }
  stones.castShadow=stones.receiveShadow=true;
  scene.add(stones);

  // Vivid Blue Footbridge (too narrow for scooter!).
  const brX = PLACES.bridge.x, brZ = PLACES.bridge.z, brY = -8.78;
  box(brX, brY, brZ, 1.45, 0.16, 4.1, bridgeBlue);
  for (const sx of [-0.68, 0.68]) {
    for (const sz of [-1.85, -0.6, 0.6, 1.85]) box(brX + sx, brY + 0.52, brZ + sz, 0.11, 1.02, 0.11, bridgeBlue);
    box(brX + sx, brY + 0.94, brZ, 0.12, 0.1, 3.85, 0x2b5575);
  }
  // Narrow bollards on bridge ends (visually signals scooter cannot pass).
  for (const sz of [-2.2, 2.2]) box(brX, brY + 0.45, brZ + sz, 0.12, 0.9, 0.12, 0xe8d9b8);

  // Harunoki Bathhouse (湯) & steaming soaking tub.
  const bhX = PLACES.bathhouse.x, bhZ = PLACES.bathhouse.z, bhY = ground(bhX, bhZ);
  box(bhX, bhY + 1.65, bhZ, 5.2, 3.3, 5.6, 0xa88662, true);
  for (const side of [-1, 1]) {
    const r = box(bhX + side * 1.4, bhY + 3.85, bhZ, 3.35, 0.2, 6.4, 0x3b4852);
    r.rotation.z = -side * 0.38;
    tileRoof(scene, r, false);
  }
  // Warm glowing entrance window & 湯 noren facing east toward the bridge.
  const bhWin = box(bhX + 2.62, bhY + 1.65, bhZ, 0.08, 1.5, 2.2, 0xffc77e);
  bhWin.material.emissive = new T.Color(0xff9a38);
  bhWin.material.emissiveIntensity = 1.4;
  const bathNoren = lettering('湯', bhX + 2.86, bhY + 2.38, bhZ, 1.05, 0.72, '#24485c', '#fff0ca');
  bathNoren.rotation.y = Math.PI / 2;
  const bathLight = new T.PointLight(0xffb569, 7, 7);
  bathLight.position.set(bhX + 3.3, bhY + 2.3, bhZ);
  scene.add(bathLight);
  streamer?.registerLight('bathhouse', bathLight);
  const bathSteam = steam(scene, bhX + 0.5, bhY + 4.3, bhZ - 1.5);

  // Creek Bench reward (appears once Jun's empty pickle bowl is returned).
  const creekBench = new T.Group();
  const cbTop = msh(new T.BoxGeometry(1.85, 0.1, 0.55), wood, 0, 0.44, 0, 0, 0, 0, creekBench);
  msh(new T.BoxGeometry(0.14, 0.42, 0.42), bark, -0.68, 0.21, 0, 0, 0, 0, creekBench);
  msh(new T.BoxGeometry(0.14, 0.42, 0.42), bark, 0.68, 0.21, 0, 0, 0, 0, creekBench);
  creekBench.position.set(PLACES.creekBench.x, ground(PLACES.creekBench.x, PLACES.creekBench.z), PLACES.creekBench.z);
  creekBench.rotation.y = Math.PI * 0.1;
  creekBench.visible = Boolean(state.rewards?.creekBench);
  scene.add(creekBench);
  cbTop.castShadow = cbTop.receiveShadow = true;

  // --- 7. Hillside Greenhouse & Coffee Cherries ---
  const ghX = PLACES.greenhouse.x, ghZ = PLACES.greenhouse.z, ghY = ground(ghX, ghZ);
  const glassMat = new T.MeshStandardMaterial({
    color: 0xdff2ec,
    roughness: 0.12,
    metalness: 0.15,
    transparent: true,
    opacity: 0.42,
    emissive: 0xffd196,
    emissiveIntensity: 0.18,
    side: T.DoubleSide,
  });
  box(ghX, ghY + 0.25, ghZ, 5.2, 0.5, 7.6, 0x8d8272); // foundation
  // Timber ribs.
  for (const rz of [-3.6, -1.2, 1.2, 3.6]) {
    for (const rx of [-2.4, 2.4]) box(ghX + rx, ghY + 1.55, ghZ + rz, 0.14, 2.8, 0.14, 0x7c5a3f);
  }
  msh(new T.BoxGeometry(5.0, 2.5, 7.4), glassMat, ghX, ghY + 1.65, ghZ);
  for (const side of [-1, 1]) {
    const gr = msh(new T.BoxGeometry(3.2, 0.08, 7.7), glassMat, ghX + side * 1.32, ghY + 3.45, ghZ, 0, 0, -side * 0.42);
    gr.castShadow = false;
  }
  const ghLight = new T.PointLight(0xffd79d, 6, 8);
  ghLight.position.set(ghX, ghY + 2.4, ghZ);
  scene.add(ghLight);
  streamer?.registerLight('greenhouse', ghLight);
  lettering('珈琲温室', ghX - 2.6, ghY + 2.35, ghZ, 1.35, 0.36, '#395543', '#ffefd2').rotation.y = -Math.PI / 2;
  // Coffee shrubs inside greenhouse with removable red coffee cherries.
  const cherryClusters = [];
  const cherryGeometry=new T.SphereGeometry(.065,8,6);
  for (let i = 0; i < 3; i++) {
    const cz = ghZ - 2.1 + i * 2.1;
    msh(new T.CylinderGeometry(0.18, 0.22, 0.35, 10), 0x8c563c, ghX + 0.8, ghY + 0.65, cz);
    msh(new T.SphereGeometry(0.75, 14, 12), 0x356442, ghX + 0.8, ghY + 1.35, cz).scale.set(0.95, 1.05, 0.95);
    const cluster = new T.InstancedMesh(cherryGeometry,mat(0xc73022),6);
    cluster.receiveShadow=cluster.castShadow=true;
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3;
      cluster.setMatrixAt(k,new T.Matrix4().makeTranslation(
        ghX+.8+Math.cos(a)*.55,ghY+1.25+(k%2)*.25,cz+Math.sin(a)*.55
      ));
    }
    scene.add(cluster);
    cherryClusters.push(cluster);
  }
  function updateCherries(count) {
    cherryClusters.forEach((c, i) => (c.visible = i < count));
  }
  updateCherries(state.greenhouseCherries ?? 3);

  // --- 8. Cedar Ridge Overlook (deck & railing looking west at café + climbing road) ---
  const ovX = PLACES.overlook.x, ovZ = PLACES.overlook.z, ovY = ground(ovX, ovZ);
  box(ovX, ovY + 0.14, ovZ, 3.6, 0.28, 5.2, wood);
  for (const sz of [-2.4, -0.8, 0.8, 2.4]) box(ovX - 1.72, ovY + 0.68, ovZ + sz, 0.12, 1.05, 0.12, bark);
  box(ovX - 1.72, ovY + 1.15, ovZ, 0.14, 0.1, 5.0, wood);
  lettering('杉尾展望', ovX - 1.76, ovY + 0.85, ovZ + 2.4, 0.92, 0.28, '#46362b', '#fae6c0').rotation.y = -Math.PI / 2;
  // Ridge flask prop (appears once player leaves flask for Nao).
  const ridgeFlask = msh(new T.CylinderGeometry(0.07, 0.07, 0.26, 12), 0x3b7684, ovX - 1.55, ovY + 1.33, ovZ);
  ridgeFlask.visible = Boolean(state.npcs?.naoHasFlask);

  // --- 9. Villagers: Emi & Jun ---
  const emi = villager(scene, 'emi');
  emi.root.position.set(PLACES.emiHome.x, ground(PLACES.emiHome.x, PLACES.emiHome.z), PLACES.emiHome.z);
  const jun = villager(scene, 'jun');
  jun.root.position.set(PLACES.jun.x, ground(PLACES.jun.x, PLACES.jun.z), PLACES.jun.z);

  // --- 10. Vintage Mountain Scooter ---
  const scooter = new T.Group();
  const sCream = 0xf4e8cc;
  // Step-through chassis & red body.
  msh(new RoundedBoxGeometry(0.46, 0.42, 1.0, 3, 0.08), red, 0, 0.56, -0.22, 0, 0, 0, scooter);
  msh(new RoundedBoxGeometry(0.44, 0.1, 0.68, 2, 0.04), sCream, 0, 0.34, 0.25, 0, 0, 0, scooter);
  // Front leg shield.
  msh(new RoundedBoxGeometry(0.56, 0.68, 0.12, 3, 0.04), sCream, 0, 0.68, 0.48, -0.18, 0, 0, scooter);
  // Seat.
  msh(new RoundedBoxGeometry(0.36, 0.12, 0.56, 3, 0.05), 0x5c3723, 0, 0.78, -0.18, 0, 0, 0, scooter);
  // Rear wooden delivery crate.
  const crate = new T.Group();
  crate.position.set(0, 0.86, -0.68);
  msh(new T.BoxGeometry(0.46, 0.26, 0.42), 0x9b6d43, 0, 0.1, 0, 0, 0, 0, crate);
  const crateDaikon = msh(new T.CylinderGeometry(0.06, 0.045, 0.3, 10), 0xf6f0dc, 0, 0.24, 0, 0.3, 0, 0.4, crate);
  const crateCherries = msh(new T.SphereGeometry(0.11, 10, 8), 0xc73022, 0, 0.24, 0, 0, 0, 0, crate);
  const crateSoup = msh(new T.CylinderGeometry(0.11, 0.09, 0.12, 12), 0x3b4d5a, 0, 0.22, 0, 0, 0, 0, crate);
  const crateFlask = msh(new T.CylinderGeometry(0.065, 0.065, 0.24, 12), 0x3b7684, 0, 0.26, 0, 0, 0, 0, crate);
  const crateBowl = msh(new T.CylinderGeometry(0.12, 0.08, 0.09, 12), 0x2f5363, 0, 0.21, 0, 0, 0, 0, crate);
  scooter.add(crate);

  // Steering column, handlebars, headlight & front wicker basket.
  const fork = new T.Group();
  fork.position.set(0, 0.32, 0.56);
  msh(new T.CylinderGeometry(0.04, 0.04, 0.8, 10), sCream, 0, 0.38, 0, -0.15, 0, 0, fork);
  msh(new T.CylinderGeometry(0.024, 0.024, 0.72, 10), 0xc7c4b8, 0, 0.74, -0.06, 0, 0, Math.PI / 2, fork);
  msh(new T.CylinderGeometry(0.11, 0.1, 0.1, 16), new T.MeshStandardMaterial({ color: 0xfff0c2, emissive: 0xffd178, emissiveIntensity: 1.8 }), 0, 0.73, 0.06, Math.PI / 2, 0, 0, fork);
  // Woven front wicker basket (holds puppy!).
  const basket = new T.Group();
  basket.position.set(0, 0.48, 0.26);
  msh(new RoundedBoxGeometry(0.42, 0.28, 0.34, 2, 0.04), 0xb8894c, 0, 0, 0, 0, 0, 0, basket);
  msh(new T.BoxGeometry(0.36, 0.04, 0.28), 0x8d3b2b, 0, -0.09, 0, 0, 0, 0, basket); // cushion
  fork.add(basket);
  scooter.add(fork);

  const wheels = [];
  for (const wz of [-0.52, 0.62]) {
    const w = msh(new T.CylinderGeometry(0.28, 0.28, 0.11, 20), 0x262626, 0, 0.28, wz, 0, 0, Math.PI / 2, scooter);
    msh(new T.CylinderGeometry(0.14, 0.14, 0.13, 14), 0xd4d2c7, 0, 0.28, wz, 0, 0, Math.PI / 2, scooter);
    wheels.push(w);
  }
  const puppyBasketPos = new T.Vector3();
  scene.add(scooter);

  function updateCrate(item) {
    crateDaikon.visible = item === 'daikon';
    crateCherries.visible = item === 'cherries';
    crateSoup.visible = item === 'soup';
    crateFlask.visible = item === 'flask';
    crateBowl.visible = item === 'emptyBowl';
  }
  function updateScooter(sc, speed = 0, steer = 0, dt = 0) {
    scooter.position.set(sc.x, ground(sc.x, sc.z), sc.z);
    const dx=.57*Math.sin(sc.yaw), dz=.57*Math.cos(sc.yaw);
    const rise=ground(sc.x+dx,sc.z+dz)-ground(sc.x-dx,sc.z-dz);
    scooter.rotation.set(-Math.atan2(rise,1.14),sc.yaw,-steer*speed*.012,'YXZ');
    fork.rotation.y = steer * 0.45;
    for (const w of wheels) w.rotation.x += speed * dt / .28;
    updateCrate(sc.crateItem);
  }
  updateScooter(state.scooter);

  // Bus schedule loop animation.
  const busPos = new T.Vector3();
  const busTan = new T.Vector3();
  const stopT = roadCurve.getLengths(LOOP_WAYPOINTS.length * 24)[4 * 24] / roadCurve.getLength();
  let busIdle = true;
  let busWasIdle = true;
  let onBusBrake = null;

  const _east = new T.Vector3(1, 0, 0);
  const _west = new T.Vector3(-1, 0, 0);
  // Pre-register NPC visibility with sector streaming.
  streamer?.registerGroup('bathhouse', jun.root);
  function update(time, dt, curState, isRainy, naoAway) {
    const cafeActive = streamer ? streamer.isSectorActive('cafe') : true;
    const bathActive = streamer ? streamer.isSectorActive('bathhouse') : true;
    const ghActive = streamer ? streamer.isSectorActive('greenhouse') : true;
    soupSteam(time + 0.3, null, cafeActive);
    bathSteam(time + 1.1, null, bathActive);

    // Toggle visible reward props from state.
    personalMug.visible = Boolean(curState.rewards?.personalMug);
    windowPlant.visible = Boolean(curState.rewards?.coffeePlant);
    pickleBowl.visible = Boolean(curState.npcs?.picklesReady);
    creekBench.visible = Boolean(curState.rewards?.creekBench);
    ridgeFlask.visible = Boolean(curState.npcs?.naoHasFlask);
    cupPair.forEach((c, idx) => (c.visible = idx === 0 || curState.cafe?.brewStep === 0 || curState.cafe?.cupChoice !== idx));

    const run = busAt(curState.dayProgress);
    bus.visible = run.visible;
    busIdle = run.idle && run.visible;
    const u = (stopT + run.circuit) % 1;
    if (busIdle && !busWasIdle && onBusBrake) onBusBrake();
    busWasIdle = busIdle;

    roadCurve.getPointAt(u, busPos);
    roadCurve.getTangentAt(u, busTan);
    bus.position.set(busPos.x, ground(busPos.x, busPos.z) + (busIdle ? 0.015 * Math.sin(time * 18) : 0), busPos.z);
    bus.rotation.y = Math.atan2(busTan.x, busTan.z);
    // Nao raises flask when riding past Cedar Ridge overlook!
    busFlask.visible = Boolean(naoAway && curState.npcs?.naoHasFlask && busPos.x > 20 && busPos.z > -15 && busPos.z < 3);

    // Emi visits the café on rainy days after at least one trade.
    const emiAtCafe = Boolean(curState.npcs?.emiTrades >= 1 && isRainy);
    if (emiAtCafe) {
      emi.root.visible = cafeActive;
      if (cafeActive) {
        emi.root.position.set(-1.1, 0.124, 6.2);
        emi.draw(camera, time + 0.6, false, false, _east);
      }
    } else {
      emi.root.visible = ghActive;
      if (ghActive) {
        emi.root.position.set(PLACES.emiHome.x, ground(PLACES.emiHome.x, PLACES.emiHome.z), PLACES.emiHome.z);
        emi.draw(camera, time + 0.6, false, false, _west);
      }
    }
    if (bathActive) jun.draw(camera, time + 2.1, false, false, _east);
  }

  return {
    loopSamples, creekMesh,
    update,
    updateBeds,
    updateCherries,
    updateBoard,
    updatePhotos,
    updateScooter,
    getBasketWorldPos() {
      basket.getWorldPosition(puppyBasketPos);
      puppyBasketPos.y += 0.18;
      return puppyBasketPos;
    },
    getBusPosition() {
      return bus.visible ? busPos : null;
    },
    getEmiPosition(isRainy, curState) {
      return curState.npcs?.emiTrades >= 1 && isRainy
        ? { x: -1.1, z: 6.2, atCafe: true }
        : { x: PLACES.emiHome.x, z: PLACES.emiHome.z, atCafe: false };
    },
    setOnBusBrake(fn) {
      onBusBrake = fn;
    },
    isClear(x, z) {
      // Keep procedural trees off the road loop, garden, greenhouse, overlook, creek & bathhouse.
      if (distToRoadLoop(loopSamples, x, z) < 3.6) return false;
      if (x > 4.2 && x < 14.2 && z > 1.0 && z < 10.8) return false; // garden
      if (x > 20.5 && x < 29.5 && z > -31.5 && z < -20.5) return false; // greenhouse
      if (x > 24.5 && x < 33.0 && z > -8.5 && z < 0.5) return false; // overlook
      if (x > -21.5 && x < -4.0 && z > -74 && z < -60.5) return false; // creek + bathhouse
      // Sightline corridor straight west from Cedar Ridge overlook to the café!
      if (x > 4.5 && x < 29 && z > -6 && z < 6) return false;
      return true;
    },
    loopRoadMesh,
    setRoadColor(colorHex) {
      loopRoadMesh.material.color.set(colorHex);
    },
  };
}
