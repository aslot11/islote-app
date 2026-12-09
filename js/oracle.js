window.OracleModule = (function () {
  const DIFY_CONFIG = {
    endpoint: "https://api.dify.ai/v1/chat-messages",
    apiKey: "app-vsdnQyy7jqs2rhOq5Z0Pj28p"
  };

  let conversationId = "";
  let isBusy = false;

  function setGuardianState(state, label) {
    const medallion = document.getElementById("guardian-stage");
    const img = document.getElementById("guardian-img");
    const statusEl = document.getElementById("guardian-status");

    if (medallion) medallion.className = `guardian-medallion state-${state}`;
    if (statusEl) {
      statusEl.innerHTML = `<span class="status-dot"></span> ${label}`;
    }

    if (img && img.style.display !== "none") {
      img.src = `assets/oracle/guardiana_${state}.png`;
    }
  }

  // Escapa HTML peligroso y convierte **negritas** y saltos de línea de Dify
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

  function appendMessage(text, sender) {
    const box = document.getElementById("oracle-messages");
    const div = document.createElement("div");
    div.className = `msg ${sender}`;

    if (sender === "bot") {
      div.innerHTML = `
        <span class="msg-author">LA GUARDIANA</span>
        <div class="msg-body">${formatBotMessage(text)}</div>
      `;
    } else {
      div.textContent = text;
    }

    box.appendChild(div);
    box.scrollTop = box.scrollHeight;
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
    appendMessage(query, "user");
    setGuardianState("thinking", "Consultando las hojas antiguas...");
    showTypingIndicator();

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

      removeTypingIndicator();
      if (window.AudioFX) AudioFX.oracle();
      setGuardianState("speaking", "La Guardiana responde");
      appendMessage(data.answer || "Las hojas guardan silencio por un instante. Prueba a formular de nuevo tu consulta.", "bot");
    } catch (error) {
      removeTypingIndicator();
      if (window.AudioFX) AudioFX.error();
      setGuardianState("idle", "En reposo · Sin conexión con el Oráculo");
      appendMessage("La niebla impide conectar con el invernadero ahora mismo. Revisa tu conexión e inténtalo de nuevo.", "bot");
    } finally {
      isBusy = false;
      input.disabled = false;
      submitBtn.disabled = false;
      input.focus();
      setTimeout(() => {
        if (!isBusy) setGuardianState("idle", "En reposo · Escucha tus dolencias");
      }, 3200);
    }
  }

  function resetConversation() {
    if (isBusy) return;
    conversationId = "";
    if (window.AudioFX) AudioFX.tap();
    const box = document.getElementById("oracle-messages");
    box.innerHTML = `
      <div class="msg bot">
        <span class="msg-author">LA GUARDIANA</span>
        <div class="msg-body">El aire del invernadero se renueva. Dime, ¿qué nueva dolencia o infusión deseas consultar?</div>
      </div>
    `;
    setGuardianState("idle", "En reposo · Escucha tus dolencias");
    if (window.showToast) showToast("Consulta con la Guardiana reiniciada");
  }

  function init() {
    const form = document.getElementById("oracle-form");
    const input = document.getElementById("oracle-input");

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const text = input.value.trim();
      if (!text) return;
      input.value = "";
      askGuardian(text);
    });

    // Consultas rápidas
    document.querySelectorAll(".oracle-chip").forEach(chip => {
      chip.addEventListener("click", () => {
        const prompt = chip.dataset.prompt;
        if (prompt) askGuardian(prompt);
      });
    });

    // Reiniciar conversación
    const resetBtn = document.getElementById("btn-reset-oracle");
    if (resetBtn) {
      resetBtn.addEventListener("click", resetConversation);
    }
  }

  return { init };
})();