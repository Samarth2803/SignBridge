<div align="center">

<a href="#-quick-start">
  <img src="./docs/assets/banner.svg" alt="SignBridge — Real-Time Sign Language Dialect Translator" width="100%" />
</a>

<br />

<p>
  <img src="https://img.shields.io/badge/Python-3.10%2B-3776AB?style=for-the-badge&logo=python&logoColor=white" alt="Python 3.10+" />
  <img src="https://img.shields.io/badge/FastAPI-0.115%2B-009688?style=for-the-badge&logo=fastapi&logoColor=white" alt="FastAPI" />
  <img src="https://img.shields.io/badge/MediaPipe-21_Landmarks-0891B2?style=for-the-badge&logo=google&logoColor=white" alt="MediaPipe" />
  <img src="https://img.shields.io/badge/React-18-0F172A?style=for-the-badge&logo=react&logoColor=22D3EE" alt="React 18" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" />
  <img src="https://img.shields.io/badge/Voice-EN_%7C_%E0%A4%AE%E0%A4%B0%E0%A4%BE%E0%A4%A0%E0%A5%80-10B981?style=for-the-badge" alt="English and Marathi Voice" />
</p>

<p>
  <a href="#-why-signbridge"><strong>Overview</strong></a> &nbsp;&bull;&nbsp;
  <a href="#-architecture-pipeline"><strong>Pipeline</strong></a> &nbsp;&bull;&nbsp;
  <a href="#-implemented-hand-poses"><strong>Live Signs</strong></a> &nbsp;&bull;&nbsp;
  <a href="#-quick-start"><strong>Quick Start</strong></a> &nbsp;&bull;&nbsp;
  <a href="#-api-reference"><strong>API</strong></a> &nbsp;&bull;&nbsp;
  <a href="#-testing"><strong>Tests</strong></a>
</p>

</div>

---

## Why SignBridge?

Sign language is **not universal** — regional dialects like **ASL** (American), **ISL** (Indian), and **BSL** (British) have distinct vocabularies and conventions. **SignBridge** is a real-time assistive computer vision app that transforms live hand geometry into stabilized, spoken bilingual output (**English** and **Marathi / मराठी**).

> **Zero Hype. Pure Engineering Integrity.**  
> SignBridge never hardcodes fake predictions or invents 99% accuracy numbers. It strictly separates **21-point landmark tracking** from **sign classification**, enforces a **≥ 0.75 geometric fit gate**, confirms gestures only after **12 consecutive frames**, and explicitly documents which signs require multi-modal ML datasets.

---

## Highlights

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>🎯 Real-Time 21-Point Tracking</h3>
      MediaPipe Tasks <code>HandLandmarker</code> + OpenCV extract normalized &amp; pixel-mapped 3D hand coordinates rendered as a glowing skeletal overlay with a dynamic bounding reticle.
    </td>
    <td width="50%" valign="top">
      <h3>🛡️ Flicker-Free Stabilization</h3>
      A <b>12-frame consensus buffer</b> eliminates transition noise while a <b>1.6-second cooldown</b> prevents repeated spam when holding the same gesture.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>🌐 Bilingual Speech (EN + मराठी)</h3>
      Switch live between <b>English</b>, <b>Marathi (मराठी)</b>, or side-by-side output — complete with guarded Web Speech API synthesis (<code>en-US</code> &amp; <code>mr-IN</code>), mute, replay, and duplicate suppression.
    </td>
    <td width="50%" valign="top">
      <h3>✨ Modern Vision Studio UI</h3>
      Obsidian-cyan glassmorphism built with React 18 &amp; Tailwind CSS v4: interactive SVG pose preview, segmented 12-frame meter, 75% confidence gate marker, session transcript copy/speak, and searchable sign catalog.
    </td>
  </tr>
</table>

---

## Architecture Pipeline

<p align="center">
  <img src="./docs/assets/pipeline.svg" alt="SignBridge 5-Stage Recognition Pipeline" width="100%" />
</p>

| Stage | Module | Role |
|---|---|---|
| **01–02. Detection** | [`backend/app/detection/hand_detection.py`](backend/app/detection/hand_detection.py) | Decodes webcam JPEG frames via OpenCV and extracts 21 3D hand landmarks using MediaPipe Tasks. |
| **03. Rule Engine** | [`backend/app/recognition/gesture_recognition.py`](backend/app/recognition/gesture_recognition.py) | Scores scale-invariant pinch distances, curl depths &amp; spread ratios with a `≥ 0.75` gate. |
| **04. Stabilizer** | [`backend/app/recognition/gesture_recognition.py`](backend/app/recognition/gesture_recognition.py) | Requires `12` consecutive matching frames and enforces a `1.6s` cooldown per confirmed event. |
| **05. Translation** | [`backend/app/translation/translator.py`](backend/app/translation/translator.py) | Maps tokens across `ASL` / `ISL` / `BSL` dialects into English &amp; Marathi (`मराठी`) text and speech. |
| **Studio Frontend** | [`frontend/src/pages/Translator.jsx`](frontend/src/pages/Translator.jsx) | Renders [`LandmarkCanvas.jsx`](frontend/src/components/LandmarkCanvas.jsx), live telemetry, transcript strip, and guarded [`speech.js`](frontend/src/utils/speech.js). |

---

## Implemented Hand Poses

<p align="center">
  <img src="./docs/assets/poses.svg" alt="4 Implemented Hand Poses: Okay, Hello, Yes, No" width="100%" />
</p>

| Sign | Marathi | Method | Status |
|---|---|---|---|
| **Okay** | ठीक आहे | Thumb–index pinch circle (`< 0.32` norm. dist.) + 3 upright fingers | ✅ **Live Rule** |
| **Hello** | नमस्कार | Open flat palm with all 5 fingers extended &amp; thumb spread wide | ✅ **Live Rule** *(static palm)* |
| **Yes** | हो | Closed fist — 4 fingers curled, thumb folded across (S-handshape) | ✅ **Live Rule** *(static fist)* |
| **No** | नाही | Thumb, index &amp; middle tips gathered; ring &amp; pinky curled | ✅ **Live Rule** *(static pinch)* |
| **Thank You** | धन्यवाद | Starts at chin/lips (indistinguishable from *Hello* without face context) | ⏳ **Needs Dataset** |
| **Help, Please, Sorry, Goodbye, Name, How Are You** | मला मदत हवी आहे, कृपया, माफ करा, निरोप, नाव, तुम्ही कसे आहात | Cataloged in bilingual dictionary for dialect mapping &amp; future holistic ML | ⏳ **Needs Dataset** |

> **Scope Note:** Marathi (`मराठी`) support translates the **semantic output** of recognized signs into Marathi text and `mr-IN` speech. Native Marathi Sign Language (MSL) gesture recognition requires a dedicated regional video dataset.

---

## Quick Start

> **Requires:** Python `3.10+` &nbsp;&bull;&nbsp; Node.js `18+` &nbsp;&bull;&nbsp; Webcam &amp; modern browser (Chrome / Edge / Firefox)

### 1. Clone the Repo

```bash
git clone https://github.com/Samarth2803/SignBridge.git
cd SignBridge
```

### 2. Run Backend (FastAPI)

<table>
<tr>
<td width="50%" valign="top">

**Windows (PowerShell)**
```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

</td>
<td width="50%" valign="top">

**macOS / Linux**
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

</td>
</tr>
</table>

> API Docs: **Swagger** `http://127.0.0.1:8000/docs` &nbsp;&bull;&nbsp; **ReDoc** `http://127.0.0.1:8000/redoc`

### 3. Run Frontend (React + Vite)

```bash
cd frontend
npm install
npm run dev
```

Open **`http://localhost:5173`** — Vite automatically proxies `/api/*` to FastAPI on port `8000`.  
To build for production: `npm run build`

---

## API Reference

Current API version: **`0.2.0`** &nbsp;&bull;&nbsp; Base prefix: **`/api`**

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/health` | Backend health check, version &amp; module readiness |
| `GET` | `/api/signs` | Returns all **11** signs with bilingual `en`/`mr` translations (optional `?dialect=ASL\|ISL\|BSL`) |
| `GET` | `/api/glossary` | Recognition glossary + stabilization rules (`12` frames, `1.6s`, `0.75`) |
| `POST` | `/api/recognize-frame` | Processes base64 webcam frame → landmarks, raw prediction &amp; stabilized state |
| `POST` | `/api/stabilizer/reset` | Resets the consecutive frame buffer and cooldown timer |

<details>
<summary><b>📦 Sample JSON Responses</b></summary>

```json
// GET /api/health
{
  "status": "ok",
  "service": "SignBridge - Sign Language Dialect Translator",
  "version": "0.2.0",
  "modules": {
    "hand_detection": "ready (MediaPipe Tasks HandLandmarker)",
    "stabilization": "initialized",
    "gesture_recognition": "initialized",
    "translation": "initialized"
  }
}
```

```json
// GET /api/signs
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
  ]
}
```

</details>

---

## Testing

| Suite | Command |
|---|---|
| **Backend API** | `cd backend && python -m tests.test_api` |
| **Hand Detection** | `cd backend && python -m tests.test_hand_detection` |
| **Gesture &amp; Stabilizer** | `cd backend && python -m tests.test_gesture_recognition` |
| **Frontend TTS Guards** | `cd frontend && node src/utils/speech.test.js` |
| **CLI Webcam Demos** | `cd backend && python hand_detection.py` &nbsp;/&nbsp; `python gesture_recognition.py` |

*(Activate your Python `.venv` first; on Windows PowerShell, use `;` instead of `&&`.)*

---

## Roadmap

- [ ] **MediaPipe Holistic** — Add facial &amp; body anchors to unlock signs like *Thank You*.
- [ ] **Temporal Deep Learning** — Train LSTM / Transformer models on labeled video sequences for continuous waving, nodding &amp; snapping.
- [ ] **Two-Handed Signs** — Multi-hand spatial modeling for *Help*, *Name*, and cross-subject accuracy benchmarks.
- [ ] **Native Regional Datasets** — Expand dedicated sign recognition across ASL, ISL, BSL &amp; regional Indian variants.

---

<details>
<summary><b>🗂️ Repository Structure</b></summary>

```text
SignBridge/
├── docs/assets/
│   ├── banner.svg                     # README hero banner
│   ├── pipeline.svg                   # 5-stage pipeline graphic
│   └── poses.svg                      # 4 implemented hand-pose cards
├── backend/
│   ├── hand_detection.py              # Standalone CLI webcam tracker
│   ├── gesture_recognition.py         # Standalone CLI gesture recognizer
│   ├── requirements.txt
│   ├── app/
│   │   ├── main.py                    # FastAPI app & CORS
│   │   ├── api/routes.py              # API endpoints
│   │   ├── core/config.py             # Dialects, languages & 11-sign catalog
│   │   ├── detection/hand_detection.py# MediaPipe HandLandmarker + OpenCV
│   │   ├── models/hand_landmarker.task# MediaPipe model asset
│   │   ├── recognition/gesture_recognition.py # Rules + 12-frame stabilizer
│   │   ├── stabilization/stabilizer.py# Temporal smoothing
│   │   └── translation/translator.py  # Dialect & EN/MR dictionary
│   └── tests/                         # Automated offline test suites
└── frontend/
    ├── index.html                     # Fonts & metadata
    ├── package.json
    ├── vite.config.js                 # Vite proxy (/api -> :8000)
    └── src/
        ├── index.css                  # Tailwind v4 @theme tokens & animations
        ├── App.jsx                    # Shell, aurora backdrop & health polling
        ├── components/                # Navbar, HeroHandPreview, LandmarkCanvas
        ├── hooks/useTextToSpeech.js
        ├── pages/                     # Home, Translator, SupportedSigns, About
        └── utils/                     # signMeta.js, speech.js, speech.test.js
```

</details>

<details>
<summary><b>🎓 3-Minute College Viva Demo &amp; Q&amp;A</b></summary>

1. **Opening (45s):** Explain why regional sign dialects differ and why SignBridge prioritizes honest engineering (separating 21-point tracking from classification, `≥ 0.75` gate, `12-frame` buffer, no fake accuracy claims).
2. **Overview (`localhost:5173`):** Cycle the **Interactive Pose Preview** (`Okay`, `Hello`, `Yes`, `No`) and show the pulsing **API Online** pill.
3. **Live Translator:** Start webcam → show glowing skeleton &amp; bounding reticle → hold **Okay** until `12/12` confirms and speaks *"Okay"* → toggle **मराठी** to show **ठीक आहे**.
4. **Guards:** Hold the pose to prove speech does not loop (`1.6s` cooldown), show an ambiguous hand pose to prove `Unknown` is never spoken, test **Mute / Replay / Clear**, then stop camera cleanly.

**Likely Q&amp;A:**
- *Why isn't "Thank you" implemented?* — It originates at the chin and shares an open-palm shape with *Hello*; without face anchors and motion tracking it causes false positives.
- *Why 12 consecutive frames?* — Filters out transition noise and landmark jitter between poses.
- *How are repeat utterances prevented?* — Backend `1.6s` cooldown + `is_new_event` flag, paired with frontend `TextToSpeechService` duplicate suppression.

</details>

---

<div align="center">

<sub>Built with care as an assistive computer vision project by <a href="https://github.com/Samarth2803"><strong>Samarth Powar</strong></a></sub>

</div>
