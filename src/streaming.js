import { InstancedMesh } from 'three';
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
    worker = new Worker('./src/sim-worker.js', { type: 'module' });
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

// Gameplay and collision shapes stay resident. Build one nearby scenery batch per
// frame and keep a wider retirement radius so riding back and forth doesn't churn.
export function createSceneryQueue(scene) {
  const jobs = [];
  function add(x, z, radius, build, enabled = () => true) {
    jobs.push({x, z, radius, build, enabled, group: null});
  }
  function release(job) {
    scene.remove(job.group);
    // Instance attributes belong to the batch. Geometry and materials are shared.
    job.group.traverse(o => { if (o.isInstancedMesh) o.dispose(); });
    job.group = null;
  }
  function update(x, z) {
    let next, best = Infinity;
    for (const job of jobs) {
      const d = job.enabled() ? Math.hypot(job.x - x, job.z - z) : Infinity;
      if (job.group) {
        if (d > job.radius + 9) release(job);
      } else if (d < job.radius && d / job.radius < best) {
        best = d / job.radius;
        next = job;
      }
    }
    if (next) {
      next.group = next.build();
      scene.add(next.group);
    }
  }
  return {add, update, stats: () => jobs.filter(j => j.group).length + '/' + jobs.length};
}

// Collapse repeated timber, posts, slats and window frames by material and area.
// Only stationary, unparented boxes made with the architecture helper qualify.
export function batchArchitecture(scene, cube) {
  const groups = new Map();
  for (const obj of scene.children) {
    if (obj.geometry !== cube || obj.isInstancedMesh || !obj.visible) continue;
    const {x,z} = obj.position;
    const key = [obj.material.id, Math.floor((x+10)/20), Math.floor((z+6)/20)].join(':');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(obj);
  }
  for (const list of groups.values()) {
    if (list.length < 3) continue;
    const batch = new InstancedMesh(cube, list[0].material, list.length);
    list.forEach((obj,i) => {
      obj.updateMatrix();
      batch.setMatrixAt(i, obj.matrix);
      scene.remove(obj);
    });
    batch.castShadow = batch.receiveShadow = true;
    scene.add(batch);
  }
}
