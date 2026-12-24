# SignBridge — Sign Language Dialect Translator

**SignBridge** is a real-time assistive computing project designed to recognize hand signs and translate them across regional sign language dialects (such as ASL, ISL, and BSL).

---

## Project Structure

```text
MegaProject1/
├── .gitignore
├── README.md
├── backend/
│   ├── hand_detection.py              # Standalone CLI runner for hand detection
│   ├── gesture_recognition.py         # Standalone CLI runner for gesture recognition
│   ├── requirements.txt
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py                     # FastAPI application entrypoint & CORS
│   │   ├── api/
│   │   │   ├── __init__.py
│   │   │   └── routes.py               # /api/health and /api/signs endpoints
│   │   ├── core/
│   │   │   ├── __init__.py
│   │   │   └── config.py               # Settings, dialects, and sign vocabulary
│   │   ├── detection/
│   │   │   ├── __init__.py
│   │   │   ├── hand_detection.py       # MediaPipe HandLandmarker & OpenCV engine
│   │   │   └── detector.py             # Module exports & compatibility layer
│   │   ├── models/
│   │   │   └── hand_landmarker.task    # MediaPipe Tasks vision model asset
│   │   ├── stabilization/
│   │   │   ├── __init__.py
│   │   │   └── stabilizer.py           # Temporal smoothing & landmark jitter reduction
│   │   ├── recognition/
│   │   │   ├── __init__.py
│   │   │   ├── gesture_recognition.py  # Geometric rules & temporal stabilization
│   │   │   └── recognizer.py           # Module exports & compatibility layer
│   │   └── translation/
│   │       ├── __init__.py
│   │       └── translator.py           # Sign language dialect translation
│   └── tests/
│       ├── test_api.py                 # FastAPI endpoint & module tests
│       ├── test_hand_detection.py      # Automated hand landmark tests
│       └── test_gesture_recognition.py # Geometric recognition & stabilization tests
└── frontend/
    ├── package.json
    ├── vite.config.js                  # Vite config with /api proxy to FastAPI
    ├── index.html
    └── src/
        ├── main.jsx
        ├── App.jsx                     # Dashboard connecting to backend APIs
        └── index.css
```

---

## Windows Setup & Execution Guide

### 1. Prerequisites
- **Python**: Python 3.10+ (Verify in PowerShell: `py --version` or `python --version`)
- **Node.js**: Node 18+ (Verify in PowerShell: `node -v` and `npm -v`)

---

### 2. Backend Setup & Run (FastAPI)

Open PowerShell and navigate to the backend directory:

```powershell
cd "f:\Final Project\MegaProject1\backend"
```

#### Step A: Create the Virtual Environment
Using the Windows Python launcher:
```powershell
py -m venv .venv
```
*(Or `python -m venv .venv` if python is directly on your PATH)*

#### Step B: Activate the Virtual Environment
In PowerShell:
```powershell
.\.venv\Scripts\Activate.ps1
```

> **Note for PowerShell execution policy:** If you encounter `cannot be loaded because running scripts is disabled on this system`, run this once:
> ```powershell
> Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
> ```
> Or in standard Command Prompt (`cmd.exe`), run:
> ```cmd
> .venv\Scripts\activate.bat
> ```

#### Step C: Install Dependencies
```powershell
pip install -r requirements.txt
```

#### Step D: Start the Backend Server
```powershell
uvicorn app.main:app --reload --port 8000
```

The backend will be available at:
- **API Base URL:** [http://127.0.0.1:8000](http://127.0.0.1:8000)
- **Interactive Swagger Docs:** [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)
- **ReDoc Docs:** [http://127.0.0.1:8000/redoc](http://127.0.0.1:8000/redoc)

---

### 3. Frontend Setup & Run (React 18 + Vite + Tailwind CSS)

Open a second terminal window and navigate to the frontend directory:

```powershell
cd "f:\Final Project\MegaProject1\frontend"
```

#### Step A: Install Node Dependencies
```powershell
npm install
```

#### Step B: Start the Development Server
```powershell
npm run dev
```

The frontend will start at **[http://localhost:5173](http://localhost:5173)**. Requests to `/api/*` are automatically proxied to the backend at `http://127.0.0.1:8000`.

#### Step C: Build for Production
To verify and compile the static bundle:
```powershell
npm run build
```

---

## Frontend Pages & Feature Overview

The React interface includes four dedicated views:

1. **Dashboard (`Home`)**:
   - Project hero section with quick launch buttons.
   - Real-time pipeline status cards (MediaPipe Tasks, 12-frame consensus, 1.6s cooldown, $\ge 0.75$ threshold).
   - Interactive 4-step architectural pipeline breakdown.

2. **Live Translator (`Translator`)**:
   - **Start Camera / Stop Camera**: Requests browser-side webcam permission via `getUserMedia`.
   - **Live Video Preview & Landmark Overlay**: Real-time mirrored video with 21 MediaPipe hand landmarks and bone connections rendered on an HTML5 canvas overlay.
   - **Recognized English Word & Status**: Prominently displays the confirmed word (`OKAY`, `HELLO`, `YES`, `NO`) along with active lifecycle status (`Confirmed`, `Stabilizing (X/12)`, `Cooldown (X.Xs)`, `No Hand Detected`).
   - **Consensus Progress Bar**: Visually fills across the 12 consecutive frames.
   - **Text-to-Speech (Web Speech API)**: Automatic vocalization of confirmed gestures. Includes **Replay Speech**, **Mute**, and **Unmute** controls, duplicate suppression on held poses, and graceful fallback for browsers without speech synthesis.
   - **Translation History**: Records chronological translation events with timestamps and dialect codes, with an individual replay button and a **Clear History** button.
   - **Network & Hardware Resilience**: Displays frame roundtrip latency (ms), backend connection state, and diagnostic camera error notices.

3. **Supported Signs (`SupportedSigns`)**:
   - Live vocabulary catalog loaded from `/api/signs` and `/api/glossary`.
   - Filter pills for All, Implemented (Rules), Requires ML Dataset, ASL, ISL, and BSL.
   - Detailed rule explanations for each sign.

4. **About Project (`About`)**:
   - College final project background and assistive vision goals.
   - Engineering disclosure explaining why geometric rules only work for invariant hand poses and why dynamic gestures like "Thank you" require multi-modal datasets and facial landmarks.
   - Comprehensive technology stack details.

---

## Text-to-Speech (TTS) Verification Guide

SignBridge incorporates the browser HTML5 **Web Speech API** (`window.speechSynthesis` and `SpeechSynthesisUtterance`) with strict audio guards:

### Core Audio Behavior
1. **Confirmed Gesture Vocalization**: When a gesture completes the 12-frame consensus (`is_new_event: true`), the synthesized voice speaks the English word (e.g., *"Hello"*, *"Okay"*, *"Yes"*, *"No"*).
2. **Duplicate Suppression for Held Poses**: If a user holds their hand in the exact same pose continuously, speech is triggered **once** and suppressed from repeating to avoid continuous audio loops.
3. **Guard Against Unknown/Unconfirmed Poses**: Gestures that are stabilizing or identified as `Unknown` are **never** vocalized.
4. **Replay Control**: The **Replay Speech** button manually re-triggers speech for the active or most recently confirmed gesture on demand.
5. **Mute / Unmute Controls**:
   - Clicking **Mute** silences automatic speech.
   - Clicking **Unmute** restores automatic voice output.
6. **Graceful Degradation**: On headless environments or browsers without speech synthesis, the UI displays a clear notification while visual translation, overlays, and history remain 100% active.

### How to Verify in the Browser
1. In Chrome, Edge, or Firefox, navigate to **`http://localhost:5173`**.
2. Click **Live Translator** in the top navigation bar.
3. Click **Start Camera** and grant webcam permission when prompted.
4. Verify audio state is set to **Mute** (showing active voice icon).
5. Hold your hand in front of the camera forming an **Okay** sign (Thumb tip touching Index tip, 3 fingers up).
6. Watch the stability progress bar reach **12/12 Frames**:
   - Notice the status badge switches to **Confirmed Event**.
   - Your browser will speak *"Okay"* aloud!
   - Continue holding the pose: observe that the speech **does not repeat continuously** while held.
7. Click the **Mute** button (switches to Unmute with a red crossed-out speaker).
8. Form the **Yes** sign (closed fist): notice the word appears in the history log, but no voice audio plays.
9. Click **Replay Speech**: the browser speaks *"Yes"* on demand.
10. Click **Unmute** to restore automatic vocalization.

---

## API Reference

### 1. Health Status
- **Method:** `GET`
- **Path:** `/api/health`
- **Description:** Verifies backend availability and module readiness.
- **Example Response:**
  ```json
  {
    "status": "ok",
    "service": "SignBridge — Sign Language Dialect Translator",
    "version": "0.1.0",
    "timestamp": "2026-10-11T04:45:00.000000Z",
    "modules": {
      "hand_detection": "initialized",
      "stabilization": "initialized",
      "gesture_recognition": "initialized",
      "translation": "initialized"
    }
  }
  ```

### 2. Supported Signs Catalog
- **Method:** `GET`
- **Path:** `/api/signs`
- **Query Parameter (Optional):** `dialect` (e.g. `ASL`, `ISL`, `BSL`)
- **Description:** Returns the list of supported sign labels and dialect mappings.
- **Example Response:**
  ```json
  {
    "total": 10,
    "labels": ["Hello", "Thank You", "Yes", "No", "Please", "Help", "Goodbye", "Sorry", "Name", "How Are You"],
    "signs": [
      {
        "id": "hello",
        "label": "Hello",
        "category": "greetings",
        "supported_dialects": ["ASL", "ISL", "BSL"],
        "description": "Standard greeting sign"
      }
    ],
    "dialects": [
      {"code": "ASL", "name": "American Sign Language"},
      {"code": "ISL", "name": "Indian Sign Language"},
      {"code": "BSL", "name": "British Sign Language"}
    ]
  }
  ```

---

## Hand Detection & Landmark Extraction

The hand detection engine ([`backend/app/detection/hand_detection.py`](file:///f:/Final%20Project/MegaProject1/backend/app/detection/hand_detection.py)) uses the modern **MediaPipe Tasks `HandLandmarker`** API and **OpenCV** to track hands in real-time.

> [!IMPORTANT]
> **Architectural Clarification:**
> Hand detection and 21-landmark extraction measure the **geometric pose and spatial coordinates** of the hand.
> **Detecting landmarks does NOT automatically recognize or classify a sign.**
> Sign classification is handled downstream by temporal smoothing, landmark stabilization, feature extraction, and dialect translation models.

### Key Capabilities
- Extracts **21 3D spatial landmarks** per hand (WRIST, THUMB_TIP, INDEX_TIP, etc.).
- Returns both normalized coordinates `(x, y, z)` in `[0.0, 1.0]` and mapped pixel coordinates `(pixel_x, pixel_y)`.
- Handles multiple hands with handedness labels (Left / Right) and confidence scores.
- Gracefully handles **missing hands** (`detected: false`) and corrupt/empty frames without throwing unhandled exceptions.
- Handles **camera errors** with custom `CameraError` handling and diagnostic feedback.

---

## Testing Hand Detection

### Option 1: Live Interactive Webcam Test (Visual Overlay)
Make sure your virtual environment is active, then run:

```powershell
cd "f:\Final Project\MegaProject1\backend"
.\.venv\Scripts\Activate.ps1

# Run the standalone hand detection runner
py hand_detection.py
```
*(Or `py -m app.detection.hand_detection`)*

- A camera window will open showing real-time hand skeleton overlay and FPS counter.
- Press **`q`** or **`ESC`** in the video window to safely exit.

### Option 2: Automated Offline / Headless Tests
To verify landmark detection, frame handling, and edge cases without needing a connected webcam or display:

```powershell
cd "f:\Final Project\MegaProject1\backend"
.\.venv\Scripts\Activate.ps1

# Run the hand detection automated test suite
py -m tests.test_hand_detection

# Run the backend API endpoints test suite
py -m tests.test_api
```

---

## Gesture Recognition & Temporal Stabilization

The gesture recognition engine ([`backend/app/recognition/gesture_recognition.py`](file:///f:/Final%20Project/MegaProject1/backend/app/recognition/gesture_recognition.py)) evaluates scale-invariant geometric rules across the 21 hand landmarks and buffers candidate predictions through a temporal stabilizer.

### Documented Gesture Glossary

| Gesture | Description | Recognition Method | Implementation Status |
|---|---|---|---|
| **Okay** | Index fingertip touches thumb tip; middle, ring, pinky extended | Geometric pinch distance + 3-finger extension | **Implemented** (High reliability) |
| **Hello** | Open flat palm with all 5 fingers extended and spread | 5-finger extension + thumb spread ratio | **Implemented** (Static open-hand pose) |
| **Yes** | Closed fist with all 4 fingers curled into palm and thumb folded | 4-finger curl depth + folded thumb | **Implemented** (Static fist / S-handshape) |
| **No** | Thumb, index, and middle fingertips gathered; ring and pinky curled | 3-finger convergence + 2-finger curl | **Implemented** (Static pinch snap) |
| **Thank you** | Flat hand moving forward from chin/lips toward receiver | Requires multi-modal face reference + motion | **Requires Dataset** (Not implemented via hand-only rules) |

> [!NOTE]
> **Why "Thank you" requires a labelled video dataset / MediaPipe Holistic:**
> Hand-only landmarks cannot detect facial anchors (chin/lips proximity), and the static hand shape of "Thank you" is indistinguishable from a flat open hand ("Hello"). Attempting to recognize "Thank you" without face landmarks and temporal forward trajectory creates high false-positive rates. It requires multi-modal tracking and a labelled temporal video dataset.

### Stabilization & Cooldown Rules
1. **12 Consecutive Frame Requirement:** A gesture must be recognized consistently for **12 consecutive frames** before becoming a confirmed stabilized gesture. Any interruption or drop to `Unknown` resets the counter.
2. **1.6-Second Cooldown:** Once a gesture event is confirmed, a **1.6-second cooldown** suppresses duplicate event triggers while the user holds the same hand pose.
3. **Strict Confidence Threshold (0.75):** Only geometric rule fit scores $\ge 0.75$ are considered valid candidate poses. Ambiguous, borderline, or unidentified poses strictly return **`Unknown`**.
4. **Honest Engineering:** The system uses explicit geometric metrics (angles, extension ratios, pinch distances) and does not fabricate accuracy percentages or claim a trained ML model exists.

---

## Testing Gesture Recognition

### Option 1: Live Interactive Webcam Test (Real-Time Feedback)
With your virtual environment active, run:

```powershell
cd "f:\Final Project\MegaProject1\backend"
.\.venv\Scripts\Activate.ps1

py gesture_recognition.py
```

- Displays the live camera feed with real-time landmark overlays.
- Displays the raw prediction vs stabilized prediction state, active frame count `(X/12)`, and cooldown indicator.
- Confirmed events are logged to the terminal with timestamps.
- Press **`q`** or **`ESC`** in the video window to quit.

### Option 2: Automated Unit Tests (Offline / Headless)
```powershell
cd "f:\Final Project\MegaProject1\backend"
.\.venv\Scripts\Activate.ps1

# Run the gesture recognition and stabilization unit tests
py -m tests.test_gesture_recognition

# Run all backend test suites together
py -m tests.test_api; py -m tests.test_hand_detection; py -m tests.test_gesture_recognition
```

---

## Core Pipeline Architecture

| Stage | Module | Description |
|---|---|---|
| **1. Detection** | `app/detection/hand_detection.py` | Extracts 21 keypoint hand landmarks from video frames via MediaPipe Tasks & OpenCV. |
| **2. Stabilization** | `app/recognition/gesture_recognition.py` | Enforces 12-frame consecutive consensus and 1.6s repetition cooldown. |
| **3. Recognition** | `app/recognition/gesture_recognition.py` | Evaluates scale-invariant geometric rules for Okay, Hello, Yes, and No. |
| **4. Translation** | `app/translation/translator.py` | Bridges lexical and grammatical differences across regional dialects. |

---

## Implemented Gestures vs. Honest System Limitations

### 1. Actually Implemented Gestures
The system implements scale-invariant geometric rules for **4 core static sign handshapes**:
1. **Okay**: Thumb tip and Index tip touching in a circle ($< 0.32$ normalized distance); Middle, Ring, and Pinky upright ($> 1.15$ extension ratio).
2. **Hello**: Open flat palm with all 5 fingers extended and thumb spread wide ($> 0.85$ spread ratio).
3. **Yes**: Closed fist with all 4 fingers curled tightly into the palm and thumb folded across fingers (ASL 'S' handshape).
4. **No**: Thumb, Index, and Middle fingertips gathered together in a 3-finger pinch, with Ring and Pinky curled.

### 2. Unimplemented Features & Dataset Requirements
- **Continuous / Dynamic Motion Tracking:** Natural conversational sign language involves continuous spatial movement (e.g., waving motion for "Hello", vertical fist nodding for "Yes", snapping motion for "No"). SignBridge currently classifies canonical static keypoint handshapes. Full dynamic recognition requires temporal sequence models (LSTM / Transformer) trained on continuous video corpora.
- **Signs Requiring Multi-Modal Context (e.g., "Thank you"):** Hand-only landmarks cannot detect facial references (chin/lips contact). The static hand shape of "Thank you" is identical to an open palm ("Hello"). Disambiguating them without facial anchors causes high false-positive rates. This requires **MediaPipe Holistic** (face mesh + body pose + hands) and a labelled dynamic video dataset.
- **Two-Handed Interacting Signs:** Signs like "Help" or "Name" are documented in the catalog but require multi-hand spatial interaction modeling.
- **Unmeasured Performance Claims:** The system uses geometric rule fit scores ($\ge 0.75$). It **does not claim a fabricated 98% or 99% accuracy percentage**, as scientific empirical accuracy can only be reported against a multi-subject benchmark dataset with cross-validation.

---

## College Viva Demonstration Script (3-Minute Walkthrough)

Use this script during your college project presentation and viva evaluation:

### Phase 1: Problem Statement & Engineering Philosophy (45 seconds)
> *"Respected Examiners, I am presenting **SignBridge — Sign Language Dialect Translator**. Sign language is not universal; regional dialects like ASL, ISL, and BSL have significant lexical variations. Our project objective is to build a real-time assistive translation pipeline with strict engineering integrity. Unlike prototype projects that hardcode fake predictions or invent 99% accuracy figures, SignBridge separates hand tracking from sign classification, enforces a 12-frame consensus buffer, and uses scale-invariant geometric rules."*

### Phase 2: Live Demonstration Flow (90 seconds)
1. **Open Frontend:** Show `http://localhost:5173`. Point out the **Backend Connection Pill** (pulsing green) indicating active FastAPI communication.
2. **Start Camera:** Click **Start Camera** on the **Live Translator** tab.
3. **Demonstrate Landmark Skeleton:** Hold up your hand. Point to the 21 keypoints overlaid in real-time on the video canvas.
4. **Demonstrate 12-Frame Stabilization:**
   - Form an **Okay** sign.
   - Show the progress bar advancing to `12/12 Frames`.
   - As it reaches 12, the status switches to **Confirmed Event**, and the computer voice speaks *"Okay"*.
5. **Demonstrate Duplicate Held Gesture Suppression:**
   - Keep holding the **Okay** sign.
   - Point out that the voice does **not repeat continuously**, thanks to the 1.6-second cooldown guard.
6. **Demonstrate Safe Unknown Handling:**
   - Move your hand into a random, ambiguous pose.
   - Show that the system immediately displays **`Waiting for pose / Unknown`** and does **not** trigger false speech or false history entries.
7. **Demonstrate Audio Controls:**
   - Click **Mute**: show that new signs appear in history silently.
   - Click **Replay Speech**: show that speech can be vocalized on demand.
   - Click **Clear History**: show that history is wiped cleanly.
8. **Demonstrate Camera Cleanup:**
   - Click **Stop Camera** or switch to the **About Project** tab.
   - Show that the camera light turns off immediately with zero resource leaks.

### Phase 3: Technical Viva Q&A (Common Questions)
- **Q: Why don't you recognize "Thank you" yet?**
  - *Answer:* *"In sign language, 'Thank you' is an open hand starting from the chin. Using hand landmarks alone, the hand shape is identical to 'Hello'. Recognizing it without face landmarks would produce false positives. It requires MediaPipe Holistic and temporal video models, which is part of our future roadmap."*
- **Q: What is the purpose of the 12-frame stabilization?**
  - *Answer:* *"Webcam frames suffer from transitional noise and landmark jitter. Requiring 12 consecutive frames ensures that intermediate hand movements during transitions are ignored, preventing flickering classifications."*

