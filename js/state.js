window.IsloteData = {
  CARE_COSTS: {
    feed: { cost: 10, hunger: 25, energy: 0, happiness: 5, label: "Infusión" },
    rest: { cost: 5, hunger: -3, energy: 30, happiness: 0, label: "Descansar" },
    pet:  { cost: 5, hunger: 0, energy: 0, happiness: 25, label: "Acariciar" }
  },

  ELIXIRS: [
    {
      id: "catnip_salvia",
      name: "Hierba de Salvia Dorada",
      desc: "Eleva el Ánimo al 100% al instante.",
      icon: "🌿",
      price: 20,
      effect: { happiness: 100 }
    },
    {
      id: "elixir_hermanas",
      name: "Elixir de las Dos Hermanas",
      desc: "Restaura Infusión, Energía y Ánimo al 100%.",
      icon: "🧪",
      price: 35,
      effect: { hunger: 100, energy: 100, happiness: 100 }
    }
  ],

  BACKGROUNDS: [
    {
      id: "default",
      name: "Invernadero Base",
      kicker: "INVERNADERO BASE",
      desc: "Refugio botánico inicial.",
      icon: "🌱",
      price: 0
    },
    {
      id: "claro",
      name: "Claro de las Hermanas",
      kicker: "CLARO DE LAS HERMANAS",
      desc: "Luz dorada entre helechos antiguos.",
      icon: "☀️",
      price: 40
    },
    {
      id: "nocturno",
      name: "Bosque Nocturno de Luna",
      kicker: "BOSQUE NOCTURNO",
      desc: "Esporas violetas y quietud lunar.",
      icon: "🌌",
      price: 65
    },
    {
      id: "salon",
      name: "Salón de Té Alquímico",
      kicker: "SALÓN DE TÉ ALQUÍMICO",
      desc: "Calidez de brasas y teteras de cobre.",
      icon: "🏮",
      price: 90
    }
  ],

  OUTFITS: [
    { id: "none", name: "Natural", icon: "🐾", asset: "assets/pet/gato_base.png", unlockStep: 0 },
    { id: "hat_leaf", name: "Boina Hoja", icon: "🍃", asset: "assets/pet/gato_hat_leaf.png", unlockStep: 1 },
    { id: "scarf_gold", name: "Bufanda Solar", icon: "🧣", asset: "assets/pet/gato_scarf_gold.png", unlockStep: 2 },
    { id: "glasses_bot", name: "Lentes Alquim.", icon: "👓", asset: "assets/pet/gato_glasses_bot.png", unlockStep: 3 },
    { id: "crown_flower", name: "Corona Silvestre", icon: "🌸", asset: "assets/pet/gato_crown_flower.png", unlockStep: 4 },
    { id: "cloak_mist", name: "Capa Niebla", icon: "🧥", asset: "assets/pet/gato_cloak_mist.png", unlockStep: 5 },
    { id: "amulet_te", name: "Amuleto IsloTÉ", icon: "🔮", asset: "assets/pet/gato_amulet_te.png", unlockStep: 6 },
    { id: "hat_witch", name: "Sombrero Guardiana", icon: "🎩", asset: "assets/pet/gato_hat_witch.png", unlockStep: 7 }
  ],

  QR_PATH: [
    { step: 1, title: "Infusión 1: Rocío del Alba", benefit: "Calma la mente y despeja la fatiga matinal.", rewardOutfit: "hat_leaf" },
    { step: 2, title: "Infusión 2: Raíz de Calma", benefit: "Alivia la tensión digestiva tras las comidas.", rewardOutfit: "scarf_gold" },
    { step: 3, title: "Infusión 3: Susurro de Salvia", benefit: "Favorece la concentración y el equilibrio.", rewardOutfit: "glasses_bot" },
    { step: 4, title: "Infusión 4: Pétalo de Luna", benefit: "Prepara el cuerpo para un descanso profundo.", rewardOutfit: "crown_flower" },
    { step: 5, title: "Infusión 5: Brisa del Bosque", benefit: "Reconforta la garganta y suaviza la respiración.", rewardOutfit: "cloak_mist" },
    { step: 6, title: "Infusión 6: Ámbar Tibio", benefit: "Aporta vitalidad suave sin nerviosismo.", rewardOutfit: "amulet_te" },
    { step: 7, title: "Infusión 7: Escudo Verde", benefit: "Refuerza el bienestar natural en cambios de estación.", rewardOutfit: "hat_witch" },
    { step: 8, title: "LA CIMA: Elixir de las Dos Hermanas", benefit: "Armonía total de IsloTÉ. Desbloquea el 5.º Minijuego Exclusivo.", rewardGame: true }
  ],

  MINIGAMES: [
    { id: "cosecha", title: "1. Cosecha o Poda", desc: "Recoge brotes sanos y esquiva las esporas marchitas.", reward: 15, locked: false },
    { id: "infusion", title: "2. Prepara la Infusión", desc: "Memoriza el orden exacto de las hierbas curativas.", reward: 20, locked: false },
    { id: "malestar", title: "3. Freno al Malestar", desc: "Disipa las nubes oscuras antes de que toquen el brote.", reward: 15, locked: false },
    { id: "equilibrio", title: "4. Equilibrio en el Reino", desc: "Mantén estable la taza de remedio en el sendero.", reward: 20, locked: false },
    { id: "cima_duelo", title: "5. Duelo en la Cima (Exclusivo)", desc: "Se desbloquea al completar los 8 pasos del Camino QR.", reward: 50, locked: true }
  ]
};

window.AppState = (function () {
  const STORAGE_KEY = "islote_app_state_v1";
  const defaultState = {
    coins: 50,
    soundEnabled: true,
    pet: {
      hunger: 75,
      energy: 80,
      happiness: 70,
      equippedOutfit: "none",
      equippedBackground: "default",
      unlockedBackgrounds: ["default"],
      lastTick: Date.now()
    },
    qrStepsCompleted: 0,
    redeemedCodes: []
  };

  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
  let state = Object.assign({}, defaultState, saved);
  state.pet = Object.assign({}, defaultState.pet, saved.pet || {});
  if (!Array.isArray(state.pet.unlockedBackgrounds)) {
    state.pet.unlockedBackgrounds = ["default"];
  }

  function save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    if (window.updateHUD) window.updateHUD();
  }

  return {
    get: () => state,
    save,
    toggleSound() {
      state.soundEnabled = !state.soundEnabled;
      save();
      return state.soundEnabled;
    },
    addCoins(amount) {
      state.coins = Math.max(0, state.coins + amount);
      save();
    },
    spendCoins(amount) {
      if (state.coins < amount) return false;
      state.coins -= amount;
      save();
      return true;
    },
    updatePet(changes) {
      Object.assign(state.pet, changes);
      state.pet.hunger = Math.min(100, Math.max(0, Math.round(state.pet.hunger)));
      state.pet.energy = Math.min(100, Math.max(0, Math.round(state.pet.energy)));
      state.pet.happiness = Math.min(100, Math.max(0, Math.round(state.pet.happiness)));
      state.pet.lastTick = Date.now();
      save();
    },
    unlockBackground(bgId) {
      if (!state.pet.unlockedBackgrounds.includes(bgId)) {
        state.pet.unlockedBackgrounds.push(bgId);
      }
      state.pet.equippedBackground = bgId;
      save();
    },
    equipBackground(bgId) {
      if (state.pet.unlockedBackgrounds.includes(bgId)) {
        state.pet.equippedBackground = bgId;
        save();
      }
    },
    applyOfflineDecay() {
      const now = Date.now();
      const elapsedMinutes = Math.floor((now - (state.pet.lastTick || now)) / 60000);
      if (elapsedMinutes >= 2) {
        const drop = Math.min(45, Math.floor(elapsedMinutes / 2));
        state.pet.hunger = Math.max(15, state.pet.hunger - drop);
        state.pet.energy = Math.max(15, state.pet.energy - drop);
        state.pet.happiness = Math.max(15, state.pet.happiness - drop);
        state.pet.lastTick = now;
        save();
      }
    },
    advanceQrStep(codeId) {
      if (state.redeemedCodes.includes(codeId)) return { ok: false, reason: "Código ya canjeado" };
      if (state.qrStepsCompleted >= 8) return { ok: false, reason: "Ya alcanzaste la Cima (8/8)" };
      state.redeemedCodes.push(codeId);
      state.qrStepsCompleted += 1;
      save();
      return { ok: true, step: state.qrStepsCompleted };
    }
  };
})();