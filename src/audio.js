// Procedural Web Audio soundscape and foley (no external audio assets needed).
export function createAudio(initialVolume = 0.72, initialMuted = false) {
  let ctx = null;
  let master = null;
  let windGain = null;
  let windFilter = null;
  let rainGain = null;
  let rainFilter = null;
  let stoveGain = null;
  let busOsc = null;
  let busGain = null;
  let scooterOsc = null;
  let scooterGain = null;
  let creekGain = null;
  let volume = initialVolume;
  let muted = initialMuted;
  let suspended = false;
  let stepAccum = 0;
  let stepParity = 0;
  let chimeTimer = 6;
  let crackleTimer = 0.7;
  let birdTimer = 3.5;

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
    master.gain.value = muted || suspended ? 0 : volume;
    master.connect(ctx.destination);

    // Valley breeze.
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

    // Rain hiss.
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

    // Creek babble.
    const creekSrc = ctx.createBufferSource();
    creekSrc.buffer = makeNoiseBuffer(3.2, false);
    creekSrc.loop = true;
    const creekFilter = ctx.createBiquadFilter();
    creekFilter.type = 'bandpass';
    creekFilter.frequency.value = 920;
    creekFilter.Q.value = 1.2;
    creekGain = ctx.createGain();
    creekGain.gain.value = 0;
    creekSrc.connect(creekFilter).connect(creekGain).connect(master);
    creekSrc.start();

    // Stove warmth bed.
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

    // Distant red bus diesel idle (subtle low pulse).
    busOsc = ctx.createOscillator();
    busOsc.type = 'sawtooth';
    busOsc.frequency.value = 54;
    const busFilter = ctx.createBiquadFilter();
    busFilter.type = 'lowpass';
    busFilter.frequency.value = 110;
    busGain = ctx.createGain();
    busGain.gain.value = 0;
    busOsc.connect(busFilter).connect(busGain).connect(master);
    busOsc.start();

    // Scooter engine putt-putt (active only while riding).
    scooterOsc = ctx.createOscillator();
    scooterOsc.type = 'triangle';
    scooterOsc.frequency.value = 62;
    const scooterFilter = ctx.createBiquadFilter();
    scooterFilter.type = 'lowpass';
    scooterFilter.frequency.value = 260;
    scooterGain = ctx.createGain();
    scooterGain.gain.value = 0;
    scooterOsc.connect(scooterFilter).connect(scooterGain).connect(master);
    scooterOsc.start();
  }

  function applyGain(timeConst = 0.08) {
    if (!ctx || !master) return;
    master.gain.setTargetAtTime(muted || suspended ? 0 : volume, ctx.currentTime, timeConst);
  }

  function setVolume(next) {
    volume = Math.max(0, Math.min(1, next));
    applyGain(0.05);
  }

  function setMuted(next) {
    muted = Boolean(next);
    localStorage.setItem('harunokiMuted', muted ? '1' : '0');
    if (!muted) unlock();
    applyGain(0.06);
  }

  function toggleMute() {
    setMuted(!muted);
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
      case 'scoop':
        noiseBurst(0.18, 1200, 1.4, 0.04);
        break;
      case 'kettle':
        noiseBurst(0.95, 1650, 2.2, 0.045);
        tone(520, 0, 0.95, 0.014, 'sine', 960);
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
      case 'bell':
        // Vintage brass scooter bell (double ring).
        tone(2480, 0, 0.38, 0.085);
        tone(4960, 0, 0.2, 0.025);
        tone(2480, 0.13, 0.55, 0.085);
        tone(4960, 0.13, 0.28, 0.025);
        break;
      case 'brake':
        noiseBurst(0.55, 3100, 1.4, 0.045);
        break;
      case 'harvest':
        tone(260, 0, 0.12, 0.04, 'triangle', 160);
        noiseBurst(0.14, 820, 1.2, 0.045, 0.04);
        break;
      case 'water':
        noiseBurst(0.32, 1450, 1.2, 0.05);
        tone(540, 0.06, 0.16, 0.022, 'sine', 780);
        break;
      case 'soup':
        noiseBurst(0.35, 580, 2.0, 0.045);
        tone(330, 0, 0.25, 0.03, 'triangle', 440);
        tone(495, 0.16, 0.35, 0.025, 'sine');
        break;
      case 'creak':
        tone(175, 0, 0.28, 0.045, 'sawtooth', 120);
        break;
      case 'shutter':
        noiseBurst(0.05, 3400, 1.6, 0.09);
        tone(900, 0.04, 0.06, 0.035, 'square', 420);
        break;
      case 'sleep':
        tone(392, 0, 1.2, 0.045);
        tone(493.88, 0.18, 1.4, 0.04);
        tone(587.33, 0.38, 1.8, 0.038);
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

  function update({
    dt,
    time,
    indoor,
    veranda,
    upstairs,
    nearStove,
    rain,
    snow,
    moving,
    busDistance = 99,
    creekDistance = 99,
    riding = false,
    scooterSpeed = 0,
    morning = false,
  }) {
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const gust = 0.5 + 0.5 * Math.sin(time * 0.43) * Math.sin(time * 0.17 + 1.2);
    const windLevel = indoor && !upstairs ? 0.026 + gust * 0.015 : veranda || upstairs ? 0.055 + gust * 0.04 : 0.078 + gust * 0.055;
    windGain.gain.setTargetAtTime(windLevel, now, 0.35);
    windFilter.frequency.setTargetAtTime(indoor && !upstairs ? 210 + gust * 70 : 340 + gust * 210, now, 0.35);

    const rainLevel = rain && !snow ? (indoor && !upstairs ? 0.04 : veranda || upstairs ? 0.08 : 0.125) : 0;
    rainGain.gain.setTargetAtTime(rainLevel, now, 0.45);
    rainFilter.frequency.setTargetAtTime(indoor && !upstairs ? 780 : 1900, now, 0.4);

    const creekLevel = Math.max(0, 1 - creekDistance / 22) * 0.11;
    creekGain.gain.setTargetAtTime(creekLevel, now, 0.25);

    const stoveLevel = nearStove ? 0.055 : indoor && !upstairs ? 0.014 : 0;
    stoveGain.gain.setTargetAtTime(stoveLevel, now, 0.3);

    // Hear the red bus idling gently when downstairs/upstairs window open or nearby.
    const busNear = Math.max(0, 1 - busDistance / 58);
    const busTarget = busNear * (upstairs ? 0.045 : indoor ? 0.02 : 0.065);
    busGain.gain.setTargetAtTime(busTarget, now, 0.3);
    busOsc.frequency.setTargetAtTime(52 + Math.sin(time * 13) * 1.8, now, 0.08);

    // Scooter hum.
    if (riding) {
      const spd = Math.min(1, Math.abs(scooterSpeed) / 10);
      scooterGain.gain.setTargetAtTime(0.032 + spd * 0.048, now, 0.08);
      scooterOsc.frequency.setTargetAtTime(58 + spd * 95 + Math.sin(time * 28) * 2.5, now, 0.06);
    } else {
      scooterGain.gain.setTargetAtTime(0, now, 0.12);
    }

    if (nearStove && !muted && !suspended) {
      crackleTimer -= dt;
      if (crackleTimer <= 0) {
        crackleTimer = 0.4 + Math.random() * 1.4;
        noiseBurst(0.03, 2400 + Math.random() * 1200, 3, 0.022);
      }
    }

    // Subtle morning birdsong outside or by the open upstairs window.
    if (morning && !rain && (!indoor || upstairs) && !muted && !suspended) {
      birdTimer -= dt;
      if (birdTimer <= 0) {
        birdTimer = 6 + Math.random() * 9;
        const base = 2200 + Math.random() * 600;
        tone(base, 0, 0.09, 0.014, 'sine', base * 1.28);
        tone(base * 1.22, 0.13, 0.11, 0.012, 'sine', base * 0.96);
      }
    }

    if ((indoor || veranda) && !muted && !suspended) {
      chimeTimer -= dt * (0.7 + gust * 0.9);
      if (chimeTimer <= 0) {
        chimeTimer = 14 + Math.random() * 18;
        tone(1760 + (Math.random() > 0.5 ? 220 : 0), 0, 1.3, 0.022);
      }
    }

    if (moving && !riding && !muted && !suspended) {
      stepAccum += dt;
      if (stepAccum >= 0.44) {
        stepAccum -= 0.44;
        stepParity ^= 1;
        play(indoor || veranda || upstairs ? 'step-wood' : 'step-trail');
      }
    } else {
      stepAccum = Math.min(stepAccum, 0.25);
    }
  }

  return {
    unlock,
    setVolume,
    setMuted,
    toggleMute,
    setSuspended,
    play,
    update,
    get muted() {
      return muted;
    },
    get volume() {
      return volume;
    },
  };
}
