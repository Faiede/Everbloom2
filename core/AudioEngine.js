// Procedural Web Audio engine: music themes, ambient beds, and cute/magical SFX
export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.ambientGain = null;

    this.settings = {
      masterVolume: 0.75,
      musicVolume: 0.65,
      sfxVolume: 0.85,
      muted: false,
    };

    this.currentTheme = null;
    this.seqTimer = null;
    this.seqStep = 0;
    this.ambientNode = null;
    this.unlocked = false;
  }

  unlock() {
    if (this.unlocked) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.ambientGain = this.ctx.createGain();

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.ambientGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this.applyVolumes();
      this.startAmbientWind();
      this.unlocked = true;
      if (this.currentTheme) {
        this.setMusicTheme(this.currentTheme);
      }
    } catch {
      // Audio unavailable
    }
  }

  updateSettings(s) {
    this.settings = { ...this.settings, ...s };
    this.applyVolumes();
  }

  applyVolumes() {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const master = this.settings.muted ? 0 : this.settings.masterVolume;
    this.masterGain.gain.setTargetAtTime(master, now, 0.05);
    this.musicGain.gain.setTargetAtTime(this.settings.musicVolume * 0.42, now, 0.08);
    this.sfxGain.gain.setTargetAtTime(this.settings.sfxVolume * 0.7, now, 0.03);
    this.ambientGain.gain.setTargetAtTime(this.settings.musicVolume * 0.08, now, 0.12);
  }

  startAmbientWind() {
    if (!this.ctx) return;
    try {
      const bufferSize = this.ctx.sampleRate * 3;
      const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        output[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = output[i];
        output[i] *= 2.4;
      }
      const whiteNoise = this.ctx.createBufferSource();
      whiteNoise.buffer = noiseBuffer;
      whiteNoise.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 340;

      whiteNoise.connect(filter);
      filter.connect(this.ambientGain);
      whiteNoise.start(0);
      this.ambientNode = { source: whiteNoise, filter };
    } catch {
      // ignore
    }
  }

  setMusicTheme(theme) {
    this.currentTheme = theme;
    if (this.seqTimer) {
      clearInterval(this.seqTimer);
      this.seqTimer = null;
    }
    if (!this.ctx || !this.unlocked) return;

    const themes = {
      menu: {
        tempo: 460,
        wave: 'sine',
        notes: [523.25, 659.25, 783.99, 987.77, 783.99, 659.25, 587.33, 739.99, 880, 659.25, 523.25, 0],
        bass: [261.63, 261.63, 220, 220, 174.61, 174.61, 196, 196],
        filter: 420,
      },
      meadow: {
        tempo: 420,
        wave: 'triangle',
        notes: [523.25, 587.33, 659.25, 783.99, 659.25, 523.25, 880, 783.99, 659.25, 587.33, 523.25, 659.25],
        bass: [261.63, 196, 220, 174.61],
        filter: 520,
      },
      village: {
        tempo: 360,
        wave: 'triangle',
        notes: [587.33, 739.99, 880, 739.99, 659.25, 783.99, 987.77, 880, 659.25, 587.33, 659.25, 739.99],
        bass: [293.66, 220, 246.94, 196],
        filter: 460,
      },
      woods: {
        tempo: 520,
        wave: 'sine',
        notes: [329.63, 392, 493.88, 369.99, 311.13, 392, 440, 329.63, 293.66, 392, 329.63, 0],
        bass: [164.81, 130.81, 146.83, 123.47],
        filter: 260,
      },
      kingdom: {
        tempo: 460,
        wave: 'sine',
        notes: [392, 493.88, 587.33, 783.99, 739.99, 587.33, 493.88, 523.25, 659.25, 587.33, 440, 392],
        bass: [196, 164.81, 130.81, 146.83],
        filter: 360,
      },
      celestial: {
        tempo: 480,
        wave: 'sine',
        notes: [659.25, 783.99, 987.77, 1174.66, 1046.5, 987.77, 783.99, 880, 1046.5, 783.99, 659.25, 0],
        bass: [261.63, 220, 196, 174.61],
        filter: 640,
      },
      boss: {
        tempo: 220,
        wave: 'sawtooth',
        notes: [220, 220, 261.63, 293.66, 220, 311.13, 293.66, 261.63, 196, 220, 261.63, 246.94],
        bass: [110, 110, 98, 87.31],
        filter: 300,
      },
      ending: {
        tempo: 620,
        wave: 'sine',
        notes: [523.25, 659.25, 783.99, 1046.5, 987.77, 783.99, 880, 659.25, 698.46, 783.99, 659.25, 523.25],
        bass: [261.63, 246.94, 220, 174.61, 196],
        filter: 480,
      },
    };

    const cfg = themes[theme] || themes.meadow;
    if (this.ambientNode) {
      this.ambientNode.filter.frequency.setTargetAtTime(cfg.filter, this.ctx.currentTime, 0.4);
    }

    this.seqStep = 0;
    const playStep = () => {
      if (!this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const note = cfg.notes[this.seqStep % cfg.notes.length];
      if (note > 0) {
        this.playMusicTone(note, cfg.wave, now, cfg.tempo * 0.00145, theme === 'boss' ? 0.14 : 0.22);
        // Music-box shimmer harmonic on gentle themes
        if (theme === 'ending' || theme === 'celestial' || theme === 'menu') {
          this.playMusicTone(note * 2, 'sine', now + 0.02, cfg.tempo * 0.0011, 0.055);
        }
      }
      if (this.seqStep % 3 === 0) {
        const b = cfg.bass[Math.floor(this.seqStep / 3) % cfg.bass.length];
        this.playMusicTone(b, 'sine', now, cfg.tempo * 0.0036, theme === 'boss' ? 0.26 : 0.2);
      }
      this.seqStep++;
    };
    playStep();
    this.seqTimer = setInterval(playStep, cfg.tempo);
  }

  playMusicTone(freq, type, startTime, dur, gainVal) {
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, startTime);

      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(gainVal, startTime + 0.035);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

      osc.connect(gain);
      if (type === 'sawtooth') {
        const flt = this.ctx.createBiquadFilter();
        flt.type = 'lowpass';
        flt.frequency.value = 680;
        gain.connect(flt);
        flt.connect(this.musicGain);
      } else {
        gain.connect(this.musicGain);
      }
      osc.start(startTime);
      osc.stop(startTime + dur + 0.05);
    } catch {
      // ignore
    }
  }

  playSfx(name) {
    if (!this.ctx || !this.unlocked || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const tone = (f1, f2, dur, type = 'sine', vol = 0.25, delay = 0) => {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = type;
      const t = now + delay;
      o.frequency.setValueAtTime(f1, t);
      if (f2 !== f1) o.frequency.exponentialRampToValueAtTime(Math.max(40, f2), t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g);
      g.connect(this.sfxGain);
      o.start(t);
      o.stop(t + dur + 0.03);
    };

    switch (name) {
      case 'step':
        tone(170 + Math.random() * 40, 110, 0.055, 'triangle', 0.06);
        break;
      case 'jump':
        tone(280, 560, 0.16, 'sine', 0.18);
        tone(420, 720, 0.12, 'triangle', 0.09, 0.03);
        break;
      case 'land':
        tone(160, 75, 0.09, 'triangle', 0.12);
        break;
      case 'bolt':
        tone(760, 1280, 0.12, 'triangle', 0.16);
        tone(980, 520, 0.14, 'sine', 0.1, 0.03);
        break;
      case 'dash':
        tone(420, 1080, 0.18, 'sine', 0.18);
        tone(640, 320, 0.16, 'triangle', 0.12, 0.05);
        break;
      case 'shield':
        tone(523.25, 783.99, 0.28, 'sine', 0.2);
        tone(659.25, 1046.5, 0.35, 'triangle', 0.14, 0.06);
        break;
      case 'burst':
        tone(220, 880, 0.32, 'sawtooth', 0.11);
        tone(523.25, 1046.5, 0.42, 'sine', 0.22, 0.04);
        tone(783.99, 1568, 0.48, 'triangle', 0.15, 0.08);
        break;
      case 'sense':
        tone(659.25, 987.77, 0.4, 'sine', 0.16);
        tone(987.77, 1318.5, 0.45, 'sine', 0.14, 0.12);
        break;
      case 'collect':
        tone(587.33, 587.33, 0.12, 'sine', 0.2);
        tone(880, 880, 0.16, 'sine', 0.2, 0.07);
        tone(1174.66, 1174.66, 0.24, 'triangle', 0.16, 0.14);
        break;
      case 'chime':
        tone(523.25, 523.25, 0.35, 'sine', 0.2);
        tone(659.25, 659.25, 0.35, 'sine', 0.18, 0.09);
        tone(783.99, 783.99, 0.4, 'sine', 0.18, 0.18);
        tone(1046.5, 1046.5, 0.6, 'sine', 0.2, 0.28);
        break;
      case 'hit':
        tone(260, 90, 0.14, 'square', 0.12);
        break;
      case 'hurt':
        tone(240, 110, 0.24, 'sawtooth', 0.18);
        break;
      case 'enemyDefeat':
        tone(340, 680, 0.16, 'triangle', 0.16);
        tone(520, 1040, 0.22, 'sine', 0.15, 0.07);
        break;
      case 'bossRoar':
        tone(140, 68, 0.48, 'sawtooth', 0.2);
        tone(190, 90, 0.42, 'square', 0.08, 0.05);
        break;
      case 'talk':
        tone(440 + Math.random() * 140, 520 + Math.random() * 100, 0.05, 'sine', 0.07);
        break;
      case 'error':
        tone(220, 160, 0.15, 'triangle', 0.14);
        break;
      default:
        break;
    }
  }
}
