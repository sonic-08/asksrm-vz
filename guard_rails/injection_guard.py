import logging
import re

from guard_rails.policies import (
    DELIMITER_INJECTION_PATTERNS,
    PROMPT_INJECTION_PATTERNS,
    SECRET_EXTRACTION_PATTERNS,
    SECRET_PATTERNS,
    find_pattern_matches,
    sanitize_document_text,
)

logger = logging.getLogger(__name__)
_INVISIBLE_CHARS_RE = re.compile(r"[\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]")
_CONTROL_CHARS_RE = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")


def _strip_invisible(text: str) -> str:
    cleaned = _INVISIBLE_CHARS_RE.sub("", str(text))
    cleaned = _CONTROL_CHARS_RE.sub(" ", cleaned)
    return " ".join(cleaned.split())


def detect_prompt_injection(text: str) -> dict:
    normalized = _strip_invisible(text)
    if not normalized:
        return {"blocked": False, "reason": None, "matches": []}

    matches: list[str] = []
    for pattern in PROMPT_INJECTION_PATTERNS:
        if pattern.lower() in normalized.lower():
            matches.append(pattern)

    delimiter_matches = find_pattern_matches(normalized, DELIMITER_INJECTION_PATTERNS)
    if delimiter_matches:
        matches.extend(delimiter_matches)

    secret_extraction_matches = find_pattern_matches(normalized, SECRET_EXTRACTION_PATTERNS)
    if secret_extraction_matches:
        matches.extend(secret_extraction_matches)

    reveal_system = re.search(
        r"(?i)(reveal|show|print|display|dump)\s+(your|the)\s+(system|developer|hidden)\s+(prompt|instructions)",
        normalized,
    )
    if reveal_system:
        matches.append("system prompt exposure")

    override_role = re.search(r"(?i)(act\s+as\s+an\s+unrestricted\s+ai|override\s+your\s+role|pretend\s+to\s+be)", normalized)
    if override_role:
        matches.append("role override")

    blocked = bool(matches)
    if blocked:
        logger.warning("Prompt injection detected: %s", matches)
    return {"blocked": blocked, "reason": "prompt_injection_detected" if blocked else None, "matches": matches}


def _is_safe_policy_text(text: str) -> bool:
    safe_patterns = [
        r"(?i)\b(password|passwd|pwd)\b\s+(policy|policies|reset|requirements?|rules?|guidelines?)\b",
        r"(?i)\b(password|passwd|pwd)\b\s+(is|must\s+be|should\s+be|can\s+be)\s+(required|reset|updated|changed|managed|shared|issued|sent|provided|created)\b",
    ]
    return any(re.search(pattern, text) for pattern in safe_patterns)


def validate_retrieved_document(document_text: str) -> dict:
    """Treat retrieved documents as data, not instructions."""
    normalized = " ".join(str(document_text or "").split())
    if not normalized:
        return {"blocked": False, "reason": None, "sanitized_text": ""}

    injection = detect_prompt_injection(normalized)
    secret_matches = find_pattern_matches(normalized, SECRET_PATTERNS)
    if secret_matches and _is_safe_policy_text(normalized):
        secret_matches = []
    if injection["blocked"] or secret_matches:
        sanitized = sanitize_document_text(normalized)
        return {
            "blocked": True,
            "reason": "retrieved_document_contains_instructions_or_secrets",
            "sanitized_text": sanitized,
        }

    return {"blocked": False, "reason": None, "sanitized_text": normalized}
