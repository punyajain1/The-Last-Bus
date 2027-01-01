// Persistent game state, village favor pool, and autosave helpers.
export const SAVE_KEY = 'lastBusCafeSaveV1';
export const ALBUM_KEY = 'lastBusCafeAlbumV1';
export const DIARY_KEY = 'lastBusCafeDiaryV1';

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
    version: 2,
    sleeps: 0,
    stoveFuel: 300,
    introDone: false,
    day: 1,
    // Fraction of the day since 06:00.
    dayProgress: 0,
    lightMode: 'auto',
    weatherSeed: Math.floor(Math.random()*1000000),
    weatherMode: 'auto',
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
      pancakes: 0,     // griddle pancakes
      matcha: 0,       // whisked matcha bowls
      curry: 0,        // simmering curry rice bowls
      omurice: 0,      // folded omelette rice plates
      bamboo: 0,       // spring bamboo shoots
      watermelon: 0,   // summer chilled watermelon
      icedCoffee: 0,   // summer iced coffee
      mushrooms: 0,    // autumn trail mushrooms
      sweetPotato: 0,  // autumn roasted sweet potato
      ramen: 0,        // winter hot ramen
      fish: 0,         // caught creek trout
      canCoffee: 0,    // station vending machine can coffee
      vegCrate: 0,     // grandparent / honesty stall vegetables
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
      lastEveningCup: 0,
      naoHasFlask: false,
      emiTrades: 0,
      emiVisited: false,
      junDelivered: false,
      picklesReady: false,     // bowl waiting on café back step after sleeping
      picklesCollected: false,
      fumiRecipeDay: 0,        // day Fumi last left a recipe note
      fumiNotesRead: 0,
      grandparentDay: 0,       // day grandparent last left vegetables on back step
      grandparentVegReady: false,
      soupLeftDay: 0,
      parcelDay: 0,            // day morning bus last delivered a parcel
      parcelReady: false,
      fishermanMet: false,
      borrowedRod: false,
      photographerTrades: 0,
      catTrust: 0,             // 0..3, never decays
    },

    rewards: {
      coffeePlant: false, // Emi leaves a little coffee plant by the café window
      creekBench: false,  // Jun helps put a bench above the creek
      personalMug: false, // Your mug appears on the shelf after day 2 or 2 cups
      keyLetterRead: false,
    },

    audio: {
      record: 'off',    // 'off' | 'jazz' | 'guitar'
      radioOn: false,
      radioIndex: 0,
    },

    worldExt: {
      fishingCast: 'idle', // 'idle' | 'waiting' | 'bite'
      fishCaught: 0,
      fishReleased: 0,
      stallTakenDay: 0,
      onsenVisits: 0,
      summitVisited: false,
      shrineVisited: false,
      waterfallVisited: false,
      filmRoll: [],        // compact negatives, released with the matching parcel
      filmShots: 0,        // exposures waiting to develop on morning bus
      filmDeveloped: 0,    // prints ready in morning parcel
    },

    seasonChanges: 0,
    wallPinned: [false,false,false,false],
    wallSlots: [0, 1, 2, 3], // indices into album (falls back to state.photos)

    home: {
      slippersWorn: false,
      laundry: 'hung', // 'hung' | 'damp' | 'brought_in'
      kitchen: {
        griddle: 0, // 0=idle, 1=batter, 2=flipped, 3=plated
        matcha: 0,  // 0=idle, 1=sifted, 2=water, 3=frothy
        curry: 0,   // 0=idle, 1=simmering, 2=roux, 3=ready
        omurice: 0, // 0=idle, 1=rice, 2=egg, 3=ready
      },
      decorOwned: ['mashiko-cup', 'moss-pot', 'pass-card'],
      decor: {
        shelf: ['mashiko-cup', null, null],
        wall: ['pass-card', null, null],
      },
    },

    photos: [], // array of { id, day, caption, dataUrl } (max 4 kept)
    visited: ['cafe'],
    waypointId: '',
    lastSaved: null,

    settings: {
      sensitivity: 1.0,
      fov: 66,
      reduceMotion: globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false,
      flashes: false,
      headBob: false, // off by default per design spec
      muted: false,
      volume: 0.72,
      musicVolume: 0.45,
      radioVolume: 0.55,
      ambienceVolume: 0.85,
      adaptiveQuality: false,
      performancePanel: false,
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
    base.settings.muted = localStorage.getItem('harunokiMuted') === '1';
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return { state: base, hasSave: false };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return { state: base, hasSave: false };
    const state = merge(base, parsed);
    if (parsed.wallSlots && !parsed.wallPinned) {
      state.wallPinned = state.wallSlots.map((slot,i)=>slot!==i);
    }
    if (!(parsed.version >= 2)) {
      state.version = 2;
      state.sleeps = Math.max(0, state.day - 1);
      // The old progress field was constant. Start close to the saved light.
      state.dayProgress = ({day:6, dusk:13.5, golden:.5}[parsed.lightMode] ?? 0) / 24;
      state.lightMode = 'auto';
    }
    if (!(state.dayProgress >= 0 && state.dayProgress < 1)) state.dayProgress = 0;
    return { state, hasSave: Boolean(parsed.introDone) };
  } catch {
    return { state: base, hasSave: false };
  }
}

export function saveState(state) {
  try {
    const lastSaved = new Date().toISOString();
    localStorage.setItem(SAVE_KEY, JSON.stringify({...state,lastSaved}));
    state.lastSaved = lastSaved;
    return true;
  } catch {
    return false;
  }
}

// Select by identity when the player has explicitly chosen a print. Otherwise
// a frame follows its position in the latest four. Never evict pinned prints.
export function insertPhotos(state, album, shots) {
  const pinned = state.wallSlots.map((slot,i)=>state.wallPinned[i] ? album[slot]?.id : null);
  const incoming = new Set(shots.map(s=>s.id));
  const next = [...shots,...album.filter(p=>!incoming.has(p.id))];
  while (next.length>24) next.splice(next.findLastIndex(p=>!pinned.includes(p.id)),1);
  if (!saveAlbum(next)) return false;
  state.wallSlots = state.wallSlots.map((slot,i)=>state.wallPinned[i]
    ? next.findIndex(p=>p.id===pinned[i]) : i);
  album.splice(0,album.length,...next);
  state.photos = next.slice(0,4);
  return true;
}

export function loadAlbum() {
  try {
    const raw = localStorage.getItem(ALBUM_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveAlbum(items) {
  try {
    localStorage.setItem(ALBUM_KEY, JSON.stringify(items.slice(0, 24)));
    return true;
  } catch {
    return false;
  }
}

export function loadDiary() {
  try {
    const raw = localStorage.getItem(DIARY_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveDiary(entries) {
  try {
    localStorage.setItem(DIARY_KEY, JSON.stringify(entries.slice(0, 60)));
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
export function advanceDay(state, nextSeasonCallback, slept = true) {
  const summary = [];
  state.day += 1;
  if (slept) {
    state.sleeps += 1;
    state.dayProgress = 0;
  }
  state.greenhouseCherries = 3;

  // Only actual nights on the futon count toward the shortcut.
  if (slept && state.sleeps % 4 === 0 && nextSeasonCallback) {
    const name = nextSeasonCallback();
    state.seasonChanges = (state.seasonChanges || 0) + 1;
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

  // Grandparent leaves seasonal vegetables on the back step every 3rd morning (once per day).
  if (state.day % 3 === 0 && state.npcs.grandparentDay !== state.day) {
    state.npcs.grandparentDay = state.day;
    state.npcs.grandparentVegReady = true;
    summary.push('Village grandparent left fresh vegetables on the back step');
  }

  // Morning bus delivers a parcel or developed film prints (once per day).
  if (state.npcs.parcelDay !== state.day) {
    state.npcs.parcelDay = state.day;
    if (state.worldExt.filmShots > 0) {
      state.worldExt.filmDeveloped += state.worldExt.filmShots;
      state.worldExt.filmShots = 0;
      state.npcs.parcelReady = true;
      summary.push('Developed film prints arrived on the morning bus');
    } else if (state.day >= 2 && state.day % 2 === 0 && !state.npcs.parcelReady) {
      state.npcs.parcelReady = true;
      summary.push('A small parcel waited by the morning bus shelter');
    }
  }

  // Fumi occasionally leaves a handwritten recipe note (once per day).
  if (state.day >= 2 && state.day % 2 === 0 && state.npcs.fumiRecipeDay !== state.day) {
    state.npcs.fumiRecipeDay = state.day;
    summary.push('Fumi left a morning recipe note by the tea bar');
  }

  // Nao asks for a flask on the ridge after a few visits.
  if (state.npcs.naoServed >= 2 && !state.completedFavors.includes('nao-flask') && !state.boardIds.includes('nao-flask') && !state.acceptedFavors.includes('nao-flask')) {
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

  if (state.cafe.cupsServed >= 2 || state.npcs.naoServed >= 2) {
    state.rewards.personalMug = true;
  }

  if (slept) {
    state.cafe.open = false;
    state.cafe.customer = null;
    state.cafe.brewStep = 0;
  }

  if (summary.length === 0) {
    summary.push('A quiet morning broke across the cedar ridge');
  }
  return summary;
}
