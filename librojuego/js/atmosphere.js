class AtmosphereSystem {
  constructor(canvasEl, stageEl, sanityOverlayEl) {
    this.canvas = canvasEl;
    this.ctx = canvasEl ? canvasEl.getContext("2d") : null;
    this.stage = stageEl;
    this.sanityOverlay = sanityOverlayEl;

    this.particles = [];
    this.mood = "amber";
    this.enabled = true;
    this.reduceMotion = false;
    this.rafId = null;
    this.tremorTimer = null;
    this.currentSanity = 100;

    this.presets = {
      amber:   { count: 36, color: "228, 194, 112", vy: -0.22, vx: 0.14, size: [1.5, 3.6], alpha: [0.22, 0.62] },
      lunar:   { count: 30, color: "168, 196, 238", vy: 0.16,  vx: 0.10, size: [1.3, 3.0], alpha: [0.18, 0.48] },
      toxic:   { count: 38, color: "126, 204, 148", vy: -0.32, vx: 0.22, size: [1.6, 4.0], alpha: [0.20, 0.56] },
      ash:     { count: 42, color: "190, 184, 196", vy: -0.38, vx: 0.25, size: [1.3, 3.2], alpha: [0.18, 0.48] },
      crimson: { count: 40, color: "224, 92, 76",   vy: -0.45, vx: 0.20, size: [1.5, 3.6], alpha: [0.24, 0.65] }
    };

    if (this.canvas) {
      this.resize();
      window.addEventListener("resize", () => this.resize());
      this.setMood("amber");
      this.start();
    }
  }

  resize() {
    if (!this.canvas || !this.stage) return;
    const rect = this.stage.getBoundingClientRect();
    this.canvas.width = Math.max(1, Math.floor(rect.width));
    this.canvas.height = Math.max(1, Math.floor(rect.height));
  }

  setMood(mood = "amber") {
    const validMood = this.presets[mood] ? mood : "amber";
    this.mood = validMood;
    if (this.stage) {
      this.stage.dataset.mood = validMood;
    }
    this.spawnParticles();
  }

  spawnParticles() {
    if (!this.canvas) return;
    const cfg = this.presets[this.mood];
    const w = this.canvas.width || 1280;
    const h = this.canvas.height || 720;

    this.particles = Array.from({ length: cfg.count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: cfg.size[0] + Math.random() * (cfg.size[1] - cfg.size[0]),
      vx: (Math.random() - 0.5) * cfg.vx * 2,
      vy: cfg.vy * (0.6 + Math.random() * 0.9),
      a: cfg.alpha[0] + Math.random() * (cfg.alpha[1] - cfg.alpha[0]),
      phase: Math.random() * Math.PI * 2
    }));
  }

  setAccessibility({ particlesEnabled, reduceMotion }) {
    if (typeof particlesEnabled === "boolean") this.enabled = particlesEnabled;
    if (typeof reduceMotion === "boolean") this.reduceMotion = reduceMotion;

    if (!this.enabled || this.reduceMotion) {
      this.stop();
      if (this.ctx && this.canvas) {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      }
    } else {
      this.start();
    }
    this.updateSanity(this.currentSanity);
  }

  start() {
    if (this.rafId || !this.ctx || !this.enabled || this.reduceMotion) return;
    const tick = () => {
      this.drawFrame();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  stop() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  drawFrame() {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const cfg = this.presets[this.mood];

    ctx.clearRect(0, 0, w, h);

    for (const p of this.particles) {
      p.phase += 0.015;
      p.x += p.vx + Math.sin(p.phase) * 0.18;
      p.y += p.vy;

      if (p.y < -12) p.y = h + 12;
      if (p.y > h + 12) p.y = -12;
      if (p.x < -12) p.x = w + 12;
      if (p.x > w + 12) p.x = -12;

      const pulseAlpha = p.a * (0.72 + 0.28 * Math.sin(p.phase));
      const glowRadius = p.r * 2.4;

      const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, glowRadius);
      grad.addColorStop(0, `rgba(${cfg.color}, ${pulseAlpha.toFixed(3)})`);
      grad.addColorStop(1, `rgba(${cfg.color}, 0)`);

      ctx.beginPath();
      ctx.arc(p.x, p.y, glowRadius, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();
    }
  }

  updateSanity(corduraValue) {
    if (typeof corduraValue !== "number") return;
    this.currentSanity = corduraValue;

    if (!this.stage || !this.sanityOverlay) return;
    clearTimeout(this.tremorTimer);
    this.stage.classList.remove("sanity-low", "sanity-critical", "sanity-tremor");
    this.sanityOverlay.classList.remove("is-visible", "is-critical");

    if (corduraValue >= 40) return;

    const isCritical = corduraValue < 20;
    this.sanityOverlay.classList.add("is-visible");
    if (isCritical) this.sanityOverlay.classList.add("is-critical");

    if (!this.reduceMotion) {
      this.stage.classList.add(isCritical ? "sanity-critical" : "sanity-low");
      this.scheduleTremor(isCritical);
    }
  }

  scheduleTremor(isCritical) {
    const delay = isCritical ? 4500 + Math.random() * 4000 : 8500 + Math.random() * 6000;
    this.tremorTimer = setTimeout(() => {
      if (this.reduceMotion || this.currentSanity >= 40 || !this.stage) return;
      this.stage.classList.add("sanity-tremor");
      setTimeout(() => {
        this.stage.classList.remove("sanity-tremor");
        this.scheduleTremor(this.currentSanity < 20);
      }, 360);
    }, delay);
  }
}

window.AtmosphereSystem = AtmosphereSystem;