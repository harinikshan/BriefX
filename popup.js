const screenSetup = document.getElementById("screen-setup");
const screenMain = document.getElementById("screen-main");
const apiKeyInput = document.getElementById("api-key-input");
const saveKeyBtn = document.getElementById("save-key-btn");
const briefBtn = document.getElementById("brief-btn");
const briefBtnText = document.getElementById("brief-btn-text");
const briefBtnSpinner = document.getElementById("brief-btn-spinner");
const popupStatus = document.getElementById("popup-status");
const changeKeyBtn = document.getElementById("change-key-btn");
const setupError = document.getElementById("setup-error");

chrome.storage.sync.get(["apiKey"], (data) => {
  data.apiKey ? showMain() : showSetup();
});

function showSetup() {
  screenSetup.style.display = "block";
  screenMain.style.display = "none";
}

function showMain() {
  screenSetup.style.display = "none";
  screenMain.style.display = "block";
  setStatus("");
}

saveKeyBtn.addEventListener("click", () => {
  const key = apiKeyInput.value.trim();
  if (!key) {
    setupError.textContent = "Please enter your API key.";
    return;
  }
  setupError.textContent = "";
  chrome.storage.sync.set({ apiKey: key }, showMain);
});

changeKeyBtn.addEventListener("click", () => {
  chrome.storage.sync.remove("apiKey", () => {
    apiKeyInput.value = "";
    setupError.textContent = "";
    showSetup();
  });
});

briefBtn.addEventListener("click", async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  if (!tab || !tab.url || !tab.url.startsWith("http")) {
    setStatus("Can't summarize this type of page.", "error");
    return;
  }

  setBusy(true);
  setStatus("Briefing…");

  chrome.runtime.sendMessage(
    { type: "BRIEF_THIS_PAGE", tabId: tab.id },
    (response) => {
      setBusy(false);
      if (chrome.runtime.lastError) {
        setStatus("Extension error. Try reloading the page.", "error");
        return;
      }
      if (response && response.ok) {
        setStatus("Done! Check the page.", "success");
        setTimeout(() => window.close(), 1500);
      } else {
        const msgs = {
          no_api_key: "Enter your Gemini API key first.",
          invalid_api_key: "Invalid API key. Check your settings.",
          rate_limited: "Gemini rate limit hit. Auto-retried — please try again in 30s.",
          api_error: "Gemini API error. Try again.",
        };
        setStatus(msgs[response?.error] || response?.error || "Something went wrong. Try again.", "error");
      }
    }
  );
});

function setBusy(busy) {
  briefBtn.disabled = busy;
  briefBtnText.style.display = busy ? "none" : "inline";
  briefBtnSpinner.style.display = busy ? "inline-block" : "none";
}

function setStatus(text, type = "info") {
  popupStatus.textContent = text;
  popupStatus.className = "status-msg " + type;
}
