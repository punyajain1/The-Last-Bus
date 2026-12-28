// Compose only the pieces used on the map. Keep source packs outside the web root.
import {join as path} from 'node:path';
import {mkdir,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {NodeIO,Document} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {copyToDocument,dedup,flatten,join,meshopt,prune,textureCompress,unpartition,weld} from '@gltf-transform/functions';
import {MeshoptEncoder} from 'meshoptimizer';
import sharp from 'sharp';

const half=Math.PI/2;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder});

// Preserve nested transform trees, texture bindings and shared geometry.
export async function arrange(doc,folder,layout) {
  const scene=doc.getRoot().listScenes()[0];
  for (const [name,x,y,z,angle=0,size=1] of layout) {
    const item=await io.read(path(folder,name+'.glb'));
    const roots=item.getRoot().listScenes()[0].listChildren();
    const copy=copyToDocument(doc,item,roots);
    const group=doc.createNode(name).setTranslation([x,y,z])
      .setRotation([0,Math.sin(angle/2),0,Math.cos(angle/2)])
      .setScale(Array.isArray(size)?size:[size,size,size]);
    for(const root of roots)group.addChild(copy.get(root));
    scene.addChild(group);
  }
}

export async function compile(doc,limit=512) {
  await MeshoptEncoder.ready;
  await doc.transform(flatten(),dedup(),weld(),join(),prune(),unpartition(),
    textureCompress({encoder:sharp,targetFormat:'webp',resize:[limit,limit],quality:86}),
    meshopt({encoder:MeshoptEncoder,level:'medium',quantizePosition:16}));
  return io.writeBinary(doc);
}

export async function addRoom(doc,source) {
  const layout=[];
  // Two mats under the writing desk, three beside the futon.
  for(const x of [-3.32,-2.42])layout.push(['JP_Tatami_Full',x,4.233,9.15]);
  for(const z of [7.45,8.35,9.25])layout.push(['JP_Tatami_Full',2.25,4.235,z,half,[1,.97,1.23]]);
  layout.push(
    ['JP_Floor_Chair',-2.85,4.283,8.64,Math.PI,1.13],
    ['JP_Low_Chest',-.62,4.232,9.99,0,1.28],
    ['JP_Tea_Set',-.62,5.001,9.99,0,1.24],
    ['JP_Hanging_Scroll',-3.67,5.07,10.27,0,1.32],
    ['JP_Fusuma_Closed',2.24,4.245,5.088,Math.PI,[1.03,1.33,1]],
  );
  await arrange(doc,path(source,'Washitsu/Models/Individual'),layout);
}

export async function addShrine(doc,source) {
  // +Z is the approach. Recess the steps behind the original bow position.
  const x=-16.5,z=-94.86;
  const courtyard=[];
  for(const dx of [-1.88,1.88])for(const dz of [-2,2])
    courtyard.push(['01_GravelGroundTile',x+dx,-.074,-92.74+dz,0,[.94,1,1]]);
  await arrange(doc,path(source,'AI94_NightShrine/parts'),[
    ...courtyard,
    ['08_KomainuOpen',-18.18,0,-90.72,.23],['09_KomainuClosed',-14.82,0,-90.72,-.23],
    ['13_MainShrine',x,0,z],['16_LatticeDoors',x,.51,z+.95],
    ['14_OfferingBox',x,.15,z+1.875],['15_BellAndRope',x,.89,z+1.24],
    ['02_ToriiLarge',x,0,-91.2],['21_ShimenawaAndShide',x,2.11,-91.02,0,1.07],
    ['22_HangingLantern',x-.69,1.93,-90.99,0,.74],
    ['22_HangingLantern',x+.69,1.93,-90.99,0,.74],
    ['06_TallStoneLantern',-17.96,0,-92.64,0,.77],
    ['06_TallStoneLantern',-15.04,0,-92.64,0,.77],
    ['10_TemizuyaShelter',-19.18,0,-92.71,half],
    ['11_WaterBasin',-19.18,0,-92.71,half],
    ['12_HishakuDipper',-19.1,.84,-92.37,half],
    ['24_BroomAndBucket',-19.1,0,-93.94,half],
    ['19_CedarTall',-18.92,0,-96.53,0,1.62],
    ['20_CedarBent',-13.43,0,-97.22,0,1.42],
    ['04_PathStraight',x,-.019,-91.85],['04_PathStraight',x,-.019,-89.87],
  ]);
}

// The 55-pack README leaves redistribution undecided. Keep this local-only
// scenery separate from the game's shareable regional files.
export async function buildPreview(source,out) {
  const dir=fileURLToPath(new URL('local/',out));
  await mkdir(dir,{recursive:true});
  const layouts={
    storefronts:[
      ['Arch_Machiya',-8,0,-52,0,[1.19,1.04,.86]],
      ['Arch_TeaHouse',12,0,-58,0,[1.38,1.20,1.094]],
      ['Prop_SakeBarrel',-10.65,.01,-48.98,0,.93],
      ['Prop_SakeBarrel',-11.18,.01,-49.1,0,.79],
      ['Nature_PineTree',-12.99,0,-50.39,.4,1.11],
      ['Prop_RiceDryingRack',16.73,0,-51.79,0,1.14],
      ['Prop_FarmHandcart',8.35,0,-49.3,-.52,.89],
      ['Nature_Shrub',8.29,.02,-55.46,0,.61],
      ['Nature_ZenRocks',-4.26,.02,-53.52,half,.96],
    ],
    baths:[
      ['Module_OnsenPrivacyScreen',-16.99,.24,-78.52,0,1],
      ['Prop_OnsenWoodTubSet',-16.04,.24,-77.65,0,.74],
      ['Prop_OnsenNorenGate',-15.48,0,-73.95,0,1.1],
      ['Prop_OnsenWashStation',-18.02,0,-73.8,0,.84],
      ['Nature_Bamboo',-18.96,0,-79.24,0,1.23],
      ['Nature_ZenRocks',-19.66,0,-76.39,half,1.02],
      ['Prop_StoneLantern',-13.29,0,-74.06,0,.91],
    ],
  };
  for(const [id,layout] of Object.entries(layouts)){
    const doc=new Document();
    doc.createScene(id);
    await arrange(doc,path(source,'Japan_Stylized_LowPoly_55/GLB'),layout.map(([name,...rest])=>['JP_'+name+'_Main',...rest]));
    const bytes=await compile(doc,512);
    await writeFile(path(dir,id+'.glb'),bytes);
    console.log(id,bytes.length,'bytes (private preview)');
  }
}
