import { InstancedMesh, InstancedBufferAttribute } from 'three';
// Sector/chunk streaming controller, reusable object pools, and Web Worker bridge.

export function createObjectPool(factory, reset, initialSize = 8) {
  const free = [];
  for (let i = 0; i < initialSize; i++) free.push(factory());
  return {
    acquire() {
      return free.length ? free.pop() : factory();
    },
    release(item) {
      if (reset) reset(item);
      free.push(item);
    },
    get available() {
      return free.length;
    },
  };
}

// Manages proximity-based visibility & light activation for valley sectors,
// offloaded to a Web Worker when available with a synchronous main-thread fallback.
export function createStreamer({ houses, villageOffset }) {
  const sectorLights = new Map();
  const extraLights = new Set();
  const sectorGroups = new Map();
  let liteMode = false;
  const state = {
    sectors: { cafe: true, garden: true, turnaround: true, bathhouse: true, greenhouse: true, overlook: true, village: true },
    lights: { cafe: true, garden: false, turnaround: false, bathhouse: false, greenhouse: false, overlook: false, village: false },
    spill: { visible: false, x: 0, y: 0, z: 0, intensity: 0 },
    creekDist: 99,
  };
  let worker = null;
  let lastSend = -Infinity;
  let workerReady = false;

  try {
    worker = new Worker(new URL('./sim-worker.js',import.meta.url), { type: 'module' });
    worker.onerror=worker.onmessageerror=()=>{worker?.terminate();worker=null;workerReady=false;};
    worker.onmessage = (e) => {
      const msg = e.data;
      if (!msg) return;
      if (msg.type === 'ready') {
        workerReady = true;
      } else if (msg.type === 'state') {
        Object.assign(state.sectors, msg.sectors);
        Object.assign(state.lights, msg.lights);
        state.spill = msg.spill;
        state.creekDist = msg.creekDist;
        apply();
      }
    };
    worker.postMessage({ type: 'init', houses, villageOffset });
  } catch {
    worker = null;
  }

  // Fallback sector table if Worker is unavailable.
  const fallbackDefs = [
    { id: 'station', x: -2.5, z: -76, load: 44, unload: 54, light: 24 },
    { id: 'forest', x: -2.5, z: -94, load: 46, unload: 55, light: 26 },
    { id: 'cafe', x: 0, z: 6, load: 38, unload: 46, light: 28 },
    { id: 'garden', x: 9, z: 5.7, load: 34, unload: 42, light: 22 },
    { id: 'turnaround', x: 2.5, z: -47, load: 56, unload: 66, light: 30 },
    { id: 'bathhouse', x: -13.5, z: -67, load: 52, unload: 62, light: 34 },
    { id: 'greenhouse', x: 24, z: -26, load: 56, unload: 66, light: 34 },
    { id: 'overlook', x: 28.5, z: -4, load: 48, unload: 58, light: 28 },
    { id: 'village', x: -2, z: -65, load: 54, unload: 64, light: 34 },
  ];

  function registerGroup(sectorId, object) {
    if (!sectorGroups.has(sectorId)) sectorGroups.set(sectorId, []);
    sectorGroups.get(sectorId).push(object);
  }

  function registerLight(sectorId, light, isOptional = false) {
    if (!sectorLights.has(sectorId)) sectorLights.set(sectorId, []);
    sectorLights.get(sectorId).push(light);
    if (isOptional) extraLights.add(light);
  }

  function apply() {
    for (const [id, objects] of sectorGroups) {
      const visible = Boolean(state.sectors[id]);
      for (const obj of objects) obj.visible = visible;
    }
    for (const [id, lights] of sectorLights) {
      const on = Boolean(state.lights[id]);
      for (const light of lights) light.visible = on && !(liteMode && extraLights.has(light));
    }
  }

  function setLite(flag) {
    liteMode = Boolean(flag);
    apply();
  }

  // Called at low frequency (~5 Hz) from fixed simulation tick.
  function update(x, z, floor, time) {
    if (time - lastSend < 0.2) return;
    lastSend = time;
    if (worker && workerReady) {
      worker.postMessage({ type: 'tick', x, z, floor });
      return;
    }
    // Synchronous fallback.
    const isUpstairs = floor === 'upstairs';
    for (const s of fallbackDefs) {
      const d = Math.hypot(x - s.x, z - s.z);
      state.sectors[s.id] = s.id === 'cafe' ? true : d <= (state.sectors[s.id] ? s.unload : s.load);
      state.lights[s.id] = (!isUpstairs || s.id === 'cafe' || s.id === 'turnaround') && d <= s.light;
    }
    state.creekDist = Math.hypot(x + 9.5, z + 64.8);
    apply();
  }

  return {
    registerGroup,
    registerLight,
    setLite,
    update,
    state,
    isSectorActive(id) {
      return state.sectors[id] !== false;
    },
    dispose() {
      worker?.terminate();
      worker = null;
    },
  };
}

// Reuse the transferred storage directly. Only these per-batch attributes
// belong to the queue. Geometry, shader programs and textures are shared.
export function instances(geometry,material,{matrices,colors}){
  const mesh=new InstancedMesh(geometry,material,0);
  mesh.instanceMatrix=new InstancedBufferAttribute(matrices,16);
  mesh.count=mesh.instanceMatrix.count;
  if(colors)mesh.instanceColor=new InstancedBufferAttribute(colors,3);
  return mesh;
}

export const CELL=32;
const cellKey=(i,j)=>i*65536+j;

export function createGenerator(){
  let worker,serial=0;
  const waiting=new Map();
  function stop(){
    worker?.terminate();
    worker=null;
    for(const {timer,resolve} of waiting.values()){
      clearTimeout(timer);
      resolve(undefined);
    }
    waiting.clear();
  }
  try{
    worker=new Worker(new URL('./scenery-worker.js',import.meta.url),{type:'module'});
    worker.onerror=worker.onmessageerror=stop;
    worker.onmessage=({data:{token,result}})=>{
      const job=waiting.get(token);
      if(!job)return;
      clearTimeout(job.timer);
      waiting.delete(token);
      job.resolve(result);
    };
  }catch{stop();}
  return {
    get available(){return Boolean(worker);},
    run(task){
      if(!worker)return Promise.resolve(undefined);
      return new Promise(resolve=>{
        const token=++serial;
        waiting.set(token,{resolve,timer:setTimeout(stop,task.type==='surfaces'?6000:2000)});
        try{worker.postMessage({token,task});}catch{stop();}
      });
    },
    stop
  };
}

// Each job is indexed by every cell touching its retirement radius. Only the
// current cell, predicted cell and previously active jobs need attention.
export function createSceneryQueue(scene,generator){
  const grid=new Map(), active=new Set(), candidates=new Set();
  let total=0,pending=0,work=false,disposed=false,lastCost=0;
  const cell=v=>Math.floor(v/CELL);
  function add(x,z,radius,build,enabled=()=>true,task=null){
    const limit=radius+9;
    const job={x,z,radius,limit,build,enabled,task,group:null,token:0};
    total++;
    for(let i=cell(x-limit);i<=cell(x+limit);i++){
      for(let j=cell(z-limit);j<=cell(z+limit);j++){
        const key=cellKey(i,j);
        if(!grid.has(key))grid.set(key,[]);
        grid.get(key).push(job);
      }
    }
    return job;
  }
  function retire(job){
    job.token++;
    job.waiting=false;
    job.data=undefined;
    if(job.group){
      scene.remove(job.group);
      job.group.traverse(o=>{if(o.isInstancedMesh)o.dispose();});
      job.group=null;
    }
    active.delete(job);
  }
  function prepare(job){
    const ticket=++job.token;
    job.waiting=true;
    active.add(job);
    pending++;
    generator.run(job.task).then(data=>{
      pending--;
      if(job.token!==ticket)return;
      job.waiting=false;
      job.data=data;
    });
  }
  function nearby(x,z){
    const jobs=grid.get(cellKey(cell(x),cell(z)));
    if(jobs)for(const job of jobs)candidates.add(job);
  }
  function update(x,z,vx=0,vz=0){
    if(disposed)return;
    const start=performance.now();
    // Two seconds at the current velocity. Ignore teleports and camera cuts.
    const lead=vx*vx+vz*vz<=12*12?2:0;
    const px=x+vx*lead,pz=z+vz*lead;
    candidates.clear();
    nearby(x,z);
    if(vx||vz)nearby(px,pz);
    for(const job of active)candidates.add(job);
    let build,worker,best=Infinity,priority=Infinity;
    work=false;
    for(const job of candidates){
      const d=Math.hypot(job.x-x,job.z-z);
      const ahead=Math.hypot(job.x-px,job.z-pz);
      const near=d<job.radius,preload=ahead<job.radius;
      const loaded=job.group?.visible;
      if(!job.enabled()||(!near&&!preload&&!(loaded&&d<=job.limit))){
        if(active.has(job))retire(job);
        continue;
      }
      if(job.group){
        job.group.visible=near||(loaded&&d<=job.limit);
        continue;
      }
      work=true;
      if(job.waiting)continue;
      const score=near?d/job.radius:1+ahead/job.radius;
      if(job.task&&generator?.available&&!job.data){
        if(score<priority){worker=job;priority=score;}
      }else if(score<best){build=job;best=score;}
    }
    if(worker&&pending<2)prepare(worker);
    // Soft budget. Never starve required work if the device is overloaded.
    if(build&&(best<1||performance.now()-start<2)){
      build.group=build.build(build.data);
      build.data=undefined;
      build.group.visible=best<1;
      active.add(build);
      scene.add(build.group);
    }
    lastCost=performance.now()-start;
  }
  function stats(){
    const cells=new Set();
    let visible=0,ready=0;
    for(const job of active){
      if(!job.group)continue;
      ready++;
      if(job.group.visible)visible++;
      cells.add(cellKey(cell(job.x),cell(job.z)));
    }
    return {cells:cells.size,visible,ready,total,pending,worker:!!generator?.available,ms:lastCost};
  }
  return {add,update,stats,get busy(){return work;},dispose(){
    disposed=true;
    for(const job of active)retire(job);
    candidates.clear();
    grid.clear();
    generator?.stop();
  }};
}

// Collapse repeated timber, posts, slats and window frames by material and area.
// Only stationary, unparented boxes made with the architecture helper qualify.
export function batchArchitecture(scene, cube) {
  const groups = new Map();
  let neutral;
  for (const obj of scene.children) {
    if (obj.geometry !== cube || obj.isInstancedMesh || !obj.visible) continue;
    const {x,z} = obj.position;
    const material=obj.material;
    // Paint-only variants of the same builder material can share a draw.
    // Keep timber maps, emissive windows and custom materials separate.
    const plain=material.userData.architecture&&!material.map&&!material.normalMap&&
      !material.roughnessMap&&!material.emissive.getHex()&&material.roughness===1;
    if(plain&&!neutral){
      neutral=material.clone();
      neutral.color.set(0xffffff);
    }
    const key = [plain?'paint':material.id,Math.floor((x+10)/20),Math.floor((z+6)/20)].join(':');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(obj);
  }
  for (const [key,list] of groups) {
    if (list.length < 2) continue;
    const paint=key.startsWith('paint:');
    const batch = new InstancedMesh(cube, paint?neutral:list[0].material, list.length);
    list.forEach((obj,i) => {
      obj.updateMatrix();
      batch.setMatrixAt(i, obj.matrix);
      if(paint)batch.setColorAt(i,obj.material.color);
      scene.remove(obj);
    });
    batch.castShadow = batch.receiveShadow = true;
    scene.add(batch);
  }
}
