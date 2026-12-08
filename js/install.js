window.InstallModule = (function () {
    let deferredPrompt = null;
  
    function isRunningStandalone() {
      return window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
    }
  
    function isIOS() {
      return /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
    }
  
    function init() {
      // Registrar Service Worker para habilitar instalación nativa en Android
      if ("serviceWorker" in navigator) {
        navigator.serviceWorker.register("./sw.js").catch(() => {});
      }
  
      const gate = document.getElementById("install-gate");
      const installBtn = document.getElementById("btn-install-now");
      const iosGuide = document.getElementById("ios-install-guide");
      const fallbackGuide = document.getElementById("fallback-install-guide");
      const skipBtn = document.getElementById("btn-skip-install");
  
      // Si ya se abrió desde el icono instalado en el móvil, no mostrar pantalla de descarga
      if (isRunningStandalone()) {
        gate.classList.add("hidden");
        return;
      }
  
      // Mostrar pantalla de descarga nada más entrar
      gate.classList.remove("hidden");
  
      if (isIOS()) {
        installBtn.classList.add("hidden");
        iosGuide.classList.remove("hidden");
      }
  
      // Capturar evento nativo de instalación en Chrome / Android / Edge
      window.addEventListener("beforeinstallprompt", (e) => {
        e.preventDefault();
        deferredPrompt = e;
        installBtn.classList.remove("hidden");
        fallbackGuide.classList.add("hidden");
      });
  
      installBtn.addEventListener("click", async () => {
        if (deferredPrompt) {
          deferredPrompt.prompt();
          const { outcome } = await deferredPrompt.userChoice;
          if (outcome === "accepted") {
            gate.classList.add("hidden");
          }
          deferredPrompt = null;
        } else {
          // Si el navegador aún no lanzó el prompt automático, mostrar guía de 1 toque
          fallbackGuide.classList.remove("hidden");
        }
      });
  
      window.addEventListener("appinstalled", () => {
        gate.classList.add("hidden");
        if (window.showToast) showToast("🌿 ¡IsloTÉ instalada en tu móvil!");
      });
  
      skipBtn.addEventListener("click", () => {
        gate.classList.add("hidden");
      });
    }
  
    return { init };
  })();