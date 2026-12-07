window.PetModule = (function () {
  function render() {
    const s = AppState.get();
    document.getElementById("val-hunger").textContent = `${s.pet.hunger}%`;
    document.getElementById("bar-hunger").style.width = `${s.pet.hunger}%`;

    document.getElementById("val-energy").textContent = `${s.pet.energy}%`;
    document.getElementById("bar-energy").style.width = `${s.pet.energy}%`;

    document.getElementById("val-happiness").textContent = `${s.pet.happiness}%`;
    document.getElementById("bar-happiness").style.width = `${s.pet.happiness}%`;

    // Capa de outfit sobre la mascota
    const outfitObj = IsloteData.OUTFITS.find(o => o.id === s.pet.equippedOutfit);
    const layer = document.getElementById("pet-outfit-layer");
    layer.innerHTML = outfitObj && outfitObj.id !== "none"
      ? `<div class="outfit-badge-visual">${outfitObj.icon}</div>`
      : "";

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
        render();
        showToast("Outfit equipado en tu gato");
      });
    });
  }

  function init() {
    document.querySelectorAll(".action-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        const s = AppState.get();
        const type = btn.dataset.care;
        if (type === "feed") {
          AppState.updatePet({ hunger: s.pet.hunger + 15, happiness: s.pet.happiness + 5 });
          document.getElementById("pet-mood-text").textContent = "¡Mmm! Una infusión tibia de IsloTÉ.";
        } else if (type === "rest") {
          AppState.updatePet({ energy: s.pet.energy + 20 });
          document.getElementById("pet-mood-text").textContent = "Zzz... Tu gato recupera fuerzas.";
        } else if (type === "pet") {
          AppState.updatePet({ happiness: s.pet.happiness + 15 });
          document.getElementById("pet-mood-text").textContent = "Purrrr... Está encantado contigo.";
        }
        render();
      });
    });
    render();
  }

  return { init, render };
})();