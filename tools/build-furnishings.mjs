// Bake the five reodesuxz packs and two BOOTH sets into regional scenes. Run with
// node tools/build-furnishings.mjs [path to the private extracted packs]
import {addShrine,buildPreview,compile} from './build-valley.mjs';
import {NodeIO} from '@gltf-transform/core';
import { finishCafe } from './build-kissaten.mjs';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { homedir } from 'node:os';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const source = resolve(process.argv[2] || join(homedir(), 'Downloads', 'Last Bus Cafe - Blender'));
const out = new URL('../assets/harunoki/', import.meta.url);
await mkdir(out, { recursive: true });
const kitchen = 'kitchen-cafe', coffee = 'cafe-drinks-pastries', town = 'japanese-town';
const street = 'sushi-japan-street', shrine = 'japanese-shrine';
const left = -Math.PI / 2, right = -left;
// Models are measured from the centre of their footprint. Y is the height
// above the local terrain shelf. Keep the service tray and kitchen interactive.
const rooms = {
  cafe: [
    [kitchen,'coffee_grinder',3.72,1.165,4.47,.69,left],
    [coffee,'coffee_bean_jar',3.79,1.165,4.98,1.22],
    [coffee,'kettle_gooseneck',3.62,1.165,6.12,1.32,.35],
    [coffee,'cookie_plate',-1.48,.946,7.08,1.19],
    [coffee,'sugar_dispenser',-2.28,.946,7.6,1.08],
    [coffee,'napkin_holder',-2.27,.946,7.8,1.22,right],
    [street,'lucky_cat',4.04,1.723,5.76,.49,left],
    [kitchen,'teapot',4.04,2.683,6.87,.84,right],
    [shrine,'bonsai',-4.23,1.01,4.05,.45,right],
    [kitchen,'mug',-2.34,4.68,9.46,1.32,.8],
    [coffee,'cheesecake_slice',-2.53,4.68,9.57,1.16,-.4],
    [street,'shoji_screen',-2.065,4.23,5.095,1.01],
    [street,'shoji_screen',-3.58,4.23,5.095,1.01],
    [shrine,'bonsai',-4.22,5.125,5.86,.48,right],
    [street,'lucky_cat',1.04,5.13,5.01,.36,-.53],
  ],
  lane: [
    // Tea outside Harunoki Store. Leave the central street clear for the bus.
    [street,'bicycle',-9.73,.015,-48.91,1.18,right-.06],
    [town,'vending_machine',-6.45,.01,-48.89,1],
    [shrine,'paper_umbrella',-4.15,.012,-50.78,1.17],
    [town,'tea_house_table_set',-3.57,.012,-50.77,1,left],
    [town,'pine_bonsai_tree',-11.64,0,-49.82,1.04,.34],
    [street,'ramen_cart',7.4,.012,-56.8,1.05,-.45],
    [street,'soy_sauce_set',6.94,1.23,-56.77,.54,-.45],
    [street,'chopsticks_rest',7.18,1.23,-56.62,.73,-.45],
    [street,'counter_stool',7.35,.01,-55.62,1,-.5],
    [street,'counter_stool',6.56,.01,-56.0,1,-.3],
    [town,'bamboo_cluster',15.95,0,-55.37,1.08],
    [town,'bamboo_cluster',16.25,0,-54.74,.8,.7],
    [town,'bamboo_fence',14.81,.01,-54.44,1.03],
  ],
  station: [
    [town,'vending_machine',-1.3,.36,-76.5,.93],
    [street,'bicycle',-.16,.36,-77.74,1.08,-.22],
    [town,'bamboo_cluster',-5.62,0,-78.31,1.25],
    [town,'bamboo_cluster',-5.23,0,-79.1,.87,.7],
  ],
  shrine: [
    [shrine,'omikuji_rack',-13.65,.01,-91.44,.97,-.6],
    [town,'ema_rack',-13.16,.01,-95.32,1.03,-.75],
    [shrine,'bamboo_cluster',-18.6,0,-95.13,.96],
    [shrine,'bamboo_cluster',-18.2,0,-96.04,1.1,1.5],
    [shrine,'bamboo_fence',-14.02,0,-96.03,.92],
  ],
};

// Warm cedar, indigo glazes and vermilion accents, with darker contact edges.
const palette = {
  sblue:0x275366, wood:0x985335, wood2:0x70412a, woodend:0xce8d52,
  black:0x251e21, dark:0x27383a, steel:0xb68850, steel2:0x614639,
  noren:0x244157, vermil:0xb13b22, red:0xb33621, lantern:0xc34024,
  stone:0x898273, pine:0x28463b, pine2:0x476545, leaf:0x456049, leaf2:0x69773c,
  white:0xffeac8, cream:0xffedbb, glow:0xffd682, cat:0xffe4ae,
};
// The source uses solid discs for both bicycle wheels. Keep the frame,
// basket, saddle and handlebars, and open the wheels up for side views.
function detailBike(model) {
  model.traverse(part => {
    if (!part.isMesh || !['black','pole'].includes(part.material.name)) return;
    const g = part.geometry;
    g.setIndex(Array.from(g.index.array).filter(i=>g.attributes.position.getY(i)>.7));
  });
  function fit(geometry,color) {
    model.add(new T.Mesh(geometry,new T.MeshStandardMaterial({color})));
  }
  for (const z of [-.45,.45]) {
    fit(new T.TorusGeometry(.272,.024,5,24).rotateY(right).translate(0,.295,z),0x251e21);
    for(let i=0;i<8;i++) {
      fit(new T.BoxGeometry(.006,.54,.006).rotateX(i*Math.PI/8).translate(0,.295,z),0xae9782);
    }
    fit(new T.BoxGeometry(.032,z<0?.24:.52,.035).translate(0,z<0?.41:.55,z),0x774538);
    fit(new T.BoxGeometry(.034,.031,.42).translate(0,.296,z*.58),0x745341);
  }
  fit(new T.BoxGeometry(.04,.16,.04).translate(0,.66,-.14),0x503627);
}
const loader = new GLTFLoader();
// GLTFExporter uses FileReader even for texture-free binary output.
globalThis.FileReader ??= class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer();
    this.onloadend();
  }
};
const exporter = new GLTFExporter();
for (const [room, layout] of Object.entries(rooms)) {
  const scene = new T.Scene();
  scene.name = room;
  const groups = { matte: [], light: [], glass: [] };
  for (const [pack, name, x, y, z, scale, angle = 0] of layout) {
    const raw = await readFile(join(source,pack,name+'.glb'));
    const { scene: model } = await loader.parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length),'');
    if(name==='bicycle') detailBike(model);
    const bounds = new T.Box3().setFromObject(model, true);
    const centre = bounds.getCenter(new T.Vector3());
    const matrix = new T.Matrix4().makeTranslation(x,y,z)
      .multiply(new T.Matrix4().makeRotationY(angle))
      .scale(new T.Vector3().setScalar(scale))
      .multiply(new T.Matrix4().makeTranslation(-centre.x,-bounds.min.y,-centre.z));
    model.traverse(mesh => {
      if (!mesh.isMesh) return;
      const mat = mesh.material, id = mat.name;
      const group = id === 'glass' ? 'glass' : id === 'glow' ? 'light' : 'matte';
      const geom = mesh.geometry.clone();
      // Raise the food cart's short curtain above the serving ledge.
      if(name==='ramen_cart' && id==='noren') geom.scale(1,.36,.5).translate(0,1.152,.23);
      if(name==='ramen_cart' && id==='white') return;
      geom.applyMatrix4(mesh.matrixWorld).applyMatrix4(matrix);
      for (const attr of Object.keys(geom.attributes)) {
        if (!['position','normal'].includes(attr)) geom.deleteAttribute(attr);
      }
      const tint = new T.Color(palette[id] ?? mat.color);
      if (name==='ramen_cart' && id==='lantern') tint.setHex(0x954629);
      if (name==='vending_machine' && id==='sblue' && room==='station') tint.setHex(0xa13329);
      const pos = geom.attributes.position;
      const colors = new T.BufferAttribute(new Uint8Array(pos.count*3),3,true);
      for (let i=0; i<pos.count; i++) {
        const occlusion = .64 + .36*T.MathUtils.smoothstep(pos.getY(i)-y,0,Math.min(.45,(bounds.max.y-bounds.min.y)*scale*.55));
        colors.setXYZ(i,tint.r*occlusion,tint.g*occlusion,tint.b*occlusion);
      }
      geom.setAttribute('color',colors);
      groups[group].push(geom);
    });
  }
  for (const [kind, parts] of Object.entries(groups)) {
    if (!parts.length) continue;
    const material = new T.MeshStandardMaterial({name:kind,vertexColors:true,roughness:.86,side:T.DoubleSide});
    if (kind==='glass') Object.assign(material,{transparent:true,opacity:.18,depthWrite:false,roughness:.23});
    if (kind==='light') material.emissive.setRGB(1.25,.58,.16);
    const mesh = new T.Mesh(mergeGeometries(parts),material);
    mesh.name = room+'-'+kind;
    scene.add(mesh);
  }
  const base = await exporter.parseAsync(scene,{binary:true});
  let glb = base;
  if (room==='cafe') glb=await finishCafe(base,source);
  if (room==='shrine') {
    const doc=await new NodeIO().readBinary(new Uint8Array(base));
    await addShrine(doc,source);
    glb=await compile(doc);
  }
  await writeFile(new URL(room+'.glb',out),new Uint8Array(glb));
  console.log(room,glb.byteLength,'bytes');
}
if (process.env.HARUNOKI_PREVIEW==='1') await buildPreview(source,out);
