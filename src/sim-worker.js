// Dedicated Web Worker: offloads chunk/sector proximity streaming, hysteresis,
// and nearest village window spill calculations off the main thread.

const SECTORS = [
  { id: 'cafe', x: 0, z: 6, loadDist: 38, unloadDist: 46, lightDist: 28 },
  { id: 'garden', x: 9, z: 5.7, loadDist: 34, unloadDist: 42, lightDist: 22 },
  { id: 'turnaround', x: 2.5, z: -47, loadDist: 56, unloadDist: 66, lightDist: 30 },
  { id: 'bathhouse', x: -13.5, z: -67, loadDist: 52, unloadDist: 62, lightDist: 34 },
  { id: 'greenhouse', x: 24, z: -26, loadDist: 56, unloadDist: 66, lightDist: 34 },
  { id: 'overlook', x: 28.5, z: -4, loadDist: 48, unloadDist: 58, lightDist: 28 },
  { id: 'village', x: -2, z: -65, loadDist: 54, unloadDist: 64, lightDist: 34 },
];

const active = new Set(['cafe', 'garden', 'turnaround']);
const activeLights = new Set(['cafe']);
let houses = [];
let villageOffset = -42;

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function shelf(z) {
  return -9 * smoothstep(-z, 4, 42);
}

// Compute a lightweight procedural terrain chunk grid off the main thread.
function buildChunkHeights(cx, cz, size, step) {
  const n = Math.floor(size / step) + 1;
  const heights = new Float32Array(n * n);
  for (let iz = 0; iz < n; iz++) {
    const z = cz + iz * step;
    const d = smoothstep(-z, 4, 42);
    const rim = -5.35 - 16 * d + Math.min(1, d * 5) * 1.1 * Math.sin(z * 0.19);
    const s = -9 * d;
    for (let ix = 0; ix < n; ix++) {
      const x = cx + ix * step;
      const outward = rim - x;
      if (outward <= 0) {
        heights[iz * n + ix] = s + Math.max(0, x - 19) * 0.28;
      } else {
        const wall = Math.min(1, outward / 6);
        const talus = Math.min(1, Math.max(0, outward - 6) / 25);
        heights[iz * n + ix] =
          s -
          wall * (31 + 2 * Math.sin(z * 0.31) + 1.25 * Math.cos(x * 0.27 + z * 0.48) * Math.max(0, 1 - outward / 30)) -
          talus * 11 +
          Math.max(0, outward - 50) * 0.29;
      }
    }
  }
  return heights;
}

self.onmessage = (e) => {
  const msg = e.data;
  if (!msg) return;

  if (msg.type === 'init') {
    houses = Array.isArray(msg.houses) ? msg.houses : [];
    villageOffset = typeof msg.villageOffset === 'number' ? msg.villageOffset : -42;
    self.postMessage({ type: 'ready' });
    return;
  }

  if (msg.type === 'chunk') {
    const heights = buildChunkHeights(msg.cx, msg.cz, msg.size, msg.step);
    self.postMessage({ type: 'chunk', key: msg.key, heights }, [heights.buffer]);
    return;
  }

  if (msg.type === 'tick') {
    const { x, z, floor } = msg;
    const isUpstairs = floor === 'upstairs';
    const sectors = {};
    const lights = {};

    for (const s of SECTORS) {
      const d = Math.hypot(x - s.x, z - s.z);
      const wasActive = active.has(s.id);
      const isNowActive = s.id === 'cafe' ? true : d <= (wasActive ? s.unloadDist : s.loadDist);
      if (isNowActive) active.add(s.id);
      else active.delete(s.id);
      sectors[s.id] = isNowActive;

      const lightAllowed = !isUpstairs || s.id === 'cafe' || s.id === 'turnaround';
      const lightOn = lightAllowed && d <= s.lightDist;
      if (lightOn) activeLights.add(s.id);
      else activeLights.delete(s.id);
      lights[s.id] = lightOn;
    }

    // Nearest village window light spill position.
    let spill = { visible: false, x: 0, y: 0, z: 0, intensity: 0 };
    if (z < -37 && houses.length) {
      let best = Infinity;
      let bx = 0;
      let bz = 0;
      for (const [hx, hz, w] of houses) {
        const px = hx - Math.sign(hx) * (w / 2 + 1);
        const pz = hz + villageOffset;
        const dist = Math.hypot(x - px, z - pz);
        if (dist < best) {
          best = dist;
          bx = px;
          bz = pz;
        }
      }
      spill = {
        visible: best < 20,
        x: bx,
        y: shelf(bz) + 1.1,
        z: bz,
        intensity: 14 * Math.max(0, 1 - best / 15),
      };
    }

    self.postMessage({
      type: 'state',
      sectors,
      lights,
      spill,
      creekDist: Math.hypot(x + 9.5, z + 64.8),
    });
  }
};
