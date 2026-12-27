import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { MeshoptDecoder } from '../node_modules/meshoptimizer/meshopt_decoder.mjs';

export async function loadModels(renderer) {
  const ktx = new KTX2Loader()
    .setTranscoderPath('./node_modules/three/examples/jsm/libs/basis/')
    .detectSupport(renderer);
  const loader = new GLTFLoader().setKTX2Loader(ktx).setMeshoptDecoder(MeshoptDecoder);
  const files = {
    shiba: 'characters/shiba.glb',
  };
  for (const name of ['tea', 'plant', 'table', 'lantern', 'rice-ball']) {
    files[name] = 'cafe/' + name + '.glb';
  }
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
          tex.anisotropy = 4;
          models[name] = tex;
        } else models[name] = await loader.loadAsync(url);
      }),
    );
  } finally {
    ktx.dispose();
  }
  return models;
}

// Place by footprint centre and floor height, independent of the authoring origin.
export function placeModel(parent, source, x, y, z, size, axis = 'y', angle = 0) {
  const object = source.clone();
  const bounds = new T.Box3().setFromObject(object, true);
  const scale = size / bounds.getSize(new T.Vector3())[axis];
  const center = bounds.getCenter(new T.Vector3());
  const holder = new T.Group();
  object.position.sub(center.setY(bounds.min.y));
  object.traverse((m) => {
    if (m.isMesh) m.castShadow = m.receiveShadow = true;
  });
  holder.add(object);
  holder.scale.setScalar(scale);
  holder.rotation.y = angle;
  holder.position.set(x, y, z);
  parent.add(holder);
  return holder;
}
