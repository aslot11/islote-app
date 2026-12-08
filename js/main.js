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
  // Navegación entre las 4 pestañas
  const navButtons = document.querySelectorAll(".nav-btn");
  const views = document.querySelectorAll(".view");

  navButtons.forEach(btn => {
    btn.addEventListener("click", () => {
      navButtons.forEach(b => b.classList.remove("active"));
      views.forEach(v => v.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById(btn.dataset.target).classList.add("active");
    });
  });

  // Inicializar módulos
  window.updateHUD();
  PetModule.init();
  QrPathModule.init();
  MinigamesModule.init();
  OracleModule.init();
  window.updateHUD();
  InstallModule.init();
  PetModule.init();
  QrPathModule.init();
  MinigamesModule.init();
  OracleModule.init();
});