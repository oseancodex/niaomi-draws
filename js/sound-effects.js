// Procedural Web Audio API sound effects for kid-friendly tactile feedback
class SoundManager {
  constructor() {
    this.ctx = null;
    this.muted = localStorage.getItem('coloringBookMuted') === 'true';
    this.sparkleThrottle = 0;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    localStorage.setItem('coloringBookMuted', this.muted);
    return this.muted;
  }

  playPop() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const now = this.ctx.currentTime;

    osc.type = 'sine';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(780, now + 0.08);

    gain.gain.setValueAtTime(0.25, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + 0.1);
  }

  playClick() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const now = this.ctx.currentTime;

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(540, now);
    osc.frequency.exponentialRampToValueAtTime(280, now + 0.05);

    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + 0.05);
  }

  playSparkle() {
    if (this.muted) return;
    const nowMs = performance.now();
    if (nowMs - this.sparkleThrottle < 85) return; // avoid audio overload
    this.sparkleThrottle = nowMs;

    this.init();
    if (!this.ctx) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const now = this.ctx.currentTime;

    // Random pentatonic frequencies for magical shimmer
    const notes = [587.33, 659.25, 783.99, 880.00, 1046.50, 1174.66];
    const freq = notes[Math.floor(Math.random() * notes.length)];

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.5, now + 0.12);

    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + 0.15);
  }

  playChime() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
    notes.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const start = this.ctx.currentTime + (idx * 0.07);

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.18, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.35);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(start);
      osc.stop(start + 0.35);
    });
  }

  playWhoosh() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const now = this.ctx.currentTime;

    osc.type = 'sine';
    osc.frequency.setValueAtTime(400, now);
    osc.frequency.exponentialRampToValueAtTime(120, now + 0.15);

    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + 0.18);
  }

  // ---------------------------------------------------------------
  // Building blocks
  // ---------------------------------------------------------------
  ready() {
    if (this.muted) return false;
    this.init();
    return !!this.ctx;
  }

  tone(freq, { type = 'sine', delay = 0, dur = 0.15, gain = 0.15, slideTo = null } = {}) {
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    const start = this.ctx.currentTime + delay;
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + dur);
    amp.gain.setValueAtTime(0.0001, start);
    amp.gain.exponentialRampToValueAtTime(gain, start + 0.01);
    amp.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(amp);
    amp.connect(this.ctx.destination);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  }

  noise({ dur = 0.08, filter = 'bandpass', freq = 1500, q = 1, gain = 0.08, delay = 0 } = {}) {
    if (!this.noiseBuffer) {
      const len = Math.floor(this.ctx.sampleRate * 0.5);
      this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    const src = this.ctx.createBufferSource();
    const biquad = this.ctx.createBiquadFilter();
    const amp = this.ctx.createGain();
    const start = this.ctx.currentTime + delay;
    src.buffer = this.noiseBuffer;
    biquad.type = filter;
    biquad.frequency.value = freq;
    biquad.Q.value = q;
    amp.gain.setValueAtTime(gain, start);
    amp.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    src.connect(biquad);
    biquad.connect(amp);
    amp.connect(this.ctx.destination);
    src.start(start, Math.random() * 0.4);
    src.stop(start + dur + 0.02);
  }

  // ---------------------------------------------------------------
  // Drawing sounds: each tool has its own voice while it moves
  // ---------------------------------------------------------------
  playStroke(tool) {
    const nowMs = performance.now();
    const gap = { crayon: 90, pencil: 70, brush: 140, marker: 150, neon: 120, eraser: 110 }[tool] || 90;
    if (tool !== 'rainbow' && nowMs - (this.strokeThrottle || 0) < gap) return;
    if (tool === 'rainbow') return this.playSparkle();
    this.strokeThrottle = nowMs;
    if (!this.ready()) return;
    const r = Math.random();
    switch (tool) {
      case 'crayon': this.noise({ dur: 0.07, freq: 1700 + r * 900, q: 1.4, gain: 0.07 }); break;
      case 'pencil': this.noise({ dur: 0.05, filter: 'highpass', freq: 3800, gain: 0.05 }); break;
      case 'brush': this.noise({ dur: 0.14, filter: 'lowpass', freq: 700 + r * 300, gain: 0.08 }); break;
      case 'marker': this.tone(1150 + r * 350, { dur: 0.06, gain: 0.035, slideTo: 1500 + r * 300 }); break;
      case 'neon': this.tone(330 + r * 60, { type: 'triangle', dur: 0.12, gain: 0.05, slideTo: 520 }); break;
      case 'eraser': this.noise({ dur: 0.1, freq: 550 + r * 200, q: 0.7, gain: 0.08 }); break;
      default: this.noise({ dur: 0.06, gain: 0.05 });
    }
  }

  // Every tool button sings a different note
  playToolSelect(tool) {
    if (!this.ready()) return;
    const notes = { crayon: 523.25, brush: 587.33, marker: 659.25, pencil: 698.46, rainbow: 783.99, neon: 880, bucket: 987.77, magic: 1046.5, eraser: 440 };
    const f = notes[tool] || 600;
    this.tone(f, { type: 'triangle', dur: 0.12, gain: 0.16 });
    this.tone(f * 1.5, { type: 'sine', delay: 0.06, dur: 0.14, gain: 0.1 });
    if (tool === 'magic' || tool === 'rainbow') this.playShimmer(0.08);
  }

  // Colors play a little xylophone scale
  playColorNote(index) {
    if (!this.ready()) return;
    const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760, 2093, 2349.32];
    const f = scale[index % scale.length];
    this.tone(f, { type: 'triangle', dur: 0.25, gain: 0.16 });
    this.tone(f * 2, { type: 'sine', dur: 0.12, gain: 0.04 });
  }

  // Twinkly glitter run
  playShimmer(delay = 0) {
    if (!this.ready()) return;
    const notes = [1567.98, 1760, 2093, 2349.32, 2637.02, 3135.96];
    for (let i = 0; i < 6; i++) {
      this.tone(notes[Math.floor(Math.random() * notes.length)], { delay: delay + i * 0.045, dur: 0.12, gain: 0.05 });
    }
  }

  // Paint bucket: a juicy bloop
  playFill() {
    if (!this.ready()) return;
    this.tone(180, { dur: 0.18, gain: 0.25, slideTo: 620 });
    this.tone(700, { type: 'triangle', delay: 0.08, dur: 0.12, gain: 0.08, slideTo: 1100 });
    this.playShimmer(0.1);
  }

  // Magic Fill: rising harp sweep plus sparkles
  playMagic() {
    if (!this.ready()) return;
    const sweep = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    const lift = 1 + Math.floor(Math.random() * 3) * 0.125;
    sweep.forEach((f, i) => this.tone(f * lift, { type: 'triangle', delay: i * 0.05, dur: 0.3, gain: 0.12 }));
    this.playShimmer(0.2);
  }

  // Gentle "nope" when the tap lands on a line or an already-finished piece
  playBoop() {
    if (!this.ready()) return;
    this.tone(330, { type: 'sine', dur: 0.12, gain: 0.12, slideTo: 250 });
  }

  // Synthesized Web Audio drums (kick, snare, hi-hat) for celebration groove
  playDrumHit(kind, delay = 0) {
    if (!this.ready()) return;
    const t = this.ctx.currentTime + delay;

    if (kind === 'kick') {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(145, t);
      osc.frequency.exponentialRampToValueAtTime(42, t + 0.16);
      gain.gain.setValueAtTime(0.36, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.19);
      return;
    }

    // Shared noise buffer for snare and hi-hat
    const len = Math.floor(this.ctx.sampleRate * (kind === 'snare' ? 0.14 : 0.05));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

    const noise = this.ctx.createBufferSource();
    noise.buffer = buf;

    const filter = this.ctx.createBiquadFilter();
    filter.type = kind === 'snare' ? 'bandpass' : 'highpass';
    filter.frequency.setValueAtTime(kind === 'snare' ? 1800 : 7200, t);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(kind === 'snare' ? 0.18 : 0.08, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + (kind === 'snare' ? 0.14 : 0.05));

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    noise.start(t);
    noise.stop(t + (kind === 'snare' ? 0.14 : 0.05));

    if (kind === 'snare') {
      this.tone(190, { type: 'triangle', delay, dur: 0.09, gain: 0.12, slideTo: 110 });
    }
  }

  playDrumBeat() {
    const step = 0.18;
    const pattern = [
      ['kick', 0], ['hat', 1], ['snare', 2], ['hat', 3],
      ['kick', 4], ['kick', 4.5], ['snare', 6], ['hat', 7],
      ['kick', 8], ['hat', 9], ['snare', 10], ['hat', 11],
      ['kick', 12], ['snare', 13], ['kick', 14], ['snare', 15]
    ];
    pattern.forEach(([kind, idx]) => this.playDrumHit(kind, idx * step));
  }

  // Big finish fanfare + drumbeat
  playCelebrate() {
    if (!this.ready()) return;
    this.playDrumBeat();
    const melody = [[523.25, 0], [659.25, 0.18], [783.99, 0.36], [1046.5, 0.54], [783.99, 0.78], [1046.5, 0.96]];
    melody.forEach(([f, t]) => {
      this.tone(f, { type: 'triangle', delay: t, dur: 0.28, gain: 0.16 });
      this.tone(f * 1.5, { type: 'sine', delay: t, dur: 0.22, gain: 0.06 });
    });
    [261.63, 329.63, 392].forEach(f => this.tone(f, { type: 'triangle', delay: 0.96, dur: 0.95, gain: 0.09 }));
    this.playShimmer(1.1);
    this.playShimmer(1.45);
  }

  // ---------------------------------------------------------------
  // Voice: prefer a natural, upbeat female voice installed on the device
  // ---------------------------------------------------------------
  getVoices() {
    if (!('speechSynthesis' in window)) return [];
    return window.speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang));
  }

  scoreVoice(v) {
    const name = v.name;
    // Apple's joke voices sound robotic, never pick them automatically
    if (/Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Good News|Jester|Organ|Superstar|Trinoids|Whisper|Wobble|Zarvox|Fred|Junior|Ralph|Grandpa|Grandma|Rocko|Eddy|Reed|Shelley|Sandy|Flo/i.test(name)) return -100;
    let score = 0;
    if (/siri/i.test(name)) score += 12;
    if (/premium/i.test(name)) score += 10;
    if (/enhanced|neural|natural/i.test(name)) score += 8;
    if (/compact/i.test(name)) score -= 5;
    if (/en[-_]US/i.test(v.lang)) score += 3;
    if (/Ava|Zoe|Allison|Samantha|Susan|Nicky|Joelle|Noelle|Evelyn|Karen|Moira|Tessa|Serena|Kate|Stephanie|Martha|Catherine|Fiona|Victoria|Female/i.test(name)) score += 4;
    if (v.localService) score += 1;
    return score;
  }

  getChosenVoice() {
    const voices = this.getVoices();
    if (!voices.length) return null;
    const saved = localStorage.getItem('niaomiVoice');
    const savedVoice = saved && voices.find(v => v.name === saved);
    if (savedVoice) return savedVoice;
    return voices.slice().sort((a, b) => this.scoreVoice(b) - this.scoreVoice(a))[0];
  }

  setVoice(name) {
    if (name) localStorage.setItem('niaomiVoice', name);
    else localStorage.removeItem('niaomiVoice');
  }

  // Spoken praise using a voice installed on the device (works offline on iPad/iPhone)
  speak(text, force = false) {
    if ((this.muted && !force) || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const say = new SpeechSynthesisUtterance(text);
      const voice = this.getChosenVoice();
      if (voice) {
        say.voice = voice;
        say.lang = voice.lang;
      }
      say.rate = 0.94;
      say.pitch = 1.04;
      say.volume = 1;
      window.speechSynthesis.speak(say);
    } catch (err) {
      // Speech not available; the fanfare still plays
    }
  }

  // iOS only allows speech after a tap has spoken once, so prime it silently
  unlockSpeech() {
    if (this.speechUnlocked || !('speechSynthesis' in window)) return;
    this.speechUnlocked = true;
    try {
      const silent = new SpeechSynthesisUtterance(' ');
      silent.volume = 0;
      window.speechSynthesis.speak(silent);
    } catch (err) {
      // ignore
    }
  }
}

window.soundManager = new SoundManager();
// Voices load in the background on iOS; asking once starts that early
if ('speechSynthesis' in window) window.speechSynthesis.getVoices();
window.addEventListener('pointerdown', () => {
  window.soundManager.init();
  window.soundManager.unlockSpeech();
}, { once: true });
