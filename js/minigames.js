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

  function getMedalLabel(medal) {
    if (medal === "gold") return "🥇 Oro";
    if (medal === "silver") return "🥈 Plata";
    if (medal === "bronze") return "🥉 Bronce";
    return "Sin medalla";
  }

  function render() {
    const s = AppState.get();
    const completedSteps = s.qrStepsCompleted;
    const isMaestro = s.difficulty === "maestro";
    const mult = isMaestro ? 2 : 1;
    const grid = document.getElementById("games-grid");

    document.querySelectorAll(".diff-btn").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.diff === s.difficulty);
    });

    grid.innerHTML = IsloteData.MINIGAMES.map(game => {
      const isLocked = game.id === "cima_duelo" && completedSteps < 8;
      const stats = s.minigameStats[game.id] || { best: 0, medal: null };
      const rewardDisplay = game.reward * mult;

      return `
        <div class="game-card">
          <div style="flex:1;">
            <strong>${isLocked ? "🔒" : "🎮"} ${game.title}</strong>
            <p style="font-size:0.79rem;color:var(--text-muted);margin-top:4px;line-height:1.35;">${game.desc}</p>
            <div class="game-meta-badges">
              <span class="medal-tag ${stats.medal ? "has-medal" : ""}">${getMedalLabel(stats.medal)}</span>
              <span class="medal-tag">Récord: ${stats.best} pts</span>
            </div>
          </div>
          <button class="${isLocked ? "secondary-btn" : "primary-btn"}"
                  data-game="${game.id}" ${isLocked ? "disabled" : ""} style="white-space:nowrap;">
            ${isLocked ? "Paso 8/8" : `Jugar (+${rewardDisplay}🪙)`}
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

    const s = AppState.get();
    const difficulty = s.difficulty || "aprendiz";
    const modal = document.getElementById("game-modal");
    const area = document.getElementById("game-canvas-area");
    const banner = document.getElementById("game-pet-banner");

    document.getElementById("game-modal-diff-tag").textContent =
      difficulty === "maestro" ? "🔥 MODO MAESTRO (RECOMPENSA x2)" : "🌱 MODO APRENDIZ";
    document.getElementById("game-modal-title").textContent = game.title;
    banner.classList.remove("hidden");

    const equipped = IsloteData.OUTFITS.find(o => o.id === s.pet.equippedOutfit);
    document.getElementById("game-pet-avatar").textContent = equipped && equipped.id !== "none" ? equipped.icon : "🐱";
    const catName = window.PetModule ? PetModule.getDisplayName() : "Tu gato";
    setCatReaction(`${catName} observa atento la prueba...`);

    modal.classList.remove("hidden");

    mountGame(gameId, area, {
      mode: "app",
      difficulty,
      baseReward: game.reward,
      minScore: game.minScore,
      medals: game.medals,
      onComplete: (result) => {
        if (!result.won) return;
        AppState.addCoins(result.coins);
        AppState.updatePet({ happiness: AppState.get().pet.happiness + 10 });
        if (window.PetModule) PetModule.render();
        render();
        showToast(`🏆 ¡Victoria! +${result.coins} 🪙 y +10% ánimo`);
      }
    });
  }

  // Punto de entrada desacoplado: funciona en App ("app") y en Web ("web") (#12)
  function mountGame(gameId, container, options = {}) {
    stopActiveGame();
    const mode = options.mode || "app";
    const difficulty = options.difficulty || "aprendiz";
    const isMaestro = difficulty === "maestro";
    const gameMeta = (window.IsloteData && IsloteData.MINIGAMES.find(g => g.id === gameId)) || {
      reward: 18,
      minScore: 70,
      medals: { bronze: 70, silver: 110, gold: 150 }
    };

    const baseReward = (options.baseReward || gameMeta.reward) * (isMaestro ? 2 : 1);
    const minScore = Math.round((options.minScore || gameMeta.minScore) * (isMaestro ? 1.25 : 1));
    const medalsCfg = options.medals || gameMeta.medals;

    function finishGame(won, score, maxScore, summaryText) {
      stopActiveGame();

      let coins = 0;
      let medalText = "";

      if (won) {
        const ratio = Math.min(1, Math.max(0.55, score / Math.max(1, maxScore)));
        coins = Math.max(8, Math.round(baseReward * ratio));

        if (window.AudioFX) AudioFX.win();
        if (mode === "app" && window.AppState) {
          const updated = AppState.recordMinigameScore(gameId, score, medalsCfg);
          medalText = updated.medal ? ` · Medalla: ${getMedalLabel(updated.medal)}` : "";
          setCatReaction("«¡Purrrr! Has superado la prueba con maestría.»", true);
          if (typeof options.onComplete === "function") {
            options.onComplete({ won: true, score, coins });
          }
        }
      } else {
        if (window.AudioFX) AudioFX.error();
        if (mode === "app") {
          setCatReaction("«Miau... la prueba ha sido demasiado dura esta vez.»");
          if (typeof options.onComplete === "function") {
            options.onComplete({ won: false, score, coins: 0 });
          }
        }
      }

      container.innerHTML = `
        <div class="mg-result-card ${won ? "" : "defeat"}">
          <span class="stage-kicker">${won ? "PRUEBA SUPERADA" : "PRUEBA FALLIDA"}</span>
          <h4>${summaryText}</h4>
          <div class="mg-score-big">${score} pts</div>
          <p class="mg-instruction">
            ${won
              ? (mode === "app"
                  ? `Botín: <strong>+${coins} 🪙</strong>${medalText}`
                  : `¡Excelente puntuación en el reino de IsloTÉ!`)
              : `Necesitabas resistir y alcanzar al menos <strong>${minScore} pts</strong>. ¡Sin recompensa!`}
          </p>
          <button id="btn-replay-mg" class="primary-btn" style="margin-top:6px;">🔄 Intentar de nuevo</button>
        </div>
      `;

      document.getElementById("btn-replay-mg").addEventListener("click", () => {
        if (window.AudioFX) AudioFX.tap();
        mountGame(gameId, container, options);
      });
    }

    // Cuenta atrás visual 3 - 2 - 1 (#9)
    let count = 3;
    container.innerHTML = `
      <div class="countdown-screen">
        <span class="stage-kicker">${isMaestro ? "🔥 DIFICULTAD MAESTRO" : "🌱 DIFICULTAD APRENDIZ"}</span>
        <div class="countdown-num" id="mg-countdown-val">3</div>
        <p class="mg-instruction">Meta mínima para ganar: <strong>${minScore} pts</strong></p>
      </div>
    `;
    if (window.AudioFX) AudioFX.note(440);

    const cdTimer = setInterval(() => {
      count -= 1;
      const el = document.getElementById("mg-countdown-val");
      if (count > 0) {
        if (el) el.textContent = count;
        if (window.AudioFX) AudioFX.note(440);
      } else {
        clearInterval(cdTimer);
        if (window.AudioFX) AudioFX.note(659.25);
        if (gameId === "cosecha") runCosechaGame(container, finishGame, isMaestro, minScore);
        else if (gameId === "infusion") runInfusionGame(container, finishGame, isMaestro, minScore);
        else if (gameId === "malestar") runMalestarGame(container, finishGame, isMaestro, minScore);
        else if (gameId === "equilibrio") runEquilibrioGame(container, finishGame, isMaestro);
        else if (gameId === "cima_duelo") runCimaDueloGame(container, finishGame, isMaestro, minScore);
      }
    }, 680);

    activeCleanup = () => clearInterval(cdTimer);
  }

  // =========================================================
  // MINIJUEGO 1: COSECHA O PODA (3 vidas, pierdes si tocas esporas o dejas marchitar brotes)
  // =========================================================
  function runCosechaGame(container, finishGame, isMaestro, minScore) {
    let timeLeft = 20;
    let lives = 3;
    let score = 0;
    const goodIcons = ["🌿", "🌼", "🍃", "🌸"];
    const badIcons = ["🍄", "🕷️", "🥀"];
    const spawnMs = isMaestro ? 360 : 460;
    const lifeMs = isMaestro ? 820 : 980;

    container.innerHTML = `
      <div class="mg-hud">
        <span>Vidas: <strong id="mg1-lives">❤️❤️❤️</strong></span>
        <span>Meta: <strong>${minScore}</strong></span>
        <span>Pts: <strong id="mg1-score">0</strong> (<strong id="mg1-time">20s</strong>)</span>
      </div>
      <p class="mg-instruction">¡Cosecha <strong>brotes sanos</strong> antes de que se marchiten y evita esporas!</p>
      <div class="garden-grid-3x3">
        ${Array.from({ length: 9 }, (_, i) => `<button class="garden-plot" data-idx="${i}"></button>`).join("")}
      </div>
    `;

    const plots = Array.from(container.querySelectorAll(".garden-plot"));
    const slotTypes = new Array(9).fill(null);
    const slotTimers = new Array(9).fill(null);

    function loseLife(reasonText) {
      lives -= 1;
      if (window.AudioFX) AudioFX.error();
      setCatReaction(reasonText);
      const el = document.getElementById("mg1-lives");
      if (el) el.textContent = "❤️".repeat(Math.max(0, lives)) || "💔";
      if (lives <= 0) {
        finishGame(false, score, 160, "El jardín fue invadido por la plaga");
      }
    }

    function clearSlot(idx) {
      if (slotTimers[idx]) {
        clearTimeout(slotTimers[idx]);
        slotTimers[idx] = null;
      }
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
          document.getElementById("mg1-score").textContent = score;
          if (window.AudioFX) AudioFX.tap();
          setCatReaction("«¡Brote puro recolectado!»", true);
          clearSlot(idx);
        } else {
          score = Math.max(0, score - 15);
          document.getElementById("mg1-score").textContent = score;
          clearSlot(idx);
          loseLife("«¡Cuidado! Tocaste una espora venenosa.»");
        }
      });
    });

    const spawnInterval = setInterval(() => {
      const empty = slotTypes.map((v, i) => (v === null ? i : -1)).filter(i => i !== -1);
      if (empty.length === 0) return;

      const idx = empty[Math.floor(Math.random() * empty.length)];
      const isGood = Math.random() < (isMaestro ? 0.56 : 0.62);
      slotTypes[idx] = isGood ? "good" : "bad";
      plots[idx].textContent = isGood
        ? goodIcons[Math.floor(Math.random() * goodIcons.length)]
        : badIcons[Math.floor(Math.random() * badIcons.length)];
      plots[idx].classList.add(isGood ? "good" : "bad");

      slotTimers[idx] = setTimeout(() => {
        const wasGood = slotTypes[idx] === "good";
        clearSlot(idx);
        if (wasGood && lives > 0) {
          loseLife("«¡Se marchitó un brote sin recoger!»");
        }
      }, lifeMs);
    }, spawnMs);

    const clockInterval = setInterval(() => {
      timeLeft -= 1;
      const el = document.getElementById("mg1-time");
      if (el) el.textContent = `${timeLeft}s`;
      if (timeLeft <= 0) {
        const won = score >= minScore;
        finishGame(won, score, 160, won ? "¡Cosecha Magistral Completada!" : "Cosecha insuficiente");
      }
    }, 1000);

    activeCleanup = () => {
      clearInterval(spawnInterval);
      clearInterval(clockInterval);
      slotTimers.forEach(t => t && clearTimeout(t));
    };
  }

  // =========================================================
  // MINIJUEGO 2: PREPARA LA INFUSIÓN (Memoria estricta: 2 fallos = derrota)
  // =========================================================
  function runInfusionGame(container, finishGame, isMaestro) {
    const herbs = [
      { id: 0, name: "Menta", emoji: "🌿", freq: 392.0 },
      { id: 1, name: "Manzanilla", emoji: "🌼", freq: 440.0 },
      { id: 2, name: "Hibisco", emoji: "🌺", freq: 523.25 },
      { id: 3, name: "Miel Ámbar", emoji: "🍯", freq: 659.25 }
    ];

    let round = 1;
    const totalRounds = 3;
    let lives = 2;
    let sequence = [];
    let playerStep = 0;
    let inputLocked = true;
    let score = 0;
    let stepTimers = [];
    const flashStepMs = isMaestro ? 430 : 540;

    container.innerHTML = `
      <div class="mg-hud">
        <span>Vidas: <strong id="mg2-lives">❤️❤️</strong></span>
        <span>Receta: <strong id="mg2-round">1 / 3</strong></span>
        <span>Pts: <strong id="mg2-score">0</strong></span>
      </div>
      <p class="mg-instruction" id="mg2-status">Observa atentamente la fórmula...</p>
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
      const t = setTimeout(() => pad.classList.remove("lit"), Math.round(flashStepMs * 0.6));
      stepTimers.push(t);
    }

    function playRound() {
      inputLocked = true;
      setPadsDisabled(true);
      playerStep = 0;
      document.getElementById("mg2-round").textContent = `${round} / ${totalRounds}`;
      statusEl.textContent = "Memoriza el orden exacto de la Guardiana...";

      const length = (isMaestro ? 4 : 3) + (round - 1); // Aprendiz: 3-4-5 | Maestro: 4-5-6
      sequence = Array.from({ length }, () => Math.floor(Math.random() * 4));

      sequence.forEach((herbId, idx) => {
        const t = setTimeout(() => flashPad(herbId), 500 + idx * flashStepMs);
        stepTimers.push(t);
      });

      const endT = setTimeout(() => {
        inputLocked = false;
        setPadsDisabled(false);
        statusEl.textContent = "¡Tu turno! Repite la secuencia sin fallar.";
      }, 580 + sequence.length * flashStepMs);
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
            setCatReaction("«¡Aroma puro! Infusión destilada.»", true);

            if (round >= totalRounds) {
              const t = setTimeout(() => finishGame(true, score, 150, "¡3 Infusiones Magistrales Destiladas!"), 450);
              stepTimers.push(t);
            } else {
              round += 1;
              statusEl.textContent = "¡Correcto! Preparando siguiente fórmula...";
              const t = setTimeout(playRound, 850);
              stepTimers.push(t);
            }
          }
        } else {
          inputLocked = true;
          setPadsDisabled(true);
          lives -= 1;
          if (window.AudioFX) AudioFX.error();
          const livesEl = document.getElementById("mg2-lives");
          if (livesEl) livesEl.textContent = "❤️".repeat(Math.max(0, lives)) || "💔";

          if (lives <= 0) {
            setCatReaction("«¡Se echó a perder la caldera!»");
            const t = setTimeout(() => finishGame(false, score, 150, "Mezcla alquímica inestable"), 450);
            stepTimers.push(t);
          } else {
            setCatReaction("«¡Última oportunidad! Observa de nuevo.»");
            statusEl.textContent = "Ingrediente erróneo. ¡Te queda 1 vida!";
            const t = setTimeout(playRound, 950);
            stepTimers.push(t);
          }
        }
      });
    });

    playRound();
    activeCleanup = () => stepTimers.forEach(t => clearTimeout(t));
  }

  // =========================================================
  // MINIJUEGO 3: FRENO AL MALESTAR (Oleadas veloces de esporas hacia el brote)
  // =========================================================
  function runMalestarGame(container, finishGame, isMaestro, minScore) {
    let timeLeft = 22;
    let lives = 3;
    let score = 0;
    let entities = [];
    const threatIcons = ["☁️", "🦠", "🌑"];
    const spawnMs = isMaestro ? 460 : 580;

    container.innerHTML = `
      <div class="mg-hud">
        <span>Vidas: <strong id="mg3-lives">❤️❤️❤️</strong></span>
        <span>Meta: <strong>${minScore}</strong></span>
        <span>Pts: <strong id="mg3-score">0</strong> (<strong id="mg3-time">22s</strong>)</span>
      </div>
      <p class="mg-instruction">Disipa las <strong>nubes oscuras</strong> antes de que toquen el brote.</p>
      <div class="defense-arena" id="mg3-arena">
        <div class="sacred-sprout">🌱</div>
      </div>
    `;

    const arena = document.getElementById("mg3-arena");

    function spawnThreat() {
      const angle = Math.random() * Math.PI * 2;
      const startX = 50 + Math.cos(angle) * 53;
      const startY = 50 + Math.sin(angle) * 53;

      const el = document.createElement("button");
      el.className = "arena-entity threat";
      el.textContent = threatIcons[Math.floor(Math.random() * threatIcons.length)];
      el.style.left = `${startX}%`;
      el.style.top = `${startY}%`;

      const baseSpeed = isMaestro ? 0.92 : 0.72;
      const item = { x: startX, y: startY, speed: baseSpeed + Math.random() * 0.45, el, dead: false };

      el.addEventListener("pointerdown", (e) => {
        e.stopPropagation();
        if (item.dead) return;
        item.dead = true;
        el.remove();
        score += 10;
        document.getElementById("mg3-score").textContent = score;
        if (window.AudioFX) AudioFX.tap();
        setCatReaction("«¡Malestar neutralizado!»", true);
      });

      arena.appendChild(el);
      entities.push(item);
    }

    const spawnTimer = setInterval(spawnThreat, spawnMs);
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
          setCatReaction("«¡Miau! El brote recibió un impacto.»");
          const livesEl = document.getElementById("mg3-lives");
          if (livesEl) livesEl.textContent = "❤️".repeat(Math.max(0, lives)) || "💔";
          if (lives <= 0) {
            finishGame(false, score, 180, "El brote sucumbió a la niebla oscura");
          }
        } else {
          item.x += (dx / dist) * item.speed;
          item.y += (dy / dist) * item.speed;
          item.el.style.left = `${item.x}%`;
          item.el.style.top = `${item.y}%`;
        }
      });
      entities = entities.filter(e => !e.dead);
    }, 28);

    const clockTimer = setInterval(() => {
      timeLeft -= 1;
      const el = document.getElementById("mg3-time");
      if (el) el.textContent = `${timeLeft}s`;
      if (timeLeft <= 0) {
        const won = score >= minScore;
        finishGame(won, score, 180, won ? "¡Brote Protegido con Éxito!" : "Defensa insuficiente");
      }
    }, 1000);

    activeCleanup = () => {
      clearInterval(spawnTimer);
      clearInterval(moveTimer);
      clearInterval(clockTimer);
    };
  }

  // =========================================================
  // MINIJUEGO 4: EQUILIBRIO EN EL REINO (3 pulsos áureos estrechos, solo 2 fallos)
  // =========================================================
  function runEquilibrioGame(container, finishGame, isMaestro) {
    const phases = isMaestro
      ? [
          { label: "FASE I — MACERACIÓN INTENSA", width: 14, speed: 2.25 },
          { label: "FASE II — EVAPORACIÓN CRÍTICA", width: 9.5, speed: 3.05 },
          { label: "FASE III — QUINTAESENCIA PURA", width: 6.2, speed: 3.9 }
        ]
      : [
          { label: "FASE I — MACERACIÓN", width: 18, speed: 1.75 },
          { label: "FASE II — EVAPORACIÓN", width: 12, speed: 2.45 },
          { label: "FASE III — QUINTAESENCIA", width: 7.8, speed: 3.15 }
        ];

    let phaseIdx = 0;
    let attemptsLeft = 2;
    let needlePos = 10;
    let dir = 1;
    let zoneStart = 38;

    container.innerHTML = `
      <div class="mg-hud">
        <span>Intentos: <strong id="mg4-lives">🔥🔥</strong></span>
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
      zoneStart = 16 + Math.random() * (68 - cfg.width);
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
    }, 18);

    document.getElementById("mg4-strike-btn").addEventListener("click", () => {
      const cfg = phases[phaseIdx];
      const hit = needlePos >= zoneStart && needlePos <= (zoneStart + cfg.width);

      if (hit) {
        if (window.AudioFX) AudioFX.equip();
        setCatReaction("«¡Precisión quirúrgica!»", true);
        phaseIdx += 1;
        if (phaseIdx >= phases.length) {
          finishGame(true, 100 + attemptsLeft * 15, 130, "¡Quintaesencia Destilada!");
        } else {
          setupPhase();
        }
      } else {
        attemptsLeft -= 1;
        if (window.AudioFX) AudioFX.error();
        setCatReaction("«¡Se quemó la muestra! Pulso erróneo.»");
        document.getElementById("mg4-lives").textContent = "🔥".repeat(Math.max(0, attemptsLeft)) || "💨";
        if (attemptsLeft <= 0) {
          finishGame(false, phaseIdx * 35, 130, "El alambique estalló en humo");
        }
      }
    });

    activeCleanup = () => clearInterval(loop);
  }

  // =========================================================
  // MINIJUEGO 5 (EXCLUSIVO PASO 8/8): DUELO EN LA CIMA
  // =========================================================
  function runCimaDueloGame(container, finishGame, isMaestro, minScore) {
    let timeLeft = 25;
    let lives = 3;
    let score = 0;
    const spawnMs = isMaestro ? 340 : 420;
    const stayMs = isMaestro ? 950 : 1150;

    container.innerHTML = `
      <div class="mg-hud">
        <span>Vidas: <strong id="mg5-lives">❤️❤️❤️</strong></span>
        <span>Meta: <strong>${minScore}</strong></span>
        <span>Pts: <strong id="mg5-score">0</strong> (<strong id="mg5-time">25s</strong>)</span>
      </div>
      <p class="mg-instruction">Recoge <strong>Elixires (🧪)</strong> y purifica <strong>Esporas (🌑)</strong>. ¡Calavera (☠️) quita vida!</p>
      <div class="defense-arena" id="mg5-arena">
        <div class="sacred-sprout">👑</div>
      </div>
    `;

    const arena = document.getElementById("mg5-arena");

    function spawnItem() {
      const roll = Math.random();
      let kind = "elixir";
      let icon = "🧪";
      if (roll < 0.38) { kind = "elixir"; icon = "🧪"; }
      else if (roll < 0.72) { kind = "threat"; icon = "🌑"; }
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
          lives -= 1;
          if (window.AudioFX) AudioFX.error();
          setCatReaction("«¡Miau! Tocaste un frasco envenenado.»");
          const lEl = document.getElementById("mg5-lives");
          if (lEl) lEl.textContent = "❤️".repeat(Math.max(0, lives)) || "💔";
          if (lives <= 0) {
            finishGame(false, score, 180, "Derrotado en la Cima de IsloTÉ");
            return;
          }
        } else {
          score += kind === "elixir" ? 15 : 10;
          if (window.AudioFX) AudioFX.tap();
          setCatReaction("«¡Armonía suprema!»", true);
        }
        document.getElementById("mg5-score").textContent = score;
      });

      arena.appendChild(el);

      setTimeout(() => {
        if (!item.dead) {
          item.dead = true;
          el.remove();
        }
      }, stayMs);
    }

    const spawnTimer = setInterval(spawnItem, spawnMs);
    const clockTimer = setInterval(() => {
      timeLeft -= 1;
      const el = document.getElementById("mg5-time");
      if (el) el.textContent = `${timeLeft}s`;
      if (timeLeft <= 0) {
        const won = score >= minScore;
        finishGame(won, score, 180, won ? "¡Maestro Supremo de la Cima!" : "Faltó armonía en la Cima");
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

    // Selector de dificultad (#8)
    document.querySelectorAll(".diff-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        AudioFX.tap();
        AppState.setDifficulty(btn.dataset.diff);
        render();
      });
    });

    render();
  }

  return { init, render, mountGame };
})();