(() => {
  'use strict';

  const active = new Set();
  let enabled = true, ctx, output, kitten;

  function enable(on) {
    enabled = !!on;
    if (!ctx) return;
    output.gain.value = enabled ? 0.53 : 0;
    if (!enabled) {
      for (const source of active) source.stop();
      active.clear();
      kitten = null;
    }
  }

  function schedule(source, start, duration) {
    active.add(source);
    source.onended = () => {
      active.delete(source);
      if (source === kitten) kitten = null;
    };
    source.start(start);
    source.stop(start + duration);
  }

  // A short, rounded attack followed by a soft decay.
  function note(start, hz, endHz, duration, volume) {
    const voice = ctx.createOscillator();
    const level = ctx.createGain();
    voice.frequency.setValueAtTime(hz, start);
    voice.frequency.exponentialRampToValueAtTime(endHz, start + duration * 0.81);
    level.gain.setValueAtTime(0, start);
    level.gain.linearRampToValueAtTime(volume, start + 0.008);
    level.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    voice.connect(level).connect(output);
    schedule(voice, start, duration);
  }

  function bells(start, pitches, spacing) {
    pitches.forEach((hz, i) => {
      const t = start + spacing * i;
      note(t, hz, hz * 0.998, 0.41, 0.21);
      note(t, hz * 2.01, hz * 2, 0.19, 0.046);
    });
  }

  // Sweep two vocal resonances from a nasal "m" through "ee-ah-oo".
  // Computing only this short cry keeps playback independent of external files.
  function meow(rank) {
    const duration = 0.37 + Math.random() * 0.11;
    const length = Math.ceil(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const samples = buffer.getChannelData(0);
    const pitch = (0.97 + Math.random() * 0.09) * (1 - 0.014 * rank);
    const tau = Math.PI * 2;
    let phase = 0;
    for (let i = 0; i < length; ++i) {
      const x = i / length;
      const opening = Math.sin(Math.PI * x) ** 2;
      const hz = pitch * (432 + 315 * Math.exp(-((x - 0.32) ** 2) / 0.065)
        - 48 * x + 8 * Math.sin(tau * 4.4 * x));
      phase += tau * hz / ctx.sampleRate;
      const first = 420 + opening * 535;
      const second = 2460 - 1510 * x;
      let signal = 0;
      for (let h = 1; h <= 7; ++h) {
        const f = hz * h;
        const formant1 = 0.8 / (1 + ((f - first) / 290) ** 2);
        const formant2 = 0.66 / (1 + ((f - second) / 330) ** 2);
        signal += Math.sin(phase * h) * (0.36 + formant1 + opening * formant2) / h;
      }
      const envelope = Math.min(1, x * 12) * (1 - x ** 2) ** 2;
      samples[i] = 0.31 * signal * envelope;
    }
    const t = ctx.currentTime;
    if (kitten) {
      kitten.gainNode.gain.linearRampToValueAtTime(0, t + 0.012);
      kitten.stop(t + 0.012);
    }
    kitten = ctx.createBufferSource();
    kitten.buffer = buffer;
    kitten.gainNode = ctx.createGain();
    kitten.connect(kitten.gainNode).connect(output);
    schedule(kitten, t, duration);
  }

  // Major pentatonic, one step per cat. Cap the flourish at two extra
  // voices so even a full board of pairs stays light on quick swipes.
  const mergeScale = [262, 294, 330, 392, 440, 523, 587, 659, 784, 880, 1047, 1175, 1319];
  function merge(t, rank, count) {
    const pitch = mergeScale[Math.round(rank)];
    const level = 0.19 - rank * 0.006;
    note(t, 245, 93, 0.135, 0.18);
    note(t + 0.024, pitch * 0.92, pitch, 0.14, level);
    note(t + 0.078, pitch * 1.46, pitch * 1.5, 0.17, level * 0.76);
    if (count >= 2) note(t + 0.078, pitch * 1.25, pitch * 1.25, 0.17, level * 0.47);
    if (count >= 3) note(t + 0.128, pitch * 1.98, pitch * 2, 0.15, level * 0.42);
  }

  function play(name, value = 2, count = 1) {
    if (!enabled || globalThis.navigator?.userActivation?.hasBeenActive === false) return;
    const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Audio) return;
    if (!ctx) {
      try {
        ctx = new Audio();
      } catch {
        return; // Audio may be unavailable in an embedded browser.
      }
      output = ctx.createGain();
      output.gain.value = 0.53;
      output.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    const t = ctx.currentTime;
    const rank = Math.max(0, Math.min(12, Math.log2(Number(value) || 2) - 1));
    switch (name) {
      case 'pet': meow(rank); break;
      case 'tap': note(t, 620, 399, 0.082, 0.16); break;
      case 'slide': note(t, 236, 119, 0.12, 0.14); break;
      case 'merge': merge(t, rank, count); break;
      case 'undo': bells(t, [660, 494], 0.066); break;
      case 'unlock': bells(t, [659, 784, 988, 1319], 0.081); break;
      case 'win': bells(t, [523, 659, 784, 1047, 988, 1175, 1568], 0.111); break;
    }
  }

  globalThis.MeowAudio = Object.freeze({ enable, play });
})();
