// Pure, testable radio bulletins and vinyl track metadata for Harunoki Village.
import { busAt, clockText, weatherAt, weatherNames } from './clock.js';

export const RECORD_TRACKS = [
  { id: 'off', label: 'Ambience only', desc: 'Quiet room and valley sounds' },
  { id: 'jazz', label: 'Soft jazz · Rain on cedar', desc: 'Warm brush chords & muted keys' },
  { id: 'guitar', label: 'Acoustic guitar · Dusk lane', desc: 'Gentle fingerpicked pentatonic' },
];

export const SEASON_GATHERINGS = [
  'Maple walk along the cedar lane — photographer visits near the trailhead.',
  'Warm yuzu bath evenings at Harunoki bathhouse and kotatsu ramen nights.',
  'Hanami picnic beneath the cherry trees — bamboo shoots appear along the edge.',
  'Summer matsuri lanterns toward the creek — fireflies gather after dusk.',
];

export const naoAtWheel = (state) => {
  const b = busAt(state.dayProgress);
  return b.visible && !b.idle;
};
export const fumiAtBar = state => state.dayProgress < .25;
export const naoOnDutyOrHome = state =>
  naoAtWheel(state) || state.npcs.lastEveningCup === state.day;
export const fishermanPresent = (state) => state.day % 7 === 0 && state.dayProgress < 0.25;
export const photographerPresent = (state) => state.seasonIndex === 0 && state.dayProgress < 0.55;
export const isYearOneComplete = (state) => state.day >= 17 || (state.seasonChanges || 0) >= 4;

function fmtMin(minutes) {
  const m = ((Math.round(minutes) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

export function buildBulletins(state, seasonIndex = state.seasonIndex) {
  const w = weatherAt(state, seasonIndex);
  const b = busAt(state.dayProgress);
  const now = clockText(state.dayProgress);
  const nextLabel = w.nextHour !== undefined ? `${String(w.nextHour).padStart(2, '0')}:00` : 'morning';
  const weatherLine =
    state.weatherMode === 'auto'
      ? `Harunoki forecast (${now}): ${weatherNames[w.kind]} now, turning to ${weatherNames[w.next]} around ${nextLabel}.`
      : `Harunoki weather notice (${now}): holding steady at ${weatherNames[w.kind]}.`;
  const busLine =
    b.visible && !b.idle
      ? b.final
        ? `Final bus is out on the mountain loop right now. Next morning departure at ${fmtMin(b.next)}.`
        : `Bus is currently climbing the valley loop. Next departure from the turnaround at ${fmtMin(b.next)}.`
      : b.visible
        ? `Coach is idling at the Harunoki turnaround. Next departure at ${fmtMin(b.next)}.`
        : `Last bus has laid up overnight. First coach departs at ${fmtMin(b.next)}.`;
  const shopLine =
    state.dayProgress < 0.7
      ? 'Shop hours: Greenhouse open until dusk · Bathhouse steams all evening · Last Bus Café keeps its own hours.'
      : 'Evening quiet hours: Village shutters are drawn and upstairs windows stay warm until dawn.';
  const seasonLine = SEASON_GATHERINGS[seasonIndex] || SEASON_GATHERINGS[0];
  return [
    { topic: 'Forecast', text: weatherLine },
    { topic: 'Bus', text: busLine },
    { topic: 'Shops', text: shopLine },
    { topic: 'Valley', text: seasonLine },
  ];
}
