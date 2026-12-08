window.updateHUD = function () {
  const s = AppState.get();
  document.getElementById("hud-coins").textContent = s.coins;
  document.getElementById("hud-qr-progress").textContent = `${s.qrStepsCompleted}/8`;
  const soundBtn = document.getElementById("btn-toggle-sound");
  if (soundBtn) soundBtn.textContent = s.soundEnabled ? "🔊" : "🔇";
};

window.showToast = function (message) {
  const toast = document.getElementById("app-toast");
  toast.textContent = message;
  toast.classList.remove("hidden");
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => toast.classList.add("hidden"), 2600);
};

document.addEventListener("DOMContentLoaded", () => {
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

  document.getElementById("btn-toggle-sound").addEventListener("click", () => {
    const enabled = AppState.toggleSound();
    if (enabled) AudioFX.tap();
    showToast(enabled ? "Sonido activado" : "Sonido silenciado");
  });

  window.updateHUD();
  InstallModule.init();
  PetModule.init();
  QrPathModule.init();
  MinigamesModule.init();
  OracleModule.init();
});