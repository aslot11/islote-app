window.PetModule = (function () {
  let decayTimer = null;
  let decayIndex = 0;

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

  function renderCatImage(outfitObj) {
    const baseLayer = document.getElementById("pet-base-layer");
    const badgeLayer = document.getElementById("pet-outfit-layer");
    badgeLayer.innerHTML = "";

    const targetSrc = (outfitObj && outfitObj.asset) ? outfitObj.asset : "assets/pet/gato_base.png";
    const img = document.createElement("img");
    img.src = targetSrc;
    img.alt = outfitObj ? `Gato con ${outfitObj.name}` : "Gato de IsloTÉ";
    img.className = "pet-asset-img";

    img.onerror = () => {
      if (targetSrc !== "assets/pet/gato_base.png") {
        const baseFallback = document.createElement("img");
        baseFallback.src = "assets/pet/gato_base.png";
        baseFallback.className = "pet-asset-img";
        baseFallback.onerror = () => {
          baseLayer.innerHTML = CAT_FALLBACK_SVG;
        };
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

  function spawnParticles(emojis) {
    const layer = document.getElementById("pet-particles-layer");
    if (!layer) return;

    emojis.forEach((symbol, i) => {
      const span = document.createElement("span");
      span.className = "pet-particle";
      span.textContent = symbol;
      span.style.left = `${22 + i * 24}%`;
      span.style.top = `${35 + (i % 2) * 15}%`;
      span.style.animationDelay = `${i * 0.08}s`;
      layer.appendChild(span);
      setTimeout(() => span.remove(), 1250);
    });
  }

  function evaluatePetState(pet, forceCustomMood = false) {
    const box = document.getElementById("pet-stage-box");
    const bubble = document.getElementById("pet-need-bubble");
    const moodEl = document.getElementById("pet-mood-text");

    const lowest = Math.min(pet.hunger, pet.energy, pet.happiness);
    box.classList.remove("state-calm", "state-needy", "state-radiant");

    if (lowest < 35) {
      box.classList.add("state-needy");
      bubble.classList.remove("hidden");
      if (pet.hunger === lowest) {
        bubble.textContent = "🍵";
        if (!forceCustomMood) moodEl.textContent = "«Maúlla suavemente... necesita una infusión tibia.»";
      } else if (pet.energy === lowest) {
        bubble.textContent = "💤";
        if (!forceCustomMood) moodEl.textContent = "«Bosteza largo... le vendría bien descansar.»";
      } else {
        bubble.textContent = "💛";
        if (!forceCustomMood) moodEl.textContent = "«Busca tu mano con la cabeza pidiendo mimos.»";
      }
    } else if (pet.hunger >= 75 && pet.energy >= 75 && pet.happiness >= 75) {
      box.classList.add("state-radiant");
      bubble.classList.add("hidden");
      if (!forceCustomMood) moodEl.textContent = "«Irradia vitalidad botánica y ronronea feliz.»";
    } else {
      box.classList.add("state-calm");
      bubble.classList.add("hidden");
      if (!forceCustomMood) moodEl.textContent = "«Tu compañero botánico observa el invernadero.»";
    }
  }

  function render(forceCustomMood = false) {
    const s = AppState.get();
    const { hunger, energy, happiness } = s.pet;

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

    // 1. Elixires especiales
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
          <button class="${canAfford ? "primary-btn" : "secondary-btn"} shop-buy-btn"
                  data-elixir="${elx.id}">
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
        document.getElementById("pet-mood-text").textContent = `«¡${elx.name}! Tu gato rebosa energía.»`;
        render(true);
        showToast(`${elx.name} aplicado`);
      });
    });

    // 2. Escenarios desbloqueables
    const bgGrid = document.getElementById("shop-backgrounds-grid");
    bgGrid.innerHTML = IsloteData.BACKGROUNDS.map(bg => {
      const owned = s.pet.unlockedBackgrounds.includes(bg.id);
      const equipped = s.pet.equippedBackground === bg.id;
      const canAfford = s.coins >= bg.price;

      let btnLabel = `${bg.price} 🪙`;
      let btnClass = canAfford ? "primary-btn" : "secondary-btn";
      if (equipped) {
        btnLabel = "Activo";
        btnClass = "secondary-btn";
      } else if (owned) {
        btnLabel = "Usar";
        btnClass = "secondary-btn";
      }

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
            showToast(`Necesitas ${bg.price} 🪙. ¡Juega para ganar monedas!`);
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

    // Conmutador entre Armario y Tienda Botánica
    document.querySelectorAll(".subtab-btn").forEach(tabBtn => {
      tabBtn.addEventListener("click", () => {
        AudioFX.tap();
        document.querySelectorAll(".subtab-btn").forEach(b => b.classList.remove("active"));
        document.querySelectorAll(".subpanel").forEach(p => p.classList.add("hidden"));
        tabBtn.classList.add("active");
        document.getElementById(`subpanel-${tabBtn.dataset.subtab}`).classList.remove("hidden");
      });
    });

    // Tocar directamente al gato
    document.getElementById("pet-stage-box").addEventListener("click", () => {
      AudioFX.tap();
      playPetAnimation("anim-purr");
      spawnParticles(["🐾", "🌿"]);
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
          moodEl.textContent = "«Mmm... Bebe su infusión tibia de IsloTÉ.»";
        } else if (type === "rest") {
          playPetAnimation("anim-sleep");
          spawnParticles(["💤", "🌙", "✨"]);
          moodEl.textContent = "«Zzz... Descansa entre hojas aromáticas.»";
        } else if (type === "pet") {
          playPetAnimation("anim-purr");
          spawnParticles(["💛", "🐾", "✨"]);
          moodEl.textContent = "«Purrrr... Disfruta tus mimos botánicos.»";
        }

        render(true);
      });
    });

    render();
    startLiveDecay();
  }

  return { init, render };
})();