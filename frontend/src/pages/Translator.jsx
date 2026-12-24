import React, { useState, useRef, useEffect, useCallback } from 'react'
import {
  Camera,
  CameraOff,
  Volume2,
  VolumeX,
  RotateCcw,
  Trash2,
  AlertCircle,
  Clock,
  Hand,
  MicOff,
  Copy,
  Check,
  Play,
  Languages,
  WifiOff,
  Sparkles,
  Activity,
  Download,
  SlidersHorizontal,
  Info,
  Zap,
} from 'lucide-react'
import LandmarkCanvas from '../components/LandmarkCanvas'
import { useTextToSpeech } from '../hooks/useTextToSpeech'
import { getBilingualTranslation, IMPLEMENTED_POSES } from '../utils/signMeta'

const TOTAL_FRAMES = 12
const CONFIDENCE_GATE = 0.75
const TARGET_FRAME_INTERVAL_MS = 85

export default function Translator({ backendOnline }) {
  // Camera & Stream states
  const [isCameraActive, setIsCameraActive] = useState(false)
  const [cameraLoading, setCameraLoading] = useState(false)
  const [cameraError, setCameraError] = useState(null)

  // Recognition Pipeline States
  const [landmarks, setLandmarks] = useState([])
  const [hands, setHands] = useState([])
  const [handCount, setHandCount] = useState(0)
  const [primaryHandedness, setPrimaryHandedness] = useState(null)
  const [rawPrediction, setRawPrediction] = useState({
    gesture: 'Unknown',
    confidence: 0.0,
    details: 'Waiting for camera input',
  })
  const [stabilizedState, setStabilizedState] = useState({
    gesture: 'Unknown',
    candidate_gesture: null,
    confidence: 0.0,
    is_stabilized: false,
    is_new_event: false,
    consecutive_frames: 0,
    status: 'idle',
    cooldown_remaining: 0,
  })
  const [liveTranslation, setLiveTranslation] = useState({
    english_text: '—',
    marathi_text: '—',
  })

  // Confirmation flash animation counter
  const [flashKey, setFlashKey] = useState(0)

  // Real performance metrics
  const [latencyMs, setLatencyMs] = useState(0)
  const [inferenceMs, setInferenceMs] = useState(0)
  const [fps, setFps] = useState(0)

  // History, Dialect, Language & Audio panel
  const [history, setHistory] = useState([])
  const [selectedDialect, setSelectedDialect] = useState('ASL')
  const [outputLang, setOutputLang] = useState('both') // 'en' | 'mr' | 'both'
  const [copiedId, setCopiedId] = useState(null)
  const [showAudioSettings, setShowAudioSettings] = useState(false)
  const [testingSign, setTestingSign] = useState(null)

  // Text-to-Speech Hook
  const {
    isSupported: isSpeechSupported,
    isMuted,
    isSpeaking,
    lastSpokenText,
    rate,
    selectedVoiceURI,
    voices,
    hasMarathiVoice,
    speak,
    setMuted,
    setRate,
    setVoiceURI,
  } = useTextToSpeech()

  // Refs (keeps frame loop free of stale closures & needless re-renders)
  const videoRef = useRef(null)
  const captureCanvasRef = useRef(null)
  const streamRef = useRef(null)
  const loopTimerRef = useRef(null)
  const isActiveRef = useRef(false)
  const isProcessingRef = useRef(false)
  const fpsWindowRef = useRef({ count: 0, start: performance.now() })
  const latestPrefsRef = useRef({ selectedDialect, outputLang, speak })

  useEffect(() => {
    latestPrefsRef.current = { selectedDialect, outputLang, speak }
  }, [selectedDialect, outputLang, speak])

  const getSpeechPayload = useCallback(
    (word) => {
      const tr = getBilingualTranslation(word)
      if (outputLang === 'mr') {
        return { text: tr.mr !== '—' ? tr.mr : word, lang: 'mr-IN' }
      }
      return { text: tr.en !== '—' ? tr.en : word, lang: 'en-US' }
    },
    [outputLang]
  )

  const clearLoopTimer = () => {
    if (loopTimerRef.current) {
      clearTimeout(loopTimerRef.current)
      loopTimerRef.current = null
    }
  }

  // Self-scheduling frame loop (never recreates interval on every frame)
  const scheduleNextFrame = useCallback((delayMs) => {
    clearLoopTimer()
    if (!isActiveRef.current) return
    loopTimerRef.current = setTimeout(() => {
      runFrameTick()
    }, Math.max(0, delayMs))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const runFrameTick = useCallback(async () => {
    if (!isActiveRef.current) return
    const video = videoRef.current
    if (!video || video.readyState !== 4 || isProcessingRef.current) {
      scheduleNextFrame(60)
      return
    }

    let canvas = captureCanvasRef.current
    if (!canvas) {
      canvas = document.createElement('canvas')
      canvas.width = 320
      canvas.height = 240
      captureCanvasRef.current = canvas
    }

    const ctx = canvas.getContext('2d')
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
    const base64Image = canvas.toDataURL('image/jpeg', 0.65)

    const { selectedDialect: curDialect, outputLang: curLang, speak: curSpeak } = latestPrefsRef.current
    const startTime = performance.now()
    isProcessingRef.current = true

    try {
      const response = await fetch('/api/recognize-frame', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          image: base64Image,
          timestamp: Date.now() / 1000.0,
          language: curLang === 'mr' ? 'mr' : 'en',
          dialect: curDialect,
        }),
      })

      const elapsed = Math.round(performance.now() - startTime)
      setLatencyMs(elapsed)

      // Compute rolling FPS over ~1s windows
      const win = fpsWindowRef.current
      win.count += 1
      const winElapsed = performance.now() - win.start
      if (winElapsed >= 1000) {
        setFps(Number(((win.count * 1000) / winElapsed).toFixed(1)))
        win.count = 0
        win.start = performance.now()
      }

      if (response.ok) {
        const data = await response.json()
        if (data.success && isActiveRef.current) {
          setLandmarks(data.landmarks || [])
          setHands(data.hands || [])
          setHandCount(data.hand_count || 0)
          setPrimaryHandedness(data.primary_handedness || null)
          if (typeof data.inference_ms === 'number') setInferenceMs(Math.round(data.inference_ms))

          setRawPrediction(
            data.raw_prediction || { gesture: 'Unknown', confidence: 0.0, details: '' }
          )

          const stab = data.stabilized || {}
          setStabilizedState(stab)

          if (data.translation) {
            setLiveTranslation({
              english_text: data.translation.english_text || '—',
              marathi_text: data.translation.marathi_text || '—',
            })
          }

          if (stab.is_new_event && stab.is_stabilized && stab.gesture && stab.gesture !== 'Unknown') {
            const tr = data.translation?.is_translated
              ? { en: data.translation.english_text, mr: data.translation.marathi_text }
              : getBilingualTranslation(stab.gesture)

            const newEntry = {
              id: Date.now() + Math.random(),
              word: stab.gesture,
              mr: tr.mr,
              confidence: stab.confidence,
              dialect: curDialect,
              source: 'camera',
              time: new Date().toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
              }),
            }

            setHistory((prev) => [newEntry, ...prev.slice(0, 49)])
            setFlashKey((k) => k + 1)

            const textToSpeak = curLang === 'mr' ? (tr.mr !== '—' ? tr.mr : stab.gesture) : tr.en
            const locale = curLang === 'mr' ? 'mr-IN' : 'en-US'
            curSpeak(textToSpeak, { lang: locale })
          }
        }
      }
    } catch (err) {
      console.warn('Frame recognition error:', err)
    } finally {
      isProcessingRef.current = false
      const spent = performance.now() - startTime
      scheduleNextFrame(TARGET_FRAME_INTERVAL_MS - spent)
    }
  }, [scheduleNextFrame])

  // Start Camera
  const startCamera = async () => {
    setCameraLoading(true)
    setCameraError(null)

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Your browser does not support webcam media access.')
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: 'user',
        },
        audio: false,
      })

      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play()
      }

      fpsWindowRef.current = { count: 0, start: performance.now() }
      isActiveRef.current = true
      setIsCameraActive(true)
      scheduleNextFrame(40)
    } catch (err) {
      console.error('Camera access error:', err)
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setCameraError('Camera permission was denied. Please allow camera access in your browser settings.')
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        setCameraError('No camera found on this computer. Use the Pipeline Test bar below to test translation & speech without a webcam.')
      } else if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
        setCameraError('Webcam is currently in use by another application.')
      } else {
        setCameraError(`Failed to access webcam: ${err.message}`)
      }
      isActiveRef.current = false
      setIsCameraActive(false)
    } finally {
      setCameraLoading(false)
    }
  }

  // Stop Camera
  const stopCamera = useCallback(() => {
    isActiveRef.current = false
    isProcessingRef.current = false
    clearLoopTimer()

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop())
      streamRef.current = null
    }

    if (videoRef.current) {
      videoRef.current.srcObject = null
    }

    setIsCameraActive(false)
    setLandmarks([])
    setHands([])
    setHandCount(0)
    setPrimaryHandedness(null)
    setFps(0)
    setLatencyMs(0)
    setInferenceMs(0)
    setRawPrediction({ gesture: 'Unknown', confidence: 0.0, details: 'Camera stopped' })
    setStabilizedState({
      gesture: 'Unknown',
      candidate_gesture: null,
      confidence: 0.0,
      is_stabilized: false,
      is_new_event: false,
      consecutive_frames: 0,
      status: 'idle',
      cooldown_remaining: 0,
    })

    fetch('/api/stabilizer/reset', { method: 'POST' }).catch(() => {})
  }, [])

  // Cleanup on unmount / tab close
  useEffect(() => {
    const handleBeforeUnload = () => stopCamera()
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload)
      stopCamera()
    }
  }, [stopCamera])

  // Test the real backend /api/translate + TTS pipeline (honestly tagged as API Test)
  const handlePipelineTest = async (label) => {
    setTestingSign(label)
    try {
      const langParam = outputLang === 'mr' ? 'mr' : 'en'
      let tr = getBilingualTranslation(label)
      if (backendOnline) {
        const res = await fetch(
          `/api/translate?gesture=${encodeURIComponent(label)}&language=${langParam}&source_dialect=${selectedDialect}&target_dialect=ISL`
        )
        if (res.ok) {
          const data = await res.json()
          tr = {
            en: data.english_text || tr.en,
            mr: data.marathi_text || tr.mr,
          }
        }
      }

      setStabilizedState({
        gesture: label,
        candidate_gesture: label,
        confidence: 1.0,
        is_stabilized: true,
        is_new_event: true,
        consecutive_frames: TOTAL_FRAMES,
        status: 'api_test',
        cooldown_remaining: 0,
      })
      setLiveTranslation({ english_text: tr.en, marathi_text: tr.mr })
      setFlashKey((k) => k + 1)

      const newEntry = {
        id: Date.now() + Math.random(),
        word: label,
        mr: tr.mr,
        confidence: null,
        dialect: selectedDialect,
        source: 'api_test',
        time: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }),
      }
      setHistory((prev) => [newEntry, ...prev.slice(0, 49)])

      const payload = outputLang === 'mr' ? { text: tr.mr, lang: 'mr-IN' } : { text: tr.en, lang: 'en-US' }
      speak(payload.text, { force: true, forceReplay: true, lang: payload.lang })
    } finally {
      setTimeout(() => setTestingSign(null), 350)
    }
  }

  const speakWord = (word) => {
    if (!word || word === 'Unknown') return
    const payload = getSpeechPayload(word)
    speak(payload.text, { force: true, forceReplay: true, lang: payload.lang })
  }

  const handleReplaySpeech = () => {
    const wordToSpeak =
      stabilizedState.gesture !== 'Unknown'
        ? stabilizedState.gesture
        : history.length > 0
        ? history[0].word
        : lastSpokenText

    if (wordToSpeak) {
      const payload = getSpeechPayload(wordToSpeak)
      speak(payload.text, { force: true, forceReplay: true, lang: payload.lang })
    }
  }

  const handleCopyText = async (text, id) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedId(id)
      setTimeout(() => setCopiedId(null), 1500)
    } catch {
      // Clipboard API unavailable
    }
  }

  const handleExportTranscript = () => {
    if (!history.length) return
    const lines = [
      `SignBridge Session Transcript (${new Date().toLocaleString()})`,
      '======================================================',
      '',
      ...history
        .slice()
        .reverse()
        .map(
          (item) =>
            `[${item.time}] [${item.dialect}] [${item.source === 'api_test' ? 'API TEST' : 'CAMERA'}] ${item.word} | ${item.mr}` +
            (item.confidence != null ? ` (${Math.round(item.confidence * 100)}% fit)` : '')
        ),
    ]
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `signbridge-transcript-${Date.now()}.txt`
    link.click()
    URL.revokeObjectURL(url)
  }

  // Derived active word display
  const activeWord =
    stabilizedState.gesture !== 'Unknown'
      ? stabilizedState.gesture
      : stabilizedState.candidate_gesture || null
  const activeTranslations = activeWord
    ? liveTranslation.english_text && liveTranslation.english_text !== '—'
      ? { en: liveTranslation.english_text, mr: liveTranslation.marathi_text }
      : getBilingualTranslation(activeWord)
    : { en: '—', mr: '—' }
  const rawConfidencePct = Math.round((rawPrediction.confidence || 0) * 100)
  const gatePassed = (rawPrediction.confidence || 0) >= CONFIDENCE_GATE

  const transcriptItems = [...history].slice(0, 14).reverse()
  const transcriptText = transcriptItems
    .map((item) => (outputLang === 'mr' ? item.mr : item.word))
    .join(' ')

  // Filter voices to useful English / Marathi / Indian voices first
  const preferredVoices = voices.filter(
    (v) => v.lang && /^(en|mr|hi)/i.test(v.lang)
  )
  const voiceList = preferredVoices.length > 0 ? preferredVoices : voices

  return (
    <div className="space-y-5 py-2 sm:py-4">
      {/* Page Title Bar */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="inline-flex items-center space-x-2 text-[11px] font-mono uppercase tracking-wider text-brand-400 font-semibold">
            <Activity className="w-3.5 h-3.5" />
            <span>Real-Time Vision Studio</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mt-0.5">
            Live Sign Translator
          </h1>
        </div>

        {/* Language Display Mode Switcher */}
        <div className="flex items-center space-x-1 p-1 rounded-xl bg-slate-900/90 border border-slate-800 self-start sm:self-auto">
          <Languages className="w-3.5 h-3.5 text-slate-500 ml-2 mr-1" />
          {[
            { id: 'both', label: 'EN + मराठी' },
            { id: 'en', label: 'English' },
            { id: 'mr', label: 'मराठी' },
          ].map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => setOutputLang(mode.id)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                outputLang === mode.id
                  ? 'bg-brand-600 text-white shadow-sm shadow-brand-500/30'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>
      </div>

      {/* Offline Backend Banner */}
      {!backendOnline && (
        <div className="flex items-start space-x-3 bg-rose-950/50 border border-rose-500/35 rounded-2xl p-4 text-rose-200">
          <WifiOff className="w-5 h-5 text-rose-400 flex-shrink-0 mt-0.5" />
          <div className="text-xs leading-relaxed">
            <strong className="font-bold text-rose-100">Backend API Offline:</strong> Start the FastAPI server so
            webcam frames can reach{' '}
            <code className="bg-rose-950 px-1.5 py-0.5 rounded font-mono">/api/recognize-frame</code>.
            You can run <code className="bg-rose-950 px-1.5 py-0.5 rounded font-mono">.\start.ps1</code> from the
            project root to launch both services together.
          </div>
        </div>
      )}

      {/* Unsupported Browser TTS Alert */}
      {!isSpeechSupported && (
        <div className="flex items-center space-x-3 bg-amber-950/50 border border-amber-500/35 rounded-2xl p-4 text-amber-200">
          <MicOff className="w-5 h-5 text-amber-400 flex-shrink-0" />
          <div className="text-xs">
            <strong className="font-bold">Text-to-Speech Unsupported:</strong> Your browser does not support{' '}
            <code className="bg-amber-900/50 px-1 py-0.5 rounded font-mono">window.speechSynthesis</code>. Visual
            translation, overlays, and history remain active.
          </div>
        </div>
      )}

      {/* Floating Studio Controls Bar */}
      <div className="glass-panel rounded-2xl p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Left: Camera + Dialect */}
          <div className="flex flex-wrap items-center gap-2.5">
            {!isCameraActive ? (
              <button
                type="button"
                onClick={startCamera}
                disabled={cameraLoading}
                className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white text-sm font-bold shadow-lg shadow-emerald-600/25 transition-all disabled:opacity-50 cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                <span>{cameraLoading ? 'Starting...' : 'Start Camera'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={stopCamera}
                className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-pink-600 hover:from-rose-500 hover:to-pink-500 text-white text-sm font-bold shadow-lg shadow-rose-600/25 transition-all cursor-pointer"
              >
                <CameraOff className="w-4 h-4" />
                <span>Stop Camera</span>
              </button>
            )}

            <div className="flex items-center space-x-2 bg-slate-950/80 border border-slate-700/80 px-3 py-2 rounded-xl">
              <span className="text-[11px] font-mono uppercase text-slate-500 font-semibold">Dialect</span>
              <select
                value={selectedDialect}
                onChange={(e) => setSelectedDialect(e.target.value)}
                className="bg-transparent text-xs font-bold text-brand-300 focus:outline-none cursor-pointer"
              >
                <option value="ASL" className="bg-slate-900 text-white">ASL (American)</option>
                <option value="ISL" className="bg-slate-900 text-white">ISL (Indian)</option>
                <option value="BSL" className="bg-slate-900 text-white">BSL (British)</option>
              </select>
            </div>
          </div>

          {/* Right: Speech, Settings, Export & Clear */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleReplaySpeech}
              disabled={!isSpeechSupported || (!history.length && stabilizedState.gesture === 'Unknown')}
              className={`inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                isSpeaking
                  ? 'bg-brand-500/20 border-brand-400/60 text-brand-200'
                  : 'bg-slate-900/80 hover:bg-slate-800 border-slate-700/80 text-slate-200'
              } disabled:opacity-40 disabled:cursor-not-allowed`}
            >
              <RotateCcw className={`w-3.5 h-3.5 text-brand-400 ${isSpeaking ? 'animate-spin' : ''}`} />
              <span>Replay</span>
            </button>

            {isMuted ? (
              <button
                type="button"
                onClick={() => setMuted(false)}
                disabled={!isSpeechSupported}
                className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-rose-950/60 hover:bg-rose-900/60 border border-rose-500/40 text-rose-200 text-xs font-semibold transition-all disabled:opacity-40 cursor-pointer"
              >
                <VolumeX className="w-3.5 h-3.5 text-rose-400" />
                <span>Unmute</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setMuted(true)}
                disabled={!isSpeechSupported}
                className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-emerald-950/50 hover:bg-emerald-900/50 border border-emerald-500/35 text-emerald-200 text-xs font-semibold transition-all disabled:opacity-40 cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Audio On</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowAudioSettings((s) => !s)}
              className={`inline-flex items-center space-x-1 px-3 py-2 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                showAudioSettings
                  ? 'bg-brand-500/20 border-brand-400/50 text-brand-200'
                  : 'bg-slate-900/80 hover:bg-slate-800 border-slate-700/80 text-slate-300'
              }`}
              title="Voice & speech rate settings"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={handleExportTranscript}
              disabled={!history.length}
              className="inline-flex items-center space-x-1 px-3 py-2 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-slate-700/80 text-slate-300 hover:text-brand-300 text-xs font-semibold transition-all disabled:opacity-40 cursor-pointer"
              title="Export transcript as .txt"
            >
              <Download className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setHistory([])}
              disabled={!history.length}
              className="inline-flex items-center space-x-1 px-3 py-2 rounded-xl bg-slate-900/80 hover:bg-rose-950/60 border border-slate-700/80 hover:border-rose-500/40 text-slate-400 hover:text-rose-300 text-xs font-semibold transition-all disabled:opacity-40 cursor-pointer"
              title="Clear translation history"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Collapsible Voice Settings Drawer */}
        {showAudioSettings && (
          <div className="pt-3 border-t border-slate-800/80 flex flex-wrap items-center gap-4 text-xs">
            <div className="flex items-center space-x-2">
              <span className="font-mono text-[11px] text-slate-400">Rate:</span>
              <input
                type="range"
                min="0.6"
                max="1.5"
                step="0.1"
                value={rate}
                onChange={(e) => setRate(Number(e.target.value))}
                className="w-24 accent-brand-400 cursor-pointer"
              />
              <span className="font-mono text-brand-300 w-9">{rate.toFixed(1)}×</span>
            </div>

            {voiceList.length > 0 && (
              <div className="flex items-center space-x-2 flex-1 min-w-[200px] max-w-sm">
                <span className="font-mono text-[11px] text-slate-400">Voice:</span>
                <select
                  value={selectedVoiceURI || ''}
                  onChange={(e) => setVoiceURI(e.target.value || null)}
                  className="flex-1 bg-slate-950 border border-slate-700/80 rounded-lg px-2.5 py-1.5 text-[11px] text-slate-200 focus:outline-none focus:border-brand-400/60"
                >
                  <option value="">Auto (match language locale)</option>
                  {voiceList.map((v) => (
                    <option key={v.voiceURI} value={v.voiceURI}>
                      {v.name} ({v.lang})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {!hasMarathiVoice && outputLang !== 'en' && (
              <span className="text-[11px] text-amber-300/90 flex items-center space-x-1">
                <Info className="w-3.5 h-3.5 flex-shrink-0" />
                <span>No native mr-IN OS voice installed; browser fallback will be used.</span>
              </span>
            )}
          </div>
        )}
      </div>

      {/* Camera Error Notice */}
      {cameraError && (
        <div className="flex items-start space-x-3 bg-rose-950/60 border border-rose-500/40 rounded-2xl p-4 text-rose-200">
          <AlertCircle className="w-5 h-5 text-rose-400 flex-shrink-0 mt-0.5" />
          <div>
            <h4 className="font-bold text-sm text-rose-100">Webcam Access Notice</h4>
            <p className="text-xs text-rose-300 mt-1">{cameraError}</p>
          </div>
        </div>
      )}

      {/* Main Studio Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6">
        {/* Left: Viewfinder + Consensus + Quick Pose Guide */}
        <div className="lg:col-span-7 space-y-4">
          <div className="relative aspect-[4/3] bg-[#020617] rounded-3xl overflow-hidden border border-slate-800/90 shadow-2xl shadow-black/60 flex items-center justify-center">
            {/* Corner HUD Brackets */}
            <div className="absolute top-3 left-3 w-6 h-6 border-t-2 border-l-2 border-brand-400/50 rounded-tl-lg pointer-events-none z-20" />
            <div className="absolute top-3 right-3 w-6 h-6 border-t-2 border-r-2 border-brand-400/50 rounded-tr-lg pointer-events-none z-20" />
            <div className="absolute bottom-3 left-3 w-6 h-6 border-b-2 border-l-2 border-brand-400/50 rounded-bl-lg pointer-events-none z-20" />
            <div className="absolute bottom-3 right-3 w-6 h-6 border-b-2 border-r-2 border-brand-400/50 rounded-br-lg pointer-events-none z-20" />

            {/* Live Video */}
            <video
              ref={videoRef}
              playsInline
              muted
              className={`w-full h-full object-cover transform -scale-x-100 ${!isCameraActive ? 'hidden' : 'block'}`}
            />

            {/* Multi-Hand Glowing Landmark Overlay */}
            {isCameraActive && (
              <LandmarkCanvas
                landmarks={landmarks}
                hands={hands}
                width={640}
                height={480}
                isStabilized={stabilizedState.is_stabilized}
              />
            )}

            {/* Inactive Placeholder */}
            {!isCameraActive && (
              <div className="relative z-10 text-center space-y-5 p-8 max-w-md">
                <div className="absolute inset-0 bg-grid-pattern opacity-60 pointer-events-none" />
                <div className="relative w-20 h-20 rounded-2xl bg-slate-900/90 border border-slate-700/80 flex items-center justify-center mx-auto text-brand-400 shadow-xl shadow-brand-950/50">
                  <Camera className="w-9 h-9 opacity-80" />
                  <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-slate-700 border-2 border-slate-950" />
                </div>
                <div className="relative space-y-1.5">
                  <h3 className="text-xl font-extrabold text-white">Viewfinder Ready</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Start your webcam to stream frames into MediaPipe 21-point hand tracking and real-time geometric sign recognition.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={startCamera}
                  disabled={cameraLoading}
                  className="relative inline-flex items-center space-x-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-brand-500 to-sky-500 hover:from-brand-400 hover:to-sky-400 text-white text-xs font-bold shadow-lg shadow-brand-500/25 transition-all cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                  <span>{cameraLoading ? 'Requesting Permission...' : 'Enable Webcam'}</span>
                </button>
              </div>
            )}

            {/* Live Overlay HUD Badges */}
            {isCameraActive && (
              <div className="absolute top-4 left-4 right-4 flex items-center justify-between gap-2 pointer-events-none z-20">
                <div className="flex items-center space-x-2 bg-slate-950/80 backdrop-blur-md border border-slate-700/80 px-3 py-1.5 rounded-full text-[11px] font-mono">
                  <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                  <span className="text-white font-semibold">LIVE</span>
                  <span className="text-slate-600">|</span>
                  <span className="text-brand-300">{fps} FPS</span>
                  <span className="text-slate-600 hidden sm:inline">|</span>
                  <span className={`hidden sm:inline ${latencyMs < 150 ? 'text-emerald-400' : 'text-amber-300'}`}>
                    {latencyMs}ms
                  </span>
                  {inferenceMs > 0 && (
                    <span className="text-slate-500 hidden md:inline">({inferenceMs}ms AI)</span>
                  )}
                </div>

                <div className="flex items-center space-x-2 bg-slate-950/80 backdrop-blur-md border border-slate-700/80 px-3 py-1.5 rounded-full text-[11px] font-mono">
                  <Hand className={`w-3.5 h-3.5 ${handCount > 0 ? 'text-emerald-400' : 'text-slate-500'}`} />
                  <span className={handCount > 0 ? 'text-emerald-300 font-semibold' : 'text-slate-400'}>
                    {handCount > 0
                      ? `${handCount === 2 ? '2 Hands' : primaryHandedness || 'Hand'} (21 pts)`
                      : 'Searching Hand...'}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Segmented 12-Frame Consensus Bar */}
          <div className="glass-card rounded-2xl p-4 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center space-x-2 text-slate-300 font-semibold">
                <Clock className="w-4 h-4 text-brand-400" />
                <span>Temporal Consensus Buffer</span>
              </div>
              <span className="font-mono text-xs font-bold text-white">
                {stabilizedState.consecutive_frames}
                <span className="text-slate-500"> / {TOTAL_FRAMES} frames</span>
              </span>
            </div>

            <div
              className="grid grid-cols-12 gap-1.5"
              role="progressbar"
              aria-valuenow={stabilizedState.consecutive_frames}
              aria-valuemin={0}
              aria-valuemax={TOTAL_FRAMES}
            >
              {Array.from({ length: TOTAL_FRAMES }).map((_, i) => {
                const filled = i < stabilizedState.consecutive_frames
                return (
                  <div
                    key={i}
                    className={`h-2.5 rounded-full transition-all duration-100 ${
                      filled
                        ? stabilizedState.is_stabilized
                          ? 'bg-emerald-400 shadow-sm shadow-emerald-400/60'
                          : 'bg-brand-400 shadow-sm shadow-brand-400/50'
                        : 'bg-slate-800/90 border border-slate-700/50'
                    }`}
                  />
                )
              })}
            </div>
          </div>

          {/* Quick Pose Guide Strip */}
          <div className="glass-card rounded-2xl p-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400 font-semibold flex items-center space-x-1.5">
                <Sparkles className="w-3.5 h-3.5 text-brand-400" />
                <span>Quick Pose Guide (4 Live Rules)</span>
              </span>
              <span className="text-[10px] text-slate-500">Hold steady for 12 frames</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {IMPLEMENTED_POSES.map((pose) => {
                const isMatched = activeWord && activeWord.toLowerCase() === pose.label.toLowerCase()
                return (
                  <div
                    key={pose.id}
                    className={`rounded-xl p-2.5 border transition-all ${
                      isMatched
                        ? 'bg-emerald-950/60 border-emerald-400/60 shadow-md shadow-emerald-900/40'
                        : 'bg-slate-950/60 border-slate-800/80'
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-1">
                      <span className={`text-xs font-extrabold ${isMatched ? 'text-emerald-300' : 'text-white'}`}>
                        {pose.label}
                      </span>
                      <span className="text-[10px] text-brand-300 font-medium">{pose.mr}</span>
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1 leading-snug">{pose.tip}</p>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        {/* Right: Active Output, Diagnostics, Pipeline Test, Transcript & History */}
        <div className="lg:col-span-5 space-y-4">
          {/* Active Translation Card */}
          <div
            key={flashKey}
            className={`glass-panel rounded-3xl p-6 space-y-5 relative overflow-hidden ${
              flashKey > 0 ? 'animate-confirm-flash' : ''
            }`}
          >
            {stabilizedState.is_stabilized && (
              <div
                className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-emerald-500/18 blur-3xl pointer-events-none"
                aria-hidden="true"
              />
            )}

            <div className="relative flex items-center justify-between gap-2">
              <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-400">
                Recognized Output
              </span>

              <div className="flex items-center space-x-2">
                {isSpeaking && (
                  <span className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full bg-brand-500/20 text-brand-200 text-[10px] font-mono font-bold border border-brand-400/35">
                    <span className="flex items-end space-x-0.5 h-3">
                      <span className="w-0.5 h-3 bg-brand-300 rounded-full eq-bar" />
                      <span className="w-0.5 h-2 bg-brand-300 rounded-full eq-bar" style={{ animationDelay: '0.15s' }} />
                      <span className="w-0.5 h-3 bg-brand-300 rounded-full eq-bar" style={{ animationDelay: '0.3s' }} />
                    </span>
                    <span>Speaking</span>
                  </span>
                )}

                <span
                  className={`text-[11px] font-mono font-semibold px-2.5 py-0.5 rounded-full border ${
                    stabilizedState.status === 'confirmed'
                      ? 'bg-emerald-950/80 text-emerald-300 border-emerald-500/40'
                      : stabilizedState.status === 'api_test'
                      ? 'bg-indigo-950/80 text-indigo-300 border-indigo-400/40'
                      : stabilizedState.status === 'cooldown_active'
                      ? 'bg-sky-950/80 text-sky-300 border-sky-500/40'
                      : stabilizedState.candidate_gesture
                      ? 'bg-amber-950/80 text-amber-300 border-amber-500/40'
                      : 'bg-slate-900 text-slate-400 border-slate-700'
                  }`}
                >
                  {stabilizedState.status === 'confirmed'
                    ? 'Confirmed'
                    : stabilizedState.status === 'api_test'
                    ? 'API Test'
                    : stabilizedState.status === 'cooldown_active'
                    ? `Cooldown ${stabilizedState.cooldown_remaining}s`
                    : stabilizedState.candidate_gesture
                    ? `Hold ${stabilizedState.consecutive_frames}/${TOTAL_FRAMES}`
                    : 'Waiting'}
                </span>
              </div>
            </div>

            {/* Word Display */}
            <div className="relative flex items-center justify-between gap-4 py-1">
              <div className="min-w-0">
                {(outputLang === 'en' || outputLang === 'both') && (
                  <div
                    className={`text-4xl sm:text-5xl font-black tracking-tight leading-none truncate ${
                      stabilizedState.gesture !== 'Unknown'
                        ? 'text-transparent bg-clip-text bg-gradient-to-r from-emerald-300 via-teal-200 to-brand-300'
                        : stabilizedState.candidate_gesture
                        ? 'text-amber-300'
                        : 'text-slate-700'
                    }`}
                  >
                    {activeWord ? activeTranslations.en : '—'}
                  </div>
                )}

                {(outputLang === 'mr' || outputLang === 'both') && (
                  <div
                    className={`font-bold tracking-tight ${
                      outputLang === 'mr' ? 'text-4xl sm:text-5xl leading-tight' : 'text-xl sm:text-2xl mt-2'
                    } ${
                      stabilizedState.gesture !== 'Unknown'
                        ? 'text-brand-300'
                        : stabilizedState.candidate_gesture
                        ? 'text-amber-300/80'
                        : 'text-slate-700'
                    }`}
                  >
                    {activeWord ? activeTranslations.mr : '—'}
                  </div>
                )}
              </div>

              {stabilizedState.gesture !== 'Unknown' && (
                <button
                  type="button"
                  onClick={() => speakWord(stabilizedState.gesture)}
                  disabled={!isSpeechSupported}
                  className="flex-shrink-0 w-12 h-12 rounded-2xl bg-brand-500/15 hover:bg-brand-500/30 border border-brand-400/35 text-brand-300 hover:text-white flex items-center justify-center transition-all shadow-lg shadow-brand-950/50 cursor-pointer disabled:opacity-40"
                  title="Speak this translation"
                >
                  <Volume2 className="w-5 h-5" />
                </button>
              )}
            </div>

            {/* Confidence Bar + Live Rule Diagnostic */}
            <div className="space-y-2 pt-3 border-t border-slate-800/80">
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span className="text-slate-400">
                  Raw: <strong className="text-slate-200">{rawPrediction.gesture}</strong>
                </span>
                <span className={gatePassed ? 'text-emerald-400 font-bold' : 'text-slate-400'}>
                  {rawConfidencePct}% <span className="text-slate-600">(gate 75%)</span>
                </span>
              </div>
              <div className="relative h-2 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                <div
                  className={`h-full rounded-full transition-all duration-150 ${
                    gatePassed ? 'bg-gradient-to-r from-brand-400 to-emerald-400' : 'bg-slate-600'
                  }`}
                  style={{ width: `${Math.min(100, rawConfidencePct)}%` }}
                />
                <div
                  className="absolute top-0 bottom-0 w-[2px] bg-amber-400/90"
                  style={{ left: '75%' }}
                  title="0.75 Confidence Gate"
                />
              </div>
              {rawPrediction.details && (
                <div className="text-[10px] font-mono text-slate-400 bg-slate-950/60 border border-slate-800/70 rounded-lg px-2.5 py-1.5 truncate" title={rawPrediction.details}>
                  {rawPrediction.details}
                </div>
              )}
            </div>
          </div>

          {/* Honest No-Webcam API & TTS Pipeline Test Bar */}
          <div className="glass-card rounded-2xl p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono uppercase tracking-wider text-indigo-300 font-semibold flex items-center space-x-1.5">
                <Zap className="w-3.5 h-3.5" />
                <span>Test Translate &amp; Voice API</span>
              </span>
              <span className="text-[10px] text-slate-500">No webcam needed</span>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {IMPLEMENTED_POSES.map((pose) => (
                <button
                  key={pose.id}
                  type="button"
                  onClick={() => handlePipelineTest(pose.label)}
                  disabled={testingSign === pose.label}
                  className="px-2 py-2 rounded-xl bg-slate-950/75 hover:bg-indigo-950/60 border border-slate-800 hover:border-indigo-400/50 text-xs font-bold text-slate-200 hover:text-white transition-all cursor-pointer disabled:opacity-60"
                  title={`Test /api/translate + speech for ${pose.label}`}
                >
                  <div>{pose.label}</div>
                  <div className="text-[10px] text-brand-300 font-normal">{pose.mr}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Session Transcript Strip */}
          {transcriptItems.length > 0 && (
            <div className="glass-card rounded-2xl p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400 font-semibold">
                  Session Transcript
                </span>
                <div className="flex items-center space-x-1.5">
                  <button
                    type="button"
                    onClick={() => handleCopyText(transcriptText, 'transcript')}
                    className="inline-flex items-center space-x-1 px-2 py-1 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-[10px] font-semibold text-slate-300 transition-colors cursor-pointer"
                  >
                    {copiedId === 'transcript' ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-400" />
                        <span className="text-emerald-300">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      speak(transcriptText, {
                        force: true,
                        forceReplay: true,
                        lang: outputLang === 'mr' ? 'mr-IN' : 'en-US',
                      })
                    }
                    disabled={!isSpeechSupported}
                    className="inline-flex items-center space-x-1 px-2 py-1 rounded-lg bg-brand-500/15 hover:bg-brand-500/25 border border-brand-400/30 text-[10px] font-semibold text-brand-300 transition-colors cursor-pointer disabled:opacity-40"
                  >
                    <Play className="w-2.5 h-2.5 fill-current" />
                    <span>Speak</span>
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {transcriptItems.map((item) => (
                  <span
                    key={item.id}
                    className="px-2.5 py-1 rounded-lg bg-slate-950/80 border border-slate-800 text-xs font-semibold text-slate-200"
                  >
                    {outputLang === 'mr' ? item.mr : item.word}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Event History Timeline */}
          <div className="glass-panel rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Clock className="w-4 h-4 text-brand-400" />
                <h3 className="text-sm font-bold text-white">Event History</h3>
              </div>
              <span className="text-[11px] font-mono text-slate-400 px-2 py-0.5 rounded-full bg-slate-900 border border-slate-800">
                {history.length} {history.length === 1 ? 'event' : 'events'}
              </span>
            </div>

            <div className="space-y-2 max-h-[280px] overflow-y-auto pr-1">
              {history.length > 0 ? (
                history.map((item, idx) => (
                  <div
                    key={item.id}
                    className={`flex items-center justify-between rounded-xl p-3 border transition-all ${
                      idx === 0
                        ? item.source === 'api_test'
                          ? 'bg-indigo-950/30 border-indigo-500/35'
                          : 'bg-emerald-950/25 border-emerald-500/30'
                        : 'bg-slate-900/60 hover:bg-slate-800/70 border-slate-800/80'
                    }`}
                  >
                    <div className="flex items-center space-x-3 min-w-0">
                      <div
                        className={`px-2 py-1 rounded-lg font-mono font-bold text-[10px] flex-shrink-0 border ${
                          item.source === 'api_test'
                            ? 'bg-indigo-500/15 border-indigo-400/25 text-indigo-300'
                            : 'bg-brand-500/10 border-brand-400/20 text-brand-300'
                        }`}
                      >
                        {item.source === 'api_test' ? 'TEST' : item.dialect}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-baseline space-x-2 truncate">
                          <span className="font-bold text-white text-sm">{item.word}</span>
                          <span className="text-xs font-medium text-brand-300">{item.mr}</span>
                        </div>
                        <div className="flex items-center space-x-2 text-[10px] font-mono text-slate-500 mt-0.5">
                          <span>{item.time}</span>
                          {item.confidence != null && (
                            <>
                              <span>&bull;</span>
                              <span className="text-emerald-400/80">
                                {Math.round(item.confidence * 100)}% fit
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => speakWord(item.word)}
                      disabled={!isSpeechSupported}
                      className="p-2 rounded-lg hover:bg-slate-700/80 text-slate-400 hover:text-brand-300 transition-colors disabled:opacity-30 cursor-pointer flex-shrink-0"
                      title="Speak word again"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-slate-500 space-y-2">
                  <div className="w-12 h-12 rounded-2xl bg-slate-900/80 border border-slate-800 flex items-center justify-center mx-auto">
                    <Hand className="w-6 h-6 opacity-40" />
                  </div>
                  <p className="text-xs font-semibold text-slate-400">No confirmed signs yet</p>
                  <p className="text-[11px] text-slate-600 max-w-[240px] mx-auto">
                    Hold Okay, Hello, Yes, or No in camera view — or click a button above to test translation &amp; voice.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
