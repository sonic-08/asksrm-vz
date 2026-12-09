from collections.abc import Sequence
from dataclasses import dataclass
from typing import Any

from guard_rails.injection_guard import detect_prompt_injection
from guard_rails.input_guard import validate_user_input


@dataclass(frozen=True)
class SecurityResult:
    allowed: bool
    reason: str | None = None
    risk_level: str = "low"


def _check_single_text(text: str) -> SecurityResult:
    validation = validate_user_input(text)
    if not validation["allowed"]:
        return SecurityResult(
            allowed=False,
            reason=validation["reason"],
            risk_level=validation["risk_level"],
        )

    injection = detect_prompt_injection(text)
    if injection["blocked"]:
        return SecurityResult(
            allowed=False,
            reason=injection["reason"],
            risk_level="high",
        )

    return SecurityResult(allowed=True, reason=None, risk_level="low")


async def check_request(
    message: str,
    history: Sequence[Any] | None = None,
) -> SecurityResult:
    """Run the request and any user history messages through input/injection guardrails."""
    result = _check_single_text(message)
    if not result.allowed:
        return result

    for item in history or []:
        role = item.get("role") if isinstance(item, dict) else getattr(item, "role", None)
        content = item.get("content") if isinstance(item, dict) else getattr(item, "content", None)
        if role == "user" and isinstance(content, str) and content.strip():
            hist_result = _check_single_text(content)
            if not hist_result.allowed:
                return hist_result

    return SecurityResult(
        allowed=True,
        reason=None,
        risk_level="low",
    )