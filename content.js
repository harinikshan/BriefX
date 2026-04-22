if (window.__briefxInjected) {
  // Already running in this isolated world — skip re-initialisation
} else {
window.__briefxInjected = true;
(() => {
  let hostEl = null;
  let dismissTimer = null;

  const CARD_CSS = `
    @keyframes briefxSlideUp {
      from { opacity: 0; transform: translateY(20px) scale(0.97); }
      to   { opacity: 1; transform: translateY(0)   scale(1);    }
    }
    @keyframes briefxSpin {
      to { transform: rotate(360deg); }
    }

    * { box-sizing: border-box; margin: 0; padding: 0; }

    .briefx-card {
      background: rgba(10, 10, 15, 0.96);
      backdrop-filter: blur(20px) saturate(1.4);
      -webkit-backdrop-filter: blur(20px) saturate(1.4);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-left: 3px solid #FF6B35;
      border-radius: 16px;
      box-shadow: 0 24px 48px rgba(0,0,0,0.45), 0 8px 16px rgba(0,0,0,0.25);
      padding: 18px 20px 16px;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      animation: briefxSlideUp 0.35s cubic-bezier(0.16, 1, 0.3, 1) forwards;
      color: #F7F9FC;
    }

    /* ── Loading state ── */
    .briefx-card.loading {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 20px;
    }
    .briefx-spinner {
      flex-shrink: 0;
      width: 20px;
      height: 20px;
      border: 2px solid rgba(255,255,255,0.12);
      border-top-color: #FF6B35;
      border-radius: 50%;
      animation: briefxSpin 0.7s linear infinite;
    }
    .briefx-loading-text {
      font-size: 14px;
      font-weight: 600;
      color: rgba(255,255,255,0.55);
      letter-spacing: 0.02em;
    }

    /* ── Success state ── */
    .briefx-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 12px;
    }
    .briefx-badge {
      background: rgba(255, 107, 53, 0.15);
      color: #FF6B35;
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.1em;
      padding: 3px 8px;
      border-radius: 20px;
    }
    .briefx-close {
      background: none;
      border: none;
      cursor: pointer;
      color: rgba(255,255,255,0.35);
      font-size: 18px;
      line-height: 1;
      padding: 2px 4px;
      border-radius: 6px;
      transition: color 0.15s, background 0.15s;
    }
    .briefx-close:hover {
      color: rgba(255,255,255,0.8);
      background: rgba(255,255,255,0.08);
    }
    .briefx-summary {
      font-size: 17px;
      font-weight: 700;
      line-height: 1.55;
      color: #F7F9FC;
      margin-bottom: 14px;
    }
    .briefx-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .briefx-domain {
      font-size: 11px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: rgba(255,255,255,0.4);
    }
    .briefx-wordcount {
      font-size: 11px;
      color: rgba(255,255,255,0.28);
    }

    /* ── Error state ── */
    .briefx-card.error {
      display: flex;
      align-items: flex-start;
      gap: 12px;
    }
    .briefx-error-icon {
      flex-shrink: 0;
      width: 22px;
      height: 22px;
      border-radius: 50%;
      background: rgba(255, 107, 53, 0.2);
      color: #FF6B35;
      font-size: 13px;
      font-weight: 800;
      display: flex;
      align-items: center;
      justify-content: center;
      margin-top: 1px;
    }
    .briefx-error-body {
      flex: 1;
    }
    .briefx-error-msg {
      font-size: 14px;
      font-weight: 500;
      color: rgba(255,255,255,0.75);
      line-height: 1.5;
      margin-bottom: 10px;
    }
    .briefx-error-close {
      background: none;
      border: 1px solid rgba(255,255,255,0.12);
      cursor: pointer;
      color: rgba(255,255,255,0.45);
      font-size: 12px;
      font-weight: 600;
      padding: 4px 10px;
      border-radius: 6px;
      transition: all 0.15s;
    }
    .briefx-error-close:hover {
      color: rgba(255,255,255,0.8);
      border-color: rgba(255,255,255,0.3);
    }
  `;

  const ERROR_MESSAGES = {
    no_api_key: "Add your Gemini API key in the BriefX popup to get started.",
    invalid_api_key: "Invalid API key. Check your settings.",
    rate_limited: "Gemini rate limit hit. Retried automatically — wait 30s and try again.",
    api_error: "Couldn't reach the AI. Try again.",
    default: "Something went wrong. Please try again.",
  };

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message.type === "PING") {
      sendResponse({ ok: true });
    } else if (message.type === "SHOW_LOADING") {
      showLoading();
    } else if (message.type === "SHOW_SUMMARY") {
      showSummary(message.summary, message.domain);
    } else if (message.type === "SHOW_ERROR") {
      showError(ERROR_MESSAGES[message.error] || message.error || ERROR_MESSAGES.default);
    }
  });

  function removeCard() {
    clearTimeout(dismissTimer);
    if (hostEl) {
      hostEl.remove();
      hostEl = null;
    }
  }

  function createHost() {
    removeCard();
    hostEl = document.createElement("div");
    hostEl.id = "briefx-host";
    document.body.appendChild(hostEl);

    const shadow = hostEl.attachShadow({ mode: "closed" });
    const style = document.createElement("style");
    style.textContent = CARD_CSS;
    shadow.appendChild(style);
    return shadow;
  }

  function showLoading() {
    const shadow = createHost();
    const card = document.createElement("div");
    card.className = "briefx-card loading";
    card.innerHTML = `
      <div class="briefx-spinner"></div>
      <span class="briefx-loading-text">Briefing…</span>
    `;
    shadow.appendChild(card);
  }

  function showSummary(summary, domain) {
    const shadow = createHost();
    const words = summary.trim().split(/\s+/).filter(Boolean).length;
    const card = document.createElement("div");
    card.className = "briefx-card success";

    const header = document.createElement("div");
    header.className = "briefx-header";

    const badge = document.createElement("span");
    badge.className = "briefx-badge";
    badge.textContent = "≤ 30 words";

    const closeBtn = document.createElement("button");
    closeBtn.className = "briefx-close";
    closeBtn.textContent = "×";
    closeBtn.setAttribute("aria-label", "Close");
    closeBtn.addEventListener("click", removeCard);

    header.appendChild(badge);
    header.appendChild(closeBtn);

    const summaryEl = document.createElement("p");
    summaryEl.className = "briefx-summary";
    summaryEl.textContent = summary;

    const footer = document.createElement("div");
    footer.className = "briefx-footer";

    const domainEl = document.createElement("span");
    domainEl.className = "briefx-domain";
    domainEl.textContent = domain || "";

    const countEl = document.createElement("span");
    countEl.className = "briefx-wordcount";
    countEl.textContent = `${words} word${words !== 1 ? "s" : ""}`;

    footer.appendChild(domainEl);
    footer.appendChild(countEl);

    card.appendChild(header);
    card.appendChild(summaryEl);
    card.appendChild(footer);
    shadow.appendChild(card);

    dismissTimer = setTimeout(removeCard, 12000);
  }

  function showError(message) {
    const shadow = createHost();
    const card = document.createElement("div");
    card.className = "briefx-card error";

    const icon = document.createElement("div");
    icon.className = "briefx-error-icon";
    icon.textContent = "!";

    const body = document.createElement("div");
    body.className = "briefx-error-body";

    const msg = document.createElement("p");
    msg.className = "briefx-error-msg";
    msg.textContent = message;

    const closeBtn = document.createElement("button");
    closeBtn.className = "briefx-error-close";
    closeBtn.textContent = "Dismiss";
    closeBtn.addEventListener("click", removeCard);

    body.appendChild(msg);
    body.appendChild(closeBtn);
    card.appendChild(icon);
    card.appendChild(body);
    shadow.appendChild(card);

    dismissTimer = setTimeout(removeCard, 12000);
  }
})();
} // end __briefxInjected guard
