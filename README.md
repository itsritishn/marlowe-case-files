# 🕵️ Marlowe: Case Files

> *A Noir Detective Interactive Story Engine*

**Marlowe: Case Files** is a real-time, browser-based interactive fiction app set in 1940s Los Angeles. You play as Philip Marlowe — private detective — navigating a branching noir mystery through natural language input. Every message you type shapes the story, populates the evidence board, and shifts the atmospheric metrics in real time.

---

## ✨ Features

### Three-Engine Architecture

| Engine | Name | What it does |
|--------|------|--------------|
| **A** | Evidence Extractor | NLP keyword/entity spotting via the `natural` library — identifies suspects, locations, clues, and weapons from your input |
| **B** | Story State Machine | Branching narrative across 3 Acts with keyword-triggered story nodes and multiple endings |
| **C** | Atmosphere Scorer | Real-time tracking of Danger, Suspicion, Confidence, Tension, and Mystery — visualised as a live radar chart |

### UI Highlights

- 🌧 **Animated rain canvas** — full-screen procedural rain, always falling
- 📌 **Live Evidence Board** — auto-populates as you mention suspects, places, weapons, clues
- 📡 **Radar Chart** — 5-axis atmosphere visualiser via Chart.js
- 📊 **Situation Gauges** — animated progress bars for each atmosphere metric
- ✍️ **Typewriter text effect** — Marlowe's responses appear character by character
- 🗃 **Case Files sidebar** — inject pre-written prompts to explore story branches
- 🎞 **Film grain overlay** — animated noise texture for authentic noir atmosphere
- **3 different endings** — Justice, Compromise, or The Bluff

### Lore: The Case

> *The call came at midnight. A woman's voice — silk wrapped around gravel.*

Your client: **Valeria Fontaine**. Her husband Edmund has vanished. A ledger hidden in the floorboards. A matchbook from *Club Verde*. And a face in the background of a photograph that shouldn't be anywhere near respectable company.

Navigate through **3 Acts**:
- **Act I** — The Client, the Pier, the Ledger
- **Act II** — Club Verde, Colonel Ashworth, Drake Santos
- **Act III** — Confrontation, choice, resolution

---

## 🛠 Tech Stack

- **Node.js** + **Express** — Static file serving + HTTP server
- **Socket.io** — Real-time bidirectional story events
- **natural** — NLP tokenization, stemming, and entity extraction
- **Chart.js** — Radar chart for atmosphere visualisation
- **Vanilla JS/CSS** — Rain canvas, typewriter effect, gauge animations

No API keys. No database. No paid services. Fully self-contained.

---

## Prerequisites

- Node.js v18+
- npm

---

## 🚀 Getting Started

```bash
git clone https://github.com/YOUR_USERNAME/marlowe-case-files
cd marlowe-case-files
npm install
npm start
```

Then open [http://localhost:3000](http://localhost:3000)

---

## 📁 Project Structure

```
marlowe-case-files/
├── server.js          # Engine A (NLP), Engine B (Story), Engine C (Atmosphere)
├── public/
│   ├── index.html     # Dashboard layout (3-panel CSS Grid)
│   ├── styles.css     # Noir aesthetic (typewriter fonts, grain, rain)
│   └── script.js      # Frontend: rain, radar, gauges, typewriter
└── package.json
```

---

## 🎬 How to Play

1. Type naturally — *"Tell me about Valeria"*, *"Go to the docks"*, *"Who is Drake Santos?"*
2. Watch the **Evidence Board** fill as you uncover clues
3. Monitor the **Atmosphere Radar** — danger and suspicion shift with your choices
4. Use **Case Files** shortcuts to jump to key story moments
5. Reach **Act III** and choose your ending

---

## 🏆 Endings

| Ending | How to reach it | What it costs |
|--------|-----------------|---------------|
| **The Straight Path** | Call the police | A family |
| **The Compromise** | Save Edmund quietly | The truth |
| **The Bluff** | Confront Santos alone | Nothing — if it works |

---

## 🔦 Lighthouse Logging

Every story event logs a structured report to the terminal:

```
╔══════════════════════════════════════════════════════
║  🔦 MARLOWE LIGHTHOUSE LOG  [14:32:09]
╠══════════════════════════════════════════════════════
║  Socket  : xK92mNpQ3a...
║  Act     : 2
║  Input   : "I want to confront Santos at Club Verde"
║  ── Evidence Extracted ──
║    suspects    : santos
║    locations   : club
║    actions     : confront
║  ── Atmosphere Scores ──
║    Danger    : 74%
║    Suspicion : 58%
║    Confidence: 42%
║    Tension   : 67%
║    Mystery   : 48%
╚══════════════════════════════════════════════════════
```

---

## 📄 License

MIT — use it, remix it, make it your own.

---

*"In this city, everybody's guilty of something. The trick is figuring out what."*