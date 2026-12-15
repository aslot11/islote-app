window.OracleModule = (function () {
  const DIFY_CONFIG = {
    endpoint: "https://api.dify.ai/v1/chat-messages",
    apiKey: "app-vsdnQyy7jqs2rhOq5Z0Pj28p"
  };

  const WELCOME_MESSAGE =
    "Bienvenido a mi invernadero. Dime qué malestar te aqueja o qué remedio buscas entre las infusiones de **IsloTÉ**.";

  let conversationId = "";
  let isBusy = false;
  let pages = [];
  let currentPage = 0;
  let typeTimer = null;
  let isTyping = false;

  function setGuardianState(state, label) {
    const stageWrap = document.getElementById("guardian-stage");
    const img = document.getElementById("guardian-img");
    const statusPill = document.getElementById("guardian-status");
    const statusText = document.getElementById("guardian-status-text");

    if (stageWrap) {
      stageWrap.className = `vn-guardian-wrap state-${state}`;
    }
    if (statusPill) {
      statusPill.className = `vn-status-pill is-${state}`;
    }
    if (statusText && label) {
      statusText.textContent = label;
    }

    if (img && img.style.display !== "none") {
      img.src = `assets/oracle/guardiana_${state}.png`;
    }
  }

  function formatRichText(rawText) {
    const escaped = String(rawText)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");

    return escaped
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/\*(.+?)\*/g, "<em>$1</em>")
      .replace(/\n/g, "<br>");
  }

  function paginateText(text, maxChars = 250) {
    const clean = String(text).trim();
    if (clean.length <= maxChars) return [clean];

    const paragraphs = clean.split(/\n+/).map(p => p.trim()).filter(Boolean);
    const result = [];
    let buffer = "";

    for (const para of paragraphs) {
      if ((buffer + "\n" + para).trim().length <= maxChars) {
        buffer = buffer ? `${buffer}\n${para}` : para;
      } else {
        if (buffer) {
          result.push(buffer);
          buffer = "";
        }
        if (para.length <= maxChars) {
          buffer = para;
        } else {
          const sentences = para.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [para];
          for (const sentence of sentences) {
            const s = sentence.trim();
            if ((buffer + " " + s).trim().length <= maxChars) {
              buffer = buffer ? `${buffer} ${s}` : s;
            } else {
              if (buffer) result.push(buffer);
              buffer = s;
            }
          }
        }
      }
    }
    if (buffer) result.push(buffer);
    return result.length ? result : [clean];
  }

  function updatePaginationUI() {
    const dotsBox = document.getElementById("vn-page-dots");
    const nextBtn = document.getElementById("btn-vn-next");
    if (!dotsBox || !nextBtn) return;

    if (pages.length > 1) {
      dotsBox.innerHTML = pages
        .map((_, idx) => `<span class="vn-dot ${idx === currentPage ? "active" : ""}"></span>`)
        .join("");
    } else {
      dotsBox.innerHTML = "";
    }

    if (!isTyping && currentPage < pages.length - 1) {
      nextBtn.classList.remove("hidden");
    } else {
      nextBtn.classList.add("hidden");
    }
  }

  function finishTypingImmediate() {
    if (!isTyping) return;
    clearInterval(typeTimer);
    isTyping = false;
    const textEl = document.getElementById("vn-dialogue-text");
    if (textEl && pages[currentPage]) {
      textEl.innerHTML = formatRichText(pages[currentPage]);
    }
    updatePaginationUI();

    // Solo vuelve al estado "idle" cuando ya se ha completado la última página
    if (!isBusy && currentPage >= pages.length - 1) {
      setGuardianState("idle", "En reposo · Escucha tus dolencias");
    }
  }

  function renderPage(index) {
    clearInterval(typeTimer);
    currentPage = index;
    const rawPage = pages[currentPage] || "";
    const textEl = document.getElementById("vn-dialogue-text");
    if (!textEl) return;

    isTyping = true;
    setGuardianState("speaking", "La Guardiana responde");
    updatePaginationUI();

    let cursor = 0;
    const step = 2;
    typeTimer = setInterval(() => {
      cursor += step;
      if (cursor >= rawPage.length) {
        finishTypingImmediate();
      } else {
        textEl.innerHTML = formatRichText(rawPage.slice(0, cursor));
      }
    }, 18);
  }

  function speakText(fullText, keepSpeaking = false) {
    pages = paginateText(fullText, 250);
    renderPage(0);
    if (!keepSpeaking) {
      // Para el mensaje de bienvenida inicial no fuerza animación de habla larga
      finishTypingImmediate();
    }
  }

  function showThinkingDots() {
    clearInterval(typeTimer);
    isTyping = false;
    pages = [];
    updatePaginationUI();
    const textEl = document.getElementById("vn-dialogue-text");
    if (textEl) {
      textEl.innerHTML = `
        <div class="typing-dots" aria-label="Consultando el herbario">
          <span></span><span></span><span></span>
        </div>
      `;
    }
  }

  function showWhisper(query) {
    const box = document.getElementById("vn-user-whisper");
    const text = document.getElementById("vn-whisper-text");
    if (!box || !text) return;
    text.textContent = `«${query}»`;
    box.classList.remove("hidden");
  }

  async function askGuardian(query) {
    if (isBusy || !query) return;
    isBusy = true;

    const input = document.getElementById("oracle-input");
    const submitBtn = document.getElementById("oracle-submit-btn");
    input.disabled = true;
    submitBtn.disabled = true;

    if (window.AudioFX && AudioFX.tap) AudioFX.tap();
    showWhisper(query);
    setGuardianState("thinking", "Consultando las hojas antiguas...");
    showThinkingDots();

    try {
      const response = await fetch(DIFY_CONFIG.endpoint, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${DIFY_CONFIG.apiKey}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          inputs: {},
          query,
          response_mode: "blocking",
          conversation_id: conversationId,
          user: "islote-app-user"
        })
      });

      const data = await response.json();
      if (data.conversation_id) conversationId = data.conversation_id;

      if (window.AudioFX && AudioFX.oracle) AudioFX.oracle();
      speakText(
        data.answer || "Las hojas guardan silencio por un instante. Prueba a formular de nuevo tu consulta.",
        true
      );
    } catch (error) {
      setGuardianState("idle", "En reposo · Sin conexión con el Oráculo");
      speakText("La niebla impide conectar con el invernadero ahora mismo. Revisa tu conexión e inténtalo de nuevo.", false);
    } finally {
      isBusy = false;
      input.disabled = false;
      submitBtn.disabled = false;
    }
  }

  function resetConversation() {
    if (isBusy) return;
    conversationId = "";
    if (window.AudioFX && AudioFX.tap) AudioFX.tap();

    const whisper = document.getElementById("vn-user-whisper");
    if (whisper) whisper.classList.add("hidden");

    setGuardianState("idle", "En reposo · Escucha tus dolencias");
    speakText("El aire del invernadero se renueva. Dime, ¿qué nueva dolencia o infusión deseas consultar?", false);
    if (window.showToast) showToast("Consulta con la Guardiana reiniciada");
  }

  function init() {
    const form = document.getElementById("oracle-form");
    const input = document.getElementById("oracle-input");
    const dialogueBox = document.getElementById("vn-dialogue-box");
    const nextBtn = document.getElementById("btn-vn-next");

    speakText(WELCOME_MESSAGE, false);

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const text = input.value.trim();
      if (!text) return;
      input.value = "";
      askGuardian(text);
    });

    if (dialogueBox) {
      dialogueBox.addEventListener("click", (e) => {
        if (e.target.closest("#btn-vn-next")) return;
        if (isTyping) {
          finishTypingImmediate();
        } else if (currentPage < pages.length - 1) {
          if (window.AudioFX && AudioFX.tap) AudioFX.tap();
          renderPage(currentPage + 1);
        }
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener("click", () => {
        if (window.AudioFX && AudioFX.tap) AudioFX.tap();
        if (isTyping) {
          finishTypingImmediate();
        } else if (currentPage < pages.length - 1) {
          renderPage(currentPage + 1);
        }
      });
    }

    document.querySelectorAll(".oracle-chip").forEach(chip => {
      chip.addEventListener("click", () => {
        const prompt = chip.dataset.prompt;
        if (prompt) askGuardian(prompt);
      });
    });

    const resetBtn = document.getElementById("btn-reset-oracle");
    if (resetBtn) {
      resetBtn.addEventListener("click", resetConversation);
    }
  }

  return { init };
})();