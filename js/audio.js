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

  // Motor de vibración háptica (#10)
  function vibrate(pattern) {
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      try {
        navigator.vibrate(pattern);
      } catch (e) {}
    }
  }

  return {
    vibrate,
    tap() {
      playTone(520, "sine", 0.08, 0.06);
      vibrate(15);
    },
    coin() {
      playTone(987.77, "sine", 0.09, 0.06, 0);
      playTone(1318.51, "sine", 0.16, 0.06, 0.06);
      vibrate([20, 30, 35]);
    },
    buy() {
      playTone(523.25, "sine", 0.1, 0.07, 0);
      playTone(659.25, "sine", 0.1, 0.07, 0.07);
      playTone(1046.5, "triangle", 0.24, 0.08, 0.14);
      vibrate([25, 40, 45]);
    },
    error() {
      playTone(190, "sawtooth", 0.14, 0.05, 0);
      playTone(155, "sawtooth", 0.18, 0.05, 0.1);
      vibrate([60, 40, 60]);
    },
    purr() {
      playTone(196, "triangle", 0.16, 0.07, 0);
      playTone(246.94, "triangle", 0.22, 0.06, 0.09);
      vibrate([30, 40, 30]);
    },
    purrSoft() {
      playTone(185, "triangle", 0.12, 0.045, 0);
      vibrate(22);
    },
    equip() {
      playTone(587.33, "sine", 0.14, 0.07, 0);
      playTone(880, "sine", 0.24, 0.07, 0.08);
      vibrate(25);
    },
    unlock() {
      playTone(440, "sine", 0.16, 0.08, 0);
      playTone(554.37, "sine", 0.16, 0.08, 0.1);
      playTone(659.25, "sine", 0.28, 0.09, 0.2);
      playTone(880, "triangle", 0.36, 0.08, 0.3);
      vibrate([35, 30, 65]);
    },
    // Trompeta de celebración al llegar a la Cima (#23)
    trumpet() {
      const notes = [
        { f: 392.00, d: 0.14, t: 0.00 }, // G4
        { f: 523.25, d: 0.14, t: 0.14 }, // C5
        { f: 659.25, d: 0.14, t: 0.28 }, // E5
        { f: 783.99, d: 0.36, t: 0.42 }, // G5
        { f: 659.25, d: 0.16, t: 0.82 }, // E5
        { f: 1046.50, d: 0.65, t: 0.98 } // C6 triunfal
      ];
      notes.forEach(n => {
        playTone(n.f, "sawtooth", n.d, 0.055, n.t);
        playTone(n.f * 0.5, "triangle", n.d, 0.06, n.t);
      });
      vibrate([60, 40, 60, 40, 140]);
    },
    oracle() {
      playTone(392, "sine", 0.28, 0.06, 0);
      playTone(493.88, "sine", 0.35, 0.05, 0.14);
    },
    note(freq) {
      playTone(freq, "sine", 0.24, 0.08, 0);
      vibrate(15);
    },
    win() {
      playTone(523.25, "sine", 0.14, 0.08, 0);
      playTone(659.25, "sine", 0.14, 0.08, 0.09);
      playTone(783.99, "sine", 0.16, 0.08, 0.18);
      playTone(1046.5, "triangle", 0.34, 0.09, 0.28);
      vibrate([30, 30, 70]);
    }
  };
})();