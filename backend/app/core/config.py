"""Application configuration and sign vocabulary settings."""

from typing import List, Dict, Any


class Settings:
    PROJECT_NAME: str = "SignBridge - Sign Language Dialect Translator"
    VERSION: str = "0.2.0"
    DESCRIPTION: str = "Backend API for sign language detection, gesture recognition, stabilization, dialect mapping, and bilingual English/Marathi translation."
    API_PREFIX: str = "/api"

    # Supported dialects for translation
    SUPPORTED_DIALECTS: List[Dict[str, str]] = [
        {"code": "ASL", "name": "American Sign Language"},
        {"code": "ISL", "name": "Indian Sign Language"},
        {"code": "BSL", "name": "British Sign Language"},
    ]

    # Supported output languages for translation and speech
    SUPPORTED_LANGUAGES: List[Dict[str, str]] = [
        {"code": "en", "name": "English", "native_name": "English", "speech_locale": "en-US"},
        {"code": "mr", "name": "Marathi", "native_name": "मराठी", "speech_locale": "mr-IN"},
    ]

    # Baseline supported sign labels catalog with bilingual meanings
    SUPPORTED_SIGNS: List[Dict[str, Any]] = [
        {
            "id": "hello",
            "label": "Hello",
            "category": "greetings",
            "supported_dialects": ["ASL", "ISL", "BSL"],
            "description": "Standard greeting sign",
            "translations": {
                "en": "Hello",
                "mr": "नमस्कार"
            }
        },
        {
            "id": "thank_you",
            "label": "Thank You",
            "category": "courtesy",
            "supported_dialects": ["ASL", "ISL", "BSL"],
            "description": "Expression of gratitude",
            "translations": {
                "en": "Thank you",
                "mr": "धन्यवाद"
            }
        },
        {
            "id": "yes",
            "label": "Yes",
            "category": "responses",
            "supported_dialects": ["ASL", "ISL", "BSL"],
            "description": "Affirmative response",
            "translations": {
                "en": "Yes",
                "mr": "हो"
            }
        },
        {
            "id": "no",
            "label": "No",
            "category": "responses",
            "supported_dialects": ["ASL", "ISL", "BSL"],
            "description": "Negative response",
            "translations": {
                "en": "No",
                "mr": "नाही"
            }
        },
        {
            "id": "okay",
            "label": "Okay",
            "category": "responses",
            "supported_dialects": ["ASL", "ISL", "BSL"],
            "description": "Agreement / Approval gesture",
            "translations": {
                "en": "Okay",
                "mr": "ठीक आहे"
            }
        },
        {
            "id": "please",
            "label": "Please",
            "category": "courtesy",
            "supported_dialects": ["ASL", "ISL", "BSL"],
            "description": "Polite request",
            "translations": {
                "en": "Please",
                "mr": "कृपया"
            }
        },
        {
            "id": "help",
            "label": "Help",
            "category": "emergency",
            "supported_dialects": ["ASL", "ISL", "BSL"],
            "description": "Assistance request",
            "translations": {
                "en": "I need help",
                "mr": "मला मदत हवी आहे"
            }
        },
        {
            "id": "goodbye",
            "label": "Goodbye",
            "category": "greetings",
            "supported_dialects": ["ASL", "ISL", "BSL"],
            "description": "Farewell sign",
            "translations": {
                "en": "Goodbye",
                "mr": "निरोप"
            }
        },
        {
            "id": "sorry",
            "label": "Sorry",
            "category": "courtesy",
            "supported_dialects": ["ASL", "ISL", "BSL"],
            "description": "Apology gesture",
            "translations": {
                "en": "Sorry",
                "mr": "माफ करा"
            }
        },
        {
            "id": "name",
            "label": "Name",
            "category": "introduction",
            "supported_dialects": ["ASL", "ISL", "BSL"],
            "description": "Asking or stating a name",
            "translations": {
                "en": "Name",
                "mr": "नाव"
            }
        },
        {
            "id": "how_are_you",
            "label": "How Are You",
            "category": "conversation",
            "supported_dialects": ["ASL", "ISL", "BSL"],
            "description": "Inquiry about well-being",
            "translations": {
                "en": "How are you",
                "mr": "तुम्ही कसे आहात"
            }
        }
    ]


settings = Settings()

