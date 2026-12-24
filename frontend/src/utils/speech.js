/**
 * Web Speech API text-to-speech utility for SignBridge.
 *
 * Provides feature detection, speech synthesis, queue cancellation,
 * and state guards to prevent repeated speech on held gestures.
 */

export class TextToSpeechService {
  constructor() {
    this.isSupported =
      typeof window !== 'undefined' &&
      'speechSynthesis' in window &&
      'SpeechSynthesisUtterance' in window

    this.isMuted = false
    this.isSpeaking = false
    this.lastSpokenText = null
    this.lastSpokenTime = 0
    this.listeners = new Set()
  }

  /**
   * Subscribe to speech state changes (e.g. isSpeaking, isMuted).
   */
  subscribe(callback) {
    this.listeners.add(callback)
    return () => this.listeners.delete(callback)
  }

  notify() {
    this.listeners.forEach((cb) =>
      cb({
        isSupported: this.isSupported,
        isMuted: this.isMuted,
        isSpeaking: this.isSpeaking,
        lastSpokenText: this.lastSpokenText,
      })
    )
  }

  /**
   * Set mute state.
   */
  setMuted(muted) {
    this.isMuted = Boolean(muted)
    if (this.isMuted && this.isSupported) {
      window.speechSynthesis.cancel()
      this.isSpeaking = false
    }
    this.notify()
  }

  toggleMute() {
    this.setMuted(!this.isMuted)
    return this.isMuted
  }

  /**
   * Vocalizes confirmed gesture text.
   *
   * Guards:
   * - Ignores unsupported browsers gracefully without errors.
   * - Refuses to speak 'Unknown', empty, or unconfirmed gestures.
   * - Suppresses speech if muted (unless force=true).
   * - Prevents repeated speech if the same gesture is held within duplicate threshold.
   *
   * @param {string} text - The word to vocalize (e.g. "Okay", "Hello").
   * @param {Object} options - { force: boolean, forceReplay: boolean, lang: string }
   * @returns {boolean} Whether speech synthesis was initiated.
   */
  speak(text, { force = false, forceReplay = false, lang = 'en-US' } = {}) {
    if (!this.isSupported) {
      console.info('[TTS] Web Speech API is not supported in this browser.')
      return false
    }

    if (!text || typeof text !== 'string') {
      return false
    }

    const cleanText = text.trim()

    // Strict guard: NEVER speak Unknown or empty gestures
    if (cleanText.toLowerCase() === 'unknown' || cleanText === '—' || cleanText === '') {
      return false
    }

    // Check mute state (unless forced replay by explicit user click)
    if (this.isMuted && !force) {
      return false
    }

    const now = Date.now()

    // Prevent repeated speech while the exact same gesture is held
    // Allow if forceReplay is explicitly true
    if (!forceReplay && cleanText === this.lastSpokenText && now - this.lastSpokenTime < 1600) {
      return false
    }

    try {
      window.speechSynthesis.cancel()

      const utterance = new SpeechSynthesisUtterance(cleanText)
      utterance.lang = lang || 'en-US'
      utterance.rate = 1.0
      utterance.pitch = 1.0

      utterance.onstart = () => {
        this.isSpeaking = true
        this.notify()
      }

      utterance.onend = () => {
        this.isSpeaking = false
        this.notify()
      }

      utterance.onerror = (event) => {
        // 'interrupted' is common when cancelling a previous utterance
        if (event.error !== 'interrupted') {
          console.warn('[TTS] Speech synthesis error:', event.error)
        }
        this.isSpeaking = false
        this.notify()
      }

      this.lastSpokenText = cleanText
      this.lastSpokenTime = now

      window.speechSynthesis.speak(utterance)
      return true
    } catch (err) {
      console.warn('[TTS] Failed to initiate speech synthesis:', err)
      this.isSpeaking = false
      this.notify()
      return false
    }
  }

  /**
   * Replays the given word or the last spoken word immediately.
   */
  replay(text = null) {
    const word = text || this.lastSpokenText
    if (!word) return false
    return this.speak(word, { force: true, forceReplay: true })
  }

  /**
   * Stops any currently vocalizing speech.
   */
  cancel() {
    if (this.isSupported) {
      window.speechSynthesis.cancel()
    }
    this.isSpeaking = false
    this.notify()
  }
}

// Export singleton instance
export const ttsService = new TextToSpeechService()
