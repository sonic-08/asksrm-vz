import asyncio
import unittest
from unittest.mock import MagicMock, patch

from langchain_core.messages import AIMessage


class SingleInvocationTest(unittest.TestCase):
    def test_single_llm_invocation_and_sources(self):
        """Verify that a valid user query invokes the agent exactly once."""
        import backend.ai_service as ai_service
        import Agent.Agent as agent_module

        mock_invoke = MagicMock()
        mock_invoke.return_value = {
            "messages": [AIMessage(content="Midterm examinations begin on October 15th.")]
        }

        with patch.object(agent_module, "llm", MagicMock()):
            with patch.object(agent_module.agent, "invoke", mock_invoke):
                with patch.object(agent_module, "get_last_sources", return_value=[
                    {"document": "Academic_Calendar.pdf", "page": 4, "title": "Academic Calendar", "excerpt": "Exams start Oct 15"}
                ]):
                    result = asyncio.run(
                        ai_service.answer_query(
                            query="When do midterm examinations begin?",
                            history=[],
                        )
                    )

        # Ensure agent.invoke was called EXACTLY ONCE
        self.assertEqual(
            mock_invoke.call_count,
            1,
            f"Expected agent.invoke to be called exactly 1 time, but was called {mock_invoke.call_count} times!"
        )

        # Verify correct response format and sources
        self.assertTrue(result["supported"])
        self.assertIn("October 15th", result["answer"])
        self.assertEqual(len(result["sources"]), 1)
        self.assertEqual(result["sources"][0]["document"], "Academic_Calendar.pdf")


if __name__ == "__main__":
    unittest.main()
