// Sonido sintetizado con Web Audio (sin archivos externos).
const Sound = (() => {
  'use strict';
  let ac = null, master = null, sfxGain = null, musicGain = null, noiseBuf = null;
  let muted = localStorage.getItem('eclipse_muted') === '1';
  let nextNote = 0, step = 0, intensity = 0, musicActive = false;
  // Escala japonesa "In" en Re
  const SCALE = [293.66, 311.13, 392.0, 440.0, 466.16, 587.33];

  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    master = ac.createGain();
    master.gain.value = muted ? 0 : 0.6;
    master.connect(ac.destination);
    sfxGain = ac.createGain(); sfxGain.gain.value = 0.9; sfxGain.connect(master);
    musicGain = ac.createGain(); musicGain.gain.value = 0.32; musicGain.connect(master);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    nextNote = ac.currentTime + 0.3;
  }

  function tone(f, dur, type = 'sine', vol = 0.3, slide = null, delay = 0, dest = sfxGain) {
    if (!ac) return;
    const t = ac.currentTime + delay;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest);
    o.start(t); o.stop(t + dur + 0.05);
  }

  function noise(dur, vol, f0, f1, q = 1, type = 'bandpass', delay = 0) {
    if (!ac) return;
    const t = ac.currentTime + delay;
    const src = ac.createBufferSource(); src.buffer = noiseBuf;
    const fl = ac.createBiquadFilter(); fl.type = type; fl.Q.value = q;
    fl.frequency.setValueAtTime(f0, t);
    fl.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
    const g = ac.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(fl); fl.connect(g); g.connect(sfxGain);
    src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.05);
  }

  function pluck(f, t, vol) {
    const o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain();
    o.type = 'triangle'; o2.type = 'sine';
    o.frequency.setValueAtTime(f, t); o2.frequency.setValueAtTime(f * 2, t);
    o.frequency.exponentialRampToValueAtTime(f * 0.995, t + 1.2);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
    const g2 = ac.createGain(); g2.gain.value = 0.3;
    o.connect(g); o2.connect(g2); g2.connect(g); g.connect(musicGain);
    o.start(t); o2.start(t); o.stop(t + 1.5); o2.stop(t + 1.5);
  }

  function drum(t, vol) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(120, t);
    o.frequency.exponentialRampToValueAtTime(45, t + 0.35);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
    o.connect(g); g.connect(musicGain);
    o.start(t); o.stop(t + 0.45);
  }

  function music() {
    if (!ac || !musicActive) { if (ac) nextNote = ac.currentTime + 0.1; return; }
    const beat = intensity > 0 ? 0.26 : 0.34;
    while (nextNote < ac.currentTime + 0.15) {
      const t = nextNote;
      if (step % 16 === 0) {
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = 'sine'; o.frequency.value = 73.42;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.14, t + 0.4);
        g.gain.exponentialRampToValueAtTime(0.0001, t + beat * 15);
        o.connect(g); g.connect(musicGain); o.start(t); o.stop(t + beat * 16);
      }
      if (intensity > 0 && step % 4 === 0) drum(t, step % 8 === 0 ? 0.5 : 0.3);
      else if (step % 8 === 0) drum(t, 0.18);
      if (Math.random() < (intensity > 0 ? 0.6 : 0.45)) {
        let f = SCALE[Math.floor(Math.random() * SCALE.length)];
        if (Math.random() < 0.2) f *= 2;
        pluck(f, t, 0.16);
      }
      nextNote += beat; step++;
    }
  }

  const sfx = {
    slash() { noise(0.15, 0.35, 3000, 700, 0.9); tone(1100, 0.07, 'triangle', 0.04, 400); },
    heavy() { noise(0.25, 0.45, 2200, 300, 0.8); tone(220, 0.2, 'sawtooth', 0.06, 90); },
    hit() { noise(0.09, 0.45, 900, 200, 1, 'lowpass'); tone(150, 0.1, 'square', 0.08, 60); },
    kill() { noise(0.45, 0.35, 1600, 120, 0.7); tone(260, 0.4, 'sawtooth', 0.05, 60); },
    hurt() { tone(330, 0.25, 'square', 0.12, 110); noise(0.2, 0.3, 600, 150, 1, 'lowpass'); },
    jump() { tone(420, 0.12, 'sine', 0.06, 720); },
    dodge() { noise(0.18, 0.2, 500, 2500, 1.5); },
    parry() { tone(1500, 0.25, 'triangle', 0.12, 1400); tone(2250, 0.3, 'sine', 0.06); },
    wave() { noise(0.4, 0.4, 400, 4000, 1.2); tone(392, 0.35, 'triangle', 0.1, 784); },
    dash() { noise(0.25, 0.45, 5000, 500, 0.8); tone(880, 0.2, 'sawtooth', 0.05, 220); },
    eclipse() {
      tone(98, 1.6, 'sawtooth', 0.12, 49);
      tone(293.66, 1.2, 'triangle', 0.1, 587.33, 0.1);
      noise(1.4, 0.35, 200, 6000, 0.6, 'bandpass', 0.6);
      tone(1174, 0.9, 'sine', 0.08, null, 0.8);
    },
    spawn() { noise(0.4, 0.12, 200, 80, 1, 'lowpass'); },
    pickup() { [587.33, 739.99, 880].forEach((f, i) => tone(f, 0.25, 'sine', 0.1, null, i * 0.07)); },
    noBreath() { tone(180, 0.12, 'square', 0.05, 140); },
    orb() { tone(260, 0.3, 'sine', 0.07, 520); },
    slam() { noise(0.6, 0.6, 400, 60, 0.7, 'lowpass'); tone(70, 0.5, 'sine', 0.3, 35); },
    dawn() { [293.66, 392, 440, 587.33, 880].forEach((f, i) => tone(f, 1.6, 'triangle', 0.08, null, i * 0.18)); },
    bossDie() { tone(110, 2, 'sawtooth', 0.15, 30); noise(2, 0.5, 2000, 60, 0.5); },
    select() { tone(660, 0.12, 'triangle', 0.08, 990); },
    // --- Sonidos de la introducción ---
    voice(p) { tone(p * (0.9 + Math.random() * 0.25), 0.055, 'square', 0.03); tone(p * 2, 0.04, 'sine', 0.015); },
    papercut() { noise(0.12, 0.35, 7000, 3000, 2, 'bandpass'); tone(2400, 0.08, 'triangle', 0.05, 1600); tone(500, 0.25, 'square', 0.06, 300, 0.12); },
    mark() { tone(1760, 0.1, 'sine', 0.035, 2350); },
    warn() { tone(988, 0.09, 'square', 0.045); tone(988, 0.09, 'square', 0.045, null, 0.12); },
    drip() { tone(1200, 0.12, 'sine', 0.09, 380); },
    sizzle() { noise(1.0, 0.25, 4000, 8000, 0.7, 'highpass'); tone(160, 1.0, 'sawtooth', 0.05, 60); },
    heartbeat() { tone(65, 0.18, 'sine', 0.5, 40); tone(60, 0.2, 'sine', 0.4, 38, 0.24); },
    roar() { tone(95, 1.4, 'sawtooth', 0.2, 45); tone(140, 1.2, 'square', 0.08, 70); noise(1.4, 0.4, 900, 120, 0.8, 'lowpass'); },
    scream() { tone(900, 0.7, 'triangle', 0.08, 1300); tone(1350, 0.6, 'sine', 0.04, 1800); },
    stinger() { [146.83, 174.61, 220, 293.66].forEach((f, i) => tone(f, 2.2, 'sawtooth', 0.04, null, i * 0.03)); noise(1.5, 0.2, 300, 80, 0.7, 'lowpass'); },
    paper() { noise(0.35, 0.2, 2500, 5000, 0.8, 'bandpass'); },
    pencil() { for (let i = 0; i < 3; i++) noise(0.07, 0.12, 3500, 2500, 3, 'bandpass', i * 0.11); },
    shimmer() { [1318, 1568, 1976, 2637].forEach((f, i) => tone(f, 0.6, 'sine', 0.04, null, i * 0.08)); },
    transform() { tone(110, 2.5, 'sawtooth', 0.08, 440); noise(2.5, 0.25, 200, 5000, 0.8, 'bandpass'); [587.33, 739.99, 880, 1174.66].forEach((f, i) => tone(f, 1.6, 'triangle', 0.05, null, 0.8 + i * 0.15)); },
    gong() { tone(110, 3, 'sine', 0.25, 104); tone(220.5, 2.5, 'sine', 0.1, 218); tone(331, 2, 'triangle', 0.05); },
    gameover() { [392, 311.13, 293.66, 196].forEach((f, i) => tone(f, 0.8, 'triangle', 0.1, null, i * 0.35)); },
  };

  return {
    init,
    sfx,
    music,
    setMusic(active, level) { musicActive = active; intensity = level; },
    toggleMute() {
      muted = !muted;
      localStorage.setItem('eclipse_muted', muted ? '1' : '0');
      if (master) master.gain.value = muted ? 0 : 0.6;
      return muted;
    },
    get muted() { return muted; },
  };
})();
