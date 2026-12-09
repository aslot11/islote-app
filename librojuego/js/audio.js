class AudioSystem {
  constructor() {
    this.ctx = null;
    this.musicVolume = 0.25;
    this.voiceVolume = 0.9;
    this.sfxVolume = 0.45;
    this.muted = false;

    this.currentTrackUrl = null;
    this.activeMusic = null;
    this.activeVoice = null;
    this.isDucking = false;
    this.fadeTimers = new WeakMap();

    // Ambiente musical procedural (respaldo si no hay .mp3 externo)
    this.ambientNodes = null;
    this.ambientMood = "amber";
    this.ambientRequested = false;

    this.loadSettings();
    this.bindUnlock();
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  bindUnlock() {
    const unlock = () => {
      this.ensureContext();
      if (this.activeMusic && this.activeMusic.paused && !this.muted) {
        this.activeMusic.play().catch(() => {});
      } else if (this.ambientRequested && !this.activeMusic) {
        this.startProceduralAmbient(this.ambientMood);
      }
    };
    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });
  }

  loadSettings() {
    try {
      const saved = JSON.parse(localStorage.getItem("islote_audio_settings") || "null");
      if (!saved) return;
      if (typeof saved.musicVolume === "number") this.musicVolume = saved.musicVolume;
      if (typeof saved.voiceVolume === "number") this.voiceVolume = saved.voiceVolume;
      if (typeof saved.sfxVolume === "number") this.sfxVolume = saved.sfxVolume;
      if (typeof saved.muted === "boolean") this.muted = saved.muted;
    } catch (_) {}
  }

  saveSettings() {
    try {
      localStorage.setItem(
        "islote_audio_settings",
        JSON.stringify({
          musicVolume: this.musicVolume,
          voiceVolume: this.voiceVolume,
          sfxVolume: this.sfxVolume,
          muted: this.muted
        })
      );
    } catch (_) {}
  }

  getTargetMusicVolume() {
    if (this.muted) return 0;
    const duckFactor = this.isDucking ? 0.35 : 1;
    return Math.max(0, Math.min(1, this.musicVolume * duckFactor));
  }

  fadeAudio(audioEl, targetVol, duration = 600, onComplete = null) {
    if (!audioEl) return;
    if (this.fadeTimers.has(audioEl)) {
      clearInterval(this.fadeTimers.get(audioEl));
    }

    const startVol = audioEl.volume;
    const steps = 20;
    const stepTime = Math.max(15, duration / steps);
    let currentStep = 0;

    const timer = setInterval(() => {
      currentStep++;
      const progress = Math.min(1, currentStep / steps);
      audioEl.volume = Math.max(0, Math.min(1, startVol + (targetVol - startVol) * progress));

      if (progress >= 1) {
        clearInterval(timer);
        this.fadeTimers.delete(audioEl);
        if (onComplete) onComplete();
      }
    }, stepTime);

    this.fadeTimers.set(audioEl, timer);
  }

  /* Ambiente musical gótico sintetizado (para presentación sin archivos .mp3) */
  startProceduralAmbient(mood = "amber") {
    this.ambientRequested = true;
    this.ambientMood = mood;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const baseFreq = mood === "toxic" || mood === "crimson" ? 82.41 : 98.0; // Mi2 o Sol2
    const fifthFreq = mood === "toxic" || mood === "crimson" ? 116.54 : 146.83; // Sib2 o Re3

    if (this.ambientNodes) {
      const now = ctx.currentTime;
      this.ambientNodes.osc1.frequency.setTargetAtTime(baseFreq, now, 0.8);
      this.ambientNodes.osc2.frequency.setTargetAtTime(fifthFreq, now, 0.8);
      this.ambientNodes.masterGain.gain.setTargetAtTime(
        this.getTargetMusicVolume() * 0.16,
        now,
        0.4
      );
      return;
    }

    const now = ctx.currentTime;
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, now);
    masterGain.gain.exponentialRampToValueAtTime(
      Math.max(0.0001, this.getTargetMusicVolume() * 0.16),
      now + 1.8
    );

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(340, now);
    filter.Q.setValueAtTime(1.4, now);

    const osc1 = ctx.createOscillator();
    osc1.type = "sine";
    osc1.frequency.setValueAtTime(baseFreq, now);

    const osc2 = ctx.createOscillator();
    osc2.type = "triangle";
    osc2.frequency.setValueAtTime(fifthFreq, now);

    const osc2Gain = ctx.createGain();
    osc2Gain.gain.setValueAtTime(0.28, now);

    // LFO lento para respiración orgánica
    const lfo = ctx.createOscillator();
    lfo.type = "sine";
    lfo.frequency.setValueAtTime(0.14, now);
    const lfoGain = ctx.createGain();
    lfoGain.gain.setValueAtTime(90, now);
    lfo.connect(lfoGain).connect(filter.frequency);

    osc1.connect(filter);
    osc2.connect(osc2Gain).connect(filter);
    filter.connect(masterGain).connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);
    lfo.start(now);

    this.ambientNodes = { masterGain, filter, osc1, osc2, lfo };
  }

  stopProceduralAmbient() {
    if (!this.ambientNodes || !this.ctx) return;
    const nodes = this.ambientNodes;
    this.ambientNodes = null;
    try {
      nodes.osc1.stop();
      nodes.osc2.stop();
      nodes.lfo.stop();
    } catch (_) {}
  }

  playMusic(trackUrl, mood = "amber") {
    this.ambientMood = mood;
    if (!trackUrl) {
      this.startProceduralAmbient(mood);
      return;
    }

    if (trackUrl === this.currentTrackUrl) {
      if (this.ambientNodes) this.startProceduralAmbient(mood);
      return;
    }

    this.currentTrackUrl = trackUrl;
    const previous = this.activeMusic;
    const next = new Audio(trackUrl);
    next.loop = true;
    next.volume = 0;

    next.addEventListener("playing", () => {
      this.stopProceduralAmbient();
    }, { once: true });

    next.addEventListener("error", () => {
      if (this.activeMusic === next) this.activeMusic = null;
      this.startProceduralAmbient(mood);
    }, { once: true });

    this.activeMusic = next;
    next.play().catch(() => {
      this.startProceduralAmbient(mood);
    });
    this.fadeAudio(next, this.getTargetMusicVolume(), 1200);

    if (previous) {
      this.fadeAudio(previous, 0, 900, () => {
        previous.pause();
        previous.src = "";
      });
    }
  }

  stopMusic() {
    this.ambientRequested = false;
    this.stopProceduralAmbient();
    if (!this.activeMusic) return;
    const track = this.activeMusic;
    this.activeMusic = null;
    this.currentTrackUrl = null;
    this.fadeAudio(track, 0, 600, () => {
      track.pause();
      track.src = "";
    });
  }

  playVoice(voiceUrl) {
    this.stopVoice();
    if (!voiceUrl) return;

    const voice = new Audio(voiceUrl);
    voice.volume = this.muted ? 0 : this.voiceVolume;
    this.activeVoice = voice;

    const restoreMusic = () => {
      if (this.activeVoice === voice) {
        this.activeVoice = null;
      }
      this.setDucking(false);
    };

    voice.addEventListener("playing", () => this.setDucking(true), { once: true });
    voice.addEventListener("ended", restoreMusic, { once: true });
    voice.addEventListener("error", restoreMusic, { once: true });

    voice.play().catch(restoreMusic);
  }

  stopVoice() {
    if (this.activeVoice) {
      this.activeVoice.pause();
      this.activeVoice.src = "";
      this.activeVoice = null;
    }
    this.setDucking(false);
  }

  setDucking(active) {
    if (this.isDucking === active) return;
    this.isDucking = active;
    if (this.activeMusic) {
      this.fadeAudio(this.activeMusic, this.getTargetMusicVolume(), active ? 300 : 550);
    }
    if (this.ambientNodes && this.ctx) {
      this.ambientNodes.masterGain.gain.setTargetAtTime(
        Math.max(0.0001, this.getTargetMusicVolume() * 0.16),
        this.ctx.currentTime,
        0.35
      );
    }
  }

  setVolumes({ music, voice, sfx, muted }) {
    if (typeof music === "number") this.musicVolume = music;
    if (typeof voice === "number") this.voiceVolume = voice;
    if (typeof sfx === "number") this.sfxVolume = sfx;
    if (typeof muted === "boolean") this.muted = muted;

    if (this.activeMusic) {
      this.activeMusic.volume = this.getTargetMusicVolume();
    }
    if (this.ambientNodes && this.ctx) {
      this.ambientNodes.masterGain.gain.setTargetAtTime(
        Math.max(0.0001, this.getTargetMusicVolume() * 0.16),
        this.ctx.currentTime,
        0.25
      );
    }
    if (this.activeVoice) {
      this.activeVoice.volume = this.muted ? 0 : this.voiceVolume;
    }
    this.saveSettings();
  }

  playTypeTick() {
    if (this.muted || this.sfxVolume <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(920 + Math.random() * 180, now);
    gain.gain.setValueAtTime(this.sfxVolume * 0.022, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.025);
  }

  playSfx(type = "click") {
    if (this.muted || this.sfxVolume <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(this.sfxVolume * 0.35, now);
    masterGain.connect(ctx.destination);

    if (type === "next" || type === "click") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(type === "next" ? 680 : 520, now);
      osc.frequency.exponentialRampToValueAtTime(type === "next" ? 980 : 420, now + 0.09);
      gain.gain.setValueAtTime(0.3, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(gain).connect(masterGain);
      osc.start(now);
      osc.stop(now + 0.15);
    } else if (type === "page") {
      const bufferSize = Math.floor(ctx.sampleRate * 0.16);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.sin((i / bufferSize) * Math.PI);
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(1400, now);
      filter.Q.setValueAtTime(1.2, now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.45, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.16);
      noise.connect(filter).connect(gain).connect(masterGain);
      noise.start(now);
    } else if (type === "choice") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(165, now);
      osc.frequency.exponentialRampToValueAtTime(58, now + 0.24);
      gain.gain.setValueAtTime(0.65, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      osc.connect(gain).connect(masterGain);
      osc.start(now);
      osc.stop(now + 0.28);
    } else if (type === "paywall") {
      [220, 277.18, 329.63].forEach((freq) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.22, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
        osc.connect(gain).connect(masterGain);
        osc.start(now);
        osc.stop(now + 0.58);
      });
    }
  }
}

window.AudioSystem = AudioSystem;