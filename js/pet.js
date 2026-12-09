window.PetModule = (function () {
  const CAT_FALLBACK_SVG = `
    <svg viewBox="0 0 200 200" class="cat-svg" aria-label="Gato de IsloTÉ">
      <polygon points="45,75 60,25 90,60" fill="#262b30" />
      <polygon points="155,75 140,25 110,60" fill="#262b30" />
      <polygon points="55,68 63,36 82,58" fill="#c98a9e" />
      <polygon points="145,68 137,36 118,58" fill="#c98a9e" />
      <ellipse cx="100" cy="115" rx="62" ry="56" fill="#262b30" />
      <circle cx="77" cy="105" r="9" fill="#d4af37" />
      <circle cx="123" cy="105" r="9" fill="#d4af37" />
      <circle cx="77" cy="105" r="4" fill="#111" />
      <circle cx="123" cy="105" r="4" fill="#111" />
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
      // Si aún no has subido la foto de ese outfit, intenta cargar el gato base + emoji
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

  function triggerStagePop() {
    const box = document.getElementById("pet-stage-box");
    box.classList.remove("equip-pop");
    void box.offsetWidth;
    box.classList.add("equip-pop");
  }

  function render() {
    const s = AppState.get();
    document.getElementById("val-hunger").textContent = `${s.pet.hunger}%`;
    document.getElementById("bar-hunger").style.width = `${s.pet.hunger}%`;

    document.getElementById("val-energy").textContent = `${s.pet.energy}%`;
    document.getElementById("bar-energy").style.width = `${s.pet.energy}%`;

    document.getElementById("val-happiness").textContent = `${s.pet.happiness}%`;
    document.getElementById("bar-happiness").style.width = `${s.pet.happiness}%`;

    const outfitObj = IsloteData.OUTFITS.find(o => o.id === s.pet.equippedOutfit);
    renderCatImage(outfitObj);
    renderWardrobe();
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
        triggerStagePop();
        render();
        showToast("Prenda equipada en tu gato");
      });
    });
  }

  function init() {
    document.querySelectorAll(".action-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        const s = AppState.get();
        const type = btn.dataset.care;
        AudioFX.purr();
        triggerStagePop();

        if (type === "feed") {
          AppState.updatePet({ hunger: s.pet.hunger + 15, happiness: s.pet.happiness + 5 });
          document.getElementById("pet-mood-text").textContent = "«Mmm... Una infusión tibia de IsloTÉ.»";
        } else if (type === "rest") {
          AppState.updatePet({ energy: s.pet.energy + 20 });
          document.getElementById("pet-mood-text").textContent = "«Zzz... Tu compañero recupera fuerzas.»";
        } else if (type === "pet") {
          AppState.updatePet({ happiness: s.pet.happiness + 15 });
          document.getElementById("pet-mood-text").textContent = "«Purrrr... Está encantado contigo.»";
        }
        render();
      });
    });
    render();
  }

  return { init, render };
})();