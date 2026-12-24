import { useState, useEffect, useCallback } from 'react'
import { ttsService } from '../utils/speech'

export function useTextToSpeech() {
  const [ttsState, setTtsState] = useState({
    isSupported: ttsService.isSupported,
    isMuted: ttsService.isMuted,
    isSpeaking: ttsService.isSpeaking,
    lastSpokenText: ttsService.lastSpokenText,
  })

  useEffect(() => {
    const unsubscribe = ttsService.subscribe(setTtsState)
    return unsubscribe
  }, [])

  const speak = useCallback((text, options) => {
    return ttsService.speak(text, options)
  }, [])

  const replay = useCallback((text) => {
    return ttsService.replay(text)
  }, [])

  const setMuted = useCallback((muted) => {
    ttsService.setMuted(muted)
  }, [])

  const toggleMute = useCallback(() => {
    return ttsService.toggleMute()
  }, [])

  const cancel = useCallback(() => {
    ttsService.cancel()
  }, [])

  return {
    isSupported: ttsState.isSupported,
    isMuted: ttsState.isMuted,
    isSpeaking: ttsState.isSpeaking,
    lastSpokenText: ttsState.lastSpokenText,
    speak,
    replay,
    setMuted,
    toggleMute,
    cancel,
  }
}
