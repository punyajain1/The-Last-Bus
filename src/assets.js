import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { MeshoptDecoder } from '../node_modules/meshoptimizer/meshopt_decoder.mjs';

const _bounds = new T.Box3();
const _size = new T.Vector3();
const _center = new T.Vector3();

function createLoader(renderer) {
  const ktx = new KTX2Loader()
    .setTranscoderPath('./node_modules/three/examples/jsm/libs/basis/')
    .detectSupport(renderer);
  const loader = new GLTFLoader().setKTX2Loader(ktx).setMeshoptDecoder(MeshoptDecoder);
  return { loader, ktx };
}

// Critical startup assets only (fast first frame for upstairs morning intro).
export async function loadModels(renderer) {
  const { loader, ktx } = createLoader(renderer);
  const files = {
    shiba: 'characters/shiba.glb',
    table: 'cafe/table.glb',
    tea: 'cafe/tea.glb',
  };
  const textureLoader = new T.TextureLoader();
  for (const map of ['color', 'normal']) files[map] = 'cafe/plank-' + map + '.webp';
  const models = {};
  try {
    await Promise.all(
      Object.entries(files).map(async ([name, file]) => {
        const url = './assets/' + file;
        if (file.endsWith('.webp')) {
          const tex = await textureLoader.loadAsync(url);
          if (name === 'color') tex.colorSpace = T.SRGBColorSpace;
          tex.wrapS = tex.wrapT = T.RepeatWrapping;
          tex.repeat.set(2, 2);
          tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy?.() || 4);
          models[name] = tex;
        } else {
          models[name] = await loader.loadAsync(url);
        }
      }),
    );
  } finally {
    ktx.dispose();
  }
  return models;
}

// Defer non-essential downstairs props until after the first rendered frame.
export function loadDeferredModels(renderer, onLoaded) {
  const { loader, ktx } = createLoader(renderer);
  const names = ['lantern', 'rice-ball'];
  const jobs = names.map(async (name) => {
    try {
      const gltf = await loader.loadAsync('./assets/cafe/' + name + '.glb');
      onLoaded?.(name, gltf);
    } catch {
      // Optional decorative prop; skip cleanly if unavailable.
    }
  });
  return Promise.all(jobs).finally(() => ktx.dispose());
}

// Place by footprint centre and floor height, reusing scratch Box3/Vector3 to avoid GC churn.
export function placeModel(parent, source, x, y, z, size, axis = 'y', angle = 0) {
  const object = source.clone();
  _bounds.setFromObject(object, true);
  _bounds.getSize(_size);
  _bounds.getCenter(_center);
  const scale = size / (_size[axis] || 1);
  const holder = new T.Group();
  object.position.set(-_center.x, -_bounds.min.y, -_center.z);
  object.traverse((m) => {
    if (m.isMesh) {
      m.castShadow = m.receiveShadow = true;
      m.frustumCulled = true;
    }
  });
  holder.add(object);
  holder.scale.setScalar(scale);
  holder.rotation.y = angle;
  holder.position.set(x, y, z);
  parent.add(holder);
  return holder;
}

// A hand-lettered drink menu fits the backlit face on both cabinets.
function drinkDisplay() {
  const canvas=document.createElement('canvas');
  canvas.width=384;
  canvas.height=544;
  const c=canvas.getContext('2d');
  c.fillStyle='#ffe2a3';
  c.fillRect(0,0,384,544);
  const labels=['珈琲','みかん','緑茶','桃','水'];
  const colors=['#763426','#da6820','#466147','#cd7368','#33738c'];
  for(let row=0;row<3;row++){
    const y=12+row*180;
    c.fillStyle='#47382e';
    c.fillRect(0,y+108,384,43);
    for(let i=0;i<5;i++){
      const x=38+i*77, kind=(i+row*2)%5;
      c.fillStyle='#ae8754';
      c.fillRect(x-18,y+8,36,100);
      c.fillStyle=colors[kind];
      c.fillRect(x-22,y+15,44,88);
      c.fillStyle='#fff1d5';
      c.textAlign='center';
      c.font='bold 17px serif';
      Array.from(labels[kind]).forEach((ch,k)=>c.fillText(ch,x,y+39+k*20));
      c.font='bold 16px sans-serif';
      c.fillText('¥100',x,y+126);
      c.fillStyle=row===2?'#ff7655':'#88d9db';
      c.fillRect(x-18,y+133,36,10);
    }
  }
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  return new T.MeshBasicMaterial({map});
}

// Static props are baked into a handful of draws per location. Fetch each
// scene once, then let the existing sector worker hide it on distant trips.
export function createFurnishings(scene, blocks, ground, streamer, onReady) {
  // Half-extents include the same 30 cm player radius used by walk.js.
  blocks.push(
    [-9.73,-48.91,1.05,.61], [-6.45,-48.89,.75,.67], // shop bike and drinks
    [-3.76,-50.77,.88,1.4], [7.4,-56.8,1.23,1], // outdoor tea and cart
    [7.35,-55.62,.49,.5], [6.56,-56.0,.49,.5],
    [14.81,-54.44,1.42,.39], [-.16,-77.74,.58,1.1],
    [-18.18,-90.72,.61,.64], [-14.82,-90.72,.61,.64], // shrine guardians
    [-19.18,-92.71,1,1.16], [-17.96,-92.64,.6,.6], [-15.04,-92.64,.6,.6],
    [-16.5,-93,.78,.57],
    [-13.65,-91.44,1.14,.77], [-13.16,-95.32,1,.78],
    [-14.02,-96.03,1.86,.38],
  );
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const areas = [
    { id:'cafe', sector:'cafe', x:0, z:6, radius:32 },
    { id:'lane', sector:'village', x:2, z:-51, radius:38 },
    { id:'station', sector:'station', x:-1.3, z:-76.5, radius:30 },
    { id:'shrine', sector:'forest', x:-16.5, z:-94, radius:30 },
  ];
  // The 55-piece preview has no redistribution terms. Never request it on hosted builds.
  if (['127.0.0.1','localhost','[::1]'].includes(location.hostname) && !new URLSearchParams(location.search).has('publicBuild')) {
    areas.push(
      { id:'storefronts', sector:'village', x:2,z:-51,radius:38,local:true,
        bounds:[[-10.96,-48.99,.79,.54],[16.73,-51.79,1.75,.88],[8.35,-49.3,1.15,1.35],[-4.26,-53.52,1.08,1.42]] },
      { id:'baths', sector:'bathhouse', x:-16.8,z:-76.5,radius:28,local:true,
        bounds:[[-16.99,-78.52,2.26,.43],[-18.02,-73.8,1.2,.76],[-13.29,-74.06,.58,.6],
          [-16.53,-73.95,.37,.4],[-14.43,-73.95,.37,.4]] },
    );
  }
  let menu;
  async function load(area) {
    try {
      const base='./assets/harunoki/'+(area.local?'local/':'');
      const {scene:group} = await loader.loadAsync(base+area.id+'.glb');
      if(area.bounds) blocks.push(...area.bounds);
      group.position.y = ground(area.x,area.z);
      group.traverse(node => {
        if (!node.isMesh) return;
        node.castShadow = !node.material.transparent;
        node.receiveShadow = true;
        if (node.material.transparent) node.material.depthWrite = false;
      });
      if (area.id==='station' || area.id==='lane') {
        const station=area.id==='station';
        const screen=new T.Mesh(new T.PlaneGeometry(.71,1.01),menu ??= drinkDisplay());
        const scale=station ? .93 : 1;
        screen.scale.setScalar(scale);
        screen.position.set(station?-1.3:-6.45,(station ? .36 : .01)+scale*1.2,
          (station?-76.5:-48.89)+scale*.38);
        group.add(screen);
      }
      group.visible = streamer.isSectorActive(area.sector);
      // Keep the loaded shop silhouettes on the horizon as the old houses did.
      if(area.id==='storefronts') group.visible=true;
      else streamer.registerGroup(area.sector,group);
      scene.add(group);
      onReady(area.id,group);
    } catch (error) {
      if(area.local && error.response?.status===404) return;
      console.warn('Unable to load scenery',area.id,error);
      area.retry = performance.now()/1000 + 30;
    }
  }
  let next = 0;
  return (x,z,time,vx=0,vz=0) => {
    if (time < next) return;
    next = time + .2;
    for (const area of areas) {
      if (area.retry > time) continue;
      const distance=Math.hypot(x-area.x,z-area.z);
      const predicted=Math.hypot(x+2*vx-area.x,z+2*vz-area.z);
      if (distance>area.radius && (vx*vx+vz*vz>144 || predicted>area.radius)) continue;
      area.retry = Infinity;
      void load(area);
    }
  };
}
