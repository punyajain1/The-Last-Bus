import test from 'node:test';
import assert from 'node:assert/strict';
import { Worker } from 'node:worker_threads';
import * as T from 'three';
import {createSceneryQueue,createGenerator,instances,batchArchitecture} from '../src/streaming.js';
import {grassData,groveData,leafData} from '../src/scenery-data.js';
import {bakePixels,canopyPixels} from '../src/terrain-data.js';
import {qualityController,performancePanel} from '../src/performance.js';

test('worker transfers identical seeded data for terrain, groves, grass and leaves',async t=>{
  // Bridge only the worker global. Execute the production module on a real thread.
  const script=new URL('../src/scenery-worker.js',import.meta.url);
  const runner=`
    import {parentPort} from 'node:worker_threads';
    globalThis.self={postMessage:(msg,buffers)=>parentPort.postMessage(msg,buffers)};
    await import('${script}');
    parentPort.on('message',data=>self.onmessage({data}));
  `;
  const worker=new Worker(new URL('data:text/javascript,'+encodeURIComponent(runner)));
  t.after(()=>worker.terminate());
  function run(task){
    return new Promise((resolve,reject)=>{
      const error=err=>reject(err);
      worker.once('error',error);
      worker.once('message',({token,result})=>{
        worker.off('error',error);
        assert.equal(token,5);
        resolve(result);
      });
      worker.postMessage({token:5,task});
    });
  }
  const terrain=await run({type:'surfaces'});
  assert.deepEqual(terrain.soil,bakePixels(false));
  assert.deepEqual(terrain.stone,bakePixels(true));
  assert.deepEqual(terrain.flagstone,bakePixels(true,true));
  assert.deepEqual(terrain.canopy,canopyPixels());
  const trees=[[-1.6,-13,5.6],[9.32,-15,5.2]];
  assert.deepEqual(await run({type:'grove',trees,index:1}),groveData(trees,1));
  for(const extra of [true,false]){
    const data=await run({type:'grass',id:3,extra});
    assert.deepEqual(data,grassData(3,extra));
    assert.ok(data.matrices.length>200*16);
    assert.equal(data.matrices.length/16,data.colors.length/3);
  }
  assert.deepEqual(await run({type:'leaves'}),leafData());
});

test('queue prioritizes nearby jobs and prepares hidden batches two seconds ahead',()=>{
  const scene=new T.Scene(),queue=createSceneryQueue(scene);
  const geo=new T.BoxGeometry(),material=new T.MeshBasicMaterial();
  let disposals=0;
  const build=()=>{
    const obj=instances(geo,material,{matrices:new Float32Array(new T.Matrix4().elements)});
    obj.addEventListener('dispose',()=>disposals++);
    return obj;
  };
  geo.addEventListener('dispose',()=>assert.fail('shared geometry disposed'));
  material.addEventListener('dispose',()=>assert.fail('shared material disposed'));
  const ahead=queue.add(-1,-52,12,build);
  const near=queue.add(-1,-25,12,build);
  queue.update(-1,-29,0,-11);
  assert.ok(near.group.visible);
  assert.equal(ahead.group,null);
  queue.update(-1,-29,0,-11);
  const warm=ahead.group;
  assert.equal(warm.visible,false);
  assert.equal(queue.stats().cells,2);
  queue.update(-1,-41);
  assert.equal(warm.visible,true);
  assert.equal(ahead.group,warm);
  assert.equal(disposals,0);
  queue.update(-1,-62);
  assert.equal(disposals,1);
  queue.update(-1,-32);
  assert.equal(ahead.group,warm);
  queue.update(-1,40,0,-46);
  assert.equal(ahead.group,null);
  assert.equal(queue.stats().ready,0);
  queue.dispose();
  assert.equal(scene.children.length,0);
});

test('late results cannot replace a new request after a season switch or camera cut',async()=>{
  const tasks=[];
  const generator={available:true,run:()=>new Promise(resolve=>tasks.push(resolve)),stop(){}};
  const scene=new T.Scene(),queue=createSceneryQueue(scene,generator);
  let enabled=true;
  const job=queue.add(0,0,30,name=>{
    const group=new T.Group();
    group.name=name;
    return group;
  },()=>enabled,{type:'leaves'});
  queue.update(0,0);
  enabled=false;
  queue.update(0,0);
  enabled=true;
  queue.update(0,0);
  assert.equal(tasks.length,2);
  tasks[1]('current');
  tasks[0]('stale');
  await Promise.resolve();
  queue.update(0,0);
  assert.equal(job.group.name,'current');
  queue.update(200,200);
  assert.equal(scene.children.length,0);
  queue.update(0,0);
  queue.dispose();
  tasks[2]('after disposal');
  await Promise.resolve();
  queue.update(0,0);
  assert.equal(scene.children.length,0);
});

test('worker failure resolves pending requests and restores CPU builds',async t=>{
  let bridge;
  const previous=globalThis.Worker;
  globalThis.Worker=class{
    constructor(){bridge=this;}
    postMessage(){}
    terminate(){}
  };
  t.after(()=>{if(previous)globalThis.Worker=previous;else delete globalThis.Worker;});
  const generator=createGenerator();
  const scene=new T.Scene(),queue=createSceneryQueue(scene,generator);
  queue.add(0,0,20,data=>{
    assert.equal(data,undefined);
    return new T.Group();
  },undefined,{type:'grass'});
  queue.update(0,0);
  bridge.onerror();
  await Promise.resolve();
  queue.update(0,0);
  assert.equal(generator.available,false);
  assert.equal(scene.children.length,1);
  queue.dispose();
});

test('adaptive detail waits for sustained pressure, recovers gradually and respects 30 fps',()=>{
  const q=qualityController();
  const run=(frames,ms,cap=60)=>{for(let i=0;i<frames;i++)q.sample(ms,cap);};
  run(300,33.333,30);
  assert.equal(q.level,0);
  run(70,25);
  q.sample(0,60);
  run(70,25);
  assert.equal(q.level,0);
  run(12,25);
  assert.equal(q.level,1);
  assert.equal(q.scale,1);
  run(160,25);
  assert.equal(q.level,1);
  run(800,25);
  assert.equal(q.scale,.8);
  run(2600,16.67);
  assert.equal(q.level,0);
  run(200,25);
  q.reset();
  assert.equal(q.scale,1);
  assert.equal(q.level,0);
});

test('performance panel counts multiple passes and tolerates missing GPU timers',()=>{
  const panel={hidden:true};
  const info={autoReset:true,memory:{textures:4,geometries:6},render:{},reset(){this.render={triangles:0,calls:0};}};
  const renderer={info,getContext:()=>({getExtension:()=>null}),getPixelRatio:()=>1};
  const perf=performancePanel(renderer,createSceneryQueue(new T.Scene()),panel);
  perf.show(true);
  assert.equal(info.autoReset,false);
  for(let i=0;i<30;i++){
    perf.begin();
    for(const count of [12,8,2]){
      info.render.triangles+=count;
      info.render.calls++;
    }
    perf.end(16.67,0);
  }
  assert.match(panel.textContent,/60 fps.*GPU —/);
  assert.match(panel.textContent,/3 calls +22 triangles/);
  perf.show(false);
  assert.equal(info.autoReset,true);
  assert.equal(panel.hidden,true);
});

test('paint batching preserves transforms, tints and independent emissive lights',()=>{
  const scene=new T.Scene(),cube=new T.BoxGeometry();
  for(let i=0;i<3;i++){
    const mat=new T.MeshStandardMaterial({color:[0x654321,0xcab832,0xffffff][i],flatShading:true});
    mat.userData.architecture=true;
    if(i===2)mat.emissive.set(0xff8531);
    const m=new T.Mesh(cube,mat);
    m.position.set(i,0,0);
    scene.add(m);
  }
  batchArchitecture(scene,cube);
  assert.equal(scene.children.length,2);
  const batch=scene.children.find(o=>o.isInstancedMesh);
  const matrix=new T.Matrix4(),tint=new T.Color();
  batch.getMatrixAt(1,matrix);
  batch.getColorAt(1,tint);
  assert.equal(matrix.elements[12],1);
  assert.equal(tint.getHex(),0xcab832);
  assert.equal(scene.children[0].material.emissive.getHex(),0xff8531);
});

test('GPU timing is asynchronous, bounded and cleared on disjoint samples',()=>{
  let live=0,available=false,disjoint=false;
  const gl={
    QUERY_RESULT_AVAILABLE:1,QUERY_RESULT:2,
    getExtension:()=>({TIME_ELAPSED_EXT:3,GPU_DISJOINT_EXT:4}),
    getParameter:()=>disjoint,
    getQuery:()=>null,
    createQuery(){live++;return {};},
    beginQuery(){},endQuery(){},
    deleteQuery(){live--;},
    getQueryParameter(query,kind){
      if(kind===1)return available;
      assert.ok(available);
      return 4321000;
    }
  };
  const info={autoReset:true,memory:{},render:{triangles:0,calls:0},reset(){}};
  const panel={};
  const perf=performancePanel({info,getContext:()=>gl,getPixelRatio:()=>1},createSceneryQueue(new T.Scene()),panel);
  perf.show(true);
  for(let i=0;i<10;i++){perf.begin();perf.end(0,0);}
  assert.equal(live,4);
  available=true;
  perf.begin();perf.end(0,0);
  assert.match(panel.textContent,/GPU 4[.]3 ms/);
  disjoint=true;
  perf.begin();perf.end(0,0);
  assert.match(panel.textContent,/GPU —/);
  perf.show(false);
  assert.equal(live,0);
});

test('old saves keep the chosen graphics profile and opt in only when requested',async t=>{
  const {loadState,saveState,SAVE_KEY}=await import('../src/state.js');
  const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  let raw=JSON.stringify({version:2,settings:{macAirMode:false,dprCap:1.5,fpsCap:30},day:12});
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:key=>key===SAVE_KEY?raw:null,
    setItem(key,value){if(key===SAVE_KEY)raw=value;}
  }});
  t.after(()=>{
    if(previous)Object.defineProperty(globalThis,'localStorage',previous);
    else delete globalThis.localStorage;
  });
  const {state}=loadState();
  const s=state.settings;
  assert.deepEqual([s.macAirMode,s.dprCap,s.fpsCap,s.adaptiveQuality,s.performancePanel],[false,1.5,30,false,false]);
  s.adaptiveQuality=s.performancePanel=true;
  assert.ok(saveState(state));
  const restored=loadState().state;
  assert.equal(restored.day,12);
  assert.deepEqual(restored.settings,s);
});
