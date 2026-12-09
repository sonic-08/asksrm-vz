import asyncio
import unittest

import backend.ai_service as ai_service


class FakeRateLimitError(Exception):
    status_code = 429

    def __init__(self, message: str):
        super().__init__(message)

    def __str__(self):
        return "Rate limit reached for model"


class RateLimitFallbackTests(unittest.TestCase):
    def test_answer_query_handles_rate_limit_without_raising(self):
        original = ai_service._invoke_agent
        ai_service._invoke_agent = lambda *args, **kwargs: (_ for _ in ()).throw(
            FakeRateLimitError("Rate limit reached for model")
        )

        try:
            result = asyncio.run(ai_service.answer_query("What is the email policy?"))
        finally:
            ai_service._invoke_agent = original

        self.assertFalse(result["supported"])
        self.assertIn("temporarily unavailable", result["answer"].lower())


if __name__ == "__main__":
    unittest.main()
