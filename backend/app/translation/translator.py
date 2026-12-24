"""Dialect and Bilingual translation engine for SignBridge.

Supports bilingual output translation in English and Marathi (मराठी)
for recognized sign tokens, along with regional sign dialect mapping (ASL, ISL, BSL).

NOTE ON SCOPE:
- This module translates the semantic output of recognized sign gestures into
  English and Marathi text/speech representations.
- It does not claim native Marathi Sign Language (MSL) dialect recognition
  without a dedicated regional gesture video dataset.
"""

from typing import Dict, Any, Optional, List


# Canonical Bilingual Translation Dictionary
# Maps sign token identifiers and label names to English and Marathi (मराठी) representations.
BILINGUAL_DICTIONARY: Dict[str, Dict[str, str]] = {
    "hello": {
        "en": "Hello",
        "mr": "नमस्कार",
        "label": "Hello",
        "category": "greetings"
    },
    "thank_you": {
        "en": "Thank you",
        "mr": "धन्यवाद",
        "label": "Thank You",
        "category": "courtesy"
    },
    "yes": {
        "en": "Yes",
        "mr": "हो",
        "label": "Yes",
        "category": "responses"
    },
    "no": {
        "en": "No",
        "mr": "नाही",
        "label": "No",
        "category": "responses"
    },
    "okay": {
        "en": "Okay",
        "mr": "ठीक आहे",
        "label": "Okay",
        "category": "responses"
    },
    "help": {
        "en": "I need help",
        "mr": "मला मदत हवी आहे",
        "label": "Help",
        "category": "emergency"
    },
    "please": {
        "en": "Please",
        "mr": "कृपया",
        "label": "Please",
        "category": "courtesy"
    },
    "sorry": {
        "en": "Sorry",
        "mr": "माफ करा",
        "label": "Sorry",
        "category": "courtesy"
    },
    "goodbye": {
        "en": "Goodbye",
        "mr": "निरोप",
        "label": "Goodbye",
        "category": "greetings"
    },
    "name": {
        "en": "Name",
        "mr": "नाव",
        "label": "Name",
        "category": "introduction"
    },
    "how_are_you": {
        "en": "How are you",
        "mr": "तुम्ही कसे आहात",
        "label": "How Are You",
        "category": "conversation"
    }
}


class DialectTranslator:
    """Translates sign language tokens across regional dialects and bilingual outputs."""

    SUPPORTED_LANGUAGES = [
        {"code": "en", "name": "English", "native_name": "English"},
        {"code": "mr", "name": "Marathi", "native_name": "मराठी"}
    ]

    def __init__(self, default_source_dialect: str = "ASL", default_target_dialect: str = "ISL"):
        self.default_source = default_source_dialect
        self.default_target = default_target_dialect

    @staticmethod
    def normalize_token(gesture_or_sign: Optional[str]) -> str:
        """Normalizes gesture string into standard lookup token."""
        if not gesture_or_sign:
            return ""
        norm = gesture_or_sign.strip().lower()
        norm = norm.replace("-", "_").replace(" ", "_")
        if norm in ("i_need_help", "help_me"):
            return "help"
        if norm in ("thankyou", "thanks"):
            return "thank_you"
        if norm in ("ok", "okay"):
            return "okay"
        return norm

    def translate(self, gesture_name: Optional[str], language: str = "en") -> Dict[str, Any]:
        """Translates a recognized gesture into the selected language (English or Marathi).

        Args:
            gesture_name: Recognized gesture name (e.g. "Hello", "Okay", "Yes", "No", "Unknown").
            language: Target language code ('en' or 'mr'). Defaults to 'en'.

        Returns:
            Dict containing:
                - 'gesture': Original canonical gesture name
                - 'language': Target language code ('en' or 'mr')
                - 'text': Translated text in target language
                - 'english_text': English text representation
                - 'marathi_text': Marathi text representation
                - 'is_translated': Boolean indicating whether translation was found
        """
        lang = (language or "en").lower().strip()
        if lang not in ("en", "mr"):
            lang = "en"

        if not gesture_name or gesture_name.strip().lower() in ("unknown", "", "none"):
            fallback_text = "Unknown" if lang == "en" else "अनोळखी"
            return {
                "gesture": "Unknown",
                "language": lang,
                "text": fallback_text,
                "english_text": "Unknown",
                "marathi_text": "अनोळखी",
                "is_translated": False
            }

        token = self.normalize_token(gesture_name)
        entry = BILINGUAL_DICTIONARY.get(token)

        if not entry:
            # If token is not in glossary, preserve original string as fallback
            return {
                "gesture": gesture_name,
                "language": lang,
                "text": gesture_name,
                "english_text": gesture_name,
                "marathi_text": gesture_name,
                "is_translated": False
            }

        english_val = entry["en"]
        marathi_val = entry["mr"]
        target_text = marathi_val if lang == "mr" else english_val

        return {
            "gesture": entry.get("label", gesture_name),
            "language": lang,
            "text": target_text,
            "english_text": english_val,
            "marathi_text": marathi_val,
            "is_translated": True
        }

    def translate_sign(
        self,
        sign_id: str,
        source_dialect: Optional[str] = None,
        target_dialect: Optional[str] = None
    ) -> Optional[Dict[str, Any]]:
        """Maps a recognized sign token across regional dialect catalogs.

        Args:
            sign_id: Canonical sign identifier.
            source_dialect: Originating sign language dialect code.
            target_dialect: Destination dialect code.

        Returns:
            Dictionary containing dialect mapping details or None if unsupported.
        """
        src = source_dialect or self.default_source
        dst = target_dialect or self.default_target

        if not sign_id:
            return None

        norm = self.normalize_token(sign_id)
        entry = BILINGUAL_DICTIONARY.get(norm)

        return {
            "sign_id": sign_id,
            "source_dialect": src,
            "target_dialect": dst,
            "translations": {
                "en": entry["en"] if entry else sign_id,
                "mr": entry["mr"] if entry else sign_id
            },
            "status": "mapped" if entry else "pending_mapping"
        }
