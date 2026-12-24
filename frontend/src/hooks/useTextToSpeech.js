import { useState, useEffect, useCallback } from 'react'
import { ttsService } from '../utils/speech'

export function useTextToSpeech() {
  const [ttsState, setTtsState] = useState({
    isSupported: ttsService.isSupported,
    isMuted: ttsService.isMuted,
    isSpeaking: ttsService.isSpeaking,
    lastSpokenText: ttsService.lastSpokenText,
    rate: ttsService.rate,
    selectedVoiceURI: ttsService.selectedVoiceURI,
  })
  const [voices, setVoices] = useState(() => ttsService.getVoices())

  useEffect(() => {
    const unsubscribe = ttsService.subscribe(setTtsState)

    if (ttsService.isSupported && typeof window !== 'undefined' && window.speechSynthesis) {
      const refreshVoices = () => setVoices(ttsService.getVoices())
      refreshVoices()
      window.speechSynthesis.addEventListener?.('voiceschanged', refreshVoices)
      return () => {
        unsubscribe()
        window.speechSynthesis.removeEventListener?.('voiceschanged', refreshVoices)
      }
    }

    return unsubscribe
  }, [])

  const speak = useCallback((text, options) => ttsService.speak(text, options), [])
  const replay = useCallback((text) => ttsService.replay(text), [])
  const setMuted = useCallback((muted) => ttsService.setMuted(muted), [])
  const toggleMute = useCallback(() => ttsService.toggleMute(), [])
  const setRate = useCallback((rate) => ttsService.setRate(rate), [])
  const setVoiceURI = useCallback((uri) => ttsService.setVoiceURI(uri), [])
  const cancel = useCallback(() => ttsService.cancel(), [])

  const hasMarathiVoice = voices.some((v) => v.lang && v.lang.toLowerCase().startsWith('mr'))

  return {
    isSupported: ttsState.isSupported,
    isMuted: ttsState.isMuted,
    isSpeaking: ttsState.isSpeaking,
    lastSpokenText: ttsState.lastSpokenText,
    rate: ttsState.rate,
    selectedVoiceURI: ttsState.selectedVoiceURI,
    voices,
    hasMarathiVoice,
    speak,
    replay,
    setMuted,
    toggleMute,
    setRate,
    setVoiceURI,
    cancel,
  }
}
