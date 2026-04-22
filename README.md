# BriefX — 30-Word Page Summaries

A Chrome extension inspired by [InShorts](https://www.inshorts.com/) that summarizes any webpage in **30 words or fewer** using Google Gemini AI.

Click the extension icon on any article or page → get an instant punchy brief.

---

## Demo

[![BriefX Demo](https://img.youtube.com/vi/pnnbUPTJjoQ/maxresdefault.jpg)](https://youtu.be/pnnbUPTJjoQ)

---

## Features

- **≤ 30-word AI summary** of any webpage
- InShorts-inspired floating card UI with slide-up animation
- Works on any website — news, blogs, docs, threads
- Loading → Summary → Auto-dismiss flow
- Graceful fallback across multiple Gemini models

---

## Installation

1. Clone or download this repo
2. Open Chrome → `chrome://extensions`
3. Enable **Developer mode** (top-right toggle)
4. Click **Load unpacked** → select the `brief_x` folder
5. The orange **B** icon appears in your toolbar

---

## Setup

1. Get a free Gemini API key at [aistudio.google.com/apikey](https://aistudio.google.com/apikey)
2. Click the BriefX icon → enter your API key → **Save Key & Start**

---

## Usage

Navigate to any webpage and click the **B** icon → **Brief This Page**.  
A dark card slides up from the bottom with the summary.

---

## Stack

| Part | Tech |
|---|---|
| Extension | Chrome Manifest V3 |
| AI | Google Gemini API (`gemini-3.1-flash-lite-preview`) |
| UI | Vanilla JS, Shadow DOM, CSS animations |
| Icons | Node.js canvas |

---

## Project Structure

```
brief_x/
├── manifest.json       # MV3 config
├── background.js       # Service worker — text extraction + Gemini API
├── content.js          # Overlay card injected into pages (Shadow DOM)
├── content.css         # Positions the card host element
├── popup.html/js/css   # Extension popup — API key setup + brief button
├── icons/              # Extension icons (16, 48, 128px)
└── generate_icons.js   # One-time script to generate icon PNGs
```

---

## Model Fallback

BriefX tries models in order if one is unavailable:

1. `gemini-3.1-flash-lite-preview`
2. `gemini-3-flash-preview`
3. `gemini-2.0-flash`

---

## License

MIT
