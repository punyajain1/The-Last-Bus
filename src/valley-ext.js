import {landscape} from './surfaces.js';
import {fishingFloat} from './motion.js';
import * as T from 'three';
import { batchArchitecture } from './streaming.js';
import { steam } from './evening.js';

export const EXT_PLACES = {
  pier: { x: -6.2, z: -66.8 },
  onsen: { x: -16.8, z: -76.5 },
  stall: { x: 10.6, z: -47.2 },
  station: { x: -2.5, z: -76.5 },
  vending: { x: -1.3, z: -76.5 },
  fork: { x: -2.5, z: -92.0 },
  shrine: { x: -16.5, z: -94.0 },
  waterfall: { x: 13.5, z: -94.0 },
  lookout: { x: -2.5, z: -104.5 },
  summit: { x: -2.5, z: -114.5 },
  parking: [
    { x: -4.8, z: -58.5, label: 'Bridge trail' },
    { x: 0.6, z: -75.5, label: 'Old station' },
    { x: 0.4, z: -90.5, label: 'Cedar fork' },
  ],
};

// The same profile drives the mesh, camera and Mugi. Sloping shoulders
// replace the old abrupt 8.6 metre step at the edge of the summit.
export function mountainRise(x,z) {
  const d = -z;
  if (d <= 92 || Math.abs(x+2.5)>=13) return 0;
  const ramp = (start,end) => T.MathUtils.clamp((d-start)/(end-start),0,1);
  const shoulders = 1-T.MathUtils.smoothstep(Math.abs(x+2.5),3,13);
  return (4.2*ramp(92,102.5)+4.4*ramp(106.5,112.5))*shoulders;
}

export function buildValleyExt({ scene, box, lettering, ground, state, streamer, cube, creek }) {
  // Keep the collision shapes resident while the worker hides far detail.
  let first=scene.children.length;
  function finishArea(sector) {
    const group=new T.Group();
    for(const node of scene.children.slice(first)){
      if(!node.isLight) group.add(node);
    }
    batchArchitecture(group,cube);
    streamer.registerGroup(sector,group);
    scene.add(group);
    first=scene.children.length;
  }
  const mats = new Map();
  const mat = (color, roughness = 0.85, extra = {}) => {
    const key = `${color}_${roughness}_${JSON.stringify(extra)}`;
    if (!mats.has(key)) mats.set(key, new T.MeshStandardMaterial({ color, roughness, ...extra }));
    return mats.get(key);
  };
  const put = (parent, geo, material, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const m = new T.Mesh(geo, material.isMaterial ? material : mat(material));
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  function stoneCluster(rows) {
    const rocks=new T.InstancedMesh(new T.DodecahedronGeometry(1),mat(0xffffff),rows.length);
    const part=new T.Object3D();
    rows.forEach(([x,y,z,w,h,d,color],i)=>{
      part.position.set(x,y,z);
      part.rotation.set(.15*Math.sin(i),i*.52,.24*Math.cos(i));
      part.scale.set(w,h,d);
      part.updateMatrix();
      rocks.setMatrixAt(i,part.matrix);
      rocks.setColorAt(i,new T.Color(color));
    });
    rocks.castShadow=rocks.receiveShadow=true;
    scene.add(rocks);
  }
  function lantern(x,y,z,sector){
    const light=new T.PointLight(0xffb359,5,5.2);
    light.position.set(x,y,z);
    scene.add(light);
    streamer.registerLight(sector,light);
    const paper=mat(0xffcb79,.58,{emissive:0xff9231,emissiveIntensity:2});
    put(scene,new T.CylinderGeometry(.14,.13,.35,12),paper,x,y,z);
    for(const dy of [-.19,.19])box(x,y+dy,z,.33,.045,.33,0x54392b);
    box(x,y-.46,z,.13,.53,.13,0x674634);
  }

  // --- 5a. Wooden fishing pier beside the blue footbridge (-6.2, -66.8) ---
  const pierY = -8.76;
  box(-6.2, pierY, -66.8, 1.5, 0.14, 3.2, 0x845b43);
  for (const px of [-6.8, -5.6]) {
    for (const pz of [-68.0, -65.6]) box(px, pierY - 0.35, pz, 0.14, 0.85, 0.14, 0x56392c);
  }
  const castLine = new T.Group();
  const rodMesh = put(castLine, new T.CylinderGeometry(0.012, 0.022, 1.9, 6), 0x845b43, -6.2, pierY + 0.95, -66.4, 0.95, 0, 0);
  const bobber = put(castLine, new T.SphereGeometry(0.075, 10, 8), 0xc73c28, -6.2, -8.88, -64.9);
  const rodTip=new T.Vector3(0,.95,0).applyQuaternion(rodMesh.quaternion).add(rodMesh.position);
  const float=fishingFloat(creek,rodTip,new T.Vector3(-6.2,-6,-64.9));
  const line=new T.BufferGeometry().setFromPoints([rodTip,bobber.position]);
  const thread=new T.Line(line,new T.LineBasicMaterial({color:0xe8dfbd,transparent:true,opacity:.64}));
  thread.frustumCulled=false;
  castLine.add(thread);
  rodMesh.castShadow = false;
  castLine.visible = false;
  scene.add(castLine);

  // --- 5a. Outdoor onsen terrace overlooking the valley (-20.8, -70.2) ---
  const onX = EXT_PLACES.onsen.x, onZ = EXT_PLACES.onsen.z, onY = ground(onX, onZ);
  box(onX, onY + 0.12, onZ, 4.6, 0.24, 4.2, 0x7e543a);
  box(onX + 2.1, onY + 0.95, onZ, 0.14, 1.8, 4.0, 0x6b4a33); // cedar privacy screen
  // Stone bath rim & steaming turquoise pool.
  box(onX - 0.6, onY + 0.42, onZ, 2.4, 0.45, 2.4, 0x77746d, true);
  const onsenWater = put(
    scene,
    new T.BoxGeometry(2.05, 0.12, 2.05),
    mat(0x52b6bd, 0.18, { transparent: true, opacity: 0.88 }),
    onX - 0.6,
    onY + 0.61,
    onZ,
  );
  onsenWater.castShadow = false;
  lantern(onX-1.79,onY+.98,onZ+.95,'bathhouse');
  const rimStones=[];
  for(const side of [-1,1]){
    for(let j=0;j<7;j++){
      const u=(j-3)*.325;
      for(const [dx,dz] of [[u,side*1.11],[side*1.1,u]]){
        rimStones.push([onX-.6+dx,onY+.66,onZ+dz,.23,.13+.04*Math.sin(j*2),.21,
          [0x6c655f,0x85827b,0x686765][j%3]]);
      }
    }
  }
  stoneCluster(rimStones);
  box(onX-.86,onY+.79,onZ-1.09,.18,1.05,.18,0x997651);
  box(onX-.86,onY+1.3,onZ-.85,.18,.13,.7,0xb58458).rotation.x=.13;
  put(scene,new T.CylinderGeometry(.034,.024,.57,8),mat(0x98ccde,.2),onX-.86,onY+.96,onZ-.53);
  for(const side of [-1,1])box(onX+1.1,onY+.31,onZ+.6+side*.54,.46,.26,.1,0x54392b);
  // Resting cedar bench facing west over the valley.
  box(onX + 1.1, onY + 0.42, onZ + 0.6, 0.55, 0.1, 1.5, 0x8f6239);
  const onsenSteam = steam(scene, onX - 0.6, onY + 0.82, onZ, 2.2);
  lettering('露天風呂', onX + 2.02, onY + 1.55, onZ, 1.25, 0.34, '#39281d', '#fae4b9').rotation.y = -Math.PI / 2;

  finishArea('bathhouse');

  // --- 5b. Rice terraces (3 stepped paddies southeast of village) ---
  const riceWaterMat = [];
  for (let i = 0; i < 3; i++) {
    const px = 14.5, pz = -53.5 + i * 3.8, py = ground(px, pz) + i * 0.28;
    box(px, py + 0.08, pz, 7.6, 0.24, 3.2, 0x6f553b);
    const rMat = new T.MeshStandardMaterial({ color: 0x9fa356, roughness: 0.42 });
    const surface = put(scene, new T.BoxGeometry(7.2, 0.08, 2.8), rMat, px, py + 0.20, pz);
    surface.castShadow = false;
    riceWaterMat.push(rMat);
  }

  // --- 5b. Roadside vegetable honesty stall (10.6, -47.2) ---
  const stX = EXT_PLACES.stall.x, stZ = EXT_PLACES.stall.z, stY = ground(stX, stZ);
  for (const sx of [-0.9, 0.9]) box(stX + sx, stY + 1.0, stZ, 0.12, 2.0, 0.12, 0x5c3c2e, true);
  box(stX, stY + 0.72, stZ, 2.0, 0.12, 0.85, 0x8f6239);
  const stallRoof = box(stX, stY + 2.0, stZ, 2.4, 0.12, 1.35, 0x3b4852);
  stallRoof.rotation.x = 0.2;
  lettering('無人販売', stX, stY + 1.65, stZ + 0.48, 1.05, 0.3, '#4a3624', '#fae8be');
  for (const ox of [-0.45, 0, 0.45]) {
    put(scene, new T.SphereGeometry(0.14, 8, 6), ox < 0 ? 0x588a45 : ox > 0 ? 0xd96e34 : 0xf2ebd4, stX + ox, stY + 0.88, stZ);
  }

  finishArea('turnaround');

  // --- 5b. Old railway sleepers & station with glowing vending machine ---
  for (let z = -72; z >= -92; z -= 1.6) {
    const ry = ground(-2.5, z);
    box(-2.5, ry + 0.05, z, 1.9, 0.08, 0.26, 0x4c3c31);
  }
  for (const rx of [-3.1, -1.9]) {
    const rail = put(scene, new T.BoxGeometry(0.08, 0.08, 21), 0x5b5d61, rx, ground(rx, -82) + 0.12, -82);
    rail.castShadow = false;
  }
  const platY = ground(-1.3, -76.5);
  box(-0.7, platY + 0.18, -76.5, 2.6, 0.36, 4.4, 0x807970);
  // Glowing retro vending machine.
  const cabinet = box(-1.3, platY + 1.15, -76.5, 0.92, 1.75, 0.72, 0xc94935, true);
  const vendGlow = put(
    scene,
    new T.BoxGeometry(0.76, 0.82, 0.06),
    new T.MeshStandardMaterial({ color: 0xfff5db, emissive: 0xffd584, emissiveIntensity: 1.45, roughness: 0.2 }),
    -1.3,
    platY + 1.38,
    -76.12,
  );
  vendGlow.castShadow = false;
  // Keep a visible, usable machine even if the detail download fails.
  const stationFallback = new T.Group();
  stationFallback.add(cabinet, vendGlow);
  scene.add(stationFallback);
  lettering('自販機', -1.3, platY + 2.04, -76.10, 0.78, 0.24, '#243c4c', '#fff0ca');

  // --- 5b. Marked scooter parking bays ---
  for (const bay of EXT_PLACES.parking) {
    const by = ground(bay.x, bay.z);
    box(bay.x, by + 0.04, bay.z, 1.6, 0.06, 2.2, 0x7b7569);
    const pSign = lettering('P', bay.x, by + 1.1, bay.z - 1.15, 0.42, 0.42, '#28495c', '#fff4da');
    box(bay.x, by + 0.55, bay.z - 1.15, 0.08, 1.1, 0.08, 0x4d3a2c);
    pSign.position.y = by + 1.15;
  }

  finishArea('station');

  // --- 5c. Cedar fork signpost (-2.5, -92) ---
  const fy = ground(-2.5, -92);
  box(-2.5, fy + 1.1, -92, 0.14, 2.2, 0.14, 0x5c3c2e, true);
  lettering('← 社　↑ 山頂　→ 滝', -2.5, fy + 1.85, -91.9, 1.9, 0.34, '#3e2c22', '#fae4b9');

  // Paths from fork to shrine (west), waterfall (east), lookout & summit (north).
  const linkPath = (x1, z1, x2, z2, width = 1.6) => {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const mx = (x1 + x2) / 2, mz = (z1 + z2) / 2;
    const m = box(mx, ground(mx, mz) + 0.05, mz, width, 0.08, len, 0xab9675);
    m.rotation.y = Math.atan2(x2 - x1, z2 - z1);
  };
  linkPath(-2.5, -92, -16.5, -94, 1.25);
  linkPath(-2.5, -92, 13.5, -94, 1.5);


  // --- 5c. Hidden shrine (west branch: -16.5, -94) ---
  const shX = EXT_PLACES.shrine.x, shZ = EXT_PLACES.shrine.z, shY = ground(shX, shZ);
  const shrineStart=scene.children.length;
  for (const sx of [-1.2, 1.2]) box(shX + sx, shY + 1.5, shZ + 2.8, 0.22, 3.0, 0.22, 0xa84930, true);
  box(shX, shY + 2.85, shZ + 2.8, 3.2, 0.26, 0.32, 0xa84930);
  box(shX, shY + 1.1, shZ - .52, 2.73, 2.2, 3.1, 0x7b5238, true);
  for (const side of [-1, 1]) {
    const r = box(shX + side * 0.72, shY + 2.45, shZ, 1.65, 0.16, 2.45, 0x3b4852);
    r.rotation.z = -side * 0.45;
  }
  const lanternGlow = put(
    scene,
    new T.BoxGeometry(0.28, 0.34, 0.28),
    new T.MeshStandardMaterial({ color: 0xffd788, emissive: 0xffa642, emissiveIntensity: 1.4 }),
    shX + 1.35,
    shY + 0.95,
    shZ + 1.3,
  );
  lanternGlow.castShadow = false;
  box(shX + 1.35, shY + 0.42, shZ + 1.3, 0.36, 0.84, 0.36, 0x7d7a72);
  for(const i of [-1,1]){
    box(shX+i*.84,shY+1.13,shZ+1.05,.13,2.2,.14,0x9f3e27);
    box(shX+i*.38,shY+1.1,shZ+1.02,.72,1.75,.08,0x452d24);
    for(let j=0;j<5;j++)box(shX+i*(.1+j*.14),shY+1.1,shZ+1.08,.04,1.76,.04,0xa47952);
  }
  box(shX,shY+.12,shZ+1.33,2.22,.24,.68,0x6d6054);
  box(shX,shY+2.13,shZ+1.08,2.73,.14,.21,0x993922);
  box(shX,shY+2.95,shZ+2.8,3.64,.12,.44,0x343139);
  box(shX,shY+2.35,shZ+2.8,2.95,.13,.17,0x993922);
  box(shX,shY+.49,shZ+1.4,.83,.45,.38,0x825536);
  for(const y of [.36,.68])box(shX,shY+y,shZ+1.4,.93,.068,.48,0x452e28);
  for(let j=0;j<6;j++)box(shX-.35+j*.14,shY+.73,shZ+1.4,.07,.055,.37,0xbe8a51);
  const shrineFallback=new T.Group();
  shrineFallback.add(...scene.children.slice(shrineStart));
  batchArchitecture(shrineFallback,cube);
  scene.add(shrineFallback);
  // Keep the approach clear. The bench stays when the kit replaces the shell.
  const benchX=shX-1.66;
  box(benchX,shY+.36,shZ+4.52,1.12,.12,.44,0x845b43,true);
  for(const i of [-1,1])box(benchX+i*.39,shY+.16,shZ+4.52,.1,.32,.36,0x553a27);
  const shrineLight=new T.PointLight(0xffb16a,9,5);
  shrineLight.position.set(shX+.94,shY+1.5,shZ+2.04);
  scene.add(shrineLight);
  streamer.registerLight('forest',shrineLight);

  // --- 5c. Waterfall (east branch: 13.5, -94) ---
  const wfX = EXT_PLACES.waterfall.x, wfZ = EXT_PLACES.waterfall.z, wfY = ground(wfX, wfZ);
  box(wfX + 2.4, wfY + 3.8, wfZ, 3.2, 7.6, 5.2, 0x5d615e, true);
  const fallMat = new T.MeshStandardMaterial({
    color: 0xb6e8f2,
    emissive: 0x3e7d8c,
    emissiveIntensity: 0.25,
    transparent: true,
    opacity: 0.82,
  });
  const fallSheet = put(scene, new T.BoxGeometry(0.24, 7.2, 2.2), fallMat, wfX + 0.72, wfY + 3.6, wfZ);
  fallSheet.castShadow = false;
  const flow={value:0};
  fallMat.onBeforeCompile=shader=>{
    shader.uniforms.flowTime=flow;
    shader.vertexShader='varying vec3 fallPos;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nfallPos=position;');
    shader.fragmentShader='varying vec3 fallPos;uniform float flowTime;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float strand=sin(fallPos.z*17.)+.37*cos(fallPos.z*43.);
      float run=sin((fallPos.y+flowTime*4.)*2.5+strand*2.);
      float sheen=.13*strand+.07*run+.18*smoothstep(-.2,.8,run+strand);
      float foam=1.-smoothstep(-3.6,-2.2,fallPos.y+strand*.24);
      outgoingLight=mix(outgoingLight*(1.+sheen),vec3(.67,.93,1.),foam*.86);
      #include <opaque_fragment>`);
  };
  const cascade=[];
  for(const side of [-1,1]){
    for(let i=0;i<11;i++){
      const h=.86+.42*Math.sin(i*4);
      cascade.push([wfX+1.25+.33*Math.sin(i),wfY+i*.69,wfZ+side*(2.5+.21*Math.cos(i)),
        1.42,h,1.73,i%2?0x4e635f:0x707772]);
    }
    for(let i=0;i<10;i++){
      const a=i*.27;
      cascade.push([wfX-.38-2.16*Math.sin(a),wfY+.16,wfZ+side*2.1*Math.cos(a),
        .49,.27+.15*Math.sin(6*a),.46,i%2?0x60786b:0x79857a]);
    }
  }
  stoneCluster(cascade);
  const pool = put(
    scene,
    new T.CylinderGeometry(2.2, 2.2, 0.12, 18),
    mat(0x41a6b8, 0.18, { transparent: true, opacity: 0.85 }),
    wfX - 0.6,
    wfY + 0.08,
    wfZ,
  );
  pool.castShadow = false;
  box(wfX-4,wfY+.36,wfZ+2.4,.55,.1,1.5,0x845b43);
  for(const i of [-1,1])box(wfX-4,wfY+.16,wfZ+2.4+i*.53,.44,.32,.12,0x653b26);
  lantern(wfX-2.2,wfY+.73,wfZ+2.3,'forest');
  const fallsMist = steam(scene, wfX + 0.2, wfY + 0.4, wfZ, 3.8);

  // --- 5c. Mountain lookout (-2.5, -104.5) & Snowy summit (-2.5, -114.5) ---
  const loY = ground(-2.5, -104.5) + 4.2;
  finishArea('forest');
  const vertices=[],colors=[],indices=[];
  const tone=new T.Color(),snowTone=new T.Color(0xe8eff7);
  const cols=53, rows=65;
  for(let row=0;row<rows;row++){
    const z=-92-row*.5;
    for(let col=0;col<cols;col++){
      const x=-15.5+col*.5;
      const rise=mountainRise(x,z);
      const i=row*cols+col;
      vertices.push(x,ground(x,z)+rise+.015,z);
      const centre=Math.abs(x+2.5);
      const snowLine=6.7+.5*Math.sin(x*3)+.4*Math.cos(z*1.2);
      tone.set(centre<=1.25?0xab9675:0x5d7564);
      tone.lerp(snowTone,T.MathUtils.smoothstep(rise,snowLine-1,snowLine));
      tone.multiplyScalar(.94+.06*Math.sin(col*34+row*5));
      colors.push(tone.r,tone.g,tone.b);
      if(row&&col)indices.push(i-cols-1,i-cols,i,i-cols-1,i,i-1);
    }
  }
  const terrain=new T.BufferGeometry();
  terrain.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  terrain.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  terrain.setIndex(indices);
  terrain.computeVertexNormals();
  const hillside=new T.Mesh(terrain,new T.MeshLambertMaterial({vertexColors:true}));
  landscape(hillside).vertexColors=true;
  scene.add(hillside);
  box(-2.5, loY + 0.12, -104.5, 5.0, 0.24, 4.2, 0x8b623f);
  // Leave the centre of the lookout clear for the ascent.
  for(const side of [-1,1]){
    box(-2.5+side*1.8,loY+.75,-102.5,1.22,.12,.12,0x5c3c2e);
    for(const offset of [-.5,.5])box(-2.5+side*1.8+offset,loY+.44,-102.5,.09,.67,.09,0x5c3c2e);
  }
  lettering('展望台', -4.3, loY + .74, -102.42, 1.08, .34, '#3e2c22', '#fae4b9');
  const suY = ground(-2.5, -114.5) + 8.6;
  box(-2.5, suY + 0.12, -114.5, 5.6, 0.24, 3.8, 0xdfe8f0);
  box(-2.5, suY + 1.0, -115.6, 0.18, 2.0, 0.18, 0x5c3c2e, true);
  lettering('山頂', -2.5, suY + 1.65, -115.48, 0.9, 0.36, '#283f4f', '#fff4da');

  // Distant lit café beacon visible when returning down from the summit/lookout after dusk.
  const summitBeacon = put(
    scene,
    new T.SphereGeometry(0.45, 10, 8),
    new T.MeshStandardMaterial({ color: 0xffcf7d, emissive: 0xffa030, emissiveIntensity: 0 }),
    0,
    5.4,
    4.8,
  );
  summitBeacon.castShadow = false;

  let castTimer = 0;
  function setSeason(seasonIndex) {
    const colors = [0xd4a448, 0xd8e3ec, 0x78a9bc, 0x4f9446]; // Autumn gold, winter frost, spring flooded, summer lush
    for (const r of riceWaterMat) r.color.set(colors[seasonIndex] || colors[0]);
  }
  setSeason(state.seasonIndex);

  function update(time, dt, curState, nightStrength) {
    onsenSteam(time + 0.5, null, streamer.isSectorActive('bathhouse'));
    fallsMist(time + 1.3, null, streamer.isSectorActive('forest'));
    flow.value=time;
    fallMat.emissiveIntensity = .25+.06*Math.sin(time*3);
    summitBeacon.material.emissiveIntensity = nightStrength * 2.2;

    if (curState.worldExt?.fishingCast === 'waiting') {
      castTimer += dt;
      if (castTimer > 3.5) {
        curState.worldExt.fishingCast = 'bite';
        castTimer = 0;
      }
    }
    const stage=curState.worldExt.fishingCast;
    castLine.visible=stage!=='idle';
    if(castLine.visible){
      float.update(bobber.position,dt,time,stage==='bite');
      line.attributes.position.setXYZ(1,...bobber.position);
      line.attributes.position.needsUpdate=true;
    }
  }

  function getInteractable({ x, z, floor, curState, announce, play, persist, syncGuide, unlockDecor, rest }) {
    if (floor !== 'downstairs') return null;

    // 5a Fishing pier.
    if (Math.hypot(x - EXT_PLACES.pier.x, z - EXT_PLACES.pier.z) < 2.2) {
      const f = curState.worldExt.fishingCast;
      if (f === 'idle') {
        return {
          prompt: 'E  ·  Cast fishing line into the creek',
          action: () => {
            if(!float.cast(bobber.position))return;
            curState.worldExt.fishingCast = 'waiting';
            castTimer = 0;
            play?.('water');
            announce?.('Line settles softly into the creek — watch for ripples');
            persist?.();
          },
        };
      }
      if (f === 'waiting') {
        return {
          prompt: 'E  ·  Reel in line early',
          action: () => {
            curState.worldExt.fishingCast = 'idle';
            play?.('ui');
            announce?.('Reeled the line back onto the pier');
            persist?.();
          },
        };
      }
      return {
        prompt: 'E  ·  Reel in creek trout     L  ·  Catch & release',
        action: () => {
          curState.worldExt.fishingCast = 'idle';
          curState.worldExt.fishCaught = (curState.worldExt.fishCaught || 0) + 1;
          curState.inventory.fish = (curState.inventory.fish || 0) + 1;
          play?.('serve');
          announce?.('Reeled in a silver creek trout (+1 fish)');
          syncGuide?.();
          persist?.();
        },
        altWall: () => {
          curState.worldExt.fishingCast = 'idle';
          curState.worldExt.fishReleased = (curState.worldExt.fishReleased || 0) + 1;
          play?.('water');
          announce?.('Slipped the trout gently back into the current');
          persist?.();
        },
      };
    }

    // 5a Outdoor onsen terrace.
    if (Math.hypot(x - EXT_PLACES.onsen.x, z - EXT_PLACES.onsen.z) < 2.8) {
      return {
        prompt: 'E  ·  Rest by the outdoor onsen terrace',
        action: () => {
          curState.worldExt.onsenVisits = (curState.worldExt.onsenVisits || 0) + 1;
          play?.('water');
          rest('onsen');
        },
      };
    }

    // 5b Honesty vegetable stall.
    if (Math.hypot(x - EXT_PLACES.stall.x, z - EXT_PLACES.stall.z) < 2.4) {
      return {
        prompt:
          curState.worldExt.stallTakenDay === curState.day
            ? 'E  ·  Read the honesty stall sign'
            : 'E  ·  Take fresh veggies from the honesty stall',
        action: () => {
          if (curState.worldExt.stallTakenDay === curState.day) {
            play?.('paper');
            announce?.('“Fresh greens every morning — pay whatever fits your pocket.”');
          } else {
            curState.worldExt.stallTakenDay = curState.day;
            curState.inventory.vegCrate = (curState.inventory.vegCrate || 0) + 1;
            play?.('harvest');
            announce?.('Picked up fresh terrace greens (+1 veg)');
            syncGuide?.();
            persist?.();
          }
        },
      };
    }

    // 5b Station vending machine.
    if (Math.hypot(x - EXT_PLACES.vending.x, z - EXT_PLACES.vending.z) < 2.2) {
      return {
        prompt: 'E  ·  Grab a warm canned coffee',
        action: () => {
          curState.inventory.canCoffee = (curState.inventory.canCoffee || 0) + 1;
          play?.('ui');
          announce?.('Warm tin coffee clinks into the tray (+1 can coffee)');
          syncGuide?.();
          persist?.();
        },
      };
    }

    // 5c Hidden shrine.
    if (Math.hypot(x-benchX,z-shZ-4.52)<1.28) {
      return {prompt:'E  ·  Sit beside the shrine gate',action:()=>rest('shrine')};
    }
    if (Math.hypot(x - EXT_PLACES.shrine.x, z - EXT_PLACES.shrine.z) < 3.2) {
      return {
        prompt: 'E  ·  Bow at the hidden forest shrine     L  ·  Sit',
        altWall: () => rest('shrine'),
        action: () => {
          curState.worldExt.shrineVisited = true;
          unlockDecor?.('shrine-charm');
          play?.('torii');
          announce?.('A cedar charm rests on the ledge — pin it on your upstairs wall');
          persist?.();
        },
      };
    }

    // 5c Waterfall.
    if (Math.hypot(x - EXT_PLACES.waterfall.x, z - EXT_PLACES.waterfall.z) < 3.4) {
      return {
        prompt: 'E  ·  Pause by the waterfall bench',
        action: () => {
          curState.worldExt.waterfallVisited = true;
          play?.('water');
          rest('waterfall');
        },
      };
    }

    // 5c Mountain lookout & Snowy summit.
    if (Math.hypot(x - EXT_PLACES.lookout.x, z - EXT_PLACES.lookout.z) < 3.2) {
      return {
        prompt: 'E  ·  Take in the view from the lookout',
        action: () => {
          play?.('chime');
          rest('lookout');
        },
      };
    }
    if (Math.hypot(x - EXT_PLACES.summit.x, z - EXT_PLACES.summit.z) < 3.4) {
      return {
        prompt: 'E  ·  Rest at the snowy summit',
        action: () => {
          curState.worldExt.summitVisited = true;
          play?.('season');
          rest('summit');
        },
      };
    }
    return null;
  }

  return {
    update,
    setSeason,
    getInteractable,
    stationFallback,shrineFallback,
    fallsPos: EXT_PLACES.waterfall,
    isScooterBlocked(x, z) {
      // Narrow shrine path and bridge are walking-only.
      if (z < -90 && (x < -4.5 || z < -92)) return true;
      return false;
    },
  };
}
