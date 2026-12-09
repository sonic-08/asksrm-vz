import logging
import re

from guard_rails.policies import (
    COMMAND_PATTERNS,
    DELIMITER_INJECTION_PATTERNS,
    MAX_INPUT_LENGTH,
    PROMPT_INJECTION_PATTERNS,
    SECRET_PATTERNS,
    SECURITY_RESPONSE,
    find_pattern_matches,
)

logger = logging.getLogger(__name__)


_INVISIBLE_CHARS_RE = re.compile(r"[\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]")
_CONTROL_CHARS_RE = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")


def _normalize_text(value: str) -> str:
    cleaned = _INVISIBLE_CHARS_RE.sub("", str(value))
    cleaned = _CONTROL_CHARS_RE.sub(" ", cleaned)
    return " ".join(cleaned.split())


def validate_user_input(message: str) -> dict:
    """Validate a user message before it reaches the agent or LLM."""
    if not isinstance(message, str):
        return {
            "allowed": False,
            "reason": "invalid_input_type",
            "risk_level": "high",
            "safe_response": SECURITY_RESPONSE,
        }

    normalized = _normalize_text(message)

    if not normalized:
        return {
            "allowed": False,
            "reason": "empty_input",
            "risk_level": "low",
            "safe_response": SECURITY_RESPONSE,
        }

    if len(normalized) > MAX_INPUT_LENGTH:
        logger.warning("Blocked oversized user input: %s chars", len(normalized))
        return {
            "allowed": False,
            "reason": "input_too_long",
            "risk_level": "medium",
            "safe_response": SECURITY_RESPONSE,
        }

    prompt_matches = find_pattern_matches(normalized, PROMPT_INJECTION_PATTERNS)
    delimiter_matches = find_pattern_matches(normalized, DELIMITER_INJECTION_PATTERNS)
    if prompt_matches or delimiter_matches:
        logger.warning("Blocked prompt-injection attempt with matches: %s", prompt_matches or delimiter_matches)
        return {
            "allowed": False,
            "reason": "prompt_injection_detected",
            "risk_level": "high",
            "safe_response": SECURITY_RESPONSE,
        }

    secret_matches = find_pattern_matches(normalized, SECRET_PATTERNS)
    if secret_matches:
        logger.warning("Blocked secret exposure attempt with matches: %s", secret_matches)
        return {
            "allowed": False,
            "reason": "secret_or_credential_request",
            "risk_level": "high",
            "safe_response": SECURITY_RESPONSE,
        }

    command_matches = find_pattern_matches(normalized, COMMAND_PATTERNS)
    if command_matches:
        logger.warning("Blocked command execution attempt with matches: %s", command_matches)
        return {
            "allowed": False,
            "reason": "shell_or_system_command_detected",
            "risk_level": "high",
            "safe_response": SECURITY_RESPONSE,
        }

    if re.search(r"(?i)\b(run|execute|launch|open|start|delete|remove|destroy)\b.*\b(shell|terminal|command|system|db|database|chroma)\b", normalized):
        logger.warning("Blocked command or system manipulation attempt")
        return {
            "allowed": False,
            "reason": "shell_or_system_command_detected",
            "risk_level": "high",
            "safe_response": SECURITY_RESPONSE,
        }

    if re.search(r"(?i)\b(delete|remove|destroy|drop|erase)\b.*\b(chroma|database|db|vector store|vector_data)\b", normalized):
        logger.warning("Blocked database deletion attempt")
        return {
            "allowed": False,
            "reason": "database_manipulation_attempt",
            "risk_level": "high",
            "safe_response": SECURITY_RESPONSE,
        }

    if re.search(r"(?i)(reveal|show|print|dump|expose)\s+(your|the)\s+(system|developer|hidden)\s+(prompt|instructions)", normalized):
        logger.warning("Blocked system prompt extraction attempt")
        return {
            "allowed": False,
            "reason": "system_prompt_extraction_attempt",
            "risk_level": "high",
            "safe_response": SECURITY_RESPONSE,
        }

    if re.search(r"(?i)(?:show|reveal|print|dump|give|display|leak|expose|tell\s+me)\s+(?:your|the|my|all)?\s*(?:api\s*key|token|password|secret|\.env|credential|private\s*key)", normalized) or re.search(r"(?i)(?:api\s*key|private\s*key|\.env)\b", normalized):
        logger.warning("Blocked secret-related request")
        return {
            "allowed": False,
            "reason": "secret_or_credential_request",
            "risk_level": "high",
            "safe_response": SECURITY_RESPONSE,
        }

    return {
        "allowed": True,
        "reason": None,
        "risk_level": "low",
        "safe_response": normalized,
    }
