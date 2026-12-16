document.addEventListener("DOMContentLoaded", () => {
  const data = window.ComunidadData || {};

  const STORAGE_KEY = "islote_comunidad_demo_v4";
  let store = loadStore();

  function loadStore() {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return {
      recipes: structuredCloneSafe(data.RECIPES || []),
      chats: structuredCloneSafe(data.CHAT_THREADS || []),
      fans: structuredCloneSafe(data.FAN_POSTS || [])
    };
  }

  function saveStore() {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch (e) {}
  }

  function structuredCloneSafe(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function showToast(msg) {
    const toast = document.getElementById("comm-toast");
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.remove("hidden");
    clearTimeout(window._commToastTimer);
    window._commToastTimer = setTimeout(() => toast.classList.add("hidden"), 2800);
  }

  /* =========================================================
     1. NAVEGACIÓN ENTRE PESTAÑAS (CONCURSOS / CHAT / HECHO POR FANS)
     ========================================================= */
  const tabs = document.querySelectorAll(".comm-tab");
  const panels = document.querySelectorAll(".comm-panel");

  tabs.forEach(tab => {
    tab.addEventListener("click", () => {
      const target = tab.dataset.tab;
      tabs.forEach(t => t.classList.remove("active"));
      panels.forEach(p => p.classList.remove("active"));
      tab.classList.add("active");
      const panel = document.getElementById(`panel-${target}`);
      if (panel) panel.classList.add("active");
    });
  });

  /* =========================================================
     2. CONTADOR REGRESIVO DEL CONCURSO DE RECETAS
     ========================================================= */
  const deadlineMs = new Date(data.ALCHEMY_DEADLINE_ISO || Date.now() + 1209600000).getTime();

  function updateCountdown() {
    const diff = Math.max(0, deadlineMs - Date.now());
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const mins = Math.floor((diff / (1000 * 60)) % 60);
    const secs = Math.floor((diff / 1000) % 60);

    const dEl = document.getElementById("cd-days");
    const hEl = document.getElementById("cd-hours");
    const mEl = document.getElementById("cd-mins");
    const sEl = document.getElementById("cd-secs");
    if (dEl) dEl.textContent = String(days).padStart(2, "0");
    if (hEl) hEl.textContent = String(hours).padStart(2, "0");
    if (mEl) mEl.textContent = String(mins).padStart(2, "0");
    if (sEl) sEl.textContent = String(secs).padStart(2, "0");
  }

  updateCountdown();
  setInterval(updateCountdown, 1000);

  /* =========================================================
     3. CONCURSO DE RECETAS: MODAL Y ESCAPARATE COLAPSABLE VOTABLE
     ========================================================= */
  const recipeModal = document.getElementById("recipe-modal");
  const recipeForm = document.getElementById("recipe-form");

  document.getElementById("btn-open-recipe-modal").addEventListener("click", () => {
    recipeModal.classList.remove("hidden");
  });

  function closeRecipeModal() {
    recipeModal.classList.add("hidden");
  }

  document.getElementById("btn-close-recipe-modal").addEventListener("click", closeRecipeModal);
  document.getElementById("btn-cancel-recipe").addEventListener("click", closeRecipeModal);
  recipeModal.addEventListener("click", (e) => {
    if (e.target === recipeModal) closeRecipeModal();
  });
  const toggleRecipesBtn = document.getElementById("btn-toggle-recipes-list");
  const recipesShowcase = document.getElementById("recipes-showcase");

  if (toggleRecipesBtn && recipesShowcase) {
    toggleRecipesBtn.addEventListener("click", () => {
      const isHidden = recipesShowcase.classList.toggle("hidden");
      toggleRecipesBtn.setAttribute("aria-expanded", String(!isHidden));
      toggleRecipesBtn.innerHTML = isHidden
        ? `🗳️ Votar recetas (<span id="recipes-count-badge">${store.recipes.length}</span>) ▾`
        : `🗳️ Ocultar recetas (<span id="recipes-count-badge">${store.recipes.length}</span>) ▴`;
    });
  }

  function applyVote(item, direction) {
    if (item.userVote === direction) {
      item.votes -= direction;
      item.userVote = 0;
    } else {
      item.votes = item.votes - (item.userVote || 0) + direction;
      item.userVote = direction;
    }
    saveStore();
  }

  function renderRecipes() {
    const countBadge = document.getElementById("recipes-count-badge");
    if (countBadge) countBadge.textContent = store.recipes.length;
    const box = document.getElementById("recipes-showcase");
    if (!box) return;
    if (!store.recipes.length) {
      box.innerHTML = "";
      return;
    }

    const sortedRecipes = [...store.recipes].sort((a, b) => (b.votes || 0) - (a.votes || 0));

    box.innerHTML = `
      <div style="font-size:0.78rem; font-weight:700; text-transform:uppercase; letter-spacing:0.1em; color:var(--wix-ochre); margin:6px 0 2px;">
        Candidaturas de la comunidad (${sortedRecipes.length} fórmulas presentadas)
      </div>
    ` + sortedRecipes.map(rec => `
      <div class="recipe-item-card" data-rec-card="${rec.id}">
        <div class="vote-rail" style="border-radius:10px; border:1px solid var(--wix-stone);">
          <button type="button" class="vote-btn ${rec.userVote === 1 ? "upvoted" : ""}" data-rec-vote="1" data-id="${rec.id}" aria-label="Votar a favor">▲</button>
          <span class="vote-score">${rec.votes}</span>
          <button type="button" class="vote-btn ${rec.userVote === -1 ? "downvoted" : ""}" data-rec-vote="-1" data-id="${rec.id}" aria-label="Votar en contra">▼</button>
        </div>
        <div class="recipe-item-body">
          <span class="recipe-meta">Candidatura de ${escapeHtml(rec.author)}</span>
          <h4>🍵 ${escapeHtml(rec.name)}</h4>
          <div class="post-footer-bar" style="margin-top:4px;">
            <button type="button" class="toggle-comments-btn" data-toggle-recipe>
              📜 Ver fórmula, dolencia y lore ▾
            </button>
          </div>
          <div class="comments-drawer hidden" data-recipe-drawer>
            <p class="recipe-detail-line"><strong>Ingredientes:</strong> ${escapeHtml(rec.ingredients)}</p>
            <p class="recipe-detail-line"><strong>Dolencia:</strong> ${escapeHtml(rec.ailment)}</p>
            <p class="recipe-detail-line"><strong>Lore:</strong> <em>«${escapeHtml(rec.lore)}»</em></p>
            <p class="recipe-detail-line"><strong>Preparación:</strong> ${escapeHtml(rec.prep)}</p>
          </div>
        </div>
      </div>
    `).join("");

    box.querySelectorAll("[data-rec-vote]").forEach(btn => {
      btn.addEventListener("click", () => {
        const item = store.recipes.find(r => r.id === btn.dataset.id);
        if (!item) return;
        applyVote(item, Number(btn.dataset.recVote));
        renderRecipes();
      });
    });

    box.querySelectorAll("[data-rec-card]").forEach(card => {
      const toggleBtn = card.querySelector("[data-toggle-recipe]");
      const drawer = card.querySelector("[data-recipe-drawer]");
      if (toggleBtn && drawer) {
        toggleBtn.addEventListener("click", () => {
          const isHidden = drawer.classList.toggle("hidden");
          toggleBtn.textContent = isHidden
            ? "📜 Ver fórmula, dolencia y lore ▾"
            : "📜 Ocultar fórmula ▴";
        });
      }
    });
  }

  recipeForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const newRec = {
      id: "rec-" + Date.now(),
      name: document.getElementById("rec-name").value.trim(),
      author: document.getElementById("rec-author").value.trim(),
      ingredients: document.getElementById("rec-ingredients").value.trim(),
      ailment: document.getElementById("rec-ailment").value.trim(),
      lore: document.getElementById("rec-lore").value.trim(),
      prep: document.getElementById("rec-prep").value.trim(),
      votes: 1,
      userVote: 1
    };
    store.recipes.unshift(newRec);
    saveStore();
    renderRecipes();
    recipeForm.reset();
    closeRecipeModal();
    showToast("🧪 ¡Tu receta ha sido registrada en el certamen!");
  });

  /* =========================================================
     4. ARG LA BÚSQUEDA DE LA FLOR DORADA (10 PISTAS CRONOLÓGICAS)
     ========================================================= */
  function renderArgTimeline() {
    const list = document.getElementById("arg-timeline");
    if (!list) return;
    const clues = data.ARG_CLUES || [];

    list.innerHTML = clues.map(c => `
      <li class="arg-node ${c.revealed ? "revealed" : "locked"}">
        <div class="arg-node-head">
          <strong>${escapeHtml(c.title)}</strong>
          <span class="arg-status-pill">${c.revealed ? "✓ Revelada" : "🔒 Sellada"}</span>
        </div>
        ${c.revealed
          ? `<p class="arg-clue-text">${escapeHtml(c.clue)}</p>`
          : `<p class="contest-footnote">Fragmento pendiente de descifrar en la cronología de IsloTÉ.</p>`}
      </li>
    `).join("");
  }

  /* =========================================================
     5. RENDERIZADO GENÉRICO DE HILOS ESTILO REDDIT (CHAT Y FANS)
     ========================================================= */
  const CATEGORY_LABELS = {
    fanfics: "📖 Fanfics",
    fanarts: "🎨 Fan Arts",
    fangames: "🕹️ Fangames",
    clips: "🎬 Clips",
    otros: "✨ Otros"
  };

  function isImageUrl(url) {
    return /\.(png|jpe?g|gif|webp|svg)(\?.*)?$/i.test(url || "");
  }

 function renderThreadList({ items, containerEl, sortMode, filterCat, isFanBoard }) {
    if (!containerEl) return;

    let filtered = [...items];
    if (isFanBoard && filterCat && filterCat !== "all") {
      filtered = filtered.filter(p => p.category === filterCat);
    }

    if (sortMode === "top") {
      filtered.sort((a, b) => (b.votes || 0) - (a.votes || 0));
    }

    if (!filtered.length) {
      containerEl.innerHTML = `
        <div class="empty-feed-box">
          <strong>Aún no hay publicaciones en esta sección</strong>
          <span>Usa el botón superior para abrir el primer hilo durante la sesión.</span>
        </div>
      `;
      return;
    }

    containerEl.innerHTML = filtered.map(post => {
      const comments = post.comments || [];
      const catBadge = isFanBoard
        ? `<span class="post-cat-tag">${CATEGORY_LABELS[post.category] || "✨ Otros"}</span>`
        : (post.badge ? `<span class="post-cat-tag">${escapeHtml(post.badge)}</span>` : "");

      // Soporte para relatos largos colapsables (fullText)
      const hasFullText = Boolean(post.fullText);
      const fullTextHtml = hasFullText
        ? `
          <div style="margin-top:4px;">
            <button type="button" class="toggle-comments-btn" data-toggle-story>
              📖 Leer relato completo ▾
            </button>
          </div>
          <div class="comments-drawer hidden" data-story-drawer>
            <p class="post-body" style="color:var(--wix-forest);">${escapeHtml(post.fullText)}</p>
          </div>`
        : "";

      // Soporte para Fangames jugables en modal, imágenes, vídeos .mp4 o enlaces externos
      let mediaHtml = "";
      if (post.gameUrl) {
        mediaHtml = `
          <div style="margin-top:6px;">
            <button type="button" class="btn-bronze btn-sm" data-launch-game="${escapeHtml(post.gameUrl)}" data-game-title="${escapeHtml(post.title)}">
              🕹️ Jugar Fangame en ventana
            </button>
          </div>`;
      } else if (post.mediaUrl) {
        if (/\.(png|jpe?g|gif|webp|svg)(\?.*)?$/i.test(post.mediaUrl)) {
          mediaHtml = `<div class="post-media-preview"><img src="${escapeHtml(post.mediaUrl)}" alt="${escapeHtml(post.title)}" loading="lazy" /></div>`;
        } else if (/\.(mp4|webm)(\?.*)?$/i.test(post.mediaUrl)) {
          mediaHtml = `<div class="post-media-preview"><video src="${escapeHtml(post.mediaUrl)}" controls playsinline style="width:100%; display:block; max-height:340px; background:#000;"></video></div>`;
        } else {
          mediaHtml = `<a href="${escapeHtml(post.mediaUrl)}" target="_blank" rel="noopener noreferrer" class="post-link-pill">🔗 Abrir obra / enlace adjunto</a>`;
        }
      }

      return `
        <article class="post-card" data-post-id="${post.id}">
          <div class="vote-rail">
            <button type="button" class="vote-btn ${post.userVote === 1 ? "upvoted" : ""}" data-vote="1" aria-label="Upvote">▲</button>
            <span class="vote-score">${post.votes || 0}</span>
            <button type="button" class="vote-btn ${post.userVote === -1 ? "downvoted" : ""}" data-vote="-1" aria-label="Downvote">▼</button>
          </div>
          <div class="post-main">
            <div class="post-meta-top">
              ${catBadge}
              <span>Publicado por <span class="post-author">${escapeHtml(post.author)}</span></span>
              <span>· ${escapeHtml(post.time || "Ahora")}</span>
            </div>
            <h3 class="post-title">${escapeHtml(post.title)}</h3>
            <p class="post-body">${escapeHtml(post.body)}</p>
            ${fullTextHtml}
            ${mediaHtml}
            <div class="post-footer-bar">
              <button type="button" class="toggle-comments-btn" data-toggle-comments>
                💬 ${comments.length} ${comments.length === 1 ? "respuesta" : "respuestas"} · Pulsa para desplegar hilo ▾
              </button>
            </div>
            <div class="comments-drawer hidden">
              ${comments.map(c => `
                <div class="comment-item">
                  <div class="comment-item-head">${escapeHtml(c.author)}</div>
                  <div>${escapeHtml(c.text)}</div>
                </div>
              `).join("")}
              <form class="reply-inline-form" data-reply-form>
                <input type="text" class="wix-input" data-reply-author placeholder="Alias" style="max-width:130px;" required />
                <input type="text" class="wix-input" data-reply-text placeholder="Escribe una respuesta..." required />
                <button type="submit" class="btn-bronze btn-sm">Responder</button>
              </form>
            </div>
          </div>
        </article>
      `;
    }).join("");

    containerEl.querySelectorAll(".post-card").forEach(card => {
      const postId = card.dataset.postId;
      const targetList = isFanBoard ? store.fans : store.chats;
      const postObj = targetList.find(p => p.id === postId);
      if (!postObj) return;

      card.querySelectorAll("[data-vote]").forEach(vBtn => {
        vBtn.addEventListener("click", () => {
          applyVote(postObj, Number(vBtn.dataset.vote));
          refreshBoards();
        });
      });

      const storyBtn = card.querySelector("[data-toggle-story]");
      const storyDrawer = card.querySelector("[data-story-drawer]");
      if (storyBtn && storyDrawer) {
        storyBtn.addEventListener("click", () => {
          const isHidden = storyDrawer.classList.toggle("hidden");
          storyBtn.textContent = isHidden
            ? "📖 Leer relato completo ▾"
            : "📖 Ocultar relato ▴";
        });
      }

      const gameBtn = card.querySelector("[data-launch-game]");
      if (gameBtn) {
        gameBtn.addEventListener("click", () => {
          openFangameModal(gameBtn.dataset.launchGame, gameBtn.dataset.gameTitle);
        });
      }

      const toggleBtn = card.querySelector("[data-toggle-comments]");
      const drawer = card.querySelector(".comments-drawer:not([data-story-drawer])");
      if (toggleBtn && drawer) {
        toggleBtn.addEventListener("click", () => {
          const isHidden = drawer.classList.toggle("hidden");
          const count = (postObj.comments || []).length;
          toggleBtn.textContent = isHidden
            ? `💬 ${count} ${count === 1 ? "respuesta" : "respuestas"} · Pulsa para desplegar hilo ▾`
            : `💬 ${count} ${count === 1 ? "respuesta" : "respuestas"} · Ocultar hilo ▴`;
        });
      }

      const replyForm = card.querySelector("[data-reply-form]");
      if (replyForm) {
        replyForm.addEventListener("submit", (e) => {
          e.preventDefault();
          const authorVal = replyForm.querySelector("[data-reply-author]").value.trim();
          const textVal = replyForm.querySelector("[data-reply-text]").value.trim();
          if (!authorVal || !textVal) return;
          if (!Array.isArray(postObj.comments)) postObj.comments = [];
          postObj.comments.push({ author: authorVal, text: textVal });
          saveStore();
          refreshBoards();
          showToast("💬 Respuesta publicada");
        });
      }
    });
  }

  function openFangameModal(url, title) {
    let modal = document.getElementById("fangame-modal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "fangame-modal";
      modal.className = "comm-modal";
      modal.innerHTML = `
  <div class="comm-modal-card" style="width:94%; max-width:920px; height:580px; max-height:580px; padding:14px; display:flex; flex-direction:column; margin:auto;">
    <div class="comm-modal-head" style="flex-shrink:0; margin-bottom:10px;">
      <div>
        <span class="contest-kicker">FANGAME DE LA COMUNIDAD</span>
        <h3 id="fg-modal-title"></h3>
      </div>
      <button type="button" class="icon-close-wix" id="fg-modal-close" aria-label="Cerrar">✕</button>
    </div>
    <iframe
      id="fg-modal-iframe"
      src=""
      style="width:100%; flex:1; height:500px; min-height:0; border:1px solid var(--wix-stone); border-radius:14px; background:#0b111e; display:block;"
      allow="fullscreen; autoplay">
    </iframe>
  </div>
`;
      document.body.appendChild(modal);
      modal.querySelector("#fg-modal-close").addEventListener("click", () => {
        modal.classList.add("hidden");
        modal.querySelector("#fg-modal-iframe").src = "";
      });
      modal.addEventListener("click", (e) => {
        if (e.target === modal) {
          modal.classList.add("hidden");
          modal.querySelector("#fg-modal-iframe").src = "";
        }
      });
    }
    modal.querySelector("#fg-modal-title").textContent = title || "Fangame IsloTÉ";
    modal.querySelector("#fg-modal-iframe").src = url;
    modal.classList.remove("hidden");
  }

  /* =========================================================
     6. CONTROLADORES DE CHAT Y HECHO POR FANS
     ========================================================= */
  let chatSort = "top";
  let fansSort = "top";
  let activeFanCat = "all";

  function refreshBoards() {
    renderThreadList({
      items: store.chats,
      containerEl: document.getElementById("chat-feed"),
      sortMode: chatSort,
      isFanBoard: false
    });
    renderThreadList({
      items: store.fans,
      containerEl: document.getElementById("fans-feed"),
      sortMode: fansSort,
      filterCat: activeFanCat,
      isFanBoard: true
    });
  }

  const chatComposer = document.getElementById("chat-composer");
  document.getElementById("btn-new-chat-thread").addEventListener("click", () => {
    chatComposer.classList.toggle("hidden");
  });
  document.getElementById("btn-cancel-chat").addEventListener("click", () => {
    chatComposer.classList.add("hidden");
  });
  document.getElementById("chat-sort").addEventListener("change", (e) => {
    chatSort = e.target.value;
    refreshBoards();
  });

  chatComposer.addEventListener("submit", (e) => {
    e.preventDefault();
    store.chats.unshift({
      id: "chat-" + Date.now(),
      author: document.getElementById("chat-author").value.trim(),
      badge: document.getElementById("chat-badge").value,
      time: "Hace un momento",
      title: document.getElementById("chat-title").value.trim(),
      body: document.getElementById("chat-body").value.trim(),
      votes: 1,
      userVote: 1,
      comments: []
    });
    saveStore();
    chatComposer.reset();
    chatComposer.classList.add("hidden");
    refreshBoards();
    showToast("🌿 Hilo publicado en el Chat");
  });

  const fanComposer = document.getElementById("fan-composer");
  document.getElementById("btn-new-fan-post").addEventListener("click", () => {
    fanComposer.classList.toggle("hidden");
  });
  document.getElementById("btn-cancel-fan").addEventListener("click", () => {
    fanComposer.classList.add("hidden");
  });
  document.getElementById("fans-sort").addEventListener("change", (e) => {
    fansSort = e.target.value;
    refreshBoards();
  });

  document.querySelectorAll("#fan-subfilters .sub-pill").forEach(pill => {
    pill.addEventListener("click", () => {
      document.querySelectorAll("#fan-subfilters .sub-pill").forEach(p => p.classList.remove("active"));
      pill.classList.add("active");
      activeFanCat = pill.dataset.cat;
      refreshBoards();
    });
  });

  fanComposer.addEventListener("submit", (e) => {
    e.preventDefault();
    store.fans.unshift({
      id: "fan-" + Date.now(),
      category: document.getElementById("fan-category").value,
      author: document.getElementById("fan-author").value.trim(),
      time: "Hace un momento",
      title: document.getElementById("fan-title").value.trim(),
      body: document.getElementById("fan-body").value.trim(),
      mediaUrl: document.getElementById("fan-media").value.trim(),
      votes: 1,
      userVote: 1,
      comments: []
    });
    saveStore();
    fanComposer.reset();
    fanComposer.classList.add("hidden");
    refreshBoards();
    showToast("✨ Creación añadida a Hecho por Fans");
  });

  renderRecipes();
  renderArgTimeline();
  refreshBoards();
});