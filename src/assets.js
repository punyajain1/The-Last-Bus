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
  const names = ['plant', 'lantern', 'rice-ball'];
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
