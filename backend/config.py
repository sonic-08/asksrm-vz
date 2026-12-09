import os
from dataclasses import dataclass
from pathlib import Path


@dataclass(frozen=True)
class Settings:
    app_name: str
    app_version: str
    environment: str
    frontend_url: str
    max_query_length: int
    max_history_messages: int
    rate_limit_requests: int
    rate_limit_window_seconds: int


def _load_backend_env() -> None:
    try:
        from dotenv import load_dotenv
    except ImportError:
        return

    project_root = Path(__file__).resolve().parents[1]
    env_candidates = [
        project_root / ".env",
        Path(__file__).resolve().parent / ".env",
    ]

    for env_file in env_candidates:
        if env_file.exists():
            load_dotenv(
                dotenv_path=env_file,
                override=False,
            )
            break


_load_backend_env()


def _get_int(
    name: str,
    default: int,
) -> int:
    value = os.getenv(name)

    if value is None:
        return default

    try:
        parsed = int(value)
    except ValueError:
        return default

    return parsed if parsed > 0 else default


def get_settings() -> Settings:
    return Settings(
        app_name=os.getenv(
            "APP_NAME",
            "University Campus AI",
        ),
        app_version=os.getenv(
            "APP_VERSION",
            "1.0.0",
        ),
        environment=os.getenv(
            "ENVIRONMENT",
            "development",
        ),
        frontend_url=os.getenv(
            "FRONTEND_URL",
            "http://localhost:3000",
        ),
        max_query_length=_get_int(
            "MAX_QUERY_LENGTH",
            2000,
        ),
        max_history_messages=_get_int(
            "MAX_HISTORY_MESSAGES",
            20,
        ),
        rate_limit_requests=_get_int(
            "RATE_LIMIT_REQUESTS",
            30,
        ),
        rate_limit_window_seconds=_get_int(
            "RATE_LIMIT_WINDOW_SECONDS",
            60,
        ),
    )