// A village day runs from 06:00 to 06:00. Season time is independent.
export const DAY_SECONDS = 720;
export const SEASON_SECONDS = 720;
export const skyModes = ['auto', 'golden', 'day', 'dusk', 'night'];

export function advanceClock(state, seconds) {
  state.dayProgress += seconds / DAY_SECONDS;
  if (state.dayProgress < 1 - 1e-12) return false;
  state.dayProgress = Math.max(0, state.dayProgress - 1);
  return true;
}

export const hourAt = progress => (6 + progress * 24) % 24;
export function clockText(progress) {
  const mins = Math.floor(hourAt(progress) * 60 + 1e-7) % 1440;
  return [Math.floor(mins / 60), mins % 60].map(n => String(n).padStart(2, '0')).join(':');
}

function smooth(t) {
  return t * t * (3 - 2 * t);
}

// Hour, visible sky, daylight, warmth and night strength.
const keys = [
  [0,'Night',0,0,1], [4.5,'Night',0,0,1], [5.5,'Dawn',0,0,0],
  [6.5,'Dawn',1,1,0], [8.5,'Daylight',1,0,0], [16,'Daylight',1,0,0],
  [17.5,'Golden hour',1,1,0], [18.5,'Golden hour',1,1,0],
  [19.5,'Blue hour',0,0,0], [20,'Blue hour',0,0,0],
  [21.5,'Night',0,0,1], [24,'Night',0,0,1],
];
const preview = { day:12, golden:18, dusk:19.5, night:23 };
export function skyAt(progress, mode) {
  const hour = preview[mode] ?? hourAt(progress);
  const i = keys.findIndex(k => k[0] > hour);
  const a = keys[i - 1], b = keys[i];
  const t = smooth((hour - a[0]) / (b[0] - a[0]));
  const blend = j => a[j] + (b[j] - a[j]) * t;
  return { label:(t < .5 ? a : b)[1], daylight:blend(2), warmth:blend(3), night:blend(4) };
}

export const weatherNames = {
  clear:'Clear', mist:'Valley mist', rain:'Rain', storm:'Summer storm', snow:'Snow',
};
const frontHours = [6, 9, 12, 15, 17, 21, 27];
// Each save has its own weather pattern. Reconstruct the same front on
// either side of a reload, even in the middle of a gradual transition.
function front(seed, day, season, i) {
  const roll = (((seed + day*37 + i*71) * 2654435761) >>> 0) % 100;
  const wet = season === 1 ? 'snow' : 'rain';
  if (i === 0 || i === 6) return 'mist';
  if (i === 1 || i === 5) return 'clear';
  if (i === 2) return day === 1 || roll < 45 ? wet : 'clear';
  if (i === 3) return season === 3 && (day === 1 || roll < 32) ? 'storm' : 'clear';
  return day === 1 || roll < 55 ? wet : 'clear';
}

export function weatherAt(state, season = state.seasonIndex) {
  const hour = 6 + state.dayProgress * 24;
  const index = frontHours.findLastIndex(h => h <= hour);
  const at = i => front(state.weatherSeed, state.day, season, i);
  const override = Object.hasOwn(weatherNames,state.weatherMode) ? state.weatherMode : null;
  const kind = override || at(index);
  const previous = override || at(Math.max(0,index - 1));
  // Fade for 30 in-game minutes after the front arrives.
  const t = smooth(Math.min(1,(hour - frontHours[index]) * 2));
  const weight = name => (previous === name ? 1-t : 0) + (kind === name ? t : 0);
  const storm = weight('storm');
  let next = index + 1;
  while (next < frontHours.length && at(next) === kind) next++;
  return {
    kind, storm, rain:weight('rain')*.68 + storm, snow:weight('snow'),
    mist:weight('mist'), wind:.28 + .36*weight('rain') + .72*storm,
    next:next < frontHours.length ? at(next) : 'clear',
    nextHour:next < frontHours.length ? frontHours[next]%24 : 9,
  };
}

// Departures in minutes after midnight. Each circuit returns to the stop
// before the next departure. The last coach lays up off duty overnight.
export const departures = [430, 570, 710, 850, 990, 1120];
export function busAt(progress) {
  const minute = 360 + progress * 1440;
  const last = departures.findLastIndex(m => m <= minute);
  const since = last < 0 ? Infinity : minute - departures[last];
  const idle = since >= 96;
  return {
    idle, visible:!(last===departures.length-1 && idle),
    circuit: idle ? 0 : since/96,
    next: departures[last+1] ?? departures[0],
    final:last===departures.length-1,
  };
}
