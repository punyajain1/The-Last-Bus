import {clockText,weatherAt,weatherNames} from './clock.js';
import { FAVOR_POOL } from './state.js';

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
  { id: 'cafe', name: 'Last Bus Café', note: 'Loft, kitchen, vinyl & radio', x: 0, z: 5.5, radius: 5.5 },
  { id: 'garden', name: 'Kitchen garden', note: 'Daikon beds, sink & laundry', x: 9.0, z: 5.7, radius: 4.5 },
  { id: 'busstop', name: 'Bus turnaround', note: 'Shelter, mirror, parcel & board', x: 3.1, z: -47, radius: 5.0 },
  { id: 'terraces', name: 'Rice terraces', note: 'Paddies & honesty stall', x: 12.6, z: -47.2, radius: 5.5 },
  { id: 'bathhouse', name: 'Creek & bathhouse', note: 'Blue bridge & fishing pier', x: -11.5, z: -66.5, radius: 5.5 },
  { id: 'onsen', name: 'Outdoor onsen', note: 'Steaming cliffside bath terrace', x: -16.8, z: -76.5, radius: 4.8 },
  { id: 'greenhouse', name: 'Hillside greenhouse', note: 'Coffee cherries & Emi', x: 24.0, z: -26.0, radius: 5.5 },
  { id: 'overlook', name: 'Cedar ridge overlook', note: 'View of the café & climbing road', x: 28.0, z: -4.0, radius: 4.6 },
  { id: 'station', name: 'Old station', note: 'Vending machine & railway', x: -1.8, z: -76.5, radius: 4.8 },
  { id: 'fork', name: 'Cedar fork', note: 'Walking trails & scooter parking', x: -2.5, z: -92, radius: 3.8 },
  { id: 'shrine', name: 'Hidden shrine', note: 'West cedar path & charm', x: -16.5, z: -94.0, radius: 5.0 },
  { id: 'waterfall', name: 'Valley waterfall', note: 'East cedar trail & mist bench', x: 13.5, z: -94.0, radius: 5.2 },
  { id: 'lookout', name: 'Mountain lookout', note: 'Cedar deck above the old railway', x: -2.5, z: -104.5, radius: 3.2 },
  { id: 'summit', name: 'Snowy summit', note: 'Rest above the valley', x: -2.5, z: -114.5, radius: 6.0 },
];

const ITEM_NAMES = {
  daikon: 'Daikon',
  washedDaikon: 'Washed daikon',
  soup: 'Daikon soup',
  cherries: 'Coffee cherries',
  beans: 'Roasted beans',
  flask: 'Coffee flask',
  emptyBowl: 'Empty pickle bowl',
  pancakes: 'Pancakes',
  matcha: 'Matcha',
  curry: 'Curry rice',
  omurice: 'Omurice',
  bamboo: 'Bamboo shoots',
  watermelon: 'Watermelon',
  icedCoffee: 'Iced coffee',
  mushrooms: 'Mushrooms',
  sweetPotato: 'Sweet potato',
  ramen: 'Hot ramen',
  fish: 'Creek trout',
  canCoffee: 'Canned coffee',
  vegCrate: 'Fresh veggies',
};

const SEASON_META = [
  { seal: '#b83c28', blurb: 'Amber maples, woodsmoke & crisp valley air' },
  { seal: '#4d7496', blurb: 'Snow on the cedars & a stove kept low' },
  { seal: '#c56e7b', blurb: 'Blossoms on the breeze along the trail' },
  { seal: '#4b7e58', blurb: 'Deep forest shade & cool mountain rain' },
];

const SKY_LABELS = {
  auto: ['Follow the sky', 'From dawn to starlight'],
  night: ['Night', 'Stars above the pass'],
  golden: ['Golden hour', 'Low amber ridge light'],
  day: ['Daylight', 'Clear valley sky'],
  dusk: ['Blue hour', 'Lanterns at twilight'],
};

const BINDINGS = [
  ['WASD', 'Walk on foot, or drive/brake the scooter'],
  ['Mouse / Arrows', 'Look around (click to lock, or drag freely)'],
  ['E', 'Interact, harvest, cook, brew, ride, sleep, sit'],
  ['O', 'Quick-toggle the café open or closed'],
  ['B / Space', 'Ring the scooter’s brass bell while riding'],
  ['P', 'Whistle for the Shiba to follow'],
  ['G', 'Café → blue bridge → river gorge → return · Esc exits'],
  ['K', 'Take a valley photograph (hangs upstairs)'],
  ['Shift + K', 'Expose film and collect prints at the bus shelter next morning'],
  ['M', 'Raise or lower the folded bus-route map'],
  ['Tab', 'Open your pocket notebook & favors'],
  ['N', 'Read or fold Fumi’s note'],
  ['T', 'Preview light or follow the sky'],
  ['C', 'Advance immediately to the next season'],
  ['V', 'Mute or restore ambient sound and foley'],
  ['R', 'Relax or return while seated · F to sip · E to stand'],
  ['L', 'Feed a split log at the stove, or swap wall slot upstairs'],
  ['H', 'Hide or show the HUD'],
  ['F3', 'Toggle frame, GPU and scenery statistics'],
  ['?', 'Open this controls sheet'],
  ['Esc', 'Pause, save status, FOV, sensitivity & sound'],
];

const SKETCH_SVG = {
  bridge: `<svg viewBox="0 0 120 48" class="sketch" aria-hidden="true"><path d="M0 32 Q60 28 120 34" fill="none" stroke="#3f8fa6" stroke-width="4" stroke-opacity=".55"/><path d="M36 32 Q60 12 84 32" fill="none" stroke="#2c5978" stroke-width="3"/><path d="M40 24v8M52 17v15M68 17v15M80 24v8" stroke="#2c5978" stroke-width="1.5"/><rect x="8" y="16" width="22" height="16" fill="none" stroke="#42362a" stroke-width="1.5"/><path d="M6 16l13-9 13 9" fill="none" stroke="#42362a" stroke-width="1.5"/></svg>`,
  ridge: `<svg viewBox="0 0 120 48" class="sketch" aria-hidden="true"><path d="M0 40 L26 22 L48 31 L74 12 L96 26 L120 18 L120 48 L0 48Z" fill="#203a4818" stroke="#3b3228" stroke-width="1.4"/><line x1="78" y1="22" x2="108" y2="22" stroke="#3b3228" stroke-width="1.6"/><circle cx="24" cy="12" r="4" fill="#b83c2866"/></svg>`,
  greenhouse: `<svg viewBox="0 0 120 48" class="sketch" aria-hidden="true"><path d="M22 38 L22 20 L60 8 L98 20 L98 38 Z" fill="#89b09a26" stroke="#2f4d3b" stroke-width="1.5"/><line x1="40" y1="14" x2="40" y2="38" stroke="#2f4d3b" stroke-width=".9"/><line x1="60" y1="8" x2="60" y2="38" stroke="#2f4d3b" stroke-width=".9"/><line x1="80" y1="14" x2="80" y2="38" stroke="#2f4d3b" stroke-width=".9"/><circle cx="52" cy="28" r="2.2" fill="#b83c28"/><circle cx="68" cy="26" r="2.2" fill="#b83c28"/></svg>`,
};

const COMPASS_LABELS = new Map([
  [0, 'N'], [45, 'NE'], [90, 'E'], [135, 'SE'], [180, 'S'], [225, 'SW'], [270, 'W'], [315, 'NW'],
]);
const PX_PER_DEG = 2.6;

export function createGuide({
  seasons,
  seasonNames,
  seasonDuration,
  skyModes,
  rim,
  houses,
  loopSamples,
  getState,
  onSelectSeason,
  onSelectLight,
  onSelectWeather,
  onOpenChange,
  onPlay,
  onAcceptFavor,
  onSaveNow,
  onSettingsChange,
  onResetSave,
  onWake,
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
  const dayBadgeEl = document.getElementById('dayBadge');
  const progressEl = document.getElementById('progress');
  const scaleEl = document.getElementById('scale');
  const bearingEl = document.getElementById('bearing');
  const waypointEl = document.getElementById('waypoint');
  const needleEl = document.getElementById('needle');
  const destinationEl = document.getElementById('destination');
  const announcementEl = document.getElementById('announcement');
  const pinEl = document.getElementById('pin');
  const scooterPin = document.getElementById('scooterPin');
  const busPin = document.getElementById('busPin');
  const targetRing = document.getElementById('targetRing');
  const mapHint = document.getElementById('mapHint');
  const placesEl = document.getElementById('places');
  const unpinBtn = document.getElementById('unpin');
  const pantryStrip = document.getElementById('pantryStrip');
  const favorNotes = document.getElementById('favorNotes');
  const peopleNotes = document.getElementById('peopleNotes');
  const photoGallery = document.getElementById('photoGallery');
  const seasonCardsEl = document.getElementById('seasonCards');
  const seasonStatusEl = document.getElementById('seasonStatus');
  const yearTrackEl = document.getElementById('yearTrack');
  const skyChoicesEl = document.getElementById('skyChoices');
  const bindingsEl = document.getElementById('bindings');
  const guideLocationEl = document.getElementById('guideLocation');
  const board = document.getElementById('board');
  const boardBody = document.getElementById('boardBody');
  const closeBoard = document.getElementById('closeBoard');
  const boardDone = document.getElementById('boardDone');
  const pause = document.getElementById('pause');
  const closePause = document.getElementById('closePause');
  const resumePauseBtn = document.getElementById('resumePauseBtn');
  const pauseBtn = document.getElementById('pauseBtn');
  const saveNowBtn = document.getElementById('saveNowBtn');
  const saveStatus = document.getElementById('saveStatus');
  const sensRange = document.getElementById('sensRange');
  const sensVal = document.getElementById('sensVal');
  const fovRange = document.getElementById('fovRange');
  const fovVal = document.getElementById('fovVal');
  const volRange = document.getElementById('volRange');
  const volVal = document.getElementById('volVal');
  const musicRange = document.getElementById('musicRange');
  const musicVal = document.getElementById('musicVal');
  const radioRange = document.getElementById('radioRange');
  const radioVal = document.getElementById('radioVal');
  const ambRange = document.getElementById('ambRange');
  const ambVal = document.getElementById('ambVal');
  const radioCaption = document.getElementById('radioCaption');
  const fpsSelect = document.getElementById('fpsSelect');
  const fpsVal = document.getElementById('fpsVal');
  const dprSelect = document.getElementById('dprSelect');
  const dprVal = document.getElementById('dprVal');
  const adaptiveCheck = document.getElementById('adaptiveCheck');
  const perfCheck = document.getElementById('perfCheck');
  const airCheck = document.getElementById('airCheck');
  const muteCheck = document.getElementById('muteCheck');
  const motionCheck = document.getElementById('motionCheck');
  const flashCheck = document.getElementById('flashCheck');
  const bobCheck = document.getElementById('bobCheck');
  const resetSaveBtn = document.getElementById('resetSaveBtn');
  const dayFade = document.getElementById('dayFade');
  const dayTitle = document.getElementById('dayTitle');
  const dayNotes = document.getElementById('dayNotes');
  const wakeBtn = document.getElementById('wakeBtn');
  const navButtons = [...paper.querySelectorAll('nav button[data-page]')];
  const sheets = new Map(['map', 'notebook', 'calendar', 'controls'].map((id) => [id, document.getElementById(id)]));

  let activePage = 'map';
  let noticeTimer = 0;
  let confirmReset = false;

  // Scrolling compass tick tape.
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

  // Build static folded bus-route map details.
  const rimTrace = Array.from({ length: 147 }, (_, i) => `${rim(i - 122)},${i - 122}`).join(' ');
  document.getElementById('mapCliff').setAttribute('points', `-42,-122 ${rimTrace} -42,20`);
  const fogPts = Array.from({ length: 147 }, (_, i) => `${rim(i - 122) - 18},${i - 122}`).join(' ');
  document.getElementById('mapFog').setAttribute('points', `-42,-122 ${fogPts} -42,20`);
  const loopD =
    loopSamples.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.z.toFixed(1)}`).join(' ') + ' Z';
  document.getElementById('routeLoop').setAttribute('d', loopD);
  document.getElementById('routeLoopInner').setAttribute('d', loopD);
  document.getElementById('creekLine').setAttribute('d', 'M 6.5 -65.8 Q -2.5 -65.2 -9.5 -64.8 T -22.5 -63.8');
  document.getElementById('buildings').innerHTML = houses
    .map(([hx, hz, w, d]) => `<rect x="${hx - w / 2}" y="${hz - d / 2}" width="${w}" height="${d}"/>`)
    .join('');

  const pathsLayer = document.getElementById('paths');
  // Café footprint, kitchen garden, greenhouse roof, bathhouse, blue footbridge, overlook deck.
  el('rect', { x: -4.5, y: 1.5, width: 9, height: 9, rx: 0.4, fill: '#793e2e', stroke: '#faf0cd', 'stroke-width': 0.5 }, pathsLayer);
  el('rect', { x: 5.5, y: 2.0, width: 7.5, height: 7.6, fill: '#8ba36d', 'fill-opacity': 0.55, stroke: '#5c7246', 'stroke-width': 0.35 }, pathsLayer);
  el('rect', { x: 22.4, y: -29.8, width: 5.2, height: 7.6, fill: '#b8dbd1', stroke: '#355c47', 'stroke-width': 0.45 }, pathsLayer);
  el('rect', { x: -19.1, y: -72.3, width: 5.2, height: 5.6, fill: '#6c5344', stroke: '#faf0cd', 'stroke-width': 0.45 }, pathsLayer);
  el('rect', { x: -10.3, y: -66.9, width: 1.6, height: 4.2, fill: '#3b7196', stroke: '#e8f4fa', 'stroke-width': 0.3 }, pathsLayer);
  el('rect', { x: 27.2, y: -6.6, width: 3.6, height: 5.2, fill: '#b78a5b', stroke: '#5c4028', 'stroke-width': 0.35 }, pathsLayer);
  // Walking shortcut across the blue footbridge + old railway & forest trails.
  el('path', { d: 'M 0.5 -47 L -5 -59 L -9.5 -64.8 L -13.3 -69.2', fill: 'none', stroke: '#51695c', 'stroke-width': 0.75, 'stroke-dasharray': '1.2 1.0' }, pathsLayer);
  el('path', { d: 'M -2.5 -72 L -2.5 -114.5 M -2.5 -92 L -16.5 -94 M -2.5 -92 L 13.5 -94', fill: 'none', stroke: '#6c5a4b', 'stroke-width': 0.9, 'stroke-dasharray': '1.5 0.9' }, pathsLayer);
  el('rect', { x: 10.9, y: -55, width: 7.2, height: 10.4, fill: '#92a86b', 'fill-opacity': 0.65, stroke: '#5c6e46', 'stroke-width': 0.35 }, pathsLayer);

  const treesLayer = document.getElementById('trees');
  let seed = 313;
  const rng = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < 82; i++) {
    const z = 17 - rng() * 110;
    const x = -18 + rng() * 60;
    if (x < rim(z) + 2 || (x > -6 && x < 14 && z > -2 && z < 12) || (x > 19 && x < 31 && z > -32 && z < -20)) continue;
    if (x > 18 && x < 33 && z > -9 && z < 2) continue;
    el('use', {
      href: '#fir',
      transform: `translate(${x.toFixed(1)} ${z.toFixed(1)}) scale(${(0.75 + rng() * 0.5).toFixed(2)})`,
      color: i % 3 === 0 ? '#2c4f44' : i % 3 === 1 ? '#3f6353' : '#53735b',
      opacity: (0.5 + rng() * 0.35).toFixed(2),
    }, treesLayer);
  }

  const markersLayer = document.getElementById('markers');
  const markerNodes = new Map();
  const placeButtons = new Map();
  for (const stop of STOPS) {
    const g = el('g', { class: 'mapStop', tabindex: '0', role: 'button', 'aria-label': `Set waypoint: ${stop.name}`, transform: `translate(${stop.x} ${stop.z})` }, markersLayer);
    el('circle', { r: 2.2, class: 'stopDot' }, g);
    el('circle', { r: 0.85, class: 'stopCore' }, g);
    g.onclick = () => selectWaypoint(stop.id);
    g.onkeydown = (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        selectWaypoint(stop.id);
      }
    };
    markerNodes.set(stop.id, g);

    const btn = document.createElement('button');
    btn.className = 'placeBtn';
    btn.type = 'button';
    btn.innerHTML = `<span class="placeTitle"><strong>${stop.name}</strong><em class="placeDist"></em></span><small>${stop.note}</small>`;
    btn.onclick = () => selectWaypoint(stop.id);
    placesEl.appendChild(btn);
    placeButtons.set(stop.id, btn);
  }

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
      announce(`${seasonNames[i]} · ${name} begins`);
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

  const weatherChoice = document.getElementById('weatherChoice');
  const forecast = document.getElementById('forecast');
  weatherChoice.onchange = () => {
    onSelectWeather(weatherChoice.value);
    sync();
  };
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

  for (const [key, desc] of BINDINGS) {
    const row = document.createElement('div');
    row.className = 'bindingRow';
    row.innerHTML = `<kbd>${key}</kbd><span>${desc}</span>`;
    bindingsEl.appendChild(row);
  }

  function announce(text, seconds = 3.4) {
    noticeTimer = seconds;
    announcementEl.textContent = text;
    announcementEl.classList.add('shown');
  }

  function selectWaypoint(id) {
    const st = getState().game;
    st.waypointId = st.waypointId === id ? '' : id;
    onPlay?.('ui');
    if (st.waypointId) {
      const stop = STOPS.find((s) => s.id === st.waypointId);
      announce(`Compass set for ${stop.name}`);
    } else announce('Waypoint cleared');
    sync();
  }

  unpinBtn.onclick = () => {
    const st = getState().game;
    st.waypointId = '';
    onPlay?.('ui');
    announce('Waypoint cleared');
    sync();
  };

  function setPage(page) {
    activePage = sheets.has(page) ? page : 'map';
    for (const [id, sheet] of sheets) sheet.hidden = id !== activePage;
    sheets.get(activePage).scrollTop = 0;
    for (const btn of navButtons) btn.setAttribute('aria-current', btn.dataset.page === activePage ? 'page' : 'false');
    sync();
  }
  for (const btn of navButtons) btn.onclick = () => { onPlay?.('paper'); setPage(btn.dataset.page); };

  function open(page = 'map') {
    if (pause.open) pause.close();
    if (board.open) board.close();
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
  journalBtn.onclick = () => toggle('notebook');
  controlBtn.onclick = () => toggle('controls');
  seasonBtn.onclick = () => toggle('calendar');

  // --- Village favor board dialog ---
  function openBoard() {
    const { game } = getState();
    boardBody.innerHTML = '';
    const available = game.boardIds
      .map((id) => FAVOR_POOL.find((f) => f.id === id))
      .filter(Boolean);
    if (available.length === 0) {
      boardBody.innerHTML = '<p class="emptyNote">No new notes pinned today. Sleeping until morning refreshes the board.</p>';
    } else {
      for (const fav of available) {
        const accepted = game.acceptedFavors.includes(fav.id);
        const done = game.completedFavors.includes(fav.id);
        const card = document.createElement('div');
        card.className = 'favorSlip';
        card.innerHTML = `
          <div class="favorHead"><strong>${fav.title}</strong><span>From ${fav.from}</span></div>
          <p>${fav.body}</p>
          ${SKETCH_SVG[fav.sketch] || ''}
          <div class="favorMeta">Bring: <b>${ITEM_NAMES[fav.item] || fav.item}</b> → ${fav.destLabel}<br>Thank-you: ${fav.rewardText}</div>
        `;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = accepted || done ? 'ghostBtn' : 'primaryBtn';
        btn.disabled = accepted || done;
        btn.textContent = done ? 'Completed' : accepted ? 'Tucked in notebook' : 'Accept favor';
        btn.onclick = () => {
          onAcceptFavor?.(fav.id);
          openBoard();
          sync();
        };
        card.appendChild(btn);
        boardBody.appendChild(card);
      }
    }
    if (!board.open) {
      document.exitPointerLock?.();
      onPlay?.('paper');
      board.showModal();
      onOpenChange?.(true);
    }
  }
  closeBoard.onclick = boardDone.onclick = () => { if (board.open) { onPlay?.('paper'); board.close(); } };
  board.addEventListener('close', () => onOpenChange?.(false));

  // --- Pause & settings dialog ---
  function syncSettingsUI() {
    const { game } = getState();
    const s = game.settings;
    sensRange.value = String(s.sensitivity);
    sensVal.textContent = `${Number(s.sensitivity).toFixed(1)}×`;
    fovRange.value = String(s.fov);
    fovVal.textContent = `${s.fov}°`;
    volRange.value = String(s.volume);
    volVal.textContent = `${Math.round(s.volume * 100)}%`;
    musicRange.value = String(s.musicVolume ?? 0.45);
    musicVal.textContent = `${Math.round((s.musicVolume ?? 0.45) * 100)}%`;
    radioRange.value = String(s.radioVolume ?? 0.55);
    radioVal.textContent = `${Math.round((s.radioVolume ?? 0.55) * 100)}%`;
    ambRange.value = String(s.ambienceVolume ?? 0.85);
    ambVal.textContent = `${Math.round((s.ambienceVolume ?? 0.85) * 100)}%`;
    fpsSelect.value = String(s.fpsCap || 60);
    fpsVal.textContent = String(s.fpsCap || 60);
    dprSelect.value = String(s.dprCap || 1.5);
    dprVal.textContent = `${s.dprCap || 1.5}×`;
    adaptiveCheck.checked = Boolean(s.adaptiveQuality);
    perfCheck.checked = Boolean(s.performancePanel);
    airCheck.checked = Boolean(s.macAirMode);
    muteCheck.checked = Boolean(s.muted);
    motionCheck.checked = Boolean(s.reduceMotion);
    flashCheck.checked = Boolean(s.flashes);
    bobCheck.checked = Boolean(s.headBob);
    const savedAt = game.lastSaved ? new Date(game.lastSaved).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Just now';
    saveStatus.textContent = getState().saveFailed
      ? 'Save failed · Check browser storage and retry before leaving.'
      : `Saved · Day ${game.day} · ${savedAt}`;
  }
  function openPause() {
    if (paper.open) paper.close();
    if (board.open) board.close();
    confirmReset = false;
    resetSaveBtn.textContent = 'New game';
    syncSettingsUI();
    if (!pause.open) {
      document.exitPointerLock?.();
      onPlay?.('ui');
      pause.showModal();
      onOpenChange?.(true);
    }
  }
  function closePauseDialog() {
    if (pause.open) {
      onPlay?.('ui');
      pause.close();
    }
  }
  pause.addEventListener('close', () => onOpenChange?.(false));
  closePause.onclick = resumePauseBtn.onclick = closePauseDialog;
  pauseBtn.onclick = openPause;
  saveNowBtn.onclick = () => {
    const ok=onSaveNow?.();
    onPlay?.('ui');
    syncSettingsUI();
    if(ok)announce('Progress saved');
  };
  sensRange.oninput = () => { onSettingsChange?.({ sensitivity: Number(sensRange.value) }); syncSettingsUI(); };
  fovRange.oninput = () => { onSettingsChange?.({ fov: Number(fovRange.value) }); syncSettingsUI(); };
  volRange.oninput = () => { onSettingsChange?.({ volume: Number(volRange.value) }); syncSettingsUI(); };
  musicRange.oninput = () => { onSettingsChange?.({ musicVolume: Number(musicRange.value) }); syncSettingsUI(); };
  radioRange.oninput = () => { onSettingsChange?.({ radioVolume: Number(radioRange.value) }); syncSettingsUI(); };
  ambRange.oninput = () => { onSettingsChange?.({ ambienceVolume: Number(ambRange.value) }); syncSettingsUI(); };
  fpsSelect.onchange = () => { onSettingsChange?.({ fpsCap: Number(fpsSelect.value) }); syncSettingsUI(); };
  dprSelect.onchange = () => { onSettingsChange?.({ dprCap: Number(dprSelect.value) }); syncSettingsUI(); };
  adaptiveCheck.onchange = () => onSettingsChange?.({adaptiveQuality:adaptiveCheck.checked});
  perfCheck.onchange = () => onSettingsChange?.({performancePanel:perfCheck.checked});
  airCheck.onchange = () => {
    const on = airCheck.checked;
    onSettingsChange?.({ macAirMode: on, fpsCap: 60, dprCap: on ? 1.0 : 1.5 });
    syncSettingsUI();
  };
  muteCheck.onchange = () => { onSettingsChange?.({ muted: muteCheck.checked }); syncSettingsUI(); };
  motionCheck.onchange = () => onSettingsChange?.({reduceMotion:motionCheck.checked});
  flashCheck.onchange = () => onSettingsChange?.({ flashes: flashCheck.checked });
  bobCheck.onchange = () => { onSettingsChange?.({ headBob: bobCheck.checked }); syncSettingsUI(); };
  resetSaveBtn.onclick = () => {
    if (!confirmReset) {
      confirmReset = true;
      resetSaveBtn.textContent = 'Click again to restart';
      return;
    }
    pause.close();
    onResetSave?.();
  };

  // --- Sleep / day summary overlay ---
  function showDayTransition(day, notes) {
    dayTitle.textContent = `Day ${day}`;
    dayNotes.innerHTML = notes.map((n) => `<li>${n}</li>`).join('');
    dayFade.hidden = false;
    document.exitPointerLock?.();
    onOpenChange?.(true);
  }
  wakeBtn.onclick = () => {
    dayFade.hidden = true;
    onPlay?.('ui');
    onOpenChange?.(false);
    onWake?.();
  };

  function sync() {
    const { x, z, zone, seasonIndex, seasonSeconds, lightMode, shopOpen, shopStage, game, busPos } = getState();
    sealEl.textContent = seasonNames[seasonIndex];
    sealEl.style.background = SEASON_META[seasonIndex].seal;
    seasonNameEl.textContent = seasons[seasonIndex][0];
    dayBadgeEl.textContent = `Day ${game.day}`;
    progressEl.style.width = `${Math.min(100, (seasonSeconds / seasonDuration) * 100).toFixed(1)}%`;

    const visitedSet = new Set(game.visited || []);
    const activeStop = STOPS.find((s) => s.id === game.waypointId);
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
      const isActive = stop.id === game.waypointId;
      const isVisited = visitedSet.has(stop.id);
      const btn = placeButtons.get(stop.id);
      btn.classList.toggle('active', isActive);
      btn.classList.toggle('visited', isVisited);
      btn.querySelector('.placeDist').textContent = `${isVisited ? '✓ ' : ''}${dist} m`;
      const marker = markerNodes.get(stop.id);
      marker.classList.toggle('active', isActive);
      marker.classList.toggle('visited', isVisited);
    }

    if (game.scooter) {
      scooterPin.setAttribute('transform', `translate(${game.scooter.x.toFixed(1)} ${game.scooter.z.toFixed(1)})`);
      scooterPin.setAttribute('visibility', 'visible');
    }
    busPin.setAttribute('visibility',busPos ? 'visible' : 'hidden');
    if (busPos) {
      busPin.setAttribute('transform', `translate(${busPos.x.toFixed(1)} ${busPos.z.toFixed(1)})`);
    }

    // Notebook pantry, favors, regulars, and photos.
    const inv = game.inventory;
    const crateLabel = game.scooter.crateItem ? `Scooter crate: ${ITEM_NAMES[game.scooter.crateItem]}` : 'Scooter crate: Empty';
    const cooked = [
      ['Pancakes', inv.pancakes || 0],
      ['Matcha', inv.matcha || 0],
      ['Curry rice', inv.curry || 0],
      ['Omurice', inv.omurice || 0],
      ['Bamboo', inv.bamboo || 0],
      ['Watermelon', inv.watermelon || 0],
      ['Iced coffee', inv.icedCoffee || 0],
      ['Mushrooms', inv.mushrooms || 0],
      ['Sweet potato', inv.sweetPotato || 0],
      ['Ramen', inv.ramen || 0],
      ['Creek trout', inv.fish || 0],
      ['Can coffee', inv.canCoffee || 0],
      ['Fresh veggies', inv.vegCrate || 0],
    ].filter(([, v]) => v > 0);
    pantryStrip.innerHTML = [
      ['Beans', inv.beans],
      ['Cherries', inv.cherries],
      ['Daikon', inv.daikon + inv.washedDaikon],
      ['Soup', inv.soup],
      ['Flask', inv.flask],
      ['Empty bowl', inv.emptyBowl],
      ...cooked,
    ].map(([k, v]) => `<span class="chip"><b>${v}</b> ${k}</span>`).join('') + `<span class="chip subtle">${crateLabel}</span>`;

    favorNotes.innerHTML = '';
    const activeFavs = game.acceptedFavors.map((id) => FAVOR_POOL.find((f) => f.id === id)).filter(Boolean);
    if (!activeFavs.length) {
      favorNotes.innerHTML = `<p class="emptyNote">${game.completedFavors.length ? `All accepted favors complete (${game.completedFavors.length} done).` : 'Check the wooden favor board beside the bus shelter.'}</p>`;
    } else {
      for (const fav of activeFavs) {
        const div = document.createElement('div');
        div.className = 'favorSlip compact';
        div.innerHTML = `<div class="favorHead"><strong>${fav.title}</strong><span>${fav.from}</span></div>${SKETCH_SVG[fav.sketch] || ''}<div class="favorMeta">Deliver <b>${ITEM_NAMES[fav.item]}</b> → ${fav.destLabel}</div>`;
        favorNotes.appendChild(div);
      }
    }

    peopleNotes.innerHTML = [
      ['Nao · Bus driver', game.npcs.naoHasFlask ? 'Raises your flask when the bus climbs past Cedar Ridge.' : `Drinks black coffee by the counter (${game.npcs.naoServed} served).`],
      ['Emi · Greenhouse grower', game.rewards.coffeePlant ? 'Left a young coffee plant beside your west window.' : game.npcs.emiTrades ? 'Walks down to try your coffee on rainy days.' : 'Trades roasted beans for ripe cherries up at the greenhouse.'],
      ['Jun · Bathhouse caretaker', game.rewards.creekBench ? 'Built a cedar resting bench above the creek.' : game.npcs.picklesReady ? 'Left homemade pickles on the café back step.' : 'Leaves produce requests at the bus-stop board.'],
    ].map(([n, t]) => `<div class="personRow"><strong>${n}</strong><span>${t}</span></div>`).join('');

    photoGallery.innerHTML = !game.photos.length
      ? '<p class="emptyNote">Press K at Cedar Ridge (or anywhere in the valley) to snap a photograph for your upstairs wall.</p>'
      : game.photos.map((p) => `<figure class="polaroid"><img src="${p.dataUrl}" alt="${p.caption}"><figcaption>Day ${p.day} · ${p.caption}</figcaption></figure>`).join('');

    // Calendar cards & sky pills.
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
    const sky = weatherAt(game,seasonIndex);
    weatherChoice.value = game.weatherMode;
    const outlook = game.weatherMode === 'auto'
      ? weatherNames[sky.next]+' at '+String(sky.nextHour).padStart(2,'0')+':00'
      : 'Fixed weather';
    forecast.textContent = clockText(game.dayProgress)+' · '+weatherNames[sky.kind]+' · '+outlook;
    seasonStatusEl.textContent = `Day ${game.day} · ${seasons[seasonIndex][0]} · ${formatTime(seasonDuration - seasonSeconds)} left · ${visitedSet.size}/${STOPS.length} stops · ${game.cafe.cupsServed} cups served`;
    for (const [mode, btn] of skyButtons) {
      btn.classList.toggle('active', mode === lightMode);
      btn.setAttribute('aria-pressed', String(mode === lightMode));
    }

    const cafeNote = !shopOpen
      ? 'Café closed'
      : shopStage === 'waiting' ? 'Nao waiting' : shopStage === 'ready' ? 'Coffee ready' : 'Café open';
    guideLocationEl.textContent = `${zone} · Day ${game.day} · ${cafeNote}`;
  }

  let lastProg = '';
  let lastTape = '';
  let lastBear = '';
  let lastPin = '';
  let lastDest = '';
  let lastNeedle = '';

  function update(state, dt) {
    const { x, z, yaw, seasonSeconds, seasonIndex, game, busPos } = state;
    const prog = `${Math.min(100, (seasonSeconds / seasonDuration) * 100).toFixed(1)}%`;
    if (prog !== lastProg) {
      lastProg = prog;
      progressEl.style.width = prog;
    }

    const headingDeg = (((-yaw * 180) / Math.PI) % 360 + 360) % 360;
    const tape = `translateX(${-((headingDeg + 360) * PX_PER_DEG).toFixed(1)}px)`;
    if (tape !== lastTape) {
      lastTape = tape;
      tapeElTransform(tape);
    }
    const bear = ['N', 'NW', 'W', 'SW', 'S', 'SE', 'E', 'NE'][((Math.round(yaw / (Math.PI / 4)) % 8) + 8) % 8];
    if (bear !== lastBear) {
      lastBear = bear;
      bearingEl.textContent = bear;
    }

    let dirty = false;
    for (const stop of STOPS) {
      if (!game.visited.includes(stop.id) && Math.hypot(stop.x - x, stop.z - z) <= stop.radius) {
        game.visited.push(stop.id);
        announce(`Discovered · ${stop.name}`);
        dirty = true;
      }
    }

    const activeStop = STOPS.find((s) => s.id === game.waypointId);
    if (activeStop) {
      const dist = Math.hypot(activeStop.x - x, activeStop.z - z);
      if (dist <= activeStop.radius) {
        game.waypointId = '';
        announce(`Arrived at ${activeStop.name}`);
        waypointEl.hidden = true;
        dirty = true;
      } else {
        const delta = angleDiff(Math.atan2(-(activeStop.x - x), -(activeStop.z - z)) - yaw);
        const nd = `rotate(${((-delta * 180) / Math.PI).toFixed(1)}deg)`;
        if (nd !== lastNeedle) {
          lastNeedle = nd;
          needleEl.style.transform = nd;
        }
        const dst = `${activeStop.name} · ${Math.round(dist)} m`;
        if (dst !== lastDest) {
          lastDest = dst;
          destinationEl.textContent = dst;
        }
        if (waypointEl.hidden) waypointEl.hidden = false;
      }
    } else if (!waypointEl.hidden) waypointEl.hidden = true;

    const pin = `translate(${x.toFixed(1)} ${z.toFixed(1)}) rotate(${((-yaw * 180) / Math.PI).toFixed(1)})`;
    if (pin !== lastPin) {
      lastPin = pin;
      pinEl.setAttribute('transform', pin);
    }
    if (busPos && paper.open) {
      busPin.setAttribute('transform', `translate(${busPos.x.toFixed(1)} ${busPos.z.toFixed(1)})`);
    }

    if (noticeTimer > 0) {
      noticeTimer = Math.max(0, noticeTimer - dt);
      if (noticeTimer === 0) announcementEl.classList.remove('shown');
    }

    if (dirty || sealEl.textContent !== seasonNames[seasonIndex]) sync();
  }

  function tapeElTransform(val) {
    tape.style.transform = val;
  }

  return {
    open,
    close,
    toggle,
    openBoard,
    openPause,
    closePause: closePauseDialog,
    showDayTransition,
    sync,
    update,
    announce,
    setRadioCaption(bulletin) {
      if (!radioCaption) return;
      if (!bulletin) {
        radioCaption.hidden = true;
        radioCaption.textContent = '';
      } else {
        radioCaption.hidden = false;
        radioCaption.textContent = `${bulletin.topic} · ${bulletin.text}`;
      }
    },
    get isOpen() {
      return paper.open || board.open || pause.open || !dayFade.hidden;
    },
    get paperOpen() { return paper.open; },
    get pauseOpen() { return pause.open; },
    get boardOpen() { return board.open; },
  };
}
