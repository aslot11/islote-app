window.MinigamesModule = (function () {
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
      btn.addEventListener("click", () => openGameModal(btn.dataset.game));
    });
  }

  function openGameModal(gameId) {
    const game = IsloteData.MINIGAMES.find(g => g.id === gameId);
    const modal = document.getElementById("game-modal");
    const area = document.getElementById("game-canvas-area");
    document.getElementById("game-modal-title").textContent = game.title;

    // Prototipo jugable rápido conectado al gato (luego sustituiremos cada uno por su juego completo)
    area.innerHTML = `
      <p style="font-size:0.9rem;color:var(--text-muted);">
        Tu gato observa atento mientras preparas la prueba...
      </p>
      <div style="font-size:3rem;">🐱🌿✨</div>
      <button id="btn-finish-round" class="primary-btn">Completar ronda de prueba (+${game.reward} 🪙)</button>
    `;

    document.getElementById("btn-finish-round").addEventListener("click", () => {
      AppState.addCoins(game.reward);
      AppState.updatePet({ happiness: AppState.get().pet.happiness + 10 });
      PetModule.render();
      modal.classList.add("hidden");
      showToast(`+${game.reward} monedas y +10% ánimo para tu gato`);
    });

    modal.classList.remove("hidden");
  }

  function init() {
    document.getElementById("btn-close-game").addEventListener("click", () => {
      document.getElementById("game-modal").classList.add("hidden");
    });
    render();
  }

  return { init, render };
})();