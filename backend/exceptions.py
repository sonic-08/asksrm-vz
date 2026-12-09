class ChatbotError(Exception):
    """Base chatbot application error."""


class AIServiceError(ChatbotError):
    """The AI service could not process the request."""


class AIConfigurationError(ChatbotError):
    """The AI service is not correctly configured."""


class SecurityServiceError(ChatbotError):
    """The security service failed."""


class RateLimitExceededError(ChatbotError):
    """The request exceeded the configured rate limit."""