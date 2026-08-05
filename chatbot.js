(function () {
  const toggleBtn = document.getElementById("chatbot-toggle");
  const panel = document.getElementById("chatbot-panel");
  const closeBtn = document.getElementById("chatbot-close");
  const messagesEl = document.getElementById("chatbot-messages");
  const errorEl = document.getElementById("chatbot-error");
  const form = document.getElementById("chatbot-form");
  const input = document.getElementById("chatbot-input");
  const sendBtn = document.getElementById("chatbot-send");

  const history = [];
  let isLoading = false;

  function openPanel() {
    panel.hidden = false;
    toggleBtn.setAttribute("aria-expanded", "true");
    input.focus();
  }

  function closePanel() {
    panel.hidden = true;
    toggleBtn.setAttribute("aria-expanded", "false");
  }

  function addMessage(text, role) {
    const bubble = document.createElement("div");
    bubble.className = `chatbot-message chatbot-message-${role}`;
    bubble.textContent = text;
    messagesEl.appendChild(bubble);
    messagesEl.scrollTop = messagesEl.scrollHeight;
    return bubble;
  }

  function showError(message) {
    errorEl.textContent = message;
    errorEl.hidden = false;
  }

  function hideError() {
    errorEl.hidden = true;
  }

  function setLoading(loading) {
    isLoading = loading;
    sendBtn.disabled = loading;
    input.disabled = loading;
  }

  function removeSuggestions() {
    const suggestions = document.getElementById("chatbot-suggestions");
    if (suggestions) {
      suggestions.remove();
    }
  }

  async function sendMessage(text) {
    const trimmed = text.trim();
    if (!trimmed || isLoading) return;

    removeSuggestions();
    hideError();
    addMessage(trimmed, "user");
    input.value = "";
    setLoading(true);

    const loadingBubble = addMessage("Cevap hazırlanıyor...", "loading");

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: trimmed, history }),
      });

      const data = await response.json();
      loadingBubble.remove();

      if (!response.ok || !data.reply) {
        throw new Error(
          data.error ||
            "Şu anda cevap oluşturulamıyor. Lütfen birkaç saniye sonra tekrar dene."
        );
      }

      addMessage(data.reply, "bot");
      history.push({ role: "user", content: trimmed });
      history.push({ role: "assistant", content: data.reply });
      if (history.length > 10) {
        history.splice(0, history.length - 10);
      }
    } catch (err) {
      loadingBubble.remove();
      showError(
        err.message ||
          "Şu anda cevap oluşturulamıyor. Lütfen birkaç saniye sonra tekrar dene."
      );
    } finally {
      setLoading(false);
    }
  }

  toggleBtn.addEventListener("click", () => {
    if (panel.hidden) {
      openPanel();
    } else {
      closePanel();
    }
  });

  closeBtn.addEventListener("click", closePanel);

  document.querySelectorAll(".chatbot-suggestion").forEach((btn) => {
    btn.addEventListener("click", () => sendMessage(btn.dataset.question));
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    sendMessage(input.value);
  });
})();
