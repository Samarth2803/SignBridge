<div align="center">

# SignBridge

### Real-Time Sign Language Dialect Translator & Bilingual Voice Engine

*Deterministic computer vision, 21-point MediaPipe hand tracking, temporal consensus stabilization, and instant English & Marathi (`मराठी`) speech output.*

<p>
  <img src="https://img.shields.io/badge/Python-3.10%2B-3776AB?style=flat-square&logo=python&logoColor=white" alt="Python 3.10+" />
  <img src="https://img.shields.io/badge/FastAPI-0.115%2B-009688?style=flat-square&logo=fastapi&logoColor=white" alt="FastAPI" />
  <img src="https://img.shields.io/badge/MediaPipe-Tasks_Vision-00B0FF?style=flat-square&logo=google&logoColor=white" alt="MediaPipe" />
  <img src="https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=030712" alt="React 18" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" />
  <img src="https://img.shields.io/badge/Output-English_%7C_%E0%A4%AE%E0%A4%B0%E0%A4%BE%E0%A4%A0%E0%A5%80-818CF8?style=flat-square" alt="Bilingual English and Marathi" />
  <img src="https://img.shields.io/badge/Dialects-ASL_%E2%80%A2_ISL_%E2%80%A2_BSL-10B981?style=flat-square" alt="ASL ISL BSL" />
</p>

<p>
  <a href="#-key-features">Features</a> &bull;
  <a href="#-architecture-pipeline">Architecture</a> &bull;
  <a href="#-quick-start">Quick Start</a> &bull;
  <a href="#-supported-signs--honest-scope">Supported Signs</a> &bull;
  <a href="#-api-reference">API Reference</a> &bull;
  <a href="#-testing">Testing</a>
</p>

</div>

---

## Why SignBridge?

Sign language is **not universal** — regional dialects such as **ASL** (American), **ISL** (Indian), and **BSL** (British) vary in vocabulary and phrasing. **SignBridge** provides a transparent, real-time assistive vision foundation that converts live hand geometry into stabilized, spoken bilingual output (**English** and **Marathi / मराठी**).

> **Engineering Integrity First:** Unlike prototype apps that hardcode fake predictions or invent 99% accuracy claims, SignBridge strictly separates **hand landmark tracking** from **sign classification**, applies a **$\ge 0.75$ geometric confidence gate**, requires **12 consecutive frames** before confirming a gesture, and openly documents which signs require multi-modal ML video datasets.

---

## Key Features

| Area | Highlights |
|---|---|
| **Real-Time Vision Engine** | MediaPipe Tasks `HandLandmarker` + OpenCV extracting **21 3D spatial hand landmarks** per hand with low-latency frame processing. |
| **Scale-Invariant Rule Classifier** | Deterministic geometric scoring (pinch distances, finger curl/extension ratios, thumb spread) for **Okay**, **Hello**, **Yes**, and **No** with a strict **$\ge 0.75$** fit threshold. |
| **Temporal Consensus & Anti-Spam** | **12-frame consecutive buffer** eliminates transitional jitter, paired with a **1.6-second cooldown** to prevent duplicate triggers on held poses. |
| **Bilingual Output (`EN` + `मराठी`)** | Live switching between **English**, **Marathi (`मराठी`)**, or **side-by-side bilingual display**, mapped across **ASL / ISL / BSL** dialect catalogs. |
| **Guarded Text-to-Speech** | Browser HTML5 Web Speech API (`en-US` & `mr-IN`) with mute/unmute, on-demand replay, duplicate suppression, speaking equalizer UI, and `Unknown` rejection. |
| **Modern Studio Interface** | Obsidian-cyan glassmorphism UI built with React 18, Vite & Tailwind CSS v4 — featuring an **interactive 21-landmark SVG pose preview**, **glowing canvas bounding reticle**, **segmented 12-frame progress bar**, **session transcript copy/speak**, and **live catalog search**. |

---

## Architecture Pipeline

```mermaid
flowchart LR
    A["Webcam Stream<br/>(Browser getUserMedia)"] -->|"320×240 JPEG<br/>Base64 @ ~11 FPS"| B["FastAPI Backend<br/>POST /api/recognize-frame"]
    B --> C["OpenCV + MediaPipe<br/>HandLandmarker<br/>(21 3D Landmarks)"]
    C --> D["Geometric Rule Engine<br/>(Scale-Invariant Fit ≥ 0.75)"]
    D --> E["Temporal Stabilizer<br/>(12 Frames + 1.6s Cooldown)"]
    E --> F["Bilingual Dialect Output<br/>ASL • ISL • BSL<br/>English & मराठी"]
    F --> G["Glowing Canvas Overlay<br/>+ Web Speech API (TTS)<br/>+ Session History"]
```

| Stage | Module | Responsibility |
|---|---|---|
| **1. Detection** | [`backend/app/detection/hand_detection.py`](backend/app/detection/hand_detection.py) | Decodes frames via OpenCV and extracts normalized + pixel coordinates for 21 hand landmarks. |
| **2. Recognition** | [`backend/app/recognition/gesture_recognition.py`](backend/app/recognition/gesture_recognition.py) | Computes scale-invariant geometric features and scores candidate poses against a `0.75` threshold. |
| **3. Stabilization** | [`backend/app/recognition/gesture_recognition.py`](backend/app/recognition/gesture_recognition.py) | Enforces 12-frame consecutive consensus and a `1.6s` cooldown before emitting `is_new_event: true`. |
| **4. Translation** | [`backend/app/translation/translator.py`](backend/app/translation/translator.py) | Normalizes sign tokens across regional dialects (`ASL`, `ISL`, `BSL`) and translates to English & Marathi (`मराठी`). |
| **5. Studio UI** | [`frontend/src/pages/Translator.jsx`](frontend/src/pages/Translator.jsx) | Renders glowing skeletal overlays ([`LandmarkCanvas.jsx`](frontend/src/components/LandmarkCanvas.jsx)), consensus progress, transcript, and guarded TTS ([`speech.js`](frontend/src/utils/speech.js)). |

---

## Supported Signs & Honest Scope

### Live Geometric Rule Recognizers (Implemented)

| Sign | Marathi (`मराठी`) | Geometric Rule | Reliability | Status |
|---|---|---|---|---|
| **Okay** | ठीक आहे | Thumb–index pinch circle (`< 0.32` norm. dist.) + middle, ring & pinky upright | High | Implemented |
| **Hello** | नमस्कार | Open flat palm with all 5 fingers extended & thumb spread wide | High (static palm) | Implemented |
| **Yes** | हो | Closed fist (4 fingers curled tightly, thumb folded across palm — S-handshape) | High (static fist) | Implemented |
| **No** | नाही | 3-finger convergence (thumb, index & middle tips) + ring & pinky curled | Medium-High (static pinch) | Implemented |

### Vocabulary Reserved for Future Multi-Modal ML Datasets

| Sign | Marathi (`मराठी`) | Why Hand-Only Static Rules Are Not Used |
|---|---|---|
| **Thank You** | धन्यवाद | Starts at the chin/lips and moves forward; identical handshape to *Hello* without facial anchor context. |
| **Help** | मला मदत हवी आहे | Requires two-handed spatial interaction modeling. |
| **Please**, **Sorry**, **Goodbye**, **Name**, **How Are You** | कृपया, माफ करा, निरोप, नाव, तुम्ही कसे आहात | Cataloged with full bilingual translations in `/api/signs`; require temporal video datasets (e.g., MediaPipe Holistic + LSTM/Transformer) for reliable classification. |

> **Scope Note:** Marathi (`मराठी`) support translates the **semantic output** of recognized signs into Marathi text and `mr-IN` speech. Native Marathi Sign Language (MSL) gesture recognition requires a dedicated regional video dataset.

---

## Web Interface Overview

1. **Overview (`Home`)** — Split hero with an **interactive 21-point SVG hand preview** (smoothly morphs between `Okay`, `Hello`, `Yes`, and `No`), live API health indicator, system threshold cards, and 4-stage pipeline flow.
2. **Live Translator (`Translator`)** — Real-time webcam viewfinder with corner HUD brackets, glowing skeletal landmark overlay, round-trip latency meter (ms), segmented **12-frame consensus bar**, **confidence fit meter** (with 75% gate marker), `EN + मराठी` / `English` / `मराठी` switcher, animated speaking equalizer, session transcript strip (one-click Copy & Speak), quick pose guide, and timestamped history.
3. **Supported Signs (`SupportedSigns`)** — Live catalog backed by `/api/signs` and `/api/glossary` with summary stats, real-time bilingual search (`English`, `मराठी`, category), dialect/status filter tabs with counts, loading skeletons, and offline fallback.
4. **About (`About`)** — Visual inference flow diagram, side-by-side comparison of geometric rules vs. multi-modal ML datasets, engineering guardrails, and technology stack breakdown.

---

## Quick Start

### Prerequisites
- **Python 3.10+** (`py --version` or `python --version`)
- **Node.js 18+** (`node -v` and `npm -v`)
- A webcam and a modern browser (Chrome, Edge, or Firefox recommended for Web Speech API)

### 1. Clone the Repository

```bash
git clone https://github.com/Samarth2803/SignBridge.git
cd SignBridge
```

### 2. Start the Backend (FastAPI)

**Windows (PowerShell):**
```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

> If PowerShell blocks script activation, run once:
> `Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser`
> *(Or in `cmd.exe`, use `.venv\Scripts\activate.bat`.)*

**macOS / Linux:**
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

- **API Base:** `http://127.0.0.1:8000`
- **Swagger UI:** `http://127.0.0.1:8000/docs`
- **ReDoc:** `http://127.0.0.1:8000/redoc`

### 3. Start the Frontend (React + Vite)

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open **`http://localhost:5173`** in your browser. Vite automatically proxies `/api/*` requests to `http://127.0.0.1:8000`.

To compile the production bundle:
```bash
npm run build
```

---

## API Reference

All endpoints are served under `/api` (current API version: `0.2.0`).

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Service health status, version, and module readiness. |
| `GET` | `/api/signs` | Returns all **11** cataloged signs with bilingual `en`/`mr` translations. Supports optional `?dialect=ASL\|ISL\|BSL` query filter. |
| `GET` | `/api/glossary` | Returns the documented recognition glossary and stabilization constants (`12` frames, `1.6s` cooldown, `0.75` threshold). |
| `POST` | `/api/recognize-frame` | Accepts `{ "image": "data:image/jpeg;base64,...", "timestamp": 1735000000.0 }` and returns detected landmarks, raw prediction, and stabilized state. |
| `POST` | `/api/stabilizer/reset` | Resets the consecutive frame buffer and cooldown tracker. |

<details>
<summary><b>View sample JSON responses</b></summary>

#### `GET /api/health`
```json
{
  "status": "ok",
  "service": "SignBridge - Sign Language Dialect Translator",
  "version": "0.2.0",
  "timestamp": "2026-12-24T12:00:00+00:00",
  "modules": {
    "hand_detection": "ready (MediaPipe Tasks HandLandmarker)",
    "stabilization": "initialized",
    "gesture_recognition": "initialized",
    "translation": "initialized"
  }
}
```

#### `GET /api/signs`
```json
{
  "total": 11,
  "labels": ["Hello", "Thank You", "Yes", "No", "Okay", "Please", "Help", "Goodbye", "Sorry", "Name", "How Are You"],
  "signs": [
    {
      "id": "okay",
      "label": "Okay",
      "category": "responses",
      "supported_dialects": ["ASL", "ISL", "BSL"],
      "description": "Agreement / Approval gesture",
      "translations": { "en": "Okay", "mr": "ठीक आहे" }
    }
  ],
  "dialects": [
    { "code": "ASL", "name": "American Sign Language" },
    { "code": "ISL", "name": "Indian Sign Language" },
    { "code": "BSL", "name": "British Sign Language" }
  ]
}
```
</details>

---

## Testing

### Automated Suites (Offline / Headless)

**Backend:**
```powershell
cd backend
.\.venv\Scripts\Activate.ps1
python -m tests.test_api
python -m tests.test_hand_detection
python -m tests.test_gesture_recognition
```

**Frontend (Text-to-Speech guards):**
```bash
cd frontend
node src/utils/speech.test.js
```

### Standalone CLI Webcam Runners

Test vision modules directly with an OpenCV window (press `q` or `ESC` to quit):

```powershell
cd backend
.\.venv\Scripts\Activate.ps1

# 21-landmark hand tracking + FPS overlay
python hand_detection.py

# Raw vs. stabilized gesture recognition (X/12 frames + cooldown)
python gesture_recognition.py
```

---

## Repository Structure

<details>
<summary><b>Expand full directory tree</b></summary>

```text
SignBridge/
├── .gitignore
├── README.md
├── backend/
│   ├── hand_detection.py              # Standalone CLI runner for hand detection
│   ├── gesture_recognition.py         # Standalone CLI runner for gesture recognition
│   ├── requirements.txt
│   ├── app/
│   │   ├── main.py                    # FastAPI app entrypoint & CORS config
│   │   ├── api/routes.py              # /health, /signs, /glossary, /recognize-frame, /stabilizer/reset
│   │   ├── core/config.py             # Dialects, languages, and 11-sign bilingual catalog
│   │   ├── detection/hand_detection.py# MediaPipe Tasks HandLandmarker & OpenCV engine
│   │   ├── models/hand_landmarker.task# MediaPipe Tasks model asset
│   │   ├── recognition/gesture_recognition.py  # Scale-invariant rules & 12-frame stabilizer
│   │   ├── stabilization/stabilizer.py# Temporal smoothing & jitter reduction
│   │   └── translation/translator.py  # Dialect mapping & EN/MR dictionary
│   └── tests/
│       ├── test_api.py
│       ├── test_hand_detection.py
│       └── test_gesture_recognition.py
└── frontend/
    ├── index.html                     # Fonts & metadata
    ├── package.json
    ├── vite.config.js                 # Vite dev server + /api proxy
    └── src/
        ├── main.jsx
        ├── index.css                  # Tailwind v4 @theme tokens, glass UI & animations
        ├── App.jsx                    # Shell, aurora backdrop, health polling & footer
        ├── components/
        │   ├── Navbar.jsx             # SVG brand logo, pill nav & API status indicator
        │   ├── HeroHandPreview.jsx    # Interactive 21-landmark SVG pose switcher
        │   └── LandmarkCanvas.jsx     # Glowing canvas overlay + bounding reticle
        ├── hooks/useTextToSpeech.js
        ├── pages/
        │   ├── Home.jsx
        │   ├── Translator.jsx
        │   ├── SupportedSigns.jsx
        │   └── About.jsx
        └── utils/
            ├── signMeta.js            # Canonical bilingual fallback & pose guide metadata
            ├── speech.js              # Guarded Web Speech API service (en-US / mr-IN)
            └── speech.test.js         # Automated TTS unit tests
```
</details>

---

## Roadmap

- [ ] **Multi-Modal Holistic Tracking** — Add MediaPipe Holistic (face + pose + hands) to enable facial-anchor signs like *Thank You*.
- [ ] **Temporal Sequence Models** — Train LSTM / Transformer classifiers on labeled video datasets for continuous waving, nodding, and snapping gestures.
- [ ] **Two-Handed Interaction** — Support multi-hand signs (*Help*, *Name*) and empirical cross-subject evaluation benchmarks.
- [ ] **Regional Sign Datasets** — Expand native dialect recognition across ASL, ISL, BSL, and regional Indian sign variants.

---

<details>
<summary><b>College Viva Presentation Guide (3-Minute Walkthrough & Q&A)</b></summary>

### 1. Problem & Philosophy (45 sec)
> *"SignBridge bridges sign language dialect differences while keeping strict engineering honesty. Rather than inventing 99% accuracy numbers or hardcoding fake predictions, it separates 21-point hand tracking from classification, enforces a `≥ 0.75` geometric fit gate, and requires 12 consecutive frames before confirming and speaking a sign in English or Marathi."*

### 2. Live Demo Flow (90 sec)
1. **Overview (`http://localhost:5173`)**: Cycle the **Interactive Pose Preview** (`Okay`, `Hello`, `Yes`, `No`) and highlight the live green **API Online** pill.
2. **Live Translator**: Click **Start Camera** and show the glowing 21-landmark overlay + bounding reticle.
3. **12-Frame Stabilization**: Hold **Okay** — watch the segmented bar reach `12/12`, trigger the confirmation flash, and speak *"Okay"* (or switch to `मराठी` to show **ठीक आहे**).
4. **Anti-Repeat Cooldown**: Keep holding the pose — confirm speech does **not** loop continuously (`1.6s` cooldown + duplicate suppression).
5. **Safe Unknown Rejection**: Make an ambiguous hand shape — verify no false word or audio fires.
6. **Controls & Cleanup**: Test **Mute**, **Replay**, **Copy/Speak Transcript**, **Clear History**, then click **Stop Camera** to verify immediate webcam release.

### 3. Likely Viva Q&A
- **Q: Why isn't "Thank you" implemented with static rules?**  
  *A:* It starts at the chin/lips and shares an open-palm shape with *Hello*. Without face landmarks and forward motion tracking, hand-only rules create false positives.
- **Q: Why require 12 consecutive frames?**  
  *A:* Webcam feeds have transitional noise and landmark jitter between poses. A 12-frame consensus filter prevents flickering false triggers.
- **Q: How are duplicate spoken outputs prevented?**  
  *A:* Both the backend (`1.6s` cooldown + `is_new_event` flag) and the frontend `TextToSpeechService` suppress repeat utterances while a pose is held.
</details>

---

<div align="center">

Built as an assistive computer vision project by **[Samarth Powar](https://github.com/Samarth2803)**

</div>
