window.OracleModule = (function () {
  // Configuración del bot de Dify de Javi
  const DIFY_CONFIG = {
    endpoint: "https://api.dify.ai/v1/chat-messages",
    apiKey: "app-vsdnQyy7jqs2rhOq5Z0Pj28p"
  };

  let conversationId = "";

  function setGuardianState(state, label) {
    const avatar = document.getElementById("guardian-stage");
    avatar.className = `guardian-avatar state-${state}`;
    document.getElementById("guardian-status").textContent = label;
  }

  function appendMessage(text, sender) {
    const box = document.getElementById("oracle-messages");
    const div = document.createElement("div");
    div.className = `msg ${sender}`;
    div.textContent = text;
    box.appendChild(div);
    box.scrollTop = box.scrollHeight;
  }

  async function askGuardian(query) {
    appendMessage(query, "user");
    setGuardianState("thinking", "Consultando las hojas antiguas...");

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

      setGuardianState("speaking", "La Guardiana responde");
      appendMessage(data.answer || "Las hojas guardan silencio por un instante.", "bot");
    } catch (error) {
      setGuardianState("idle", "En reposo · Error de conexión");
      appendMessage("No pude conectar con el Oráculo ahora mismo. Revisa tu conexión e inténtalo de nuevo.", "bot");
    } finally {
      setTimeout(() => setGuardianState("idle", "En reposo · Consulta tus dolencias o pide consejo"), 2500);
    }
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
  }

  return { init };
})();