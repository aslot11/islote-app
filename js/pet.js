window.PetModule = (function () {
  let decayTimer = null;
  let decayIndex = 0;

  // Variables para caricias gestuales (#3)
  let isRubbing = false;
  let lastRubX = 0;
  let lastRubY = 0;
  let rubAccum = 0;
  let sessionRubPoints = 0;

  const CAT_FALLBACK_SVG = `
    <svg viewBox="0 0 200 200" class="cat-svg" aria-label="Gato de IsloTÉ">
      <polygon points="45,75 60,25 90,60" fill="#262b30" />
      <polygon points="155,75 140,25 110,60" fill="#262b30" />
      <polygon points="55,68 63,36 82,58" fill="#c98a9e" />
      <polygon points="145,68 137,36 118,58" fill="#c98a9e" />
      <ellipse cx="100" cy="115" rx="62" ry="56" fill="#262b30" />
      <g class="cat-eye-blink">
        <circle cx="77" cy="105" r="9" fill="#d4af37" />
        <circle cx="123" cy="105" r="9" fill="#d4af37" />
        <circle cx="77" cy="105" r="4" fill="#111" />
        <circle cx="123" cy="105" r="4" fill="#111" />
      </g>
      <polygon points="95,120 105,120 100,126" fill="#e5989b" />
      <path d="M90,130 Q100,138 110,130" stroke="#f3efe6" stroke-width="2.5" fill="none" stroke-linecap="round" />
    </svg>
  `;

  function getDisplayName() {
    const n = AppState.get().pet.name;
    return n && n.length > 0 ? n : "Tu compañero";
  }

  function renderCatImage(outfitObj) {
    const baseLayer = document.getElementById("pet-base-layer");
    const badgeLayer = document.getElementById("pet-outfit-layer");
    badgeLayer.innerHTML = "";

    const targetSrc = (outfitObj && outfitObj.asset) ? outfitObj.asset : "assets/pet/gato_base.png";
    const img = document.createElement("img");
    img.src = targetSrc;
    img.alt = getDisplayName();
    img.className = "pet-asset-img";

    img.onerror = () => {
      if (targetSrc !== "assets/pet/gato_base.png") {
        const baseFallback = document.createElement("img");
        baseFallback.src = "assets/pet/gato_base.png";
        baseFallback.className = "pet-asset-img";
        baseFallback.onerror = () => { baseLayer.innerHTML = CAT_FALLBACK_SVG; };
        baseLayer.innerHTML = "";
        baseLayer.appendChild(baseFallback);
      } else {
        baseLayer.innerHTML = CAT_FALLBACK_SVG;
      }
      if (outfitObj && outfitObj.id !== "none") {
        badgeLayer.innerHTML = `<div class="outfit-badge-visual">${outfitObj.icon}</div>`;
      }
    };

    baseLayer.innerHTML = "";
    baseLayer.appendChild(img);
  }

  function applyStageTheme(bgId) {
    const stageCard = document.getElementById("pet-stage-card");
    const kicker = document.getElementById("stage-location-label");
    const bgObj = IsloteData.BACKGROUNDS.find(b => b.id === bgId) || IsloteData.BACKGROUNDS[0];

    stageCard.classList.remove("theme-default", "theme-claro", "theme-nocturno", "theme-salon");
    stageCard.classList.add(`theme-${bgObj.id}`);
    if (kicker) kicker.textContent = bgObj.kicker;
  }

  function playPetAnimation(animClass) {
    const box = document.getElementById("pet-stage-box");
    box.classList.remove("equip-pop", "anim-sip", "anim-sleep", "anim-purr");
    void box.offsetWidth;
    box.classList.add(animClass);
  }

  function spawnParticles(emojis, customCoords = null) {
    const layer = document.getElementById("pet-particles-layer");
    if (!layer) return;

    emojis.forEach((symbol, i) => {
      const span = document.createElement("span");
      span.className = "pet-particle";
      span.textContent = symbol;
      if (customCoords) {
        span.style.left = `${customCoords.x + (Math.random() * 26 - 13)}px`;
        span.style.top = `${customCoords.y + (Math.random() * 20 - 10)}px`;
      } else {
        span.style.left = `${22 + i * 24}%`;
        span.style.top = `${35 + (i % 2) * 15}%`;
      }
      span.style.animationDelay = `${i * 0.06}s`;
      layer.appendChild(span);
      setTimeout(() => span.remove(), 1150);
    });
  }

  function evaluatePetState(pet, forceCustomMood = false) {
    const box = document.getElementById("pet-stage-box");
    const bubble = document.getElementById("pet-need-bubble");
    const moodEl = document.getElementById("pet-mood-text");
    const catName = getDisplayName();

    const lowest = Math.min(pet.hunger, pet.energy, pet.happiness);
    box.classList.remove("state-calm", "state-needy", "state-radiant");

    if (lowest < 35) {
      box.classList.add("state-needy");
      bubble.classList.remove("hidden");
      if (pet.hunger === lowest) {
        bubble.textContent = "🍵";
        if (!forceCustomMood) moodEl.textContent = `«${catName} maúlla suavemente... necesita una infusión tibia.»`;
      } else if (pet.energy === lowest) {
        bubble.textContent = "💤";
        if (!forceCustomMood) moodEl.textContent = `«${catName} bosteza largo... le vendría bien descansar.»`;
      } else {
        bubble.textContent = "💛";
        if (!forceCustomMood) moodEl.textContent = `«${catName} busca tu mano pidiendo caricias.»`;
      }
    } else if (pet.hunger >= 75 && pet.energy >= 75 && pet.happiness >= 75) {
      box.classList.add("state-radiant");
      bubble.classList.add("hidden");
      if (!forceCustomMood) moodEl.textContent = `«${catName} irradia vitalidad botánica y ronronea feliz.»`;
    } else {
      box.classList.add("state-calm");
      bubble.classList.add("hidden");
      if (!forceCustomMood) moodEl.textContent = `«${catName} observa atento el invernadero.»`;
    }
  }

  function renderStreak() {
    const info = AppState.checkDailyStreak();
    document.getElementById("streak-days-label").textContent = `Racha: ${info.count} ${info.count === 1 ? "día" : "días"}`;
    const btn = document.getElementById("btn-daily-chest");
    if (info.claimedToday) {
      btn.textContent = "✅ Cofre recogido";
      btn.className = "secondary-btn streak-btn";
      btn.disabled = true;
    } else {
      btn.textContent = `🎁 Cofre (+${info.reward} 🪙)`;
      btn.className = "primary-btn streak-btn";
      btn.disabled = false;
    }
  }

  function render(forceCustomMood = false) {
    const s = AppState.get();
    const { hunger, energy, happiness, name } = s.pet;

    document.getElementById("pet-name-display").textContent = name ? name : "Bautizar gato";

    document.getElementById("val-hunger").textContent = `${hunger}%`;
    document.getElementById("bar-hunger").style.width = `${hunger}%`;
    document.getElementById("metric-hunger").classList.toggle("low-stat", hunger < 35);

    document.getElementById("val-energy").textContent = `${energy}%`;
    document.getElementById("bar-energy").style.width = `${energy}%`;
    document.getElementById("metric-energy").classList.toggle("low-stat", energy < 35);

    document.getElementById("val-happiness").textContent = `${happiness}%`;
    document.getElementById("bar-happiness").style.width = `${happiness}%`;
    document.getElementById("metric-happiness").classList.toggle("low-stat", happiness < 35);

    document.querySelectorAll(".action-btn").forEach(btn => {
      const cfg = IsloteData.CARE_COSTS[btn.dataset.care];
      if (cfg) btn.classList.toggle("cant-afford", s.coins < cfg.cost);
    });

    renderStreak();
    applyStageTheme(s.pet.equippedBackground || "default");
    evaluatePetState(s.pet, forceCustomMood);

    const outfitObj = IsloteData.OUTFITS.find(o => o.id === s.pet.equippedOutfit);
    renderCatImage(outfitObj);
    renderWardrobe();
    renderShop();
  }

  function renderWardrobe() {
    const s = AppState.get();
    const grid = document.getElementById("wardrobe-grid");
    grid.innerHTML = IsloteData.OUTFITS.map(item => {
      const unlocked = s.qrStepsCompleted >= item.unlockStep;
      const equipped = s.pet.equippedOutfit === item.id;
      return `
        <button class="outfit-item ${unlocked ? "" : "locked"} ${equipped ? "equipped" : ""}"
                data-outfit="${item.id}" ${unlocked ? "" : "disabled"}>
          <span class="outfit-icon">${unlocked ? item.icon : "🔒"}</span>
          <span>${unlocked ? item.name : `Paso ${item.unlockStep}`}</span>
        </button>
      `;
    }).join("");

    grid.querySelectorAll(".outfit-item:not(.locked)").forEach(btn => {
      btn.addEventListener("click", () => {
        AppState.updatePet({ equippedOutfit: btn.dataset.outfit });
        AudioFX.equip();
        playPetAnimation("equip-pop");
        spawnParticles(["✨", "🌿", "✨"]);
        render();
        showToast("Prenda equipada en tu gato");
      });
    });
  }

  function renderShop() {
    const s = AppState.get();
    const elixirsGrid = document.getElementById("shop-elixirs-grid");
    elixirsGrid.innerHTML = IsloteData.ELIXIRS.map(elx => {
      const canAfford = s.coins >= elx.price;
      return `
        <div class="shop-item-card">
          <div class="shop-item-info">
            <div class="shop-item-icon">${elx.icon}</div>
            <div>
              <div class="shop-item-title">${elx.name}</div>
              <div class="shop-item-desc">${elx.desc}</div>
            </div>
          </div>
          <button class="${canAfford ? "primary-btn" : "secondary-btn"} shop-buy-btn" data-elixir="${elx.id}">
            ${elx.price} 🪙
          </button>
        </div>
      `;
    }).join("");

    elixirsGrid.querySelectorAll("button[data-elixir]").forEach(btn => {
      btn.addEventListener("click", () => {
        const elx = IsloteData.ELIXIRS.find(e => e.id === btn.dataset.elixir);
        if (!elx) return;
        if (!AppState.spendCoins(elx.price)) {
          AudioFX.error();
          shakeCoinsHUD();
          showToast(`Necesitas ${elx.price} 🪙 para este elixir`);
          return;
        }
        AudioFX.buy();
        AppState.updatePet(elx.effect);
        playPetAnimation("anim-sip");
        spawnParticles(["✨", elx.icon, "💛"]);
        document.getElementById("pet-mood-text").textContent = `«¡${elx.name}! ${getDisplayName()} rebosa energía.»`;
        render(true);
        showToast(`${elx.name} aplicado`);
      });
    });

    const bgGrid = document.getElementById("shop-backgrounds-grid");
    bgGrid.innerHTML = IsloteData.BACKGROUNDS.map(bg => {
      const owned = s.pet.unlockedBackgrounds.includes(bg.id);
      const equipped = s.pet.equippedBackground === bg.id;
      const canAfford = s.coins >= bg.price;

      let btnLabel = `${bg.price} 🪙`;
      let btnClass = canAfford ? "primary-btn" : "secondary-btn";
      if (equipped) { btnLabel = "Activo"; btnClass = "secondary-btn"; }
      else if (owned) { btnLabel = "Usar"; btnClass = "secondary-btn"; }

      return `
        <div class="shop-item-card ${equipped ? "equipped-bg" : ""}">
          <div class="shop-item-info">
            <div class="shop-item-icon">${bg.icon}</div>
            <div>
              <div class="shop-item-title">${bg.name}</div>
              <div class="shop-item-desc">${bg.desc}</div>
            </div>
          </div>
          <button class="${btnClass} shop-buy-btn" data-bg="${bg.id}" ${equipped ? "disabled" : ""}>
            ${btnLabel}
          </button>
        </div>
      `;
    }).join("");

    bgGrid.querySelectorAll("button[data-bg]:not([disabled])").forEach(btn => {
      btn.addEventListener("click", () => {
        const bg = IsloteData.BACKGROUNDS.find(b => b.id === btn.dataset.bg);
        if (!bg) return;
        const owned = AppState.get().pet.unlockedBackgrounds.includes(bg.id);
        if (owned) {
          AppState.equipBackground(bg.id);
          AudioFX.equip();
          spawnParticles(["✨", bg.icon]);
          render();
          showToast(`Escenario: ${bg.name}`);
        } else {
          if (!AppState.spendCoins(bg.price)) {
            AudioFX.error();
            shakeCoinsHUD();
            showToast(`Necesitas ${bg.price} 🪙`);
            return;
          }
          AppState.unlockBackground(bg.id);
          AudioFX.buy();
          spawnParticles(["✨", bg.icon, "🌿"]);
          render();
          showToast(`¡${bg.name} desbloqueado!`);
        }
      });
    });
  }

  function shakeCoinsHUD() {
    const coinPill = document.getElementById("hud-coins").closest(".hud-pill");
    if (!coinPill) return;
    coinPill.classList.remove("shake-error");
    void coinPill.offsetWidth;
    coinPill.classList.add("shake-error");
  }

  function setupGesturePetting() {
    const stageBox = document.getElementById("pet-stage-box");

    stageBox.addEventListener("pointerdown", (e) => {
      isRubbing = true;
      lastRubX = e.clientX;
      lastRubY = e.clientY;
      rubAccum = 0;
      sessionRubPoints = 0;
      AudioFX.purrSoft();
      playPetAnimation("anim-purr");
    });

    stageBox.addEventListener("pointermove", (e) => {
      if (!isRubbing) return;
      const dist = Math.hypot(e.clientX - lastRubX, e.clientY - lastRubY);
      lastRubX = e.clientX;
      lastRubY = e.clientY;
      rubAccum += dist;

      // Cada 36px de caricia deslizando el dedo dispara ronroneo + vibración (#3 y #10)
      if (rubAccum >= 36) {
        rubAccum = 0;
        AudioFX.purrSoft();
        const rect = stageBox.getBoundingClientRect();
        spawnParticles(["💛", "🐾"], { x: e.clientX - rect.left, y: e.clientY - rect.top });
        document.getElementById("pet-mood-text").textContent = `«Purrrrr... ${getDisplayName()} disfruta tus caricias.»`;

        if (sessionRubPoints < 8) {
          sessionRubPoints += 1;
          AppState.updatePet({ happiness: AppState.get().pet.happiness + 1 });
          render(true);
        }
      }
    });

    const endRub = () => { isRubbing = false; };
    stageBox.addEventListener("pointerup", endRub);
    stageBox.addEventListener("pointercancel", endRub);
  }

  function setupNameModal() {
    const modal = document.getElementById("pet-name-modal");
    const input = document.getElementById("pet-name-input");

    document.getElementById("btn-edit-pet-name").addEventListener("click", () => {
      AudioFX.tap();
      input.value = AppState.get().pet.name || "";
      modal.classList.remove("hidden");
      setTimeout(() => input.focus(), 80);
    });

    document.getElementById("btn-close-name-modal").addEventListener("click", () => {
      modal.classList.add("hidden");
    });

    document.getElementById("pet-name-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const val = input.value.trim();
      if (!val) return;
      AppState.setPetName(val);
      AudioFX.equip();
      modal.classList.add("hidden");
      render();
      showToast(`🐾 ¡Bienvenido al invernadero, ${val}!`);
    });
  }

  function startLiveDecay() {
    if (decayTimer) clearInterval(decayTimer);
    decayTimer = setInterval(() => {
      const s = AppState.get();
      const keys = ["hunger", "energy", "happiness"];
      const key = keys[decayIndex % keys.length];
      decayIndex += 1;
      if (s.pet[key] > 10) {
        AppState.updatePet({ [key]: s.pet[key] - 1 });
        render();
      }
    }, 15000);
  }

  function init() {
    AppState.applyOfflineDecay();
    setupGesturePetting();
    setupNameModal();

    // Cofre diario de racha (#2)
    document.getElementById("btn-daily-chest").addEventListener("click", () => {
      const res = AppState.claimDailyChest();
      if (!res.ok) return;
      AudioFX.trumpet();
      spawnParticles(["🪙", "✨", "🌿", "👑"]);
      render();
      showToast(`🎁 ¡Racha día ${res.count}! +${res.reward} 🪙 recibidas`);
    });

    // Subpestañas Armario / Tienda
    document.querySelectorAll(".subtab-btn").forEach(tabBtn => {
      tabBtn.addEventListener("click", () => {
        AudioFX.tap();
        document.querySelectorAll(".subtab-btn").forEach(b => b.classList.remove("active"));
        document.querySelectorAll(".subpanel").forEach(p => p.classList.add("hidden"));
        tabBtn.classList.add("active");
        document.getElementById(`subpanel-${tabBtn.dataset.subtab}`).classList.remove("hidden");
      });
    });

    // Botones de cuidado con coste
    document.querySelectorAll(".action-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        const type = btn.dataset.care;
        const cfg = IsloteData.CARE_COSTS[type];
        if (!cfg) return;

        if (!AppState.spendCoins(cfg.cost)) {
          AudioFX.error();
          shakeCoinsHUD();
          spawnParticles(["😿", "🪙"]);
          showToast(`Necesitas ${cfg.cost} 🪙. ¡Gana monedas en Juegos!`);
          return;
        }

        const s = AppState.get();
        const catName = getDisplayName();
        AudioFX.coin();
        setTimeout(() => AudioFX.purr(), 120);

        AppState.updatePet({
          hunger: s.pet.hunger + cfg.hunger,
          energy: s.pet.energy + cfg.energy,
          happiness: s.pet.happiness + cfg.happiness
        });

        const moodEl = document.getElementById("pet-mood-text");
        if (type === "feed") {
          playPetAnimation("anim-sip");
          spawnParticles(["🍵", "🌿", "✨"]);
          moodEl.textContent = `«Mmm... ${catName} bebe su infusión tibia de IsloTÉ.»`;
        } else if (type === "rest") {
          playPetAnimation("anim-sleep");
          spawnParticles(["💤", "🌙", "✨"]);
          moodEl.textContent = `«Zzz... ${catName} descansa entre hojas aromáticas.»`;
        } else if (type === "pet") {
          playPetAnimation("anim-purr");
          spawnParticles(["💛", "🐾", "✨"]);
          moodEl.textContent = `«Purrrr... ${catName} adora tus mimos botánicos.»`;
        }

        render(true);
      });
    });

    render();
    startLiveDecay();
  }

  return { init, render, getDisplayName };
})();