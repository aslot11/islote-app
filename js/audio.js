window.AudioFX = (function () {
    let ctx = null;
  
    function getContext() {
      if (!ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) ctx = new AudioCtx();
      }
      if (ctx && ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }
      return ctx;
    }
  
    function playTone(freq, type, duration, gainVal, delay = 0) {
      const state = window.AppState ? AppState.get() : { soundEnabled: true };
      if (!state.soundEnabled) return;
  
      const audio = getContext();
      if (!audio) return;
  
      const now = audio.currentTime + delay;
      const osc = audio.createOscillator();
      const gain = audio.createGain();
  
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
  
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  
      osc.connect(gain);
      gain.connect(audio.destination);
  
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }
  
    return {
      tap() {
        playTone(520, "sine", 0.09, 0.06);
      },
      purr() {
        playTone(220, "triangle", 0.16, 0.07, 0);
        playTone(277, "triangle", 0.22, 0.06, 0.09);
      },
      equip() {
        playTone(587.33, "sine", 0.14, 0.07, 0);
        playTone(880, "sine", 0.24, 0.07, 0.08);
      },
      unlock() {
        playTone(440, "sine", 0.16, 0.08, 0);
        playTone(554.37, "sine", 0.16, 0.08, 0.1);
        playTone(659.25, "sine", 0.28, 0.09, 0.2);
        playTone(880, "triangle", 0.36, 0.08, 0.3);
      },
      oracle() {
        playTone(392, "sine", 0.28, 0.06, 0);
        playTone(493.88, "sine", 0.35, 0.05, 0.14);
      },
      buy() {
        playTone(523.25, "sine", 0.1, 0.07, 0);
        playTone(659.25, "sine", 0.1, 0.07, 0.07);
        playTone(1046.5, "triangle", 0.24, 0.08, 0.14);
      },
      note(freq) {
        playTone(freq, "sine", 0.24, 0.08, 0);
      },
      win() {
        playTone(523.25, "sine", 0.14, 0.08, 0);
        playTone(659.25, "sine", 0.14, 0.08, 0.09);
        playTone(783.99, "sine", 0.16, 0.08, 0.18);
        playTone(1046.5, "triangle", 0.34, 0.09, 0.28);
      },
    };
  })();