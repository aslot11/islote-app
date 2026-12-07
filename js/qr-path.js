window.QrPathModule = (function () {
  let html5QrScanner = null;

  function render() {
    const completed = AppState.get().qrStepsCompleted;
    const list = document.getElementById("qr-steps-list");

    list.innerHTML = IsloteData.QR_PATH.map(item => {
      const isUnlocked = completed >= item.step;
      const isSummit = item.step === 8;
      const outfit = IsloteData.OUTFITS.find(o => o.id === item.rewardOutfit);

      return `
        <div class="qr-step-card ${isUnlocked ? "unlocked" : ""} ${isSummit ? "summit" : ""}">
          <div>
            <strong>${isUnlocked ? "✅" : "🔒"} Paso ${item.step}: ${isUnlocked ? item.title : "Infusión Oculta"}</strong>
            <p style="font-size:0.8rem;color:var(--text-muted);margin-top:4px;">
              ${isUnlocked ? item.benefit : "Escanea un código QR para revelar sus propiedades."}
            </p>
          </div>
          <div style="text-align:right;font-size:0.78rem;min-width:74px;">
            ${isSummit
              ? `<span>🏆 Minijuego 5</span>`
              : `<span>${outfit ? outfit.icon : "🎁"} Outfit</span>`}
          </div>
        </div>
      `;
    }).join("");
  }

  function handleScanSuccess(codeText) {
    const res = AppState.advanceQrStep(codeText);
    if (!res.ok) {
      showToast(res.reason);
      return;
    }
    render();
    PetModule.render();
    MinigamesModule.render();
    showToast(res.step === 8
      ? "🏆 ¡Cima alcanzada! Minijuego exclusivo desbloqueado"
      : `🌿 ¡Paso ${res.step}/8 desbloqueado! Nuevo outfit en tu armario`);
  }

  function init() {
    // Atajo de demo para avanzar pasos sin cámara en clase
    document.getElementById("btn-simulate-qr").addEventListener("click", () => {
      const nextNum = AppState.get().qrStepsCompleted + 1;
      handleScanSuccess(`DEMO_QR_${nextNum}_${Date.now()}`);
    });

    // Escáner real con cámara
    const panel = document.getElementById("qr-scanner-panel");
    document.getElementById("btn-scan-camera").addEventListener("click", async () => {
      panel.classList.remove("hidden");
      if (!window.Html5Qrcode) {
        showToast("Lector QR no disponible sin conexión");
        return;
      }
      html5QrScanner = new Html5Qrcode("qr-reader-box");
      try {
        await html5QrScanner.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: 200 },
          (decodedText) => {
            handleScanSuccess(decodedText.trim());
            stopScanner();
          }
        );
      } catch (err) {
        showToast("No se pudo abrir la cámara (usa Simular escaneo)");
        panel.classList.add("hidden");
      }
    });

    function stopScanner() {
      if (html5QrScanner) {
        html5QrScanner.stop().catch(() => {});
        html5QrScanner = null;
      }
      panel.classList.add("hidden");
    }

    document.getElementById("btn-close-scanner").addEventListener("click", stopScanner);
    render();
  }

  return { init, render };
})();