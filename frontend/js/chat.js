const CHAT_POLL_INTERVAL_MS = 5000;
const CHAT_MAX_RETRIES = 3;

let chatPollTimer = null;
let chatRetryCount = 0;
let lastMessageTimestamp = null;
let chatMessages = [];

function chatMessageHTML(msg) {
  const isMine = msg.user_id === state.user.id;
  const time = new Date(msg.created_at).toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" });
  return `
    <div class="chat-message group" data-message-id="${msg.id}">
      <p class="text-xs text-slate-400 dark:text-slate-500">${escapeHtml(msg.user_email.split("@")[0])} · ${time}</p>
      <div class="flex items-center gap-2">
        <p class="text-sm text-slate-800 dark:text-slate-100">${escapeHtml(msg.content)}</p>
        ${
          isMine
            ? `<button class="chat-delete-btn opacity-0 group-hover:opacity-100 text-xs text-red-500 dark:text-red-400" data-message-id="${msg.id}">🗑</button>`
            : ""
        }
      </div>
    </div>`;
}

function renderChat() {
  const container = document.getElementById("chat-messages");
  if (chatMessages.length === 0) {
    container.innerHTML = `
      <div class="flex flex-col items-center justify-center h-full text-center text-slate-400 dark:text-slate-500">
        <div class="text-3xl mb-2">💬</div>
        <p>아직 대화가 없습니다</p>
        <p class="text-sm">첫 메시지를 보내 팀원과 대화를 시작하세요</p>
      </div>`;
    return;
  }
  container.innerHTML = chatMessages.map(chatMessageHTML).join("");
  container.querySelectorAll(".chat-delete-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      await api(`/messages/${btn.dataset.messageId}`, { method: "DELETE" });
      chatMessages = chatMessages.filter((m) => String(m.id) !== btn.dataset.messageId);
      renderChat();
    });
  });
  container.scrollTop = container.scrollHeight;
}

async function pollChat() {
  const statusEl = document.getElementById("chat-status");
  try {
    const params = lastMessageTimestamp ? { since: lastMessageTimestamp } : undefined;
    const newMessages = await api(`/teams/${state.team.id}/messages`, { params });

    chatRetryCount = 0;
    statusEl.textContent = "● 5초마다 새로고침";

    if (newMessages.length > 0) {
      const existingIds = new Set(chatMessages.map((m) => m.id));
      newMessages.forEach((m) => {
        if (!existingIds.has(m.id)) chatMessages.push(m);
      });
      lastMessageTimestamp = newMessages[newMessages.length - 1].created_at;
    }
    // Render on every successful poll (not just when new messages arrive) so
    // the empty state shows immediately instead of only after the first message.
    renderChat();
  } catch (err) {
    chatRetryCount += 1;
    if (chatRetryCount >= CHAT_MAX_RETRIES) {
      statusEl.textContent = "⚠ 연결 끊김 · 자동 재시도 중지됨 (재시도 버튼 눌러주세요)";
      stopChatPolling();
    } else {
      statusEl.textContent = `⚠ 연결 끊김 · 재시도 중 (${chatRetryCount}/${CHAT_MAX_RETRIES})`;
    }
  }
}

function startChatPolling() {
  if (chatPollTimer) return;
  pollChat();
  chatPollTimer = setInterval(pollChat, CHAT_POLL_INTERVAL_MS);
}

function stopChatPolling() {
  clearInterval(chatPollTimer);
  chatPollTimer = null;
}

const chatInput = document.getElementById("chat-input");
const chatCharCount = document.getElementById("chat-char-count");

chatInput.addEventListener("input", () => {
  const len = chatInput.value.length;
  chatCharCount.textContent = `${len} / 1000${len > 1000 ? " " + (len - 1000) + "자 초과" : ""}`;
  chatCharCount.classList.toggle("text-red-600", len > 1000);
  chatCharCount.classList.toggle("dark:text-red-400", len > 1000);
  document.getElementById("chat-send-btn").disabled = len === 0 || len > 1000;
});

// Mobile keyboard-aware resize: shrink the message list when the on-screen
// keyboard opens (visualViewport shrinks) so the input stays visible.
if (window.visualViewport) {
  const chatView = document.getElementById("chat-view");
  window.visualViewport.addEventListener("resize", () => {
    const keyboardInset = window.innerHeight - window.visualViewport.height;
    chatView.style.height = keyboardInset > 100 ? `${window.visualViewport.height}px` : "";
    document.getElementById("chat-messages").scrollTop = document.getElementById("chat-messages").scrollHeight;
  });
}

document.getElementById("chat-send-btn").addEventListener("click", async () => {
  const content = chatInput.value.trim();
  if (!content || content.length > 1000) return;

  try {
    await api(`/teams/${state.team.id}/messages`, { method: "POST", body: { content } });
    chatInput.value = "";
    chatCharCount.textContent = "0 / 1000";
    chatRetryCount = 0;
    await pollChat();
  } catch (err) {
    if (err.code === "TOO_LONG") {
      chatCharCount.textContent = `⚠ ${err.message}`;
      chatCharCount.classList.add("text-red-600", "dark:text-red-400");
    }
  }
});
