const SVG_NS = 'http://www.w3.org/2000/svg';

function el(tag, attrs = {}, parent) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (parent) parent.appendChild(node);
  return node;
}

function angleDiff(a) {
  return Math.atan2(Math.sin(a), Math.cos(a));
}

function formatTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(s / 60);
  const r = String(s % 60).padStart(2, '0');
  return `${m}:${r}`;
}

export const STOPS = [
  {
    id: 'cafe',
    name: 'Last Bus Café',
    note: 'Tea bar, stove & window seat',
    x: 0,
    z: 5.5,
    radius: 5.5,
  },
  {
    id: 'overlook',
    name: 'Cliffside overlook',
    note: 'West railing above the gorge',
    x: -3.9,
    z: -2.2,
    radius: 3.4,
  },
  {
    id: 'trailhead',
    name: 'Cedar trailhead',
    note: 'Wooden signpost above the descent',
    x: 0.9,
    z: -13,
    radius: 3.5,
  },
  {
    id: 'busstop',
    name: 'Bus stop',
    note: 'Where Nao begins her walk up',
    x: 3.1,
    z: -47,
    radius: 4.2,
  },
  {
    id: 'village',
    name: 'Harunoki village',
    note: 'Slatted shops & terraced beds',
    x: -1.5,
    z: -57,
    radius: 6.5,
  },
  {
    id: 'torii',
    name: 'Vermilion torii',
    note: 'Quiet gate off the upper lane',
    x: -12,
    z: -62,
    radius: 4.2,
  },
];

const SEASON_META = [
  { seal: '#b74a2c', blurb: 'Amber maples, woodsmoke & crisp valley air' },
  { seal: '#5a7ea0', blurb: 'Snow on the cedars & a stove kept low' },
  { seal: '#c56e7b', blurb: 'Blossoms on the breeze along the trail' },
  { seal: '#4b7e58', blurb: 'Deep forest shade & cool mountain rain' },
];

const SKY_LABELS = {
  golden: ['Golden hour', 'Low amber ridge light'],
  day: ['Daylight', 'Clear valley sky'],
  dusk: ['Blue hour', 'Lanterns & evening weather'],
};

const BINDINGS = [
  ['WASD', 'Walk along the terrace and cedar trail'],
  ['Mouse / Arrows', 'Look around (click to lock, or drag freely)'],
  ['E', 'Sit down or stand up at the window table'],
  ['F', 'Sip coffee, talk, brew, serve, or inspect landmarks'],
  ['O', 'Open or close the café (calls Nao up from the bus stop)'],
  ['P', 'Whistle for the Shiba to follow you'],
  ['N', 'Read or fold Fumi’s note'],
  ['M', 'Open or close the trail map'],
  ['J', 'Open the season calendar'],
  ['T', 'Cycle golden hour, daylight and blue hour'],
  ['C', 'Advance immediately to the next season'],
  ['H', 'Hide or show the HUD'],
  ['V', 'Mute or restore ambient sound and foley'],
  ['?', 'Open this controls sheet'],
  ['Click stop', 'Pin or clear a compass waypoint on the map'],
  ['Esc', 'Release pointer lock or close an open sheet'],
];

const COMPASS_LABELS = new Map([
  [0, 'N'],
  [45, 'NE'],
  [90, 'E'],
  [135, 'SE'],
  [180, 'S'],
  [225, 'SW'],
  [270, 'W'],
  [315, 'NW'],
]);

const PX_PER_DEG = 2.6;

export function createGuide({
  seasons,
  seasonNames,
  seasonDuration,
  skyModes,
  path,
  rim,
  houses,
  villageOffset,
  getState,
  onSelectSeason,
  onSelectLight,
  onOpenChange,
  onPlay,
}) {
  const paper = document.getElementById('paper');
  const closeMap = document.getElementById('closeMap');
  const resume = document.getElementById('resume');
  const mapBtn = document.getElementById('mapBtn');
  const journalBtn = document.getElementById('journalBtn');
  const controlBtn = document.getElementById('controlBtn');
  const seasonBtn = document.getElementById('season');
  const sealEl = document.getElementById('seal');
  const seasonNameEl = document.getElementById('seasonName');
  const progressEl = document.getElementById('progress');
  const scaleEl = document.getElementById('scale');
  const bearingEl = document.getElementById('bearing');
  const waypointEl = document.getElementById('waypoint');
  const needleEl = document.getElementById('needle');
  const destinationEl = document.getElementById('destination');
  const announcementEl = document.getElementById('announcement');
  const pinEl = document.getElementById('pin');
  const targetRing = document.getElementById('targetRing');
  const mapHint = document.getElementById('mapHint');
  const placesEl = document.getElementById('places');
  const unpinBtn = document.getElementById('unpin');
  const seasonCardsEl = document.getElementById('seasonCards');
  const seasonStatusEl = document.getElementById('seasonStatus');
  const yearTrackEl = document.getElementById('yearTrack');
  const skyChoicesEl = document.getElementById('skyChoices');
  const bindingsEl = document.getElementById('bindings');
  const guideLocationEl = document.getElementById('guideLocation');
  const navButtons = [...paper.querySelectorAll('nav button[data-page]')];
  const sheets = new Map(
    ['map', 'calendar', 'controls'].map((id) => [id, document.getElementById(id)]),
  );

  // Restore visited landmarks and active waypoint from localStorage.
  let visited = new Set(['cafe']);
  try {
    const saved = JSON.parse(localStorage.getItem('harunokiVisited') || '[]');
    if (Array.isArray(saved)) for (const id of saved) visited.add(id);
  } catch {
    // Ignore malformed local storage.
  }
  let waypointId = localStorage.getItem('harunokiWaypoint') || '';
  if (!STOPS.some((s) => s.id === waypointId)) waypointId = '';

  let activePage = 'map';
  let noticeText = '';
  let noticeTimer = 0;

  // Build scrolling compass tick tape (-360..720 deg so wrap-around is seamless).
  const tape = document.createElement('div');
  tape.className = 'compassTape';
  for (let deg = -360; deg <= 720; deg += 15) {
    const norm = ((deg % 360) + 360) % 360;
    const label = COMPASS_LABELS.get(norm);
    const tick = document.createElement('span');
    tick.className = label ? 'tick major' : norm % 30 === 0 ? 'tick mid' : 'tick';
    tick.style.left = `${(deg + 360) * PX_PER_DEG}px`;
    if (label) {
      const text = document.createElement('b');
      text.textContent = label;
      tick.appendChild(text);
    }
    tape.appendChild(tick);
  }
  scaleEl.appendChild(tape);

  // Populate static map details (forest clusters, side paths, fog bank, houses, markers).
  const treesLayer = document.getElementById('trees');
  const pathsLayer = document.getElementById('paths');
  const fogPoly = document.getElementById('mapFog');
  const markersLayer = document.getElementById('markers');

  const rimTrace = Array.from({ length: 121 }, (_, i) => `${rim(i - 98)},${i - 98}`).join(' ');
  document.getElementById('mapCliff').setAttribute('points', `-58,-99 ${rimTrace} -58,28`);
  document
    .getElementById('route')
    .setAttribute('d', Array.from({ length: 92 }, (_, i) => `${i ? 'L' : 'M'}${path(1 - i)} ${1 - i}`).join(' '));
  document.getElementById('buildings').innerHTML = houses
    .map(
      ([hx, hz, w, d]) =>
        `<rect x="${hx - w / 2}" y="${hz + villageOffset - d / 2}" width="${w}" height="${d}"/>`,
    )
    .join('');

  // Fog bank drifts over the far gorge on the pocket map.
  const fogPts = Array.from({ length: 121 }, (_, i) => {
    const z = i - 98;
    return `${rim(z) - 24},${z}`;
  }).join(' ');
  fogPoly.setAttribute('points', `-58,-99 ${fogPts} -58,28`);

  // Secondary trails: café terrace rim walk and spur to the vermilion torii.
  const spurD = `M ${path(-62)} -62 Q ${path(-62) - 6} -60 -12 -62`;
  el(
    'path',
    {
      d: spurD,
      fill: 'none',
      stroke: '#9b7b56',
      'stroke-width': '1.05',
      'stroke-dasharray': '1.4 1.1',
      'stroke-linecap': 'round',
    },
    pathsLayer,
  );
  const cliffWalk = Array.from({ length: 24 }, (_, i) => {
    const z = 4 - i * 2;
    return `${i ? 'L' : 'M'}${rim(z) + 1.4} ${z}`;
  }).join(' ');
  el(
    'path',
    {
      d: cliffWalk,
      fill: 'none',
      stroke: '#607a6d',
      'stroke-width': '0.55',
      'stroke-dasharray': '0.9 1.2',
    },
    pathsLayer,
  );
  // Café footprint on the pocket map.
  el(
    'rect',
    { x: -4.5, y: 1.5, width: 9, height: 9, rx: 0.4, fill: '#793e2e', stroke: '#faf0cd', 'stroke-width': 0.55 },
    pathsLayer,
  );
  // Small puddle oval on the lower lane.
  el('ellipse', { cx: 2, cy: -74, rx: 2.3, ry: 4.5, fill: '#6c9db0', opacity: 0.45 }, pathsLayer);

  // Deterministic cedar scatter matching the valley layout.
  let seed = 901;
  const rng = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < 115; i++) {
    const z = 21 - rng() * 116;
    const x = -18 + rng() * 76;
    if (x < rim(z) + 2 || Math.abs(x - path(z)) < 5 || (z > -4 && z < 14 && Math.abs(x) < 9)) continue;
    const nearVillage = z < -45 && z > -89 && x > -20 && x < 18;
    if (nearVillage) continue;
    el(
      'use',
      {
        href: '#fir',
        x: x.toFixed(1),
        y: z.toFixed(1),
        transform: `translate(${x.toFixed(1)} ${z.toFixed(1)}) scale(${(0.75 + rng() * 0.65).toFixed(2)}) translate(${(-x).toFixed(1)} ${(-z).toFixed(1)})`,
        color: i % 3 === 0 ? '#2c4f44' : i % 3 === 1 ? '#3f6353' : '#53735b',
        opacity: (0.55 + rng() * 0.35).toFixed(2),
      },
      treesLayer,
    );
  }

  // Clickable markers for each landmark.
  const markerNodes = new Map();
  for (const stop of STOPS) {
    const g = el(
      'g',
      {
        class: 'mapStop',
        tabindex: '0',
        role: 'button',
        'aria-label': `Set waypoint: ${stop.name}`,
        transform: `translate(${stop.x} ${stop.z})`,
      },
      markersLayer,
    );
    el('circle', { r: 2.35, class: 'stopDot' }, g);
    el('circle', { r: 0.9, class: 'stopCore' }, g);
    g.onclick = () => selectWaypoint(stop.id);
    g.onkeydown = (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        selectWaypoint(stop.id);
      }
    };
    markerNodes.set(stop.id, g);
  }

  // Populate directory buttons.
  const placeButtons = new Map();
  for (const stop of STOPS) {
    const btn = document.createElement('button');
    btn.className = 'placeBtn';
    btn.type = 'button';
    btn.innerHTML = `<span class="placeTitle"><strong>${stop.name}</strong><em class="placeDist"></em></span><small>${stop.note}</small>`;
    btn.onclick = () => selectWaypoint(stop.id);
    placesEl.appendChild(btn);
    placeButtons.set(stop.id, btn);
  }

  // Populate season cards and year track.
  const seasonCardButtons = [];
  const yearSegments = [];
  seasons.forEach(([name], i) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'seasonCard';
    card.style.setProperty('--seal', SEASON_META[i].seal);
    card.innerHTML = `<span class="cardSeal">${seasonNames[i]}</span><span class="cardBody"><strong>${name}</strong><small>${SEASON_META[i].blurb}</small></span>`;
    card.onclick = () => {
      onSelectSeason(i);
      onPlay?.('season');
      announce(`${seasonNames[i]}  ·  ${name} begins`);
      sync();
    };
    seasonCardsEl.appendChild(card);
    seasonCardButtons.push(card);

    const seg = document.createElement('div');
    seg.className = 'yearSeg';
    seg.style.setProperty('--seal', SEASON_META[i].seal);
    seg.innerHTML = `<i></i><span>${seasonNames[i]}</span>`;
    yearTrackEl.appendChild(seg);
    yearSegments.push(seg);
  });

  // Populate lighting mode pills.
  const skyButtons = new Map();
  for (const mode of skyModes) {
    const [label, desc] = SKY_LABELS[mode];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'skyPill';
    btn.innerHTML = `<strong>${label}</strong><small>${desc}</small>`;
    btn.onclick = () => {
      onSelectLight(mode);
      onPlay?.('ui');
      announce(`${label} lighting`);
      sync();
    };
    skyChoicesEl.appendChild(btn);
    skyButtons.set(mode, btn);
  }

  // Populate controls sheet.
  for (const [key, desc] of BINDINGS) {
    const row = document.createElement('div');
    row.className = 'bindingRow';
    row.innerHTML = `<kbd>${key}</kbd><span>${desc}</span>`;
    bindingsEl.appendChild(row);
  }

  function saveVisited() {
    try {
      localStorage.setItem('harunokiVisited', JSON.stringify([...visited]));
    } catch {
      // Ignore storage errors.
    }
  }

  function announce(text, seconds = 3.2) {
    noticeText = text;
    noticeTimer = seconds;
    announcementEl.textContent = text;
    announcementEl.classList.add('shown');
  }

  function selectWaypoint(id) {
    waypointId = waypointId === id ? '' : id;
    localStorage.setItem('harunokiWaypoint', waypointId);
    onPlay?.('ui');
    if (waypointId) {
      const stop = STOPS.find((s) => s.id === waypointId);
      announce(`Compass set for ${stop.name}`);
    } else {
      announce('Waypoint cleared');
    }
    sync();
  }

  function clearWaypoint() {
    if (!waypointId) return;
    waypointId = '';
    localStorage.removeItem('harunokiWaypoint');
    onPlay?.('ui');
    announce('Waypoint cleared');
    sync();
  }

  unpinBtn.onclick = clearWaypoint;

  function setPage(page) {
    activePage = sheets.has(page) ? page : 'map';
    for (const [id, sheet] of sheets) sheet.hidden = id !== activePage;
    for (const btn of navButtons) {
      const active = btn.dataset.page === activePage;
      btn.setAttribute('aria-current', active ? 'page' : 'false');
    }
    sync();
  }

  for (const btn of navButtons) {
    btn.onclick = () => {
      onPlay?.('paper');
      setPage(btn.dataset.page);
    };
  }

  function open(page = 'map') {
    if (!paper.open) {
      document.exitPointerLock?.();
      onPlay?.('paper');
      paper.showModal();
      onOpenChange?.(true);
    }
    setPage(page);
  }

  function close() {
    if (!paper.open) return;
    onPlay?.('paper');
    paper.close();
  }

  function toggle(page = 'map') {
    if (paper.open && activePage === page) close();
    else open(page);
  }

  paper.addEventListener('close', () => onOpenChange?.(false));
  closeMap.onclick = close;
  resume.onclick = close;
  mapBtn.onclick = () => toggle('map');
  journalBtn.onclick = () => toggle('calendar');
  controlBtn.onclick = () => toggle('controls');
  seasonBtn.onclick = () => toggle('calendar');

  function sync() {
    const state = getState();
    const { seasonIndex, seasonSeconds, lightMode, x, z, zone, cupsServed, open: shopOpen, stage } = state;

    // Header season button (updates child elements instead of wiping DOM).
    sealEl.textContent = seasonNames[seasonIndex];
    sealEl.style.background = SEASON_META[seasonIndex].seal;
    seasonNameEl.textContent = seasons[seasonIndex][0];
    progressEl.style.width = `${Math.min(100, (seasonSeconds / seasonDuration) * 100).toFixed(1)}%`;

    // Waypoint target ring & directory state.
    const activeStop = STOPS.find((s) => s.id === waypointId);
    if (activeStop) {
      targetRing.setAttribute('cx', activeStop.x);
      targetRing.setAttribute('cy', activeStop.z);
      targetRing.setAttribute('visibility', 'visible');
      mapHint.textContent = `Guiding compass to ${activeStop.name}.`;
      unpinBtn.hidden = false;
    } else {
      targetRing.setAttribute('visibility', 'hidden');
      mapHint.textContent = 'Select a stop to guide your compass.';
      unpinBtn.hidden = true;
    }

    for (const stop of STOPS) {
      const dist = Math.round(Math.hypot(stop.x - x, stop.z - z));
      const isActive = stop.id === waypointId;
      const isVisited = visited.has(stop.id);
      const btn = placeButtons.get(stop.id);
      btn.classList.toggle('active', isActive);
      btn.classList.toggle('visited', isVisited);
      btn.querySelector('.placeDist').textContent = `${isVisited ? '✓ ' : ''}${dist} m`;
      const marker = markerNodes.get(stop.id);
      marker.classList.toggle('active', isActive);
      marker.classList.toggle('visited', isVisited);
    }

    // Calendar cards, status, year track & sky pills.
    seasonCardButtons.forEach((card, i) => {
      card.classList.toggle('active', i === seasonIndex);
      card.setAttribute('aria-pressed', String(i === seasonIndex));
    });
    yearSegments.forEach((seg, i) => {
      const fill = i < seasonIndex ? 100 : i > seasonIndex ? 0 : (seasonSeconds / seasonDuration) * 100;
      seg.querySelector('i').style.width = `${fill.toFixed(1)}%`;
      seg.classList.toggle('current', i === seasonIndex);
      seg.classList.toggle('past', i < seasonIndex);
    });
    const remaining = seasonDuration - seasonSeconds;
    const cupText = cupsServed ? ` · ${cupsServed} cup${cupsServed === 1 ? '' : 's'} served` : '';
    seasonStatusEl.textContent = `${seasons[seasonIndex][0]} · ${formatTime(remaining)} remaining · ${visited.size}/${STOPS.length} stops visited${cupText}`;

    for (const [mode, btn] of skyButtons) {
      btn.classList.toggle('active', mode === lightMode);
      btn.setAttribute('aria-pressed', String(mode === lightMode));
    }

    const cafeNote = !shopOpen
      ? 'Café closed'
      : stage === 'waiting'
        ? 'Nao waiting for coffee'
        : stage === 'pouring'
          ? 'Brewing coffee'
          : stage === 'ready'
            ? 'Coffee ready to serve'
            : stage === 'incoming'
              ? 'Nao walking up the trail'
              : stage === 'served'
                ? 'Nao resting with her cup'
                : 'Café open';
    guideLocationEl.textContent = `${zone || 'Last Bus Café'}  ·  ${cafeNote}`;
  }

  function update(state, dt) {
    const { x, z, yaw, seasonSeconds, seasonIndex } = state;

    // Update live progress bar width smoothly.
    progressEl.style.width = `${Math.min(100, (seasonSeconds / seasonDuration) * 100).toFixed(1)}%`;

    // Compass bearing & scrolling tape.
    const headingDeg = (((-yaw * 180) / Math.PI) % 360 + 360) % 360;
    const tapeOffset = -((headingDeg + 360) * PX_PER_DEG);
    tape.style.transform = `translateX(${tapeOffset.toFixed(1)}px)`;
    bearingEl.textContent = ['N', 'NW', 'W', 'SW', 'S', 'SE', 'E', 'NE'][
      ((Math.round(yaw / (Math.PI / 4)) % 8) + 8) % 8
    ];

    // Check stop discovery.
    let discovered = false;
    for (const stop of STOPS) {
      if (!visited.has(stop.id) && Math.hypot(stop.x - x, stop.z - z) <= stop.radius) {
        visited.add(stop.id);
        saveVisited();
        announce(`Discovered · ${stop.name}`);
        discovered = true;
      }
    }

    // Waypoint needle and arrival auto-clear.
    const activeStop = STOPS.find((s) => s.id === waypointId);
    if (activeStop) {
      const dist = Math.hypot(activeStop.x - x, activeStop.z - z);
      if (dist <= activeStop.radius) {
        waypointId = '';
        localStorage.removeItem('harunokiWaypoint');
        announce(`Arrived at ${activeStop.name}`);
        waypointEl.hidden = true;
        discovered = true;
      } else {
        const targetYaw = Math.atan2(-(activeStop.x - x), -(activeStop.z - z));
        const delta = angleDiff(targetYaw - yaw);
        needleEl.style.transform = `rotate(${((-delta * 180) / Math.PI).toFixed(1)}deg)`;
        destinationEl.textContent = `${activeStop.name} · ${Math.round(dist)} m`;
        waypointEl.hidden = false;
      }
    } else {
      waypointEl.hidden = true;
    }

    // SVG player pin.
    pinEl.setAttribute(
      'transform',
      `translate(${x.toFixed(2)} ${z.toFixed(2)}) rotate(${((-yaw * 180) / Math.PI).toFixed(1)})`,
    );

    // Transient announcement banner fade.
    if (noticeTimer > 0) {
      noticeTimer = Math.max(0, noticeTimer - dt);
      if (noticeTimer === 0) announcementEl.classList.remove('shown');
    } else if (noticeText && !announcementEl.classList.contains('shown')) {
      noticeText = '';
      announcementEl.textContent = '';
    }

    if (discovered || paper.open || sealEl.textContent !== seasonNames[seasonIndex]) sync();
  }

  sync();

  return {
    open,
    close,
    toggle,
    sync,
    update,
    announce,
    get isOpen() {
      return paper.open;
    },
  };
}
