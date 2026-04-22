// Must be top-level: serialized via .toString() and injected into page context
function extractPageText() {
  const title = document.title || "";
  const el =
    document.querySelector("article") ||
    document.querySelector("[role='main']") ||
    document.querySelector("main") ||
    document.body;

  const clone = el.cloneNode(true);
  ["script", "style", "nav", "header", "footer", "aside",
   "noscript", "iframe"].forEach((sel) => {
    clone.querySelectorAll(sel).forEach((n) => n.remove());
  });

  const text = (clone.innerText || clone.textContent || "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 3000);

  return { title, text };
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === "BRIEF_THIS_PAGE") {
    handleBriefRequest(message.tabId)
      .then((result) => sendResponse(result))
      .catch((err) => sendResponse({ ok: false, error: err.message }));
    return true; // keep channel open for async response
  }
});

async function handleBriefRequest(tabId) {
  const { apiKey } = await chrome.storage.sync.get(["apiKey"]);

  if (!apiKey) {
    await safeSendMessage(tabId, { type: "SHOW_ERROR", error: "no_api_key" });
    return { ok: false };
  }

  await ensureContentScript(tabId);
  await safeSendMessage(tabId, { type: "SHOW_LOADING" });

  let pageData;
  try {
    const results = await chrome.scripting.executeScript({
      target: { tabId },
      func: extractPageText,
    });
    pageData = results[0].result;
  } catch (e) {
    await safeSendMessage(tabId, { type: "SHOW_ERROR", error: "api_error" });
    return { ok: false, error: "script_failed" };
  }

  const { title, text } = pageData;

  let summary;
  try {
    summary = await callGemini(apiKey, title, text);
  } catch (e) {
    await safeSendMessage(tabId, { type: "SHOW_ERROR", error: e.message });
    return { ok: false, error: e.message };
  }

  if (!summary) {
    await safeSendMessage(tabId, { type: "SHOW_ERROR", error: "empty_summary" });
    return { ok: false };
  }

  let domain = "";
  try {
    const tab = await chrome.tabs.get(tabId);
    domain = new URL(tab.url).hostname.replace(/^www\./, "");
  } catch (_) {}

  await safeSendMessage(tabId, { type: "SHOW_SUMMARY", summary, domain });
  return { ok: true };
}

const MODELS = [
  "gemini-2.0-flash-lite",
  "gemini-2.0-flash",
  "gemini-3-flash-preview",
  "gemini-3.1-flash-lite-preview",
];

async function callGemini(apiKey, title, text) {
  const prompt =
    `Summarize this webpage in 30 words or fewer, as a punchy news brief. ` +
    `Return ONLY the summary, nothing else.\n\nTitle: ${title}\nContent: ${text}`;

  let lastError = "api_error";

  for (const model of MODELS) {
    const url =
      `https://generativelanguage.googleapis.com/v1beta/models/` +
      `${model}:generateContent?key=${apiKey}`;

    const response = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { maxOutputTokens: 100, temperature: 0.4 },
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      lastError = data?.error?.message || "api_error";
      // Try next model on any overload/quota/availability issue
      const retryable = response.status === 503 || response.status === 429 ||
        response.status === 500 || response.status === 404 ||
        lastError.toLowerCase().includes("demand") ||
        lastError.toLowerCase().includes("overload") ||
        lastError.toLowerCase().includes("unavailable") ||
        lastError.toLowerCase().includes("not found");
      if (retryable) continue;
      throw new Error(lastError);
    }

    const candidate = data.candidates?.[0];
    if (!candidate?.content?.parts?.[0]?.text) {
      lastError = "api_error";
      continue;
    }
    return candidate.content.parts[0].text.trim();
  }

  throw new Error(lastError);
}

async function ensureContentScript(tabId) {
  try {
    await chrome.tabs.sendMessage(tabId, { type: "PING" });
  } catch (_) {
    // Content script not yet injected — inject it now
    await chrome.scripting.executeScript({ target: { tabId }, files: ["content.js"] });
    await chrome.scripting.insertCSS({ target: { tabId }, files: ["content.css"] });
  }
}

async function safeSendMessage(tabId, message) {
  try {
    await chrome.tabs.sendMessage(tabId, message);
  } catch (_) {}
}
