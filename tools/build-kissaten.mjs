// Offline conversion only. Keep BOOTH sources out of the public game directory.
import { readFile } from 'node:fs/promises';
import { join as path } from 'node:path';
import * as T from 'three';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { copyToDocument } from '@gltf-transform/functions';
import { addRoom, compile } from './build-valley.mjs';

// Read just the mesh. Resolve diffuse maps from the extracted pack explicitly
// so neither the FBX's absolute texture paths nor a browser DOM are needed.
async function furniture(doc, source, name) {
  const root = path(source,'Counter_Stool');
  const data = await readFile(path(root,name+'.fbx'));
  const manager = new T.LoadingManager();
  const placeholder = new T.TextureLoader(manager);
  placeholder.load = () => new T.Texture();
  manager.addHandler(/.*/,placeholder);
  const model = new FBXLoader(manager).parse(data.buffer.slice(data.byteOffset,data.byteOffset+data.length),'');
  model.updateMatrixWorld(true);
  const part = model.getObjectByProperty('isMesh',true);
  const geo = part.geometry.clone().applyMatrix4(part.matrixWorld);
  const texture = doc.createTexture(name).setMimeType('image/png')
    .setImage(await readFile(path(root,'Texture',name+'_diff.png')));
  const material = doc.createMaterial(name).setBaseColorTexture(texture)
    .setMetallicFactor(0).setRoughnessFactor(.77);
  const primitive = doc.createPrimitive().setMaterial(material);
  const buffer = doc.getRoot().listBuffers()[0];
  const {position,normal,uv} = geo.attributes;
  for (let i=0;i<uv.count;i++) uv.setY(i,1-uv.getY(i));
  for (const [id,attr] of [['POSITION',position],['NORMAL',normal],['TEXCOORD_0',uv]]) {
    const accessor = doc.createAccessor().setBuffer(buffer).setType('VEC'+attr.itemSize).setArray(attr.array);
    primitive.setAttribute(id,accessor);
  }
  if(geo.index) primitive.setIndices(doc.createAccessor().setBuffer(buffer).setType('SCALAR').setArray(geo.index.array));
  return doc.createMesh(name).addPrimitive(primitive);
}

export async function finishCafe(base,source) {
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
  const doc = await io.readBinary(new Uint8Array(base));
  const scene = doc.getRoot().listScenes()[0];
  const place = (mesh,x,y,z,angle=0,scale=[1,1,1]) => {
    scene.addChild(doc.createNode().setMesh(mesh).setTranslation([x,y,z])
      .setRotation([0,Math.sin(angle/2),0,Math.cos(angle/2)]).setScale(scale));
  };

  // Little Atelier. Two adjoining sections support the existing tea service.
  const counter = await furniture(doc,source,'counter');
  const stool = await furniture(doc,source,'stool');
  for(const z of [3.5175,5.3025]) place(counter,-2.1,.12,z,0,[2.625,.885,1.785/1.66858]);
  for(const z of [3.87,4.97]) place(stool,-1.17,.121,z,0,[1.12,1,1.12]);

  // sozai-yasan-v. Keep the pour-over stand, till, window and stair landing free.
  const pieces = [
    ['EspressoMachine',3.50,1.165,3.82,-Math.PI/2],
    ['BoothSofa',.40,.12,9.79,Math.PI],
    ['Table',.40,.12,8.94,0,[1.16,1,1.16]],
    ['Tableware_Set',.40,.84,8.94,Math.PI],
    ['CakeShowcase',1.69,.12,9.78,Math.PI],
    ['Plant',-.64,.12,9.74,0,[.89,.89,.89]],
  ];
  for (const [name,...placement] of pieces) {
    const file = path(source,'cafe-furniture-set-01','glb','Cafe_'+name+'.glb');
    const item = await io.read(file);
    const model = item.getRoot().listMeshes()[0];
    const mesh = copyToDocument(doc,item,[model]).get(model);
    place(mesh,...placement);
  }
  // Metals need a little diffuse response in the café's non-HDR environment.
  for (const mat of doc.getRoot().listMaterials()) {
    mat.setMetallicFactor(Math.min(.38,mat.getMetallicFactor()));
    if (mat.getName()==='Glass_Clear') mat.setAlphaMode('BLEND').setBaseColorFactor([.72,.86,.93,.12]);
  }
  await addRoom(doc,source);
  return compile(doc);
}
