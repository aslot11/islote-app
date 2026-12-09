window.IsloteData = {
  CARE_COSTS: {
    feed: { cost: 10, hunger: 25, energy: 0, happiness: 5, label: "Infusión" },
    rest: { cost: 5, hunger: -3, energy: 30, happiness: 0, label: "Descansar" },
    pet:  { cost: 5, hunger: 0, energy: 0, happiness: 25, label: "Mimo Extra" }
  },

  ELIXIRS: [
    { id: "catnip_salvia", name: "Hierba de Salvia Dorada", desc: "Eleva el Ánimo al 100% al instante.", icon: "🌿", price: 20, effect: { happiness: 100 } },
    { id: "elixir_hermanas", name: "Elixir de las Dos Hermanas", desc: "Restaura Infusión, Energía y Ánimo al 100%.", icon: "🧪", price: 35, effect: { hunger: 100, energy: 100, happiness: 100 } }
  ],

  BACKGROUNDS: [
    { id: "default", name: "Invernadero Base", kicker: "INVERNADERO BASE", desc: "Refugio botánico inicial.", icon: "🌱", price: 0 },
    { id: "claro", name: "Claro de las Hermanas", kicker: "CLARO DE LAS HERMANAS", desc: "Luz dorada entre helechos antiguos.", icon: "☀️", price: 40 },
    { id: "nocturno", name: "Bosque Nocturno de Luna", kicker: "BOSQUE NOCTURNO", desc: "Esporas violetas y quietud lunar.", icon: "🌌", price: 65 },
    { id: "salon", name: "Salón de Té Alquímico", kicker: "SALÓN DE TÉ ALQUÍMICO", desc: "Calidez de brasas y teteras de cobre.", icon: "🏮", price: 90 }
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

  // Fichas ampliadas para el Grimorio (#19)
  QR_PATH: [
    {
      step: 1,
      title: "Infusión 1: Rocío del Alba",
      benefit: "Calma la mente y despeja la fatiga matinal.",
      ingredients: "Hierbaluisa, hojas tiernas de menta silvestre y piel de limón.",
      lore: "Destilada al amanecer en los bancales altos del castillo para devolver claridad tras las noches de niebla.",
      rewardOutfit: "hat_leaf"
    },
    {
      step: 2,
      title: "Infusión 2: Raíz de Calma",
      benefit: "Alivia la tensión digestiva tras las comidas.",
      ingredients: "Manzanilla dulce, anís estrellado y raíz de regaliz.",
      lore: "Fórmula tradicional de las cocinas reales de IsloTÉ para asentar el cuerpo tras los banquetes.",
      rewardOutfit: "scarf_gold"
    },
    {
      step: 3,
      title: "Infusión 3: Susurro de Salvia",
      benefit: "Favorece la concentración y el equilibrio.",
      ingredients: "Salvia blanca, romero fresco y pétalos de caléndula.",
      lore: "La infusión favorita de los aprendices de alquimia cuando estudian los tomos antiguos.",
      rewardOutfit: "glasses_bot"
    },
    {
      step: 4,
      title: "Infusión 4: Pétalo de Luna",
      benefit: "Prepara el cuerpo para un descanso profundo.",
      ingredients: "Melisa, flor de azahar y lavanda azul del invernadero.",
      lore: "Creada por la Guardiana para contrarrestar los desvelos provocados por la sombra de la torre.",
      rewardOutfit: "crown_flower"
    },
    {
      step: 5,
      title: "Infusión 5: Brisa del Bosque",
      benefit: "Reconforta la garganta y suaviza la respiración.",
      ingredients: "Tomillo limoncero, eucalipto suave y miel de brezo.",
      lore: "Recolectada en los senderos húmedos donde se unen los bosques de ambas hermanas.",
      rewardOutfit: "cloak_mist"
    },
    {
      step: 6,
      title: "Infusión 6: Ámbar Tibio",
      benefit: "Aporta vitalidad suave sin nerviosismo.",
      ingredients: "Rooibos rojo, canela en rama y un toque de jengibre.",
      lore: "Su color dorado recuerda a la primera fiala que las dos gemelas destilaron juntas.",
      rewardOutfit: "amulet_te"
    },
    {
      step: 7,
      title: "Infusión 7: Escudo Verde",
      benefit: "Refuerza el bienestar natural en cambios de estación.",
      ingredients: "Té verde Kukicha, equinácea y bayas de saúco.",
      lore: "El último peldaño antes de la cumbre: protege al viajero contra las esporas del muro.",
      rewardOutfit: "hat_witch"
    },
    {
      step: 8,
      title: "LA CIMA: Elixir de las Dos Hermanas",
      benefit: "Armonía total de IsloTÉ. Desbloquea el 5.º Minijuego Exclusivo.",
      ingredients: "Esencia equilibrada de luz y sombra botánica del reino.",
      lore: "Solo quienes recorren las siete sendas comprenden que el verdadero remedio nace del equilibrio.",
      rewardGame: true
    }
  ],

  MINIGAMES: [
    { id: "cosecha", title: "1. Cosecha o Poda", desc: "Recoge brotes sanos. 3 fallos o esporas y pierdes.", reward: 18, minScore: 70, medals: { bronze: 70, silver: 110, gold: 150 }, locked: false },
    { id: "infusion", title: "2. Prepara la Infusión", desc: "Memoriza 3 fórmulas alquímicas sin equivocarte de hierba.", reward: 22, minScore: 90, medals: { bronze: 90, silver: 110, gold: 120 }, locked: false },
    { id: "malestar", title: "3. Freno al Malestar", desc: "Defiende el brote de las esporas velozmente. 3 impactos = derrota.", reward: 20, minScore: 80, medals: { bronze: 80, silver: 130, gold: 180 }, locked: false },
    { id: "equilibrio", title: "4. Equilibrio en el Reino", desc: "Clava 3 pulsos áureos cada vez más rápidos y estrechos.", reward: 25, minScore: 100, medals: { bronze: 100, silver: 115, gold: 130 }, locked: false },
    { id: "cima_duelo", title: "5. Duelo en la Cima (Exclusivo)", desc: "Reto maestro desbloqueado al completar el Paso 8/8.", reward: 55, minScore: 100, medals: { bronze: 100, silver: 140, gold: 180 }, locked: true }
  ]
};

window.AppState = (function () {
  const STORAGE_KEY = "islote_app_state_v2";
  const defaultState = {
    coins: 50,
    soundEnabled: true,
    difficulty: "aprendiz",
    streak: { count: 1, lastVisitDate: null, lastClaimDate: null },
    pet: {
      name: "",
      hunger: 75,
      energy: 80,
      happiness: 70,
      equippedOutfit: "none",
      equippedBackground: "default",
      unlockedBackgrounds: ["default"],
      lastTick: Date.now()
    },
    qrStepsCompleted: 0,
    redeemedCodes: [],
    minigameStats: {},
    oracleHistory: []
  };

  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
  let state = Object.assign({}, defaultState, saved);
  state.pet = Object.assign({}, defaultState.pet, saved.pet || {});
  state.streak = Object.assign({}, defaultState.streak, saved.streak || {});
  state.minigameStats = Object.assign({}, defaultState.minigameStats, saved.minigameStats || {});
  if (!Array.isArray(state.pet.unlockedBackgrounds)) state.pet.unlockedBackgrounds = ["default"];
  if (!Array.isArray(state.oracleHistory)) state.oracleHistory = [];

  function getTodayKey(offsetDays = 0) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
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
    setDifficulty(diff) {
      state.difficulty = diff === "maestro" ? "maestro" : "aprendiz";
      save();
    },
    checkDailyStreak() {
      const today = getTodayKey(0);
      const yesterday = getTodayKey(-1);
      if (state.streak.lastVisitDate !== today) {
        if (state.streak.lastVisitDate === yesterday) {
          state.streak.count += 1;
        } else {
          state.streak.count = 1;
        }
        state.streak.lastVisitDate = today;
        save();
      }
      const reward = Math.min(50, 10 + state.streak.count * 5);
      const claimedToday = state.streak.lastClaimDate === today;
      return { count: state.streak.count, reward, claimedToday };
    },
    claimDailyChest() {
      const info = this.checkDailyStreak();
      if (info.claimedToday) return { ok: false };
      state.streak.lastClaimDate = getTodayKey(0);
      state.coins += info.reward;
      save();
      return { ok: true, reward: info.reward, count: info.count };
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
    setPetName(name) {
      state.pet.name = String(name || "").trim().slice(0, 18);
      save();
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
      if (!state.pet.unlockedBackgrounds.includes(bgId)) state.pet.unlockedBackgrounds.push(bgId);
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
    },
    setQrStepDirect(stepNum) {
      state.qrStepsCompleted = Math.min(8, Math.max(0, stepNum));
      save();
    },
    recordMinigameScore(gameId, score, medalsCfg) {
      const prev = state.minigameStats[gameId] || { best: 0, medal: null };
      const best = Math.max(prev.best, score);
      let medal = prev.medal;
      if (score >= medalsCfg.gold) medal = "gold";
      else if (score >= medalsCfg.silver && medal !== "gold") medal = "silver";
      else if (score >= medalsCfg.bronze && !medal) medal = "bronze";
      state.minigameStats[gameId] = { best, medal };
      save();
      return state.minigameStats[gameId];
    },
    pushOracleMessage(sender, text) {
      state.oracleHistory.push({ sender, text });
      if (state.oracleHistory.length > 30) state.oracleHistory = state.oracleHistory.slice(-30);
      save();
    },
    clearOracleHistory() {
      state.oracleHistory = [];
      save();
    },
    resetAll() {
      localStorage.removeItem(STORAGE_KEY);
      location.reload();
    }
  };
})();