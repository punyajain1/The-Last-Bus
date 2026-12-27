// Procedural Web Audio soundscape and foley (no external audio assets needed).
export function createAudio() {
  let ctx = null;
  let master = null;
  let windGain = null;
  let windFilter = null;
  let rainGain = null;
  let rainFilter = null;
  let stoveGain = null;
  let muted = localStorage.getItem('harunokiMuted') === '1';
  let suspended = false;
  let stepAccum = 0;
  let stepParity = 0;
  let chimeTimer = 6;
  let crackleTimer = 0.7;

  function makeNoiseBuffer(duration = 3, brown = false) {
    const length = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      if (brown) {
        last = (last + 0.04 * white) / 1.04;
        data[i] = last * 3.1;
      } else {
        // Gentle pink approximation for air/rain textures.
        last = 0.96 * last + 0.04 * white;
        data[i] = white * 0.35 + last * 1.4;
      }
    }
    return buffer;
  }

  function unlock() {
    if (ctx) {
      if (ctx.state === 'suspended' && !suspended) ctx.resume().catch(() => {});
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    ctx = new AudioCtx();
    master = ctx.createGain();
    master.gain.value = muted || suspended ? 0 : 0.72;
    master.connect(ctx.destination);

    // Looping valley breeze.
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = makeNoiseBuffer(4, true);
    windSrc.loop = true;
    windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 340;
    windFilter.Q.value = 0.8;
    windGain = ctx.createGain();
    windGain.gain.value = 0.04;
    windSrc.connect(windFilter).connect(windGain).connect(master);
    windSrc.start();

    // Looping rain bed.
    const rainSrc = ctx.createBufferSource();
    rainSrc.buffer = makeNoiseBuffer(3, false);
    rainSrc.loop = true;
    rainFilter = ctx.createBiquadFilter();
    rainFilter.type = 'bandpass';
    rainFilter.frequency.value = 1800;
    rainFilter.Q.value = 0.5;
    rainGain = ctx.createGain();
    rainGain.gain.value = 0;
    rainSrc.connect(rainFilter).connect(rainGain).connect(master);
    rainSrc.start();

    // Subtle stove warmth bed.
    const stoveSrc = ctx.createBufferSource();
    stoveSrc.buffer = makeNoiseBuffer(2.5, true);
    stoveSrc.loop = true;
    const stoveFilter = ctx.createBiquadFilter();
    stoveFilter.type = 'lowpass';
    stoveFilter.frequency.value = 170;
    stoveGain = ctx.createGain();
    stoveGain.gain.value = 0;
    stoveSrc.connect(stoveFilter).connect(stoveGain).connect(master);
    stoveSrc.start();
  }

  function applyGain(timeConst = 0.08) {
    if (!ctx || !master) return;
    master.gain.setTargetAtTime(muted || suspended ? 0 : 0.72, ctx.currentTime, timeConst);
  }

  function toggleMute() {
    muted = !muted;
    localStorage.setItem('harunokiMuted', muted ? '1' : '0');
    if (!muted) unlock();
    applyGain(0.06);
    if (!muted) play('ui');
    return muted;
  }

  function setSuspended(flag) {
    suspended = flag;
    applyGain(0.1);
  }

  function tone(freq, delay, duration, peak, type = 'sine', slideTo = null) {
    if (!ctx || muted || suspended || ctx.state !== 'running') return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + duration);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(peak, t0 + Math.min(0.025, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain).connect(master);
    osc.start(t0);
    osc.stop(t0 + duration + 0.04);
  }

  function noiseBurst(duration, freq, q, peak, delay = 0) {
    if (!ctx || muted || suspended || ctx.state !== 'running') return;
    const t0 = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = makeNoiseBuffer(Math.max(0.08, duration), false);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    filter.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(peak, t0 + Math.min(0.02, duration * 0.3));
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    src.connect(filter).connect(gain).connect(master);
    src.start(t0);
    src.stop(t0 + duration + 0.03);
  }

  function play(event) {
    if (!ctx || muted || suspended || ctx.state !== 'running') return;
    switch (event) {
      case 'chime':
        tone(1760, 0, 1.4, 0.055);
        tone(2637, 0.03, 1.1, 0.03);
        tone(2093, 0.16, 1.25, 0.038);
        break;
      case 'door':
        tone(784, 0, 0.7, 0.075);
        tone(1046.5, 0.11, 0.9, 0.065);
        tone(1568, 0.11, 0.55, 0.022);
        break;
      case 'brew':
        for (let i = 0; i < 6; i++) {
          noiseBurst(0.16, 650 + i * 90, 2.2, 0.04, i * 0.4);
          tone(420 + (i % 3) * 85, i * 0.42 + 0.12, 0.09, 0.014, 'sine', 640);
        }
        break;
      case 'serve':
        tone(659.25, 0, 0.85, 0.065);
        tone(987.77, 0.09, 1.05, 0.055);
        tone(1318.5, 0.18, 1.35, 0.042);
        break;
      case 'sip':
        noiseBurst(0.24, 900, 1.8, 0.038);
        tone(280, 0.08, 0.18, 0.018, 'sine', 210);
        break;
      case 'whistle':
        tone(1180, 0, 0.18, 0.07, 'sine', 1520);
        tone(1320, 0.21, 0.26, 0.06, 'sine', 1760);
        break;
      case 'pet':
        tone(392, 0, 0.28, 0.035, 'triangle', 494);
        tone(523.25, 0.12, 0.34, 0.028, 'triangle', 587);
        break;
      case 'paper':
        noiseBurst(0.14, 2100, 0.9, 0.05);
        break;
      case 'torii':
        tone(220, 0, 3.2, 0.085);
        tone(440, 0, 2.4, 0.032);
        tone(659.25, 0.02, 1.9, 0.018);
        break;
      case 'season':
        tone(523.25, 0, 0.9, 0.045);
        tone(659.25, 0.1, 1.0, 0.042);
        tone(783.99, 0.2, 1.25, 0.038);
        break;
      case 'ui':
        tone(620, 0, 0.07, 0.032, 'triangle', 540);
        break;
      case 'step-wood':
        noiseBurst(0.065, 290 + stepParity * 45, 2.4, 0.045);
        tone(105 + stepParity * 14, 0, 0.06, 0.04, 'triangle', 74);
        break;
      case 'step-trail':
        noiseBurst(0.095, 1100 + stepParity * 180, 1.1, 0.028);
        tone(92 + stepParity * 10, 0, 0.05, 0.02, 'sine', 64);
        break;
    }
  }

  function update({ dt, time, indoor, veranda, nearStove, rain, snow, moving }) {
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const gust = 0.5 + 0.5 * Math.sin(time * 0.43) * Math.sin(time * 0.17 + 1.2);
    const windLevel = indoor ? 0.028 + gust * 0.018 : veranda ? 0.055 + gust * 0.04 : 0.075 + gust * 0.055;
    windGain.gain.setTargetAtTime(windLevel, now, 0.35);
    windFilter.frequency.setTargetAtTime(indoor ? 210 + gust * 70 : 340 + gust * 210, now, 0.35);

    const rainLevel = rain && !snow ? (indoor ? 0.042 : veranda ? 0.08 : 0.125) : 0;
    rainGain.gain.setTargetAtTime(rainLevel, now, 0.45);
    rainFilter.frequency.setTargetAtTime(indoor ? 780 : 1900, now, 0.4);

    const stoveLevel = nearStove ? 0.055 : indoor ? 0.016 : 0;
    stoveGain.gain.setTargetAtTime(stoveLevel, now, 0.3);

    if (nearStove && !muted && !suspended) {
      crackleTimer -= dt;
      if (crackleTimer <= 0) {
        crackleTimer = 0.4 + Math.random() * 1.4;
        noiseBurst(0.03, 2400 + Math.random() * 1200, 3, 0.022);
      }
    }

    // Occasional glass wind chime when gusts rise near the café.
    if ((indoor || veranda) && !muted && !suspended) {
      chimeTimer -= dt * (0.7 + gust * 0.9);
      if (chimeTimer <= 0) {
        chimeTimer = 14 + Math.random() * 18;
        tone(1760 + (Math.random() > 0.5 ? 220 : 0), 0, 1.3, 0.022);
      }
    }

    if (moving && !muted && !suspended) {
      stepAccum += dt;
      if (stepAccum >= 0.44) {
        stepAccum -= 0.44;
        stepParity ^= 1;
        play(indoor || veranda ? 'step-wood' : 'step-trail');
      }
    } else {
      stepAccum = Math.min(stepAccum, 0.25);
    }
  }

  return {
    unlock,
    toggleMute,
    setSuspended,
    play,
    update,
    get muted() {
      return muted;
    },
  };
}
