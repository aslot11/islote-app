window.InstallModule = (function () {
  let deferredPrompt = null;

  function isRunningStandalone() {
    return window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
  }

  function isIOS() {
    return /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
  }

  function isInAppBrowser() {
    return /FBAN|FBAV|Instagram|WhatsApp|Telegram|Line|TikTok|wv/i.test(navigator.userAgent);
  }

  function init() {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    }

    const gate = document.getElementById("install-gate");
    const installBtn = document.getElementById("btn-install-now");
    const iosGuide = document.getElementById("ios-install-guide");
    const fallbackGuide = document.getElementById("fallback-install-guide");
    const skipBtn = document.getElementById("btn-skip-install");

    if (!gate) return;

    if (isRunningStandalone()) {
      gate.classList.add("hidden");
      return;
    }

    gate.classList.remove("hidden");

    if (isInAppBrowser()) {
      installBtn.classList.add("hidden");
      fallbackGuide.innerHTML = `
        <strong>⚠️ Navegador interno detectado:</strong>
        <p>Has abierto el enlace desde una red social o chat. Pulsa los <b>3 puntos (⋮)</b> arriba a la derecha y elige <b>"Abrir en Chrome"</b> (o Safari) para poder instalar la app.</p>
      `;
      fallbackGuide.classList.remove("hidden");
    } else if (isIOS()) {
      installBtn.classList.add("hidden");
      iosGuide.classList.remove("hidden");
    }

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