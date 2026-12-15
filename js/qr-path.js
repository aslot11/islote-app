window.QrPathModule = (function () {
  let html5QrScanner = null;

  function render() {
    const completed = AppState.get().qrStepsCompleted;
    const mapContainer = document.getElementById("qr-trail-map");
    if (!mapContainer) return;

    const reversedSteps = [...IsloteData.QR_PATH].reverse();

    mapContainer.innerHTML = reversedSteps.map((item, idx) => {
      const isUnlocked = completed >= item.step;
      const isSummit = item.step === 8;
      const outfit = IsloteData.OUTFITS.find(o => o.id === item.rewardOutfit);
      const alignClass = isSummit ? "center" : (idx % 2 === 0 ? "left" : "right");

      return `
        <div class="trail-node-row ${alignClass}">
          <button type="button"
                  class="trail-node-card ${isUnlocked ? "unlocked" : "locked"} ${isSummit ? "summit" : ""}"
                  data-step="${item.step}" ${isUnlocked ? "" : "disabled"}>
            <div class="trail-badge-num">${isUnlocked ? (isSummit ? "👑" : item.step) : "🔒"}</div>
            <div style="flex:1;">
              <strong style="display:block;font-size:0.84rem;color:${isSummit ? "var(--gold)" : "var(--text-main)"};">
                ${isUnlocked ? item.title : `Senda ${item.step}: Infusión Oculta`}
              </strong>
              <span style="display:block;font-size:0.73rem;color:var(--text-muted);margin-top:2px;">
                ${isUnlocked ? "Toca para abrir ficha del Grimorio 📖" : "Escanea un QR para revelar"}
              </span>
            </div>
            <div style="font-size:1.3rem;">
              ${isSummit ? "⚔️" : (outfit ? outfit.icon : "🎁")}
            </div>
          </button>
        </div>
      `;
    }).join("");

    mapContainer.querySelectorAll(".trail-node-card.unlocked").forEach(btn => {
      btn.addEventListener("click", () => {
        if (window.AudioFX) AudioFX.tap();
        openGrimoireDetail(Number(btn.dataset.step));
      });
    });
  }

  function openGrimoireDetail(stepNum) {
    const item = IsloteData.QR_PATH.find(s => s.step === stepNum);
    if (!item) return;

    const modal = document.getElementById("qr-detail-modal");
    const body = document.getElementById("qr-detail-body");
    document.getElementById("qr-detail-kicker").textContent = `GRIMORIO DE ISLOTÉ · PASO ${item.step} DE 8`;
    document.getElementById("qr-detail-title").textContent = item.title;

    const outfit = IsloteData.OUTFITS.find(o => o.id === item.rewardOutfit);

    body.innerHTML = `
      <div class="grimoire-box">
        <strong>Propiedades & Bienestar</strong>
        <p>${item.benefit}</p>
      </div>
      <div class="grimoire-box">
        <strong>Botánica & Ingredientes</strong>
        <p>${item.ingredients}</p>
      </div>
      <div class="grimoire-box">
        <strong>Crónica del Reino</strong>
        <p style="font-family:var(--font-editorial);font-style:italic;font-size:1rem;">«${item.lore}»</p>
      </div>
      ${item.rewardGame
        ? `<button id="btn-grimoire-summit-game" class="primary-btn" style="padding:12px;">⚔️ Jugar 5.º Minijuego: Duelo en la Cima</button>`
        : `<button id="btn-grimoire-equip" class="primary-btn" style="padding:12px;">${outfit ? outfit.icon : "👗"} Equipar ${outfit ? outfit.name : "Prenda"} en mi gato</button>`}
    `;

    const equipBtn = document.getElementById("btn-grimoire-equip");
    if (equipBtn && outfit) {
      equipBtn.addEventListener("click", () => {
        AppState.updatePet({ equippedOutfit: outfit.id });
        if (window.AudioFX) AudioFX.equip();
        if (window.PetModule) PetModule.render();
        modal.classList.add("hidden");
        const petNav = document.querySelector('.nav-btn[data-target="view-pet"]');
        if (petNav) petNav.click();
        if (window.showToast) showToast(`${outfit.name} equipado en tu gato`);
      });
    }

    const summitGameBtn = document.getElementById("btn-grimoire-summit-game");
    if (summitGameBtn) {
      summitGameBtn.addEventListener("click", () => {
        modal.classList.add("hidden");
        const gamesNav = document.querySelector('.nav-btn[data-target="view-games"]');
        if (gamesNav) gamesNav.click();
      });
    }

    modal.classList.remove("hidden");
  }

  function triggerSummitCelebration() {
    const overlay = document.getElementById("summit-celebration-overlay");
    const petalsBox = document.getElementById("petals-container");
    if (!overlay || !petalsBox) return;
    petalsBox.innerHTML = "";

    const symbols = ["🌸", "🍃", "✨", "🌿", "🌼"];
    for (let i = 0; i < 28; i++) {
      const p = document.createElement("span");
      p.className = "falling-petal";
      p.textContent = symbols[i % symbols.length];
      p.style.left = `${Math.random() * 96}%`;
      p.style.animationDuration = `${2.2 + Math.random() * 2.2}s`;
      p.style.animationDelay = `${Math.random() * 1.1}s`;
      petalsBox.appendChild(p);
    }

    if (window.AudioFX) AudioFX.trumpet();
    overlay.classList.remove("hidden");
  }

  function handleScanSuccess(codeText) {
    const cleanCode = String(codeText || "").trim();
    if (!cleanCode) return;

    const res = AppState.advanceQrStep(cleanCode);
    if (!res.ok) {
      if (window.AudioFX) AudioFX.error();
      if (window.showToast) showToast(res.reason);
      return;
    }

    render();
    if (window.PetModule) PetModule.render();
    if (window.MinigamesModule) MinigamesModule.render();

    if (res.step === 8) {
      triggerSummitCelebration();
    } else {
      if (window.AudioFX) AudioFX.unlock();
      if (window.showToast) showToast(`🌿 ¡Paso ${res.step}/8 desbloqueado! Toca el nodo para ver su ficha`);
    }
  }

  // Detecta si la app se abrió escaneando una caja física con ?qr=...
  function checkUrlQrParam() {
    const params = new URLSearchParams(window.location.search);
    const qrParam = params.get("qr");
    if (qrParam) {
      const qrNav = document.querySelector('.nav-btn[data-target="view-qr"]');
      if (qrNav) qrNav.click();
      setTimeout(() => handleScanSuccess(qrParam), 350);
      // Limpia el parámetro de la barra de direcciones para evitar re-ejecuciones al recargar
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }

  function init() {
    const simBtn = document.getElementById("btn-simulate-qr");
    if (simBtn) {
      simBtn.addEventListener("click", () => {
        const nextNum = AppState.get().qrStepsCompleted + 1;
        handleScanSuccess(`DEMO_QR_${nextNum}_${Date.now()}`);
      });
    }

    const closeDetailBtn = document.getElementById("btn-close-qr-detail");
    if (closeDetailBtn) {
      closeDetailBtn.addEventListener("click", () => {
        document.getElementById("qr-detail-modal").classList.add("hidden");
      });
    }

    const closeCelBtn = document.getElementById("btn-close-celebration");
    if (closeCelBtn) {
      closeCelBtn.addEventListener("click", () => {
        document.getElementById("summit-celebration-overlay").classList.add("hidden");
      });
    }

    const playSummitBtn = document.getElementById("btn-play-summit-now");
    if (playSummitBtn) {
      playSummitBtn.addEventListener("click", () => {
        document.getElementById("summit-celebration-overlay").classList.add("hidden");
        const gamesNav = document.querySelector('.nav-btn[data-target="view-games"]');
        if (gamesNav) gamesNav.click();
      });
    }

    const panel = document.getElementById("qr-scanner-panel");
    const scanCamBtn = document.getElementById("btn-scan-camera");
    if (scanCamBtn && panel) {
      scanCamBtn.addEventListener("click", async () => {
        panel.classList.remove("hidden");
        if (!window.Html5Qrcode) {
          if (window.showToast) showToast("Lector QR no disponible sin conexión");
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
          if (window.showToast) showToast("No se pudo abrir la cámara (usa Simular QR)");
          panel.classList.add("hidden");
        }
      });
    }

    function stopScanner() {
      if (html5QrScanner) {
        html5QrScanner.stop().catch(() => {});
        html5QrScanner = null;
      }
      if (panel) panel.classList.add("hidden");
    }

    const closeScannerBtn = document.getElementById("btn-close-scanner");
    if (closeScannerBtn) {
      closeScannerBtn.addEventListener("click", stopScanner);
    }

    render();
    checkUrlQrParam();
  }

  return { init, render, triggerSummitCelebration, handleScanSuccess };
})();