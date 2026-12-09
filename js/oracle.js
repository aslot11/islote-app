window.OracleModule = (function () {
  const DIFY_CONFIG = {
    endpoint: "https://api.dify.ai/v1/chat-messages",
    apiKey: "app-vsdnQyy7jqs2rhOq5Z0Pj28p"
  };

  let conversationId = "";
  let isBusy = false;
  let activeTypeTimer = null;

  function setGuardianState(state, label) {
    const medallion = document.getElementById("guardian-stage");
    const img = document.getElementById("guardian-img");
    const statusEl = document.getElementById("guardian-status");

    if (medallion) medallion.className = `guardian-medallion state-${state}`;
    if (statusEl) statusEl.innerHTML = `<span class="status-dot"></span> ${label}`;
    if (img && img.style.display !== "none") {
      img.src = `assets/oracle/guardiana_${state}.png`;
    }
  }

  function formatBotMessage(rawText) {
    const escaped = String(rawText)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");

    return escaped
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/\*(.+?)\*/g, "<em>$1</em>")
      .replace(/\n/g, "<br>");
  }

  // Divide el HTML formateado en tokens seguros para que la máquina de escribir no rompa etiquetas (#13)
  function tokenizeHtml(htmlString) {
    const parts = htmlString.split(/(<[^>]+>)/g).filter(Boolean);
    const tokens = [];
    parts.forEach(part => {
      if (part.startsWith("<") && part.endsWith(">")) {
        tokens.push(part);
      } else {
        for (let i = 0; i < part.length; i += 2) {
          tokens.push(part.slice(i, i + 2));
        }
      }
    });
    return tokens;
  }

  function appendMessage(text, sender, options = {}) {
    const { save = true, typewriter = false } = options;
    const box = document.getElementById("oracle-messages");
    const div = document.createElement("div");
    div.className = `msg ${sender}`;

    if (save && window.AppState) {
      AppState.pushOracleMessage(sender, text);
    }

    if (sender === "bot") {
      const formattedHtml = formatBotMessage(text);
      div.innerHTML = `
        <span class="msg-author">LA GUARDIANA</span>
        <div class="msg-body"></div>
      `;
      box.appendChild(div);
      const bodyEl = div.querySelector(".msg-body");

      if (!typewriter) {
        bodyEl.innerHTML = formattedHtml;
        box.scrollTop = box.scrollHeight;
        return;
      }

      // Efecto máquina de escribir sincronizado con estado "speaking" (#13)
      if (activeTypeTimer) clearInterval(activeTypeTimer);
      setGuardianState("speaking", "La Guardiana responde...");

      const tokens = tokenizeHtml(formattedHtml);
      let idx = 0;
      let built = "";

      const finishTyping = () => {
        if (activeTypeTimer) {
          clearInterval(activeTypeTimer);
          activeTypeTimer = null;
        }
        bodyEl.innerHTML = formattedHtml;
        box.scrollTop = box.scrollHeight;
        setTimeout(() => {
          if (!isBusy) setGuardianState("idle", "En reposo · Escucha tus dolencias");
        }, 1200);
      };

      // Tocar la burbuja completa el texto al instante
      div.addEventListener("click", finishTyping, { once: true });

      activeTypeTimer = setInterval(() => {
        if (idx >= tokens.length) {
          finishTyping();
          return;
        }
        built += tokens[idx];
        idx += 1;
        bodyEl.innerHTML = built;
        box.scrollTop = box.scrollHeight;
      }, 22);
    } else {
      div.textContent = text;
      box.appendChild(div);
      box.scrollTop = box.scrollHeight;
    }
  }

  function showTypingIndicator() {
    const box = document.getElementById("oracle-messages");
    const div = document.createElement("div");
    div.id = "oracle-typing-bubble";
    div.className = "msg bot";
    div.innerHTML = `
      <span class="msg-author">LA GUARDIANA</span>
      <div class="typing-dots" aria-label="Consultando el herbario">
        <span></span><span></span><span></span>
      </div>
    `;
    box.appendChild(div);
    box.scrollTop = box.scrollHeight;
  }

  function removeTypingIndicator() {
    const bubble = document.getElementById("oracle-typing-bubble");
    if (bubble) bubble.remove();
  }

  async function askGuardian(query) {
    if (isBusy || !query) return;
    isBusy = true;

    const input = document.getElementById("oracle-input");
    const submitBtn = document.getElementById("oracle-submit-btn");
    input.disabled = true;
    submitBtn.disabled = true;

    if (window.AudioFX) AudioFX.tap();
    appendMessage(query, "user", { save: true });
    setGuardianState("thinking", "Consultando las hojas antiguas...");
    showTypingIndicator();

    // Contexto automático del jugador enviado a Dify (#16)
    const s = AppState.get();
    const catName = s.pet.name ? s.pet.name : "aún sin nombre";
    const contextualQuery = `[Contexto App IsloTÉ: Compañero gato="${catName}", Progreso Camino QR=${s.qrStepsCompleted}/8]\n\n${query}`;

    try {
      const response = await fetch(DIFY_CONFIG.endpoint, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${DIFY_CONFIG.apiKey}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          inputs: {
            nombre_gato: catName,
            progreso_qr: `${s.qrStepsCompleted}/8`
          },
          query: contextualQuery,
          response_mode: "blocking",
          conversation_id: conversationId,
          user: "islote-app-user"
        })
      });

      const data = await response.json();
      if (data.conversation_id) conversationId = data.conversation_id;

      removeTypingIndicator();
      if (window.AudioFX) AudioFX.oracle();
      const answerText = data.answer || "Las hojas guardan silencio por un instante. Prueba a formular de nuevo tu consulta.";
      appendMessage(answerText, "bot", { save: true, typewriter: true });
    } catch (error) {
      removeTypingIndicator();
      if (window.AudioFX) AudioFX.error();
      setGuardianState("idle", "En reposo · Sin conexión con el Oráculo");
      appendMessage("La niebla impide conectar con el invernadero ahora mismo. Revisa tu conexión e inténtalo de nuevo.", "bot", { save: false, typewriter: true });
    } finally {
      isBusy = false;
      input.disabled = false;
      submitBtn.disabled = false;
      input.focus();
    }
  }

  function renderInitialHistory() {
    const box = document.getElementById("oracle-messages");
    const history = AppState.get().oracleHistory || [];
    const catName = AppState.get().pet.name;

    box.innerHTML = "";
    if (history.length === 0) {
      const greeting = catName
        ? `Bienvenido a mi invernadero junto a **${catName}**. Dime qué malestar te aqueja o qué remedio buscas entre las infusiones de **IsloTÉ**.`
        : `Bienvenido a mi invernadero. Dime qué malestar te aqueja o qué remedio buscas entre las infusiones de **IsloTÉ**.`;
      appendMessage(greeting, "bot", { save: true, typewriter: false });
      return;
    }

    history.forEach(item => {
      appendMessage(item.text, item.sender, { save: false, typewriter: false });
    });
  }

  function resetConversation() {
    if (isBusy) return;
    if (activeTypeTimer) {
      clearInterval(activeTypeTimer);
      activeTypeTimer = null;
    }
    conversationId = "";
    AppState.clearOracleHistory();
    if (window.AudioFX) AudioFX.tap();
    renderInitialHistory();
    setGuardianState("idle", "En reposo · Escucha tus dolencias");
    if (window.showToast) showToast("Historial del Oráculo reiniciado");
  }

  function init() {
    const form = document.getElementById("oracle-form");
    const input = document.getElementById("oracle-input");

    renderInitialHistory();

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const text = input.value.trim();
      if (!text) return;
      input.value = "";
      askGuardian(text);
    });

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