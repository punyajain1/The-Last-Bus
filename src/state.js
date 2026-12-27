// Persistent game state, village favor pool, and autosave helpers.
export const SAVE_KEY = 'lastBusCafeSaveV1';

export const FAVOR_POOL = [
  {
    id: 'jun-daikon',
    from: 'Jun',
    title: 'Daikon for the bathhouse kitchen',
    item: 'daikon',
    qty: 1,
    destination: 'bathhouse',
    destLabel: 'Harunoki bathhouse (beyond the blue footbridge)',
    body: 'If you have a spare daikon from the garden, could you leave one by the bathhouse step? I will put up a bowl of pickles for you tomorrow morning.',
    rewardText: 'A bowl of homemade pickles on the café back step next morning.',
    sketch: 'bridge',
  },
  {
    id: 'nao-flask',
    from: 'Nao',
    title: 'Black coffee flask for the ridge run',
    item: 'flask',
    qty: 1,
    destination: 'overlook',
    destLabel: 'Cedar ridge stop',
    body: 'On the long loop I skip the turnaround. If you brew a flask and leave it at the ridge overlook, I will wave from the driver’s window next time past.',
    rewardText: 'Nao raises the flask from the bus window on future runs.',
    sketch: 'ridge',
  },
  {
    id: 'emi-soup',
    from: 'Emi',
    title: 'Hot daikon soup at the greenhouse',
    item: 'soup',
    qty: 1,
    destination: 'greenhouse',
    destLabel: 'Hillside greenhouse',
    body: 'Mornings stay chilly up between the glass panes. Bring up a warm bowl of daikon soup whenever you ride this way — I will trade you an extra tin of dark-roast beans.',
    rewardText: 'Two extra servings of roasted beans and a note in the café.',
    sketch: 'greenhouse',
  },
  {
    id: 'jun-bowl-return',
    from: 'Jun',
    title: 'Return the empty pickle bowl',
    item: 'emptyBowl',
    qty: 1,
    destination: 'bathhouse',
    destLabel: 'Harunoki bathhouse',
    body: 'Whenever you next pass the blue bridge, drop the empty pickle bowl by the tub door. I saved a pair of cedar planks to set a bench above the creek.',
    rewardText: 'Jun puts a resting bench above the creek beside the blue footbridge.',
    sketch: 'bridge',
    requiresFlag: 'picklesCollected',
  },
];

export function defaultState() {
  return {
    version: 1,
    introDone: false,
    day: 1,
    // 0..1 day progress; 0.14 = crisp early morning after moving in.
    dayProgress: 0.14,
    lightMode: 'golden',
    seasonIndex: 0,
    seasonSeconds: 0,

    // Player starts upstairs in the bedroom overlooking the bus shelter & valley.
    player: { x: 0.4, y: 4.15, z: 7.45, yaw: 1.05, pitch: -0.14, floor: 'upstairs', seated: false },

    // Scooter starts parked outside the café porch apron.
    scooter: {
      x: 3.1,
      z: -3.2,
      yaw: 0.35,
      puppyAboard: false,
      crateItem: null, // 'daikon' | 'cherries' | 'soup' | 'flask' | 'emptyBowl' | null
    },

    // Puppy starts asleep on your slipper upstairs until you wake/step down.
    puppy: {
      following: false,
      atScooter: false,
      x: -1.65,
      z: 6.45,
      upstairs: true,
    },

    // Kitchen & pantry stock (two clean cups & roasted tin left by Fumi).
    inventory: {
      beans: 3,        // brewed cups left in Fumi's tin
      cherries: 0,     // ripe coffee cherries picked from greenhouse
      daikon: 0,       // freshly harvested daikon
      washedDaikon: 0, // washed at outdoor sink
      soup: 0,         // hot daikon soup bowls
      flask: 0,        // brewed black coffee flask for Nao
      emptyBowl: 0,    // empty pickle bowl to return to Jun
    },

    // Kitchen garden: bed 0 is ripe on arrival so you can experience the loop right away.
    beds: [
      { stage: 'ripe', watered: false },
      { stage: 'growing', watered: false },
      { stage: 'seeded', watered: true },
      { stage: 'empty', watered: false },
    ],

    // Greenhouse coffee cherries available today (refreshed when you sleep).
    greenhouseCherries: 3,

    // Café service & brewing ritual state.
    cafe: {
      open: false,
      cupsServed: 0,
      brewStep: 0, // 0=idle, 1=cup chosen, 2=grounds scooped, 3=pouring, 4=ready
      cupChoice: 0, // 0=cream ceramic, 1=indigo mug
      customer: null, // null | 'nao' | 'emi'
    },

    // Village favor board.
    boardIds: ['jun-daikon', 'emi-soup'],
    acceptedFavors: [],
    completedFavors: [],

    // Regulars' progression & lasting visible world rewards.
    npcs: {
      naoServed: 0,
      naoHasFlask: false,
      emiTrades: 0,
      emiVisited: false,
      junDelivered: false,
      picklesReady: false,     // bowl waiting on café back step after sleeping
      picklesCollected: false,
    },

    rewards: {
      coffeePlant: false, // Emi leaves a little coffee plant by the café window
      creekBench: false,  // Jun helps put a bench above the creek
      personalMug: false, // Your mug appears on the shelf after day 2 or 2 cups
    },

    photos: [], // array of { id, day, caption, dataUrl } (max 4 kept)
    visited: ['cafe'],
    waypointId: '',
    lastSaved: null,

    settings: {
      sensitivity: 1.0,
      fov: 66,
      headBob: false, // off by default per design spec
      muted: localStorage.getItem('harunokiMuted') === '1',
      volume: 0.72,
      macAirMode: true, // fanless MacBook Air M2 cool & smooth profile
      fpsCap: 60,       // silky 60 FPS (caps 120Hz ProMotion; 30 FPS optional in Pause)
      dprCap: 1.0,      // 1.0× in MacBook Air Mode (1.5× in Full)
    },
  };
}

function merge(base, saved) {
  if (!saved || typeof saved !== 'object') return base;
  for (const [k, v] of Object.entries(saved)) {
    if (!(k in base)) continue;
    if (v && typeof v === 'object' && !Array.isArray(v) && base[k] && typeof base[k] === 'object' && !Array.isArray(base[k])) {
      merge(base[k], v);
    } else if (v !== undefined) {
      base[k] = v;
    }
  }
  return base;
}

export function loadState() {
  const base = defaultState();
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return { state: base, hasSave: false };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return { state: base, hasSave: false };
    return { state: merge(base, parsed), hasSave: Boolean(parsed.introDone) };
  } catch {
    return { state: base, hasSave: false };
  }
}

export function saveState(state) {
  try {
    state.lastSaved = new Date().toISOString();
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function resetState() {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    // ignore storage errors
  }
  return defaultState();
}

// Advances crops, greenhouse cherries, board favors, and next-day consequences.
export function advanceDay(state, nextSeasonCallback) {
  const summary = [];
  state.day += 1;
  state.dayProgress = 0.14;
  state.greenhouseCherries = 3;

  // Every 4 days gently shifts the season cycle if playing long-term.
  if ((state.day - 1) % 4 === 0 && nextSeasonCallback) {
    const name = nextSeasonCallback();
    summary.push(`${name} settled over the valley`);
  }

  let matured = 0;
  for (const bed of state.beds) {
    if (bed.stage === 'seeded' && bed.watered) {
      bed.stage = 'growing';
      bed.watered = false;
    } else if (bed.stage === 'growing' && bed.watered) {
      bed.stage = 'ripe';
      bed.watered = false;
      matured += 1;
    }
  }
  if (matured > 0) summary.push(`${matured} daikon bed${matured > 1 ? 's' : ''} turned ripe in the garden`);

  // Jun leaves homemade pickles on the café back step the morning after a delivery.
  if (state.npcs.junDelivered && !state.npcs.picklesCollected && !state.npcs.picklesReady) {
    state.npcs.picklesReady = true;
    summary.push('Jun left a bowl of pickles on the café back step');
  }

  // Nao asks for a flask on the ridge after a few visits.
  if (state.npcs.naoServed >= 2 && !state.completedFavors.includes('nao-flask') && !state.boardIds.includes('nao-flask')) {
    state.boardIds.push('nao-flask');
    summary.push('Nao pinned a note on the village board about the ridge run');
  }

  // Jun's return-bowl favor appears once pickles are collected.
  if (state.npcs.picklesCollected && !state.completedFavors.includes('jun-bowl-return') && !state.boardIds.includes('jun-bowl-return') && !state.acceptedFavors.includes('jun-bowl-return')) {
    state.boardIds.push('jun-bowl-return');
    summary.push('A note from Jun is waiting at the bus-stop board');
  }

  // Emi leaves a little coffee plant after trading once and visiting on a rainy day.
  if (state.npcs.emiTrades >= 1 && state.npcs.emiVisited && !state.rewards.coffeePlant) {
    state.rewards.coffeePlant = true;
    summary.push('Emi left a small coffee plant beside your window');
  }

  if (state.cupsServed >= 2 || state.npcs.naoServed >= 2) {
    state.rewards.personalMug = true;
  }

  // Keep cafe fresh for the morning.
  state.cafe.open = false;
  state.cafe.customer = null;
  state.cafe.brewStep = 0;

  if (summary.length === 0) {
    summary.push('A quiet morning broke across the cedar ridge');
  }
  return summary;
}
