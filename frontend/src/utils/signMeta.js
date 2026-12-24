/**
 * Canonical bilingual & visual helper metadata aligned with backend
 * `app/core/config.py` and `app/recognition/gesture_recognition.py`.
 *
 * Strictly distinguishes implemented geometric rules from dataset-dependent signs.
 */

export const BILINGUAL_MAP = {
  hello: { en: 'Hello', mr: 'नमस्कार', label: 'Hello', locale: 'en-US' },
  thank_you: { en: 'Thank you', mr: 'धन्यवाद', label: 'Thank You', locale: 'en-US' },
  yes: { en: 'Yes', mr: 'हो', label: 'Yes', locale: 'en-US' },
  no: { en: 'No', mr: 'नाही', label: 'No', locale: 'en-US' },
  okay: { en: 'Okay', mr: 'ठीक आहे', label: 'Okay', locale: 'en-US' },
  help: { en: 'I need help', mr: 'मला मदत हवी आहे', label: 'Help', locale: 'en-US' },
  please: { en: 'Please', mr: 'कृपया', label: 'Please', locale: 'en-US' },
  sorry: { en: 'Sorry', mr: 'माफ करा', label: 'Sorry', locale: 'en-US' },
  goodbye: { en: 'Goodbye', mr: 'निरोप', label: 'Goodbye', locale: 'en-US' },
  name: { en: 'Name', mr: 'नाव', label: 'Name', locale: 'en-US' },
  how_are_you: { en: 'How are you', mr: 'तुम्ही कसे आहात', label: 'How Are You', locale: 'en-US' },
}

export function normalizeSignKey(text) {
  if (!text) return ''
  const norm = text.trim().toLowerCase().replace(/[-\s]+/g, '_')
  if (norm === 'ok') return 'okay'
  if (norm === 'thanks' || norm === 'thankyou') return 'thank_you'
  if (norm === 'i_need_help' || norm === 'help_me') return 'help'
  return norm
}

export function getBilingualTranslation(gestureLabel) {
  if (!gestureLabel || gestureLabel.toLowerCase() === 'unknown') {
    return { en: '—', mr: '—' }
  }
  const key = normalizeSignKey(gestureLabel)
  const entry = BILINGUAL_MAP[key]
  return entry ? { en: entry.en, mr: entry.mr } : { en: gestureLabel, mr: gestureLabel }
}

/**
 * The 4 static geometric rules currently implemented in backend
 * `GestureRecognizer` (confidence gate >= 0.75, 12-frame consensus).
 */
export const IMPLEMENTED_POSES = [
  {
    id: 'okay',
    label: 'Okay',
    mr: 'ठीक आहे',
    badge: 'High Reliability',
    rule: 'Thumb & index pinch circle, 3 fingers extended',
    tip: 'Join thumb & index tips; keep middle, ring, and pinky straight.',
  },
  {
    id: 'hello',
    label: 'Hello',
    mr: 'नमस्कार',
    badge: 'Static Open Palm',
    rule: 'All 5 fingers extended and spread apart',
    tip: 'Hold an open flat palm facing the camera with fingers relaxed apart.',
  },
  {
    id: 'yes',
    label: 'Yes',
    mr: 'हो',
    badge: 'Static Fist',
    rule: '4 fingers curled tightly, thumb folded across',
    tip: 'Make a firm closed fist facing forward (S-handshape).',
  },
  {
    id: 'no',
    label: 'No',
    mr: 'नाही',
    badge: '3-Finger Pinch',
    rule: 'Thumb, index & middle converge; ring & pinky curled',
    tip: 'Tap index and middle fingertips against your thumb tip.',
  },
]
