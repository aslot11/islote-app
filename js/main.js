window.updateHUD = function () {
  const s = AppState.get();
  document.getElementById("hud-coins").textContent = s.coins;
  document.getElementById("hud-qr-progress").textContent = `${s.qrStepsCompleted}/8`;
};

window.showToast = function (message) {
  const toast = document.getElementById("app-toast");
  toast.textContent = message;
  toast.classList.remove("hidden");
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => toast.classList.add("hidden"), 2600);
};

document.addEventListener("DOMContentLoaded", () => {
  // Navegación entre las 4 pestañas principales
  const navButtons = document.querySelectorAll(".nav-btn");
  const views = document.querySelectorAll(".view");

  navButtons.forEach(btn => {
    btn.addEventListener("click", () => {
      AudioFX.tap();
      navButtons.forEach(b => b.classList.remove("active"));
      views.forEach(v => v.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById(btn.dataset.target).classList.add("active");
    });
  });

  // Interruptor global de sonido
  const soundBtn = document.getElementById("btn-toggle-sound");
  const syncSoundIcon = () => {
    soundBtn.textContent = AppState.get().soundEnabled ? "🔊" : "🔇";
  };
  syncSoundIcon();
  soundBtn.addEventListener("click", () => {
    const enabled = AppState.toggleSound();
    syncSoundIcon();
    if (enabled) AudioFX.tap();
    showToast(enabled ? "Sonido activado" : "Sonido silenciado");
  });

  // Modal Universo IsloTÉ — Puente Transmedia (#24)
  const tmModal = document.getElementById("transmedia-modal");
  document.getElementById("btn-transmedia-portal").addEventListener("click", () => {
    AudioFX.tap();
    tmModal.classList.remove("hidden");
  });
  document.getElementById("btn-close-transmedia").addEventListener("click", () => {
    tmModal.classList.add("hidden");
  });
  // En js/main.js (alrededor de la línea 52):
const jumpQrBtn = document.getElementById("btn-jump-qr-from-tm");
if (jumpQrBtn) {
  jumpQrBtn.addEventListener("click", () => {
    // ...
  });
}

  // Visor integrado del Libro Juego a pantalla completa + control de orientación
  const novelOverlay = document.getElementById("librojuego-overlay");
  const novelIframe = document.getElementById("librojuego-iframe");

  document.getElementById("btn-launch-librojuego").addEventListener("click", () => {
    AudioFX.oracle();
    tmModal.classList.add("hidden");
    novelOverlay.classList.remove("force-landscape");
    novelIframe.src = "librojuego/index.html";
    novelOverlay.classList.remove("hidden");

    if (screen.orientation && screen.orientation.lock) {
      screen.orientation.lock("landscape").catch(() => {});
    }
  });

  document.getElementById("btn-rotate-librojuego").addEventListener("click", () => {
    AudioFX.tap();
    novelOverlay.classList.toggle("force-landscape");
  });

  document.getElementById("btn-close-librojuego").addEventListener("click", () => {
    AudioFX.tap();
    novelOverlay.classList.add("hidden");
    novelOverlay.classList.remove("force-landscape");
    novelIframe.src = "about:blank";

    if (screen.orientation && screen.orientation.lock) {
      screen.orientation.lock("portrait").catch(() => {
        if (screen.orientation.unlock) screen.orientation.unlock();
      });
    }
  });

  // Menú oculto de Exposición / Demo al pulsar 3 veces el logo (#28)
  let secretTapCount = 0;
  let secretTapTimer = null;
  const demoModal = document.getElementById("demo-admin-modal");

  document.getElementById("brand-secret-trigger").addEventListener("click", () => {
    secretTapCount += 1;
    clearTimeout(secretTapTimer);
    secretTapTimer = setTimeout(() => { secretTapCount = 0; }, 1200);

    if (secretTapCount >= 3) {
      secretTapCount = 0;
      AudioFX.oracle();
      demoModal.classList.remove("hidden");
    }
  });

  document.getElementById("btn-close-demo-admin").addEventListener("click", () => {
    demoModal.classList.add("hidden");
  });

  document.getElementById("demo-add-coins").addEventListener("click", () => {
    AppState.addCoins(100);
    AudioFX.coin();
    PetModule.render();
    showToast("🪙 +100 Hojas de Oro añadidas");
  });

  document.getElementById("demo-max-pet").addEventListener("click", () => {
    AppState.updatePet({ hunger: 100, energy: 100, happiness: 100 });
    AudioFX.buy();
    PetModule.render();
    showToast("💚 Barras de la mascota al 100%");
  });

  document.getElementById("demo-set-step7").addEventListener("click", () => {
    AppState.setQrStepDirect(7);
    AudioFX.unlock();
    QrPathModule.render();
    PetModule.render();
    MinigamesModule.render();
    demoModal.classList.add("hidden");
    showToast("📜 Progreso fijado en Paso 7/8");
  });

  document.getElementById("demo-set-step8").addEventListener("click", () => {
    AppState.setQrStepDirect(8);
    QrPathModule.render();
    PetModule.render();
    MinigamesModule.render();
    demoModal.classList.add("hidden");
    QrPathModule.triggerSummitCelebration();
  });

  document.getElementById("demo-reset-all").addEventListener("click", () => {
    AppState.resetAll();
  });

  // Inicializar todos los módulos
  window.updateHUD();
  InstallModule.init();
  PetModule.init();
  QrPathModule.init();
  MinigamesModule.init();
  OracleModule.init();
});