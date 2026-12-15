/**
 * Motor Principal (Data-Driven Engine) - IsloTé: El Peso del Olvido
 * - Precarga total de vídeos e imágenes en memoria al iniciar
 * - Paywall minimalista: blur + botón amarillo de desbloqueo + cuadro de código promocional
 * - Pasarela simulada de compra con tarjeta para presentación
 */
 (function (global) {
  "use strict";

  const AUTOSAVE_KEY = "islote_autosave_v1";
  const SLOT_KEYS = ["islote_slot_1", "islote_slot_2", "islote_slot_3"];
  const A11Y_KEY = "islote_a11y_settings_v1";

  class VisualNovelEngine {
    constructor(state, sceneRegistry, hooks = {}) {
      this.state = state;
      this.scenes = sceneRegistry;
      this.hooks = hooks || {};
      this.activeMediaKey = null;
      this.renderToken = 0;

      // Caché de recursos precargados (key -> { type: 'video'|'image', element?, url })
      this.mediaCache = new Map();
      this.preloadPromises = new Map();

      // Subsistemas
      this.audio = global.AudioSystem ? new global.AudioSystem() : null;
      this.atmosphere = global.AtmosphereSystem
        ? new global.AtmosphereSystem(
            document.getElementById("atmosphere-canvas"),
            document.getElementById("game-viewport"),
            document.getElementById("sanity-overlay")
          )
        : null;

      // Accesibilidad
      this.a11y = {
        textSpeed: "normal",
        fontSize: "normal",
        reduceMotion: false,
        particlesEnabled: true
      };

      // Máquina de escribir y cortinilla
      this.typewriterTimer = null;
      this.isTyping = false;
      this.fullCurrentText = "";
      this.curtainTimers = [];

      // Referencias DOM
      this.dom = {
        viewport: document.getElementById("game-viewport"),
        mediaContainer: document.getElementById("media-container"),
        transitionIris: document.getElementById("scene-transition-iris"),
        dialogueBox: document.getElementById("dialogue-box"),
        speakerName: document.getElementById("speaker-name"),
        dialogueText: document.getElementById("dialogue-text"),
        stepProgressDots: document.getElementById("step-progress-dots"),
        btnNextStep: document.getElementById("btn-next-step"),
        decisionsOverlay: document.getElementById("decisions-overlay"),
        decisionsPrompt: document.querySelector("#decisions-overlay .decisions-prompt"),
        choicesContainer: document.getElementById("choices-container"),
        btnProfileToggle: document.getElementById("btn-profile-toggle"),
        profileModal: document.getElementById("profile-modal"),
        actLabel: document.getElementById("act-label"),
        sceneTitle: document.getElementById("scene-title"),
        sceneCurtain: document.getElementById("scene-curtain"),
        curtainAct: document.getElementById("curtain-act"),
        curtainTitle: document.getElementById("curtain-title"),
        btnFullscreenToggle: document.getElementById("btn-fullscreen-toggle"),

        // Paywall Acto I
        paywallModal: document.getElementById("paywall-modal"),
        appOverlay: document.getElementById("app-overlay"),

        // Menú principal y precarga
        mainMenu: document.getElementById("main-menu"),
        mainMenuBg: document.getElementById("main-menu-bg"),
        menuBtnNew: document.getElementById("menu-btn-new"),
        menuBtnContinue: document.getElementById("menu-btn-continue"),
        menuBtnSettings: document.getElementById("menu-btn-settings"),
        menuBtnDirector: document.getElementById("menu-btn-director"),
        preloadStatus: document.getElementById("preload-status"),
        preloadText: document.getElementById("preload-text"),
        btnMenuFullscreen: document.getElementById("btn-menu-fullscreen"),

        // Ajustes unificados
        btnHudSettings: document.getElementById("btn-settings"),
        settingsModal: document.getElementById("settings-modal"),
        btnCloseSettings: document.getElementById("btn-close-settings"),
        settingsTabs: Array.from(document.querySelectorAll(".settings-tab")),
        settingsPanes: Array.from(document.querySelectorAll(".settings-pane")),
        settingsIngameFooter: document.getElementById("settings-ingame-footer"),
        btnReturnMenu: document.getElementById("btn-return-menu"),

        // Controles de audio
        sliderMusic: document.getElementById("slider-music"),
        valMusic: document.getElementById("val-music"),
        sliderVoice: document.getElementById("slider-voice"),
        valVoice: document.getElementById("val-voice"),
        sliderSfx: document.getElementById("slider-sfx"),
        valSfx: document.getElementById("val-sfx"),
        toggleMute: document.getElementById("toggle-mute"),

        // Controles de accesibilidad
        selectTextSpeed: document.getElementById("select-text-speed"),
        selectFontSize: document.getElementById("select-font-size"),
        toggleReduceMotion: document.getElementById("toggle-reduce-motion"),
        toggleParticles: document.getElementById("toggle-particles"),

        // Guardado y Modo Director
        autosaveInfo: document.getElementById("autosave-info"),
        saveSlotsList: document.getElementById("save-slots-list"),
        directorSceneList: document.getElementById("director-scene-list")
      };

      this.loadAccessibilitySettings();
      this.syncAudioUI();
      this.bindEvents();
      this.bindMenuAndSettingsEvents();
      this.renderDirectorList();
      this.refreshSaveUI();
      this.loadMenuBackground();
      this.preloadAllAssets();
    }

    /* =========================================================
       PRECARGA TOTAL DE RECURSOS AL INICIAR
       ========================================================= */
    collectAllMediaSources() {
      const uniqueSources = new Map();
      Object.values(this.scenes).forEach((scene) => {
        if (!scene || !Array.isArray(scene.steps)) return;
        scene.steps.forEach((step) => {
          const resolved = this.resolveMediaSources(step);
          if (resolved && !uniqueSources.has(resolved.key)) {
            uniqueSources.set(resolved.key, resolved);
          }
        });
      });
      return Array.from(uniqueSources.values());
    }

    preloadSingleSource(sources) {
      if (this.mediaCache.has(sources.key)) {
        return Promise.resolve(this.mediaCache.get(sources.key));
      }
      if (this.preloadPromises.has(sources.key)) {
        return this.preloadPromises.get(sources.key);
      }

      const promise = new Promise((resolve) => {
        const loadImg = () => {
          const img = new Image();
          img.onload = () => {
            const entry = { type: "image", url: sources.imageUrl, element: img };
            this.mediaCache.set(sources.key, entry);
            resolve(entry);
          };
          img.onerror = () => {
            const entry = { type: "missing", url: sources.imageUrl };
            this.mediaCache.set(sources.key, entry);
            resolve(entry);
          };
          img.src = sources.imageUrl;
        };

        if (sources.forceImageOnly) {
          loadImg();
          return;
        }

        const video = document.createElement("video");
        video.muted = true;
        video.playsInline = true;
        video.preload = "auto";
        video.loop = sources.loop;

        let settled = false;
        const finishVideo = () => {
          if (settled) return;
          settled = true;
          const entry = { type: "video", url: sources.videoUrl, element: video };
          this.mediaCache.set(sources.key, entry);
          resolve(entry);
        };

        const fallbackToImage = () => {
          if (settled) return;
          settled = true;
          loadImg();
        };

        video.addEventListener("loadeddata", finishVideo, { once: true });
        video.addEventListener("error", fallbackToImage, { once: true });

        // Tiempo máximo de espera por vídeo para no bloquear la precarga
        setTimeout(() => {
          if (!settled) {
            if (video.readyState >= 2) finishVideo();
            else fallbackToImage();
          }
        }, 9000);

        video.src = sources.videoUrl;
        video.load();
      });

      this.preloadPromises.set(sources.key, promise);
      return promise;
    }

    preloadAllAssets() {
      const allSources = this.collectAllMediaSources();
      const total = allSources.length;
      if (total === 0) return;

      let loadedCount = 0;
      if (this.dom.preloadText) {
        this.dom.preloadText.textContent = `Precargando recursos (0/${total})...`;
      }

      Promise.all(
        allSources.map((src) =>
          this.preloadSingleSource(src).then((res) => {
            loadedCount += 1;
            if (this.dom.preloadText) {
              this.dom.preloadText.textContent =
                loadedCount >= total
                  ? `Recursos listos (${total}/${total})`
                  : `Precargando recursos (${loadedCount}/${total})...`;
            }
            return res;
          })
        )
      ).then(() => {
        if (this.dom.preloadStatus) {
          this.dom.preloadStatus.classList.add("is-ready");
        }
      });
    }

    setHooks(newHooks = {}) {
      this.hooks = Object.assign({}, this.hooks, newHooks);
    }

    getTypewriterDelay(char, index, text) {
      if (typeof this.hooks.getTypewriterDelay === "function") {
        const customDelay = this.hooks.getTypewriterDelay(char, index, text, this);
        if (typeof customDelay === "number" && !Number.isNaN(customDelay)) {
          return customDelay;
        }
      }

      if (global.vnHooks && typeof global.vnHooks.getTypewriterDelay === "function") {
        const globalDelay = global.vnHooks.getTypewriterDelay(char, index, text, this);
        if (typeof globalDelay === "number" && !Number.isNaN(globalDelay)) {
          return globalDelay;
        }
      }

      const speedMap = { slow: 42, normal: 22, fast: 10, instant: 0 };
      return speedMap[this.a11y.textSpeed] ?? 22;
    }

    onStepRendered(payload) {
      const mood =
        payload.step.mood ||
        payload.scene.mood ||
        (this.state.cordura < 40 ? "crimson" : "amber");

      if (this.atmosphere) {
        this.atmosphere.setMood(mood);
        this.atmosphere.updateSanity(this.state.cordura);
      }

      if (this.audio) {
        const musicUrl =
          payload.step.music ||
          payload.step.bgm ||
          payload.scene.music ||
          payload.scene.bgm;
        this.audio.playMusic(musicUrl || null, mood);

        if (payload.step.voice) {
          this.audio.playVoice(payload.step.voice);
        } else {
          this.audio.stopVoice();
        }
      }

      this.autoSave();

      if (typeof this.hooks.onStepRendered === "function") {
        this.hooks.onStepRendered(payload, this);
      }
      if (global.vnHooks && typeof global.vnHooks.onStepRendered === "function") {
        global.vnHooks.onStepRendered(payload, this);
      }
      document.dispatchEvent(new CustomEvent("vn:stepRendered", { detail: payload }));
    }

    onChoiceSelected(payload) {
      if (this.audio) this.audio.playSfx("choice");
      if (this.atmosphere) this.atmosphere.updateSanity(this.state.cordura);

      if (this.dom.btnProfileToggle) {
        this.dom.btnProfileToggle.classList.add("has-update");
      }

      this.autoSave();

      if (typeof this.hooks.onChoiceSelected === "function") {
        this.hooks.onChoiceSelected(payload, this);
      }
      if (global.vnHooks && typeof global.vnHooks.onChoiceSelected === "function") {
        global.vnHooks.onChoiceSelected(payload, this);
      }
      document.dispatchEvent(new CustomEvent("vn:choiceSelected", { detail: payload }));
    }

    /* =========================================================
       PAYWALL MINIMALISTA (BLUR + BOTÓN AMARILLO + CÓDIGO + PAGO FALSO)
       ========================================================= */
    isActTwoOrBeyond(sceneId) {
      if (!sceneId) return false;
      const targetScene = this.scenes[sceneId];
      if (targetScene && typeof targetScene.act === "number" && targetScene.act >= 2) {
        return true;
      }
      return /^scene_0?(5|6|7|8|9|10|11|12|13|14|15|16)\b/i.test(sceneId) || /^act2_/i.test(sceneId);
    }

    triggerPaywallModal() {
      if (this.audio) this.audio.playSfx("paywall");
      this.autoSave();

      if (this.dom.mediaContainer) {
        this.dom.mediaContainer.classList.add("is-blurred");
      }
      if (this.dom.dialogueBox) this.dom.dialogueBox.classList.add("hidden");
      if (this.dom.decisionsOverlay) this.dom.decisionsOverlay.classList.add("hidden");

      const modal = this.dom.paywallModal || document.getElementById("paywall-modal");
      if (modal) {
        modal.classList.remove("hidden");
        modal.classList.add("active");
      }

      this.renderPaywallGate();
    }

    renderPaywallGate() {
      const overlay = this.dom.appOverlay || document.getElementById("app-overlay");
      if (!overlay) return;

      overlay.innerHTML = `
        <div class="paywall-gate-box">
          <span class="paywall-gate-badge">Fin del Acto I</span>
          <h2 class="paywall-gate-title">Continúa la historia de IsloTé</h2>

          <button id="btn-buy-full-game" class="btn-unlock-yellow" type="button">
            Desbloquear juego completo
          </button>

          <div class="promo-code-group">
            <div class="promo-code-row">
              <input
                id="promo-code-input"
                class="promo-code-input"
                type="text"
                placeholder="Introduce código promocional"
                autocomplete="off"
              />
              <button id="btn-apply-promo" class="promo-code-btn" type="button">Aplicar</button>
            </div>
            <div id="promo-feedback" class="promo-feedback" aria-live="polite"></div>
          </div>

          <button id="btn-paywall-menu" class="paywall-menu-btn" type="button">
            Volver al menú principal
          </button>
        </div>
      `;

      const unlockBtn = document.getElementById("btn-buy-full-game");
      if (unlockBtn) {
        unlockBtn.addEventListener("click", () => {
          if (this.audio) this.audio.playSfx("click");
          this.renderFakeCheckoutPage();
        });
      }

      const promoInput = document.getElementById("promo-code-input");
      const promoBtn = document.getElementById("btn-apply-promo");
      const promoFeedback = document.getElementById("promo-feedback");

      const handlePromoAttempt = () => {
        if (this.audio) this.audio.playSfx("click");
        const code = promoInput ? promoInput.value.trim() : "";
        if (!promoFeedback) return;
        promoFeedback.textContent = code
          ? "Código promocional no válido o no disponible en esta demo."
          : "Introduce un código promocional.";
      };

      if (promoBtn) promoBtn.addEventListener("click", handlePromoAttempt);
      if (promoInput) {
        promoInput.addEventListener("keydown", (e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            handlePromoAttempt();
          }
        });
      }

      const menuBtn = document.getElementById("btn-paywall-menu");
      if (menuBtn) {
        menuBtn.addEventListener("click", () => {
          if (this.audio) this.audio.playSfx("click");
          this.closePaywallModal();
          this.returnToMainMenu();
        });
      }
    }

    renderFakeCheckoutPage() {
      const overlay = this.dom.appOverlay || document.getElementById("app-overlay");
      if (!overlay) return;

      overlay.innerHTML = `
        <div class="checkout-card">
          <div class="checkout-top">
            <h2>Pasarela de Pago</h2>
            <span class="checkout-price-tag">9,99 €</span>
          </div>

          <div class="checkout-product-box">
            <strong>IsloTé: El Peso del Olvido — Edición Completa</strong>
            Acceso inmediato a los Actos II, III y IV y a los 3 desenlaces alternativos.
          </div>

          <form id="fake-checkout-form" class="checkout-form" novalidate>
            <div class="checkout-field">
              <label for="cc-name">Titular de la tarjeta</label>
              <input id="cc-name" type="text" placeholder="Nombre y apellidos" autocomplete="off" />
            </div>

            <div class="checkout-field">
              <label for="cc-number">Número de tarjeta</label>
              <input id="cc-number" type="text" inputmode="numeric" maxlength="19" placeholder="0000 0000 0000 0000" autocomplete="off" />
            </div>

            <div class="checkout-row-2">
              <div class="checkout-field">
                <label for="cc-exp">Caducidad</label>
                <input id="cc-exp" type="text" maxlength="5" placeholder="MM/AA" autocomplete="off" />
              </div>
              <div class="checkout-field">
                <label for="cc-cvc">CVC</label>
                <input id="cc-cvc" type="text" inputmode="numeric" maxlength="4" placeholder="123" autocomplete="off" />
              </div>
            </div>

            <div class="checkout-field">
              <label for="cc-email">Correo electrónico</label>
              <input id="cc-email" type="email" placeholder="tu@correo.com" autocomplete="off" />
            </div>

            <div id="checkout-feedback" class="checkout-feedback" aria-live="polite"></div>

            <div class="checkout-actions">
              <button type="submit" class="btn-unlock-yellow">
                Pagar 9,99 € y Desbloquear
              </button>
              <button type="button" id="btn-checkout-back" class="checkout-back-btn">
                ← Volver atrás
              </button>
            </div>
          </form>
        </div>
      `;

      // Formateo visual automático de número de tarjeta y caducidad para que quede realista en la demo
      const ccNumber = document.getElementById("cc-number");
      if (ccNumber) {
        ccNumber.addEventListener("input", (e) => {
          const digits = e.target.value.replace(/\D/g, "").slice(0, 16);
          e.target.value = digits.replace(/(.{4})/g, "$1 ").trim();
        });
      }

      const ccExp = document.getElementById("cc-exp");
      if (ccExp) {
        ccExp.addEventListener("input", (e) => {
          const digits = e.target.value.replace(/\D/g, "").slice(0, 4);
          e.target.value = digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
        });
      }

      const form = document.getElementById("fake-checkout-form");
      const feedback = document.getElementById("checkout-feedback");
      if (form) {
        form.addEventListener("submit", (e) => {
          e.preventDefault();
          if (this.audio) this.audio.playSfx("click");
          if (feedback) {
            feedback.textContent = "Pasarela simulada: compra deshabilitada en la versión de presentación.";
          }
        });
      }

      const backBtn = document.getElementById("btn-checkout-back");
      if (backBtn) {
        backBtn.addEventListener("click", () => {
          if (this.audio) this.audio.playSfx("click");
          this.renderPaywallGate();
        });
      }
    }

    closePaywallModal() {
      const modal = this.dom.paywallModal || document.getElementById("paywall-modal");
      if (modal) {
        modal.classList.remove("active");
        modal.classList.add("hidden");
      }
      if (this.dom.mediaContainer) {
        this.dom.mediaContainer.classList.remove("is-blurred");
      }
    }

    /* =========================================================
       MENÚ PRINCIPAL Y MODAL DE AJUSTES
       ========================================================= */
    bindMenuAndSettingsEvents() {
      if (this.dom.menuBtnNew) {
        this.dom.menuBtnNew.addEventListener("click", () => {
          if (this.audio) this.audio.playSfx("choice");
          this.startNewGame();
        });
      }
      if (this.dom.btnMenuFullscreen) {
        this.dom.btnMenuFullscreen.addEventListener("click", () => this.toggleFullscreen());
      }

      if (this.dom.menuBtnContinue) {
        this.dom.menuBtnContinue.addEventListener("click", () => {
          if (this.audio) this.audio.playSfx("click");
          this.continueLatestSave();
        });
      }

      if (this.dom.menuBtnSettings) {
        this.dom.menuBtnSettings.addEventListener("click", () => {
          if (this.audio) this.audio.playSfx("click");
          this.openSettings("audio");
        });
      }

      if (this.dom.menuBtnDirector) {
        this.dom.menuBtnDirector.addEventListener("click", () => {
          if (this.audio) this.audio.playSfx("click");
          this.openSettings("director");
        });
      }

      if (this.dom.btnHudSettings) {
        this.dom.btnHudSettings.addEventListener("click", () => {
          if (this.audio) this.audio.playSfx("click");
          this.openSettings("audio");
        });
      }

      if (this.dom.btnCloseSettings) {
        this.dom.btnCloseSettings.addEventListener("click", () => {
          if (this.audio) this.audio.playSfx("click");
          this.closeSettings();
        });
      }

      if (this.dom.settingsModal) {
        this.dom.settingsModal.addEventListener("click", (event) => {
          if (event.target === this.dom.settingsModal) {
            this.closeSettings();
          }
        });
      }

      this.dom.settingsTabs.forEach((tab) => {
        tab.addEventListener("click", () => {
          if (this.audio) this.audio.playSfx("click");
          this.switchSettingsTab(tab.dataset.tab);
        });
      });

      if (this.dom.btnReturnMenu) {
        this.dom.btnReturnMenu.addEventListener("click", () => {
          if (this.audio) this.audio.playSfx("click");
          this.returnToMainMenu();
        });
      }

      // Controles de Audio
      if (this.dom.sliderMusic) {
        this.dom.sliderMusic.addEventListener("input", (e) => {
          const val = Number(e.target.value);
          if (this.dom.valMusic) this.dom.valMusic.textContent = `${val}%`;
          if (this.audio) this.audio.setVolumes({ music: val / 100 });
        });
      }

      if (this.dom.sliderVoice) {
        this.dom.sliderVoice.addEventListener("input", (e) => {
          const val = Number(e.target.value);
          if (this.dom.valVoice) this.dom.valVoice.textContent = `${val}%`;
          if (this.audio) this.audio.setVolumes({ voice: val / 100 });
        });
      }

      if (this.dom.sliderSfx) {
        this.dom.sliderSfx.addEventListener("input", (e) => {
          const val = Number(e.target.value);
          if (this.dom.valSfx) this.dom.valSfx.textContent = `${val}%`;
          if (this.audio) this.audio.setVolumes({ sfx: val / 100 });
        });
      }

      if (this.dom.toggleMute) {
        this.dom.toggleMute.addEventListener("change", (e) => {
          if (this.audio) this.audio.setVolumes({ muted: e.target.checked });
        });
      }

      // Controles de Accesibilidad
      if (this.dom.selectTextSpeed) {
        this.dom.selectTextSpeed.addEventListener("change", (e) => {
          this.a11y.textSpeed = e.target.value;
          this.saveAccessibilitySettings();
        });
      }

      if (this.dom.selectFontSize) {
        this.dom.selectFontSize.addEventListener("change", (e) => {
          this.a11y.fontSize = e.target.value;
          this.applyAccessibilitySettings();
          this.saveAccessibilitySettings();
        });
      }

      if (this.dom.toggleReduceMotion) {
        this.dom.toggleReduceMotion.addEventListener("change", (e) => {
          this.a11y.reduceMotion = e.target.checked;
          this.applyAccessibilitySettings();
          this.saveAccessibilitySettings();
        });
      }

      if (this.dom.toggleParticles) {
        this.dom.toggleParticles.addEventListener("change", (e) => {
          this.a11y.particlesEnabled = e.target.checked;
          this.applyAccessibilitySettings();
          this.saveAccessibilitySettings();
        });
      }
      const btnMenuFs = document.getElementById("btn-menu-fullscreen");
      if (btnMenuFs) {
        btnMenuFs.addEventListener("click", () => this.toggleFullscreen());

        const syncMenuFsIcon = () => {
          const isFull = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
          btnMenuFs.classList.toggle("is-fullscreen", isFull);
        };
        document.addEventListener("fullscreenchange", syncMenuFsIcon);
        document.addEventListener("webkitfullscreenchange", syncMenuFsIcon);
      }
    }

    loadMenuBackground() {
      if (!this.dom.mainMenuBg) return;
      const video = document.createElement("video");
      video.autoplay = true;
      video.loop = true;
      video.muted = true;
      video.playsInline = true;

      video.addEventListener(
        "loadeddata",
        () => {
          this.dom.mainMenuBg.innerHTML = "";
          this.dom.mainMenuBg.appendChild(video);
          video.play().catch(() => {});
        },
        { once: true }
      );

      video.addEventListener(
        "error",
        () => {
          const img = document.createElement("img");
          img.alt = "Fondo del menú de IsloTé";
          img.onload = () => {
            this.dom.mainMenuBg.innerHTML = "";
            this.dom.mainMenuBg.appendChild(img);
          };
          img.src = "assets/media/menu-bg.jpg";
        },
        { once: true }
      );

      video.src = "assets/media/menu-bg.mp4";
    }

    startNewGame() {
      this.stopTypewriter();
      this.clearCurtainTimers();
      this.activeMediaKey = null;
      this.state.reset();

      this.closeSettings();
      this.closePaywallModal();
      if (this.dom.profileModal) this.dom.profileModal.classList.add("hidden");
      if (this.dom.mainMenu) this.dom.mainMenu.classList.add("hidden");

      this.updateProfileUI();
      if (this.atmosphere) this.atmosphere.updateSanity(this.state.cordura);
      this.loadScene("scene_01");
    }

    returnToMainMenu() {
      this.stopTypewriter();
      this.clearCurtainTimers();
      if (this.audio) this.audio.stopVoice();

      this.closeSettings();
      this.closePaywallModal();
      if (this.dom.sceneCurtain) this.dom.sceneCurtain.classList.add("hidden");
      if (this.dom.profileModal) this.dom.profileModal.classList.add("hidden");
      if (this.dom.mainMenu) this.dom.mainMenu.classList.remove("hidden");

      this.refreshSaveUI();
    }

    openSettings(defaultTab = "audio") {
      if (!this.dom.settingsModal) return;
      const isInGame = this.dom.mainMenu && this.dom.mainMenu.classList.contains("hidden");
      if (this.dom.settingsIngameFooter) {
        this.dom.settingsIngameFooter.classList.toggle("hidden", !isInGame);
      }
      this.switchSettingsTab(defaultTab);
      this.refreshSaveUI();
      this.dom.settingsModal.classList.remove("hidden");
    }

    closeSettings() {
      if (this.dom.settingsModal) {
        this.dom.settingsModal.classList.add("hidden");
      }
    }

    switchSettingsTab(tabName) {
      this.dom.settingsTabs.forEach((tab) => {
        tab.classList.toggle("is-active", tab.dataset.tab === tabName);
      });
      this.dom.settingsPanes.forEach((pane) => {
        pane.classList.toggle("is-active", pane.dataset.pane === tabName);
      });
    }

    syncAudioUI() {
      if (!this.audio) return;
      const m = Math.round(this.audio.musicVolume * 100);
      const v = Math.round(this.audio.voiceVolume * 100);
      const s = Math.round(this.audio.sfxVolume * 100);

      if (this.dom.sliderMusic) this.dom.sliderMusic.value = String(m);
      if (this.dom.valMusic) this.dom.valMusic.textContent = `${m}%`;
      if (this.dom.sliderVoice) this.dom.sliderVoice.value = String(v);
      if (this.dom.valVoice) this.dom.valVoice.textContent = `${v}%`;
      if (this.dom.sliderSfx) this.dom.sliderSfx.value = String(s);
      if (this.dom.valSfx) this.dom.valSfx.textContent = `${s}%`;
      if (this.dom.toggleMute) this.dom.toggleMute.checked = Boolean(this.audio.muted);
    }

    loadAccessibilitySettings() {
      try {
        const saved = JSON.parse(localStorage.getItem(A11Y_KEY) || "null");
        if (saved && typeof saved === "object") {
          Object.assign(this.a11y, saved);
        }
      } catch (_) {}

      if (this.dom.selectTextSpeed) this.dom.selectTextSpeed.value = this.a11y.textSpeed;
      if (this.dom.selectFontSize) this.dom.selectFontSize.value = this.a11y.fontSize;
      if (this.dom.toggleReduceMotion) this.dom.toggleReduceMotion.checked = this.a11y.reduceMotion;
      if (this.dom.toggleParticles) this.dom.toggleParticles.checked = this.a11y.particlesEnabled;

      this.applyAccessibilitySettings();
    }

    saveAccessibilitySettings() {
      try {
        localStorage.setItem(A11Y_KEY, JSON.stringify(this.a11y));
      } catch (_) {}
    }

    applyAccessibilitySettings() {
      document.body.classList.remove("font-large", "font-xlarge", "reduce-motion");
      if (this.a11y.fontSize === "large") document.body.classList.add("font-large");
      if (this.a11y.fontSize === "xlarge") document.body.classList.add("font-xlarge");
      if (this.a11y.reduceMotion) document.body.classList.add("reduce-motion");

      if (this.atmosphere) {
        this.atmosphere.setAccessibility({
          particlesEnabled: this.a11y.particlesEnabled,
          reduceMotion: this.a11y.reduceMotion
        });
      }
    }

    /* =========================================================
       GUARDADO Y MODO DIRECTOR
       ========================================================= */
    serializeState() {
      const scene = this.scenes[this.state.currentSceneId];
      return {
        timestamp: Date.now(),
        act: scene ? scene.act || 1 : 1,
        sceneTitle: scene ? scene.title : this.state.currentSceneId,
        archetype: this.state.getActiveArchetype().name,
        state: {
          cordura: this.state.cordura,
          rencor: this.state.rencor,
          afectoFraternal: this.state.afectoFraternal,
          ego: this.state.ego,
          inclinacionAlquimia: this.state.inclinacionAlquimia,
          controlAlquimico: this.state.controlAlquimico,
          paranoia: this.state.paranoia,
          alianzaRata: this.state.alianzaRata,
          vulnerabilidad: this.state.vulnerabilidad,
          currentSceneId: this.state.currentSceneId,
          currentStepIndex: this.state.currentStepIndex,
          decisionHistory: [...this.state.decisionHistory]
        }
      };
    }

    readSave(key) {
      try {
        return JSON.parse(localStorage.getItem(key) || "null");
      } catch (_) {
        return null;
      }
    }

    autoSave() {
      if (!this.dom.mainMenu || !this.dom.mainMenu.classList.contains("hidden")) return;
      try {
        localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(this.serializeState()));
        this.refreshSaveUI();
      } catch (_) {}
    }

    saveToSlot(slotKey) {
      try {
        localStorage.setItem(slotKey, JSON.stringify(this.serializeState()));
        this.refreshSaveUI();
      } catch (_) {}
    }

    deleteSlot(slotKey) {
      try {
        localStorage.removeItem(slotKey);
        this.refreshSaveUI();
      } catch (_) {}
    }

    applySavePayload(payload) {
      if (!payload || !payload.state) return;

      this.stopTypewriter();
      this.clearCurtainTimers();
      this.activeMediaKey = null;

      Object.assign(this.state, payload.state);

      this.closeSettings();
      this.closePaywallModal();
      if (this.dom.mainMenu) this.dom.mainMenu.classList.add("hidden");

      this.updateProfileUI();
      if (this.atmosphere) this.atmosphere.updateSanity(this.state.cordura);

      const scene = this.scenes[this.state.currentSceneId];
      if (!scene) {
        this.loadScene("scene_01");
        return;
      }

      const actText = `ACTO ${this.toRoman(scene.act || 1)}`;
      if (this.dom.actLabel) this.dom.actLabel.textContent = actText;
      if (this.dom.sceneTitle) this.dom.sceneTitle.textContent = scene.title || "";
      if (this.dom.sceneCurtain) this.dom.sceneCurtain.classList.add("hidden");

      this.dom.decisionsOverlay.classList.add("hidden");
      this.dom.dialogueBox.classList.remove("hidden");
      this.renderStep(false);
    }

    continueLatestSave() {
      const candidates = [AUTOSAVE_KEY, ...SLOT_KEYS]
        .map((k) => this.readSave(k))
        .filter(Boolean)
        .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));

      if (candidates.length > 0) {
        this.applySavePayload(candidates[0]);
      }
    }

    refreshSaveUI() {
      const autosave = this.readSave(AUTOSAVE_KEY);
      const slotSaves = SLOT_KEYS.map((k) => this.readSave(k));
      const hasAnySave = Boolean(autosave || slotSaves.some(Boolean));

      if (this.dom.menuBtnContinue) {
        this.dom.menuBtnContinue.disabled = !hasAnySave;
      }

      if (this.dom.autosaveInfo) {
        if (autosave) {
          const dateStr = new Date(autosave.timestamp).toLocaleString("es-ES", {
            dateStyle: "short",
            timeStyle: "short"
          });
          this.dom.autosaveInfo.innerHTML = `Autoguardado: <strong>${autosave.sceneTitle}</strong> (${dateStr}) <button type="button" class="slot-btn" id="btn-load-autosave">Cargar</button>`;
          const loadAutoBtn = document.getElementById("btn-load-autosave");
          if (loadAutoBtn) {
            loadAutoBtn.addEventListener("click", () => this.applySavePayload(autosave));
          }
        } else {
          this.dom.autosaveInfo.textContent = "Sin autoguardado todavía.";
        }
      }

      if (!this.dom.saveSlotsList) return;
      const isInGame = this.dom.mainMenu && this.dom.mainMenu.classList.contains("hidden");
      this.dom.saveSlotsList.innerHTML = "";

      SLOT_KEYS.forEach((slotKey, index) => {
        const data = slotSaves[index];
        const row = document.createElement("div");
        row.className = "slot-item";

        const info = document.createElement("div");
        if (data) {
          const dateStr = new Date(data.timestamp).toLocaleString("es-ES", {
            dateStyle: "short",
            timeStyle: "short"
          });
          info.innerHTML = `<strong>Ranura ${index + 1} · ${data.sceneTitle}</strong><br><small>${data.archetype} · ${dateStr}</small>`;
        } else {
          info.innerHTML = `<strong>Ranura ${index + 1}</strong><br><small>Vacía</small>`;
        }

        const actions = document.createElement("div");
        actions.className = "slot-actions";

        if (isInGame) {
          const saveBtn = document.createElement("button");
          saveBtn.type = "button";
          saveBtn.className = "slot-btn";
          saveBtn.textContent = "Guardar";
          saveBtn.addEventListener("click", () => {
            if (this.audio) this.audio.playSfx("click");
            this.saveToSlot(slotKey);
          });
          actions.appendChild(saveBtn);
        }

        if (data) {
          const loadBtn = document.createElement("button");
          loadBtn.type = "button";
          loadBtn.className = "slot-btn";
          loadBtn.textContent = "Cargar";
          loadBtn.addEventListener("click", () => {
            if (this.audio) this.audio.playSfx("click");
            this.applySavePayload(data);
          });

          const delBtn = document.createElement("button");
          delBtn.type = "button";
          delBtn.className = "slot-btn";
          delBtn.textContent = "Borrar";
          delBtn.addEventListener("click", () => {
            if (this.audio) this.audio.playSfx("click");
            this.deleteSlot(slotKey);
          });

          actions.appendChild(loadBtn);
          actions.appendChild(delBtn);
        }

        row.appendChild(info);
        row.appendChild(actions);
        this.dom.saveSlotsList.appendChild(row);
      });
    }

    renderDirectorList() {
      if (!this.dom.directorSceneList) return;
      this.dom.directorSceneList.innerHTML = "";

      const seenIds = new Set();
      const sceneEntries = Object.values(this.scenes).filter((scene) => {
        if (!scene || !scene.id || seenIds.has(scene.id)) return false;
        seenIds.add(scene.id);
        return true;
      });

      if (sceneEntries.length === 0) {
        this.dom.directorSceneList.innerHTML =
          '<p class="save-hint">No hay escenas cargadas todavía.</p>';
        return;
      }

      sceneEntries.forEach((scene) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "director-item";
        btn.innerHTML = `
          <small>ACTO ${this.toRoman(scene.act || 1)} · ${scene.id}</small>
          <strong>${scene.title || scene.id}</strong>
        `;
        btn.addEventListener("click", () => {
          if (this.audio) this.audio.playSfx("choice");
          this.closeSettings();
          this.stopTypewriter();
          this.clearCurtainTimers();
          this.activeMediaKey = null;
          this.closePaywallModal();
          if (this.dom.mainMenu) this.dom.mainMenu.classList.add("hidden");
          this.updateProfileUI();
          this.loadScene(scene.id);
        });
        this.dom.directorSceneList.appendChild(btn);
      });
    }

    /* =========================================================
       EVENTOS DEL JUEGO Y NARRATIVA
       ========================================================= */
    bindEvents() {
      this.dom.btnNextStep.addEventListener("click", () => {
        if (this.audio) this.audio.playSfx("next");
        this.nextStep();
      });

      this.dom.dialogueText.addEventListener("click", () => {
        if (this.isTyping) {
          this.completeTypewriter();
        }
      });

      if (this.dom.sceneCurtain) {
        this.dom.sceneCurtain.addEventListener("click", () => this.dismissSceneCurtain());
      }

      if (this.dom.btnFullscreenToggle) {
        this.dom.btnFullscreenToggle.addEventListener("click", () => this.toggleFullscreen());

        const syncFullscreenIcon = () => {
          const isFull = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
          this.dom.btnFullscreenToggle.classList.toggle("is-fullscreen", isFull);
        };

        document.addEventListener("fullscreenchange", syncFullscreenIcon);
        document.addEventListener("webkitfullscreenchange", syncFullscreenIcon);
      }

      this.dom.btnProfileToggle.addEventListener("click", () => {
        if (this.audio) this.audio.playSfx("page");
        this.dom.btnProfileToggle.classList.remove("has-update");
        const isHidden = this.dom.profileModal.classList.toggle("hidden");
        this.dom.btnProfileToggle.setAttribute("aria-expanded", String(!isHidden));
      });

      document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
          if (this.dom.settingsModal && !this.dom.settingsModal.classList.contains("hidden")) {
            this.closeSettings();
            return;
          }
          if (!this.dom.profileModal.classList.contains("hidden")) {
            this.dom.profileModal.classList.add("hidden");
            this.dom.btnProfileToggle.setAttribute("aria-expanded", "false");
            return;
          }
        }

        const isMenuVisible =
          this.dom.mainMenu && !this.dom.mainMenu.classList.contains("hidden");
        const isSettingsOpen =
          this.dom.settingsModal && !this.dom.settingsModal.classList.contains("hidden");
        const isPaywallOpen =
          this.dom.paywallModal && !this.dom.paywallModal.classList.contains("hidden");
        if (isMenuVisible || isSettingsOpen || isPaywallOpen) return;

        const isCurtainVisible =
          this.dom.sceneCurtain && !this.dom.sceneCurtain.classList.contains("hidden");
        if ((event.key === " " || event.key === "Enter") && isCurtainVisible) {
          event.preventDefault();
          this.dismissSceneCurtain();
          return;
        }

        const isProfileOpen = !this.dom.profileModal.classList.contains("hidden");
        const isDialogueVisible = !this.dom.dialogueBox.classList.contains("hidden");
        const isDecisionsHidden = this.dom.decisionsOverlay.classList.contains("hidden");
        if (
          (event.key === " " || event.key === "Enter") &&
          !isProfileOpen &&
          isDialogueVisible &&
          isDecisionsHidden
        ) {
          event.preventDefault();
          if (this.audio) this.audio.playSfx("next");
          this.nextStep();
        }
      });
    }

    toggleFullscreen() {
      const target = document.getElementById("game-viewport") || document.documentElement;
      const isNativeFull = Boolean(document.fullscreenElement || document.webkitFullscreenElement);

      if (isNativeFull) {
        if (document.exitFullscreen) {
          document.exitFullscreen().catch(() => {});
        } else if (document.webkitExitFullscreen) {
          document.webkitExitFullscreen();
        }
        return;
      }

      // Si está incrustado dentro de Wix (iframe de terceros) y Wix bloquea fullscreen, abrir en pestaña completa
      const openStandalone = () => {
        if (window.self !== window.top) {
          window.open(window.location.href, "_blank", "noopener,noreferrer");
        }
      };

      if (target.requestFullscreen) {
        target.requestFullscreen().catch(openStandalone);
      } else if (target.webkitRequestFullscreen) {
        try {
          target.webkitRequestFullscreen();
        } catch (e) {
          openStandalone();
        }
      } else {
        openStandalone();
      }
    }

    playIrisTransition() {
      if (!this.dom.transitionIris || this.a11y.reduceMotion) return;
      this.dom.transitionIris.classList.add("is-active");
      setTimeout(() => {
        this.dom.transitionIris.classList.remove("is-active");
      }, 420);
    }

    loadScene(sceneId) {
      if (this.isActTwoOrBeyond(sceneId) && !this.state.isFullVersionUnlocked) {
        this.triggerPaywallModal();
        return;
      }

      const scene = this.scenes[sceneId];
      if (!scene) {
        console.warn(`[Engine] Escena no encontrada: ${sceneId}`);
        return;
      }

      if (this.dom.mediaContainer) {
        this.dom.mediaContainer.classList.remove("is-blurred");
      }

      this.playIrisTransition();
      this.state.currentSceneId = scene.id || sceneId;
      this.state.currentStepIndex = 0;

      const actText = `ACTO ${this.toRoman(scene.act || 1)}`;
      if (this.dom.actLabel) this.dom.actLabel.textContent = actText;
      if (this.dom.sceneTitle) this.dom.sceneTitle.textContent = scene.title || "";

      this.dom.decisionsOverlay.classList.add("hidden");
      this.dom.dialogueBox.classList.remove("hidden");

      const isChoiceBranch = (scene.id || sceneId).includes("_choice_");
      if (!isChoiceBranch && this.dom.sceneCurtain) {
        this.playSceneCurtain(actText, scene.title || "");
        this.renderStep(true);
      } else {
        this.renderStep(false);
      }
    }

    playSceneCurtain(actText, titleText) {
      this.clearCurtainTimers();
      this.dom.curtainAct.textContent = actText;
      this.dom.curtainTitle.textContent = titleText;
      this.dom.sceneCurtain.classList.remove("hidden", "is-fading");

      const fadeTimer = setTimeout(() => {
        this.dom.sceneCurtain.classList.add("is-fading");
      }, 1500);

      const hideTimer = setTimeout(() => {
        this.dom.sceneCurtain.classList.add("hidden");
        this.dom.sceneCurtain.classList.remove("is-fading");
        if (this.fullCurrentText && !this.isTyping && this.dom.dialogueText.textContent === "") {
          this.startTypewriter(this.fullCurrentText);
        }
      }, 2200);

      this.curtainTimers.push(fadeTimer, hideTimer);
    }

    dismissSceneCurtain() {
      if (!this.dom.sceneCurtain) return;
      this.clearCurtainTimers();
      this.dom.sceneCurtain.classList.add("hidden");
      this.dom.sceneCurtain.classList.remove("is-fading");
      if (this.fullCurrentText && !this.isTyping && this.dom.dialogueText.textContent === "") {
        this.startTypewriter(this.fullCurrentText);
      }
    }

    clearCurtainTimers() {
      this.curtainTimers.forEach((id) => clearTimeout(id));
      this.curtainTimers = [];
    }

    renderStep(delayTypewriter = false) {
      const scene = this.scenes[this.state.currentSceneId];
      if (!scene || !Array.isArray(scene.steps)) return;

      const step = scene.steps[this.state.currentStepIndex];
      if (!step) return;

      if (step.media || step.mediaUrl) {
        this.renderMedia(step);
      }

      const speaker = step.speaker || "";
      const speakerRole = this.getSpeakerRole(speaker);
      this.dom.speakerName.textContent = speaker;
      this.dom.dialogueBox.dataset.speakerRole = speakerRole;

      this.renderStepDots(scene.steps.length, this.state.currentStepIndex);

      const isLowSanity = this.state.cordura < 40;
      this.dom.dialogueText.classList.toggle("low-sanity", isLowSanity);

      const textToRender =
        isLowSanity && speaker === "Narrador" && step.lowSanityText
          ? step.lowSanityText
          : step.text || "";

      this.stopTypewriter();
      this.fullCurrentText = textToRender;

      if (delayTypewriter) {
        this.dom.dialogueText.textContent = "";
      } else {
        this.startTypewriter(textToRender);
      }

      this.onStepRendered({
        sceneId: this.state.currentSceneId,
        scene,
        stepIndex: this.state.currentStepIndex,
        step,
        speaker,
        speakerRole,
        text: textToRender,
        isLowSanity
      });
    }

    getSpeakerRole(speaker) {
      const normalized = speaker.toLowerCase();
      if (normalized.includes("narrador")) return "narrator";
      if (normalized.includes("protagonista") || normalized.includes("bruja mala")) {
        return "protagonist";
      }
      if (normalized.includes("gemela") || normalized.includes("hermana")) {
        return "good-sister";
      }
      if (normalized.includes("rey") || normalized.includes("reina") || normalized.includes("padre")) {
        return "royalty";
      }
      if (normalized.includes("rata") || normalized.includes("gato")) {
        return "creature";
      }
      return "narrator";
    }

    renderStepDots(totalSteps, currentIndex) {
      if (!this.dom.stepProgressDots) return;
      this.dom.stepProgressDots.innerHTML = "";

      for (let i = 0; i < totalSteps; i++) {
        const dot = document.createElement("span");
        dot.className = "step-dot";
        if (i < currentIndex) dot.classList.add("is-done");
        if (i === currentIndex) dot.classList.add("is-current");
        this.dom.stepProgressDots.appendChild(dot);
      }
    }

    startTypewriter(text) {
      this.stopTypewriter();
      this.fullCurrentText = text;
      this.dom.dialogueText.textContent = "";
      if (this.dom.btnNextStep) this.dom.btnNextStep.classList.remove("is-ready");

      if (!text) return;

      const initialDelay = this.getTypewriterDelay(text[0], 0, text);
      if (initialDelay <= 0) {
        this.dom.dialogueText.textContent = text;
        if (this.dom.btnNextStep) this.dom.btnNextStep.classList.add("is-ready");
        return;
      }

      this.isTyping = true;
      let index = 0;

      const tick = () => {
        if (!this.isTyping) return;

        index += 1;
        this.dom.dialogueText.textContent = text.slice(0, index);

        if (this.audio && index % 4 === 1 && text[index - 1] !== " ") {
          this.audio.playTypeTick();
        }

        if (index >= text.length) {
          this.stopTypewriter();
          if (this.dom.btnNextStep) this.dom.btnNextStep.classList.add("is-ready");
          return;
        }

        const currentChar = text[index - 1];
        const delay = Math.max(0, this.getTypewriterDelay(currentChar, index, text));

        if (delay === 0) {
          this.completeTypewriter();
          return;
        }

        this.typewriterTimer = setTimeout(tick, delay);
      };

      this.typewriterTimer = setTimeout(tick, initialDelay);
    }

    completeTypewriter() {
      this.stopTypewriter();
      this.dom.dialogueText.textContent = this.fullCurrentText;
      if (this.dom.btnNextStep) this.dom.btnNextStep.classList.add("is-ready");
    }

    stopTypewriter() {
      if (this.typewriterTimer) {
        clearTimeout(this.typewriterTimer);
        this.typewriterTimer = null;
      }
      this.isTyping = false;
    }

    resolveMediaSources(input) {
      if (!input) return null;

      if (typeof input === "object" && input.mediaUrl) {
        const rawUrl = input.mediaUrl;
        const cleanBase = rawUrl.replace(/\.(mp4|jpg|jpeg|png|webp)$/i, "");
        const isImage = input.type === "image" || /\.(jpg|jpeg|png|webp)$/i.test(rawUrl);
        return {
          key: rawUrl,
          videoUrl: rawUrl.toLowerCase().endsWith(".mp4") ? rawUrl : `${cleanBase}.mp4`,
          imageUrl: isImage ? rawUrl : input.fallback || `${cleanBase}.jpg`,
          forceImageOnly: isImage,
          loop: Boolean(input.loop)
        };
      }

      const media = typeof input === "object" && input.media ? input.media : input;

      if (typeof media === "string") {
        const cleanBase = media.replace(/\.(mp4|jpg|jpeg|png|webp)$/i, "");
        return {
          key: cleanBase,
          videoUrl: `${cleanBase}.mp4`,
          imageUrl: `${cleanBase}.jpg`,
          forceImageOnly: false,
          loop: false
        };
      }

      if (media && typeof media === "object") {
        const rawPath = media.base || media.url || "";
        const cleanBase = rawPath.replace(/\.(mp4|jpg|jpeg|png|webp)$/i, "");
        return {
          key: cleanBase,
          videoUrl: rawPath.toLowerCase().endsWith(".mp4") ? rawPath : `${cleanBase}.mp4`,
          imageUrl: media.fallback || `${cleanBase}.jpg`,
          forceImageOnly: media.type === "image" && !media.preferVideo,
          loop: Boolean(media.loop)
        };
      }

      return null;
    }

    renderMedia(stepOrMedia) {
      const sources = this.resolveMediaSources(stepOrMedia);
      if (!sources || this.activeMediaKey === sources.key) return;

      const token = ++this.renderToken;
      const container = this.dom.mediaContainer;

      const commitLayer = (newElement) => {
        if (token !== this.renderToken) return;
        this.activeMediaKey = sources.key;

        const oldLayers = Array.from(container.querySelectorAll(".media-layer, .media-placeholder"));
        newElement.classList.add("media-layer");
        container.appendChild(newElement);

        void newElement.offsetWidth;
        newElement.classList.add("is-active");

        setTimeout(() => {
          oldLayers.forEach((el) => {
            if (el !== newElement && el.parentNode === container) {
              if (el.tagName === "VIDEO") {
                el.pause();
              }
              container.removeChild(el);
            }
          });
        }, 480);
      };

      // Usar recurso ya precargado en memoria si está disponible
      const cached = this.mediaCache.get(sources.key);
      if (cached) {
        if (cached.type === "video" && cached.element) {
          const vid = cached.element;
          vid.currentTime = 0;
          vid.loop = sources.loop;
          if (!sources.loop) {
            vid.onended = () => vid.pause();
          }
          vid.play().catch(() => {});
          commitLayer(vid);
          return;
        }
        if (cached.type === "image") {
          const img = document.createElement("img");
          img.alt = "Escena de IsloTé";
          img.src = cached.url;
          commitLayer(img);
          return;
        }
        if (cached.type === "missing") {
          commitLayer(this.createPlaceholder(cached.url));
          return;
        }
      }

      // Si aún se está precargando, esperar su promesa
      this.preloadSingleSource(sources).then((entry) => {
        if (token !== this.renderToken) return;
        if (entry.type === "video" && entry.element) {
          const vid = entry.element;
          vid.currentTime = 0;
          vid.loop = sources.loop;
          if (!sources.loop) {
            vid.onended = () => vid.pause();
          }
          vid.play().catch(() => {});
          commitLayer(vid);
        } else if (entry.type === "image") {
          const img = document.createElement("img");
          img.alt = "Escena de IsloTé";
          img.src = entry.url;
          commitLayer(img);
        } else {
          commitLayer(this.createPlaceholder(entry.url || sources.imageUrl));
        }
      });
    }

    createPlaceholder(assetPath) {
      const box = document.createElement("div");
      box.className = "media-placeholder";
      box.innerHTML = `
        <span>IsloTé · Recurso Visual No Encontrado</span>
        <small>${assetPath}</small>
      `;
      return box;
    }

    nextStep() {
      if (this.isTyping) {
        this.completeTypewriter();
        return;
      }

      const scene = this.scenes[this.state.currentSceneId];
      if (!scene) return;

      const nextIndex = this.state.currentStepIndex + 1;

      if (nextIndex < scene.steps.length) {
        this.state.currentStepIndex = nextIndex;
        this.renderStep(false);
        return;
      }

      if (scene.decision && Array.isArray(scene.decision.options) && scene.decision.options.length > 0) {
        this.showChoices(scene.decision.options, scene.decision.prompt, Boolean(scene.decision.triggersPaywall));
        return;
      }

      if (Array.isArray(scene.choices) && scene.choices.length > 0) {
        this.showChoices(scene.choices);
        return;
      }

      if (scene.nextScene) {
        this.loadScene(scene.nextScene);
      }
    }

    showChoices(choices, customPrompt = null, defaultTriggersPaywall = false) {
      if (this.dom.mediaContainer) {
        this.dom.mediaContainer.classList.add("is-blurred");
      }
      this.dom.dialogueBox.classList.add("hidden");

      if (this.dom.decisionsPrompt) {
        this.dom.decisionsPrompt.textContent =
          customPrompt || "Elige qué esencia guiará tu mano";
      }

      this.dom.choicesContainer.innerHTML = "";

      choices.forEach((choice, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "choice-btn tarot-card";

        const numeral = this.toRoman(idx + 1);
        btn.innerHTML = `
          <span class="tarot-numeral">ARCANA ${numeral}</span>
          <svg class="tarot-divider" viewBox="0 0 120 14" fill="none" aria-hidden="true">
            <path d="M4 7H48M72 7H116" stroke="currentColor" stroke-width="1" stroke-opacity="0.65" />
            <path d="M60 2L65 7L60 12L55 7Z" stroke="currentColor" stroke-width="1.1" />
          </svg>
          <span class="tarot-text"></span>
          <span class="tarot-footer-gem" aria-hidden="true"></span>
        `;
        btn.querySelector(".tarot-text").textContent = choice.label || choice.text || "";

        btn.addEventListener("click", () =>
          this.selectChoice(choice, defaultTriggersPaywall)
        );
        this.dom.choicesContainer.appendChild(btn);
      });

      this.dom.decisionsOverlay.classList.remove("hidden");
    }

    selectChoice(choice, defaultTriggersPaywall = false) {
      const choiceText = choice.label || choice.text || "";

      if (choice.effects) {
        if (global.updateState) {
          global.updateState(choice.effects);
        } else {
          this.state.applyEffects(choice.effects);
        }
      }

      const decisionEntry = {
        sceneId: this.state.currentSceneId,
        optionId: choice.id || null,
        choiceText,
        effects: choice.effects || {}
      };

      this.state.decisionHistory.push(decisionEntry);

      this.updateProfileUI();
      this.dom.decisionsOverlay.classList.add("hidden");
      if (this.dom.mediaContainer) {
        this.dom.mediaContainer.classList.remove("is-blurred");
      }

      this.onChoiceSelected({
        sceneId: this.state.currentSceneId,
        choice,
        effects: choice.effects || {},
        decision: decisionEntry,
        state: this.state
      });

      const shouldTriggerPaywall =
        Boolean(choice.triggersPaywall || defaultTriggersPaywall) ||
        this.state.currentSceneId === "scene_02" ||
        this.state.currentSceneId === "scene_2";

      if (shouldTriggerPaywall) {
        this.triggerPaywallModal();
        return;
      }

      if (choice.nextScene) {
        this.loadScene(choice.nextScene);
      }
    }

    updateProfileUI() {
      const primaryStats = ["cordura", "rencor", "afectoFraternal"];
      primaryStats.forEach((stat) => {
        const value = Math.round(this.state[stat] ?? 0);
        const valEl = document.getElementById(`val-${stat}`);
        const barEl = document.getElementById(`bar-${stat}`);
        if (valEl) valEl.textContent = `${value}%`;
        if (barEl) barEl.style.width = `${value}%`;
      });

      const alchemyDisplay = Math.max(
        this.state.inclinacionAlquimia ?? 0,
        this.state.controlAlquimico ?? 0
      );

      const secondaryMap = {
        ego: Math.round(this.state.ego ?? 0),
        inclinacionAlquimia: Math.round(alchemyDisplay),
        paranoia: Math.round(this.state.paranoia ?? 0)
      };

      Object.entries(secondaryMap).forEach(([stat, value]) => {
        const valEl = document.getElementById(`val-${stat}`);
        if (valEl) valEl.textContent = `${value}%`;
      });

      const archetype = this.state.getActiveArchetype();
      const nameEl = document.getElementById("archetype-name");
      const descEl = document.getElementById("archetype-desc");
      if (nameEl) nameEl.textContent = archetype.name;
      if (descEl) descEl.textContent = archetype.description;
    }

    toRoman(num) {
      const map = { 1: "I", 2: "II", 3: "III", 4: "IV", 5: "V", 6: "VI" };
      return map[num] || String(num);
    }
  }

  global.triggerPaywallModal = function () {
    if (global.vnEngine) {
      global.vnEngine.triggerPaywallModal();
    }
  };

  document.addEventListener("DOMContentLoaded", () => {
    const allScenes = Object.assign(
      {},
      global.ACT1_SCENES || {},
      global.ACT2_SCENES || {},
      global.ACT3_SCENES || {},
      global.ACT4_SCENES || {}
    );

    const engine = new VisualNovelEngine(global.gameState, allScenes, global.vnHooks || {});
    global.vnEngine = engine;
    engine.updateProfileUI();
  });
})(window);