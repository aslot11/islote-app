window.MinigamesModule = (function () {
  let activeCleanup = null;

  function stopActiveGame() {
    if (typeof activeCleanup === "function") {
      activeCleanup();
      activeCleanup = null;
    }
  }

  function setCatReaction(text, cheer = false) {
    const label = document.getElementById("game-pet-reaction");
    const avatar = document.getElementById("game-pet-avatar");
    if (!label || !avatar) return;
    label.textContent = text;
    if (cheer) {
      avatar.classList.add("cheer");
      setTimeout(() => avatar.classList.remove("cheer"), 320);
    }
  }

  function render() {
    const completedSteps = AppState.get().qrStepsCompleted;
    const grid = document.getElementById("games-grid");

    grid.innerHTML = IsloteData.MINIGAMES.map(game => {
      const isLocked = game.id === "cima_duelo" && completedSteps < 8;
      return `
        <div class="game-card">
          <div>
            <strong>${isLocked ? "🔒" : "🎮"} ${game.title}</strong>
            <p style="font-size:0.8rem;color:var(--text-muted);margin-top:4px;">${game.desc}</p>
          </div>
          <button class="${isLocked ? "secondary-btn" : "primary-btn"}"
                  data-game="${game.id}" ${isLocked ? "disabled" : ""}>
            ${isLocked ? "Paso 8/8" : `Jugar (+${game.reward}🪙)`}
          </button>
        </div>
      `;
    }).join("");

    grid.querySelectorAll("button[data-game]:not([disabled])").forEach(btn => {
      btn.addEventListener("click", () => {
        AudioFX.tap();
        openGameModal(btn.dataset.game);
      });
    });
  }

  function openGameModal(gameId) {
    const game = IsloteData.MINIGAMES.find(g => g.id === gameId);
    if (!game) return;

    const modal = document.getElementById("game-modal");
    const area = document.getElementById("game-canvas-area");
    const banner = document.getElementById("game-pet-banner");

    document.getElementById("game-modal-title").textContent = game.title;
    banner.classList.remove("hidden");

    const equipped = IsloteData.OUTFITS.find(o => o.id === AppState.get().pet.equippedOutfit);
    document.getElementById("game-pet-avatar").textContent = equipped && equipped.id !== "none" ? equipped.icon : "🐱";
    setCatReaction("Tu gato observa atento la prueba...");

    modal.classList.remove("hidden");

    mountGame(gameId, area, {
      mode: "app",
      baseReward: game.reward,
      onComplete: (result) => {
        const coinsEarned = result.coins;
        AppState.addCoins(coinsEarned);
        AppState.updatePet({ happiness: AppState.get().pet.happiness + 10 });
        if (window.PetModule) PetModule.render();
        showToast(`+${coinsEarned} 🪙 y +10% ánimo para tu gato`);
      }
    });
  }

  // Punto de entrada desacoplado: sirve tanto en App ("app") como en Web ("web")
  function mountGame(gameId, container, options = {}) {
    stopActiveGame();
    const mode = options.mode || "app";
    const baseReward = options.baseReward || 15;

    function finishGame(score, maxScore, summaryText) {
      stopActiveGame();
      const ratio = Math.min(1, Math.max(0.25, score / Math.max(1, maxScore)));
      const coins = Math.max(5, Math.round(baseReward * ratio));

      if (window.AudioFX) AudioFX.win();
      if (mode === "app") {
        setCatReaction("«¡Purrrr! Gran trabajo en el invernadero.»", true);
        if (typeof options.onComplete === "function") {
          options.onComplete({ score, coins });
        }
      }

      container.innerHTML = `
        <div class="mg-result-card">
          <span class="stage-kicker">PRUEBA COMPLETADA</span>
          <h4>${summaryText}</h4>
          <div class="mg-score-big">${score} pts</div>
          <p class="mg-instruction">
            ${mode === "app"
              ? `Recompensa obtenida: <strong>+${coins} 🪙</strong> y <strong>+10% Ánimo</strong>`
              : `Puntuación final registrada en IsloTÉ`}
          </p>
          <button id="btn-replay-mg" class="primary-btn" style="margin-top:6px;">🔄 Jugar otra ronda</button>
        </div>
      `;

      document.getElementById("btn-replay-mg").addEventListener("click", () => {
        if (window.AudioFX) AudioFX.tap();
        mountGame(gameId, container, options);
      });
    }

    if (gameId === "cosecha") return runCosechaGame(container, finishGame);
    if (gameId === "infusion") return runInfusionGame(container, finishGame);
    if (gameId === "malestar") return runMalestarGame(container, finishGame);
    if (gameId === "equilibrio") return runEquilibrioGame(container, finishGame);
    if (gameId === "cima_duelo") return runCimaDueloGame(container, finishGame);
  }

  // =========================================================
  // MINIJUEGO 1: COSECHA O PODA (Cuadrícula 3x3 de reflejos)
  // =========================================================
  function runCosechaGame(container, finishGame) {
    let timeLeft = 20;
    let score = 0;
    const goodIcons = ["🌿", "🌼", "🍃", "🌸"];
    const badIcons = ["🍄", "🕷️", "🥀"];

    container.innerHTML = `
      <div class="mg-hud">
        <span>Tiempo: <strong id="mg1-time">20s</strong></span>
        <span>Puntos: <strong id="mg1-score">0</strong></span>
      </div>
      <p class="mg-instruction">Toca los <strong>brotes sanos</strong> y evita las esporas tóxicas.</p>
      <div class="garden-grid-3x3" id="mg1-grid">
        ${Array.from({ length: 9 }, (_, i) => `<button class="garden-plot" data-idx="${i}"></button>`).join("")}
      </div>
    `;

    const plots = Array.from(container.querySelectorAll(".garden-plot"));
    const slotTypes = new Array(9).fill(null);

    function clearSlot(idx) {
      slotTypes[idx] = null;
      plots[idx].textContent = "";
      plots[idx].classList.remove("good", "bad");
    }

    plots.forEach((btn, idx) => {
      btn.addEventListener("click", () => {
        const type = slotTypes[idx];
        if (!type) return;

        if (type === "good") {
          score += 10;
          if (window.AudioFX) AudioFX.tap();
          setCatReaction("«¡Bien! Brote sano recolectado.»", true);
        } else {
          score = Math.max(0, score - 15);
          if (window.AudioFX) AudioFX.error();
          setCatReaction("«¡Cuidado! Esa espora es de la hermana oscura.»");
        }
        document.getElementById("mg1-score").textContent = score;
        clearSlot(idx);
      });
    });

    const spawnInterval = setInterval(() => {
      const emptyIndices = slotTypes.map((v, i) => (v === null ? i : -1)).filter(i => i !== -1);
      if (emptyIndices.length === 0) return;

      const idx = emptyIndices[Math.floor(Math.random() * emptyIndices.length)];
      const isGood = Math.random() < 0.68;
      slotTypes[idx] = isGood ? "good" : "bad";
      plots[idx].textContent = isGood
        ? goodIcons[Math.floor(Math.random() * goodIcons.length)]
        : badIcons[Math.floor(Math.random() * badIcons.length)];
      plots[idx].classList.add(isGood ? "good" : "bad");

      setTimeout(() => clearSlot(idx), 1150);
    }, 520);

    const clockInterval = setInterval(() => {
      timeLeft -= 1;
      const el = document.getElementById("mg1-time");
      if (el) el.textContent = `${timeLeft}s`;
      if (timeLeft <= 0) {
        finishGame(score, 140, "¡Cosecha del Jardín Completada!");
      }
    }, 1000);

    activeCleanup = () => {
      clearInterval(spawnInterval);
      clearInterval(clockInterval);
    };
  }

  // =========================================================
  // MINIJUEGO 2: PREPARA LA INFUSIÓN (Memoria secuencial)
  // =========================================================
  function runInfusionGame(container, finishGame) {
    const herbs = [
      { id: 0, name: "Menta", emoji: "🌿", freq: 392.0 },
      { id: 1, name: "Manzanilla", emoji: "🌼", freq: 440.0 },
      { id: 2, name: "Hibisco", emoji: "🌺", freq: 523.25 },
      { id: 3, name: "Miel Ámbar", emoji: "🍯", freq: 659.25 }
    ];

    let round = 1;
    const totalRounds = 3;
    let sequence = [];
    let playerStep = 0;
    let inputLocked = true;
    let score = 0;
    let stepTimers = [];

    container.innerHTML = `
      <div class="mg-hud">
        <span>Receta: <strong id="mg2-round">1 / 3</strong></span>
        <span>Puntos: <strong id="mg2-score">0</strong></span>
      </div>
      <p class="mg-instruction" id="mg2-status">Observa el orden de los ingredientes...</p>
      <div class="herb-simon-grid">
        ${herbs.map(h => `
          <button class="herb-pad" data-herb="${h.id}" disabled>
            <span class="herb-emoji">${h.emoji}</span>
            <span>${h.name}</span>
          </button>
        `).join("")}
      </div>
    `;

    const pads = Array.from(container.querySelectorAll(".herb-pad"));
    const statusEl = document.getElementById("mg2-status");

    function setPadsDisabled(disabled) {
      pads.forEach(p => { p.disabled = disabled; });
    }

    function flashPad(id) {
      const pad = pads[id];
      if (!pad) return;
      pad.classList.add("lit");
      if (window.AudioFX) AudioFX.note(herbs[id].freq);
      const t = setTimeout(() => pad.classList.remove("lit"), 360);
      stepTimers.push(t);
    }

    function playRound() {
      inputLocked = true;
      setPadsDisabled(true);
      playerStep = 0;
      document.getElementById("mg2-round").textContent = `${round} / ${totalRounds}`;
      statusEl.textContent = "Memoriza la fórmula de la Guardiana...";

      const length = round + 2; // Ronda 1: 3 pasos, Ronda 2: 4, Ronda 3: 5
      sequence = Array.from({ length }, () => Math.floor(Math.random() * 4));

      sequence.forEach((herbId, idx) => {
        const t = setTimeout(() => flashPad(herbId), 550 + idx * 620);
        stepTimers.push(t);
      });

      const endT = setTimeout(() => {
        inputLocked = false;
        setPadsDisabled(false);
        statusEl.textContent = "¡Tu turno! Repite la secuencia exacta.";
      }, 650 + sequence.length * 620);
      stepTimers.push(endT);
    }

    pads.forEach(pad => {
      pad.addEventListener("click", () => {
        if (inputLocked) return;
        const chosen = Number(pad.dataset.herb);
        flashPad(chosen);

        if (chosen === sequence[playerStep]) {
          playerStep += 1;
          score += 10;
          document.getElementById("mg2-score").textContent = score;

          if (playerStep >= sequence.length) {
            inputLocked = true;
            setPadsDisabled(true);
            setCatReaction("«¡Aroma perfecto! Infusión destilada.»", true);

            if (round >= totalRounds) {
              const t = setTimeout(() => finishGame(score, 120, "¡3 Infusiones Magistrales Destiladas!"), 500);
              stepTimers.push(t);
            } else {
              round += 1;
              statusEl.textContent = "¡Excelente! Preparando siguiente receta...";
              const t = setTimeout(playRound, 900);
              stepTimers.push(t);
            }
          }
        } else {
          inputLocked = true;
          setPadsDisabled(true);
          if (window.AudioFX) AudioFX.error();
          setCatReaction("«¡Uy! Se cortó la infusión, repite esta receta.»");
          statusEl.textContent = "Ingrediente equivocado. Observa de nuevo...";
          const t = setTimeout(playRound, 1000);
          stepTimers.push(t);
        }
      });
    });

    playRound();

    activeCleanup = () => {
      stepTimers.forEach(t => clearTimeout(t));
    };
  }

  // =========================================================
  // MINIJUEGO 3: FRENO AL MALESTAR (Defensa radial del brote)
  // =========================================================
  function runMalestarGame(container, finishGame) {
    let timeLeft = 20;
    let lives = 3;
    let score = 0;
    let entities = [];
    const threatIcons = ["☁️", "🦠", "🌑"];

    container.innerHTML = `
      <div class="mg-hud">
        <span>Vidas: <strong id="mg3-lives">❤️❤️❤️</strong></span>
        <span>Tiempo: <strong id="mg3-time">20s</strong></span>
        <span>Puntos: <strong id="mg3-score">0</strong></span>
      </div>
      <p class="mg-instruction">Toca las <strong>nubes de malestar</strong> antes de que alcancen el brote.</p>
      <div class="defense-arena" id="mg3-arena">
        <div class="sacred-sprout">🌱</div>
      </div>
    `;

    const arena = document.getElementById("mg3-arena");

    function spawnThreat() {
      const angle = Math.random() * Math.PI * 2;
      const startX = 50 + Math.cos(angle) * 52;
      const startY = 50 + Math.sin(angle) * 52;

      const el = document.createElement("button");
      el.className = "arena-entity threat";
      el.textContent = threatIcons[Math.floor(Math.random() * threatIcons.length)];
      el.style.left = `${startX}%`;
      el.style.top = `${startY}%`;

      const item = { x: startX, y: startY, speed: 0.55 + Math.random() * 0.35, el, dead: false };

      el.addEventListener("pointerdown", (e) => {
        e.stopPropagation();
        if (item.dead) return;
        item.dead = true;
        el.remove();
        score += 10;
        document.getElementById("mg3-score").textContent = score;
        if (window.AudioFX) AudioFX.tap();
        setCatReaction("«¡Malestar disipado!»", true);
      });

      arena.appendChild(el);
      entities.push(item);
    }

    const spawnTimer = setInterval(spawnThreat, 720);
    spawnThreat();

    const moveTimer = setInterval(() => {
      entities.forEach(item => {
        if (item.dead) return;
        const dx = 50 - item.x;
        const dy = 50 - item.y;
        const dist = Math.hypot(dx, dy);

        if (dist < 11) {
          item.dead = true;
          item.el.remove();
          lives -= 1;
          if (window.AudioFX) AudioFX.error();
          setCatReaction("«¡Miau! Una nube tocó el brote.»");
          const livesEl = document.getElementById("mg3-lives");
          if (livesEl) livesEl.textContent = "❤️".repeat(Math.max(0, lives)) || "💔";
          if (lives <= 0) {
            finishGame(score, 150, "El brote resistió hasta el límite");
          }
        } else {
          item.x += (dx / dist) * item.speed;
          item.y += (dy / dist) * item.speed;
          item.el.style.left = `${item.x}%`;
          item.el.style.top = `${item.y}%`;
        }
      });
      entities = entities.filter(e => !e.dead);
    }, 30);

    const clockTimer = setInterval(() => {
      timeLeft -= 1;
      const el = document.getElementById("mg3-time");
      if (el) el.textContent = `${timeLeft}s`;
      if (timeLeft <= 0) {
        finishGame(score, 150, "¡Brote Protegido con Éxito!");
      }
    }, 1000);

    activeCleanup = () => {
      clearInterval(spawnTimer);
      clearInterval(moveTimer);
      clearInterval(clockTimer);
    };
  }

  // =========================================================
  // MINIJUEGO 4: EQUILIBRIO EN EL REINO (Alambique 3 fases)
  // =========================================================
  function runEquilibrioGame(container, finishGame) {
    const phases = [
      { label: "FASE I — MACERACIÓN", width: 24, speed: 1.35 },
      { label: "FASE II — EVAPORACIÓN", width: 15, speed: 1.95 },
      { label: "FASE III — QUINTAESENCIA", width: 9.5, speed: 2.65 }
    ];

    let phaseIdx = 0;
    let attemptsLeft = 3;
    let needlePos = 10;
    let dir = 1;
    let zoneStart = 38;

    container.innerHTML = `
      <div class="mg-hud">
        <span>Intentos: <strong id="mg4-lives">🔥🔥🔥</strong></span>
        <span id="mg4-phase-txt"><strong>Fase 1/3</strong></span>
      </div>
      <div class="alembic-gauge-box">
        <div class="phase-pills">
          <span class="phase-pill active" id="mg4-p0">I</span>
          <span class="phase-pill" id="mg4-p1">II</span>
          <span class="phase-pill" id="mg4-p2">III</span>
        </div>
        <p class="mg-instruction" id="mg4-label">${phases[0].label}</p>
        <div class="gauge-track-bar">
          <div class="gauge-golden-zone" id="mg4-zone"></div>
          <div class="gauge-needle-pin" id="mg4-needle"></div>
        </div>
        <button id="mg4-strike-btn" class="primary-btn" style="padding:13px;">⚡ FIJAR PUNTO ÁUREO</button>
      </div>
    `;

    const zoneEl = document.getElementById("mg4-zone");
    const needleEl = document.getElementById("mg4-needle");

    function setupPhase() {
      const cfg = phases[phaseIdx];
      zoneStart = 18 + Math.random() * (64 - cfg.width);
      zoneEl.style.left = `${zoneStart}%`;
      zoneEl.style.width = `${cfg.width}%`;
      document.getElementById("mg4-label").textContent = cfg.label;
      document.getElementById("mg4-phase-txt").innerHTML = `<strong>Fase ${phaseIdx + 1}/3</strong>`;

      [0, 1, 2].forEach(i => {
        const pill = document.getElementById(`mg4-p${i}`);
        pill.className = "phase-pill";
        if (i < phaseIdx) pill.classList.add("done");
        if (i === phaseIdx) pill.classList.add("active");
      });
    }

    setupPhase();

    const loop = setInterval(() => {
      const cfg = phases[phaseIdx];
      needlePos += dir * cfg.speed;
      if (needlePos >= 97) { needlePos = 97; dir = -1; }
      if (needlePos <= 3) { needlePos = 3; dir = 1; }
      needleEl.style.left = `${needlePos}%`;
    }, 20);

    document.getElementById("mg4-strike-btn").addEventListener("click", () => {
      const cfg = phases[phaseIdx];
      const hit = needlePos >= zoneStart && needlePos <= (zoneStart + cfg.width);

      if (hit) {
        if (window.AudioFX) AudioFX.equip();
        setCatReaction("«¡Exacto! Temperatura alquímica perfecta.»", true);
        phaseIdx += 1;
        if (phaseIdx >= phases.length) {
          finishGame(100 + attemptsLeft * 15, 130, "¡Quintaesencia Destilada!");
        } else {
          setupPhase();
        }
      } else {
        attemptsLeft -= 1;
        if (window.AudioFX) AudioFX.error();
        setCatReaction("«¡Se pasó el hervor! Ajusta el pulso.»");
        document.getElementById("mg4-lives").textContent = "🔥".repeat(Math.max(0, attemptsLeft)) || "💨";
        if (attemptsLeft <= 0) {
          finishGame(phaseIdx * 35, 130, "El alambique se enfrió");
        }
      }
    });

    activeCleanup = () => clearInterval(loop);
  }

  // =========================================================
  // MINIJUEGO 5 (EXCLUSIVO PASO 8/8): DUELO EN LA CIMA
  // =========================================================
  function runCimaDueloGame(container, finishGame) {
    let timeLeft = 25;
    let score = 0;
    let entities = [];

    container.innerHTML = `
      <div class="mg-hud">
        <span>Cima: <strong id="mg5-time">25s</strong></span>
        <span>Meta: <strong>90 pts</strong></span>
        <span>Puntos: <strong id="mg5-score">0</strong></span>
      </div>
      <p class="mg-instruction">Recoge <strong>Elixires (🧪)</strong> y purifica <strong>Esporas (🌑)</strong>. ¡Evita el veneno (☠️)!</p>
      <div class="defense-arena" id="mg5-arena">
        <div class="sacred-sprout">👑</div>
      </div>
    `;

    const arena = document.getElementById("mg5-arena");

    function spawnItem() {
      const roll = Math.random();
      let kind = "elixir";
      let icon = "🧪";
      if (roll < 0.42) { kind = "elixir"; icon = "🧪"; }
      else if (roll < 0.76) { kind = "threat"; icon = "🌑"; }
      else { kind = "poison"; icon = "☠️"; }

      const startX = 12 + Math.random() * 76;
      const startY = 12 + Math.random() * 76;
      if (Math.hypot(startX - 50, startY - 50) < 18) return;

      const el = document.createElement("button");
      el.className = `arena-entity ${kind === "elixir" ? "elixir" : "threat"}`;
      el.textContent = icon;
      el.style.left = `${startX}%`;
      el.style.top = `${startY}%`;

      const item = { el, dead: false };

      el.addEventListener("pointerdown", (e) => {
        e.stopPropagation();
        if (item.dead) return;
        item.dead = true;
        el.remove();

        if (kind === "poison") {
          score = Math.max(0, score - 20);
          if (window.AudioFX) AudioFX.error();
          setCatReaction("«¡Miau! No toques los frascos con calavera.»");
        } else {
          score += kind === "elixir" ? 15 : 10;
          if (window.AudioFX) AudioFX.tap();
          setCatReaction("«¡Armonía en la Cima!»", true);
        }
        document.getElementById("mg5-score").textContent = score;
      });

      arena.appendChild(el);
      entities.push(item);

      setTimeout(() => {
        if (!item.dead) {
          item.dead = true;
          el.remove();
        }
      }, 1350);
    }

    const spawnTimer = setInterval(spawnItem, 460);
    const clockTimer = setInterval(() => {
      timeLeft -= 1;
      const el = document.getElementById("mg5-time");
      if (el) el.textContent = `${timeLeft}s`;
      if (timeLeft <= 0) {
        finishGame(score, 110, "¡Duelo en la Cima Completado!");
      }
    }, 1000);

    activeCleanup = () => {
      clearInterval(spawnTimer);
      clearInterval(clockTimer);
    };
  }

  function init() {
    document.getElementById("btn-close-game").addEventListener("click", () => {
      stopActiveGame();
      document.getElementById("game-modal").classList.add("hidden");
    });
    render();
  }

  return { init, render, mountGame };
})();