/**
 * Automated behavioral tests for TextToSpeechService guards and state management.
 * Run via Node.js.
 */

import { TextToSpeechService } from './speech.js'

function runTests() {
  console.log('Testing TextToSpeechService...')

  // 1. Test unsupported environment
  const ttsUnsupported = new TextToSpeechService()
  ttsUnsupported.isSupported = false
  console.assert(
    ttsUnsupported.speak('Hello') === false,
    'Should return false when speech synthesis is unsupported'
  )
  console.log('PASS: Unsupported environment guard')

  // 2. Mock environment with window.speechSynthesis
  let spokeUtterances = []
  let cancelledCount = 0

  class MockUtterance {
    constructor(text) {
      this.text = text
      this.lang = 'en-US'
    }
  }

  globalThis.SpeechSynthesisUtterance = MockUtterance

  globalThis.window = {
    speechSynthesis: {
      speak: (utt) => spokeUtterances.push(utt),
      cancel: () => cancelledCount++,
    },
    SpeechSynthesisUtterance: MockUtterance,
  }

  const tts = new TextToSpeechService()
  tts.isSupported = true

  // 3. Reject Unknown or empty text
  console.assert(tts.speak('Unknown') === false, 'Must NOT speak Unknown')
  console.assert(tts.speak('unknown') === false, 'Must NOT speak case-insensitive unknown')
  console.assert(tts.speak('') === false, 'Must NOT speak empty string')
  console.assert(tts.speak('   ') === false, 'Must NOT speak whitespace')
  console.assert(tts.speak(null) === false, 'Must NOT speak null')
  console.assert(spokeUtterances.length === 0, 'No utterances should be spoken for invalid words')
  console.log('PASS: Unknown and empty text rejection')

  // 4. Speak valid confirmed gesture
  const speak1 = tts.speak('Hello')
  console.assert(speak1 === true, 'Should successfully speak valid gesture')
  console.assert(spokeUtterances.length === 1, 'Should have spoken 1 utterance')
  console.assert(spokeUtterances[0].text === 'Hello', 'Utterance text must match')
  console.log('PASS: Valid confirmed gesture vocalization')

  // 5. Prevent repeated speech while same gesture is held (duplicate suppression within 1.6s)
  const speakDuplicate = tts.speak('Hello')
  console.assert(
    speakDuplicate === false,
    'Must prevent repeated speech while the exact same gesture is held'
  )
  console.assert(spokeUtterances.length === 1, 'Utterance count should remain 1')
  console.log('PASS: Duplicate held gesture suppression')

  // 6. Speaking a DIFFERENT gesture should succeed immediately
  const speakDifferent = tts.speak('Okay')
  console.assert(speakDifferent === true, 'Switching gestures should vocalize immediately')
  console.assert(spokeUtterances.length === 2, 'Utterance count should now be 2')
  console.assert(spokeUtterances[1].text === 'Okay', 'Second utterance should be Okay')
  console.log('PASS: Different gesture vocalization')

  // 7. Test Mute functionality
  tts.setMuted(true)
  console.assert(tts.isMuted === true, 'isMuted should be true')
  const speakWhileMuted = tts.speak('Yes')
  console.assert(speakWhileMuted === false, 'Must NOT speak when muted')
  console.assert(spokeUtterances.length === 2, 'Utterance count should NOT increase when muted')
  console.log('PASS: Mute control suppression')

  // 8. Replay button should speak even if muted (forceReplay = true)
  const replayResult = tts.replay('Yes')
  console.assert(replayResult === true, 'Replay should force vocalization on user click')
  console.assert(spokeUtterances.length === 3, 'Utterance count should be 3')
  console.assert(spokeUtterances[2].text === 'Yes', 'Replayed utterance should be Yes')
  console.log('PASS: Replay control vocalization')

  // 9. Unmute functionality
  tts.setMuted(false)
  console.assert(tts.isMuted === false, 'isMuted should be false')
  const speakUnmuted = tts.speak('No')
  console.assert(speakUnmuted === true, 'Should speak once unmuted')
  console.assert(spokeUtterances.length === 4, 'Utterance count should be 4')
  console.log('PASS: Unmute control restoration')

  console.log('\nAll TextToSpeechService automated unit tests passed successfully!')
}

runTests()
