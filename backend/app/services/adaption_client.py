"""Optional external Adaption AI client using the official Adaption Python SDK."""

import logging
from typing import Any

from adaption import (
    APIConnectionError,
    APIStatusError,
    APITimeoutError,
    Adaption,
    AdaptionError,
    AuthenticationError as AdaptionAuthenticationError,
)

from app.core.config import Settings
from app.services.exceptions import AIProviderError

logger = logging.getLogger(__name__)


def _format_messages_as_prompt(
    messages: list[dict[str, str]], *, format_json: bool = False
) -> str:
    """Convert chat role/content messages into a single structured Adaption prompt."""
    sections: list[str] = []
    for msg in messages:
        role = str(msg.get("role", "user")).strip().lower()
        content = str(msg.get("content", "")).strip()
        if not content:
            continue
        if role == "system":
            sections.append(f"System Instructions:\n{content}")
        elif role == "assistant":
            sections.append(f"Assistant:\n{content}")
        else:
            sections.append(f"User:\n{content}")

    if format_json:
        sections.append("Formatting Requirement:\nRespond with valid JSON only.")

    return "\n\n".join(sections).strip()


def _extract_response_text(response: Any, model: str) -> str:
    """Extract generated text from an Adaption Responses API object."""
    error_obj = getattr(response, "error", None)
    if error_obj is not None:
        message = getattr(error_obj, "message", None) or str(error_obj)
        raise AIProviderError(
            f"Adaption model '{model}' returned an error: {message}"
        )

    output_text = getattr(response, "output_text", None)
    if isinstance(output_text, str) and output_text.strip():
        return output_text.strip()

    collected: list[str] = []
    for item in getattr(response, "output", None) or []:
        if isinstance(item, str) and item.strip():
            collected.append(item.strip())
            continue
        item_text = getattr(item, "text", None)
        if isinstance(item_text, str) and item_text.strip():
            collected.append(item_text.strip())
            continue
        for part in getattr(item, "content", None) or []:
            part_text = getattr(part, "text", None)
            if isinstance(part_text, str) and part_text.strip():
                collected.append(part_text.strip())

    joined = "\n".join(collected).strip()
    if not joined:
        raise AIProviderError(
            f"Adaption returned an empty response for model '{model}'."
        )
    return joined


class AdaptionClient:
    """Thin wrapper around the Adaption SDK Responses API."""

    def __init__(
        self,
        settings: Settings,
        client: Adaption | None = None,
    ) -> None:
        self._configured_provider = settings.ai_provider
        self.api_key = settings.adaption_api_key.strip()
        self.model = settings.adaption_model.strip() or "qwen3.5-397b"
        self.timeout = settings.adaption_timeout_seconds
        self.base_url = settings.adaption_base_url.strip() or None
        self._client = client

    def _get_client(self) -> Adaption:
        """Lazily build and cache the SDK client only when Adaption is configured."""
        if self._configured_provider != "adaption":
            raise AIProviderError(
                "Refusing to send document content to Adaption because AI_PROVIDER is not set to 'adaption'."
            )
        if self._client is not None:
            return self._client
        if not self.api_key:
            raise AIProviderError(
                "ADAPTION_API_KEY is not configured in backend/.env."
            )

        kwargs: dict[str, Any] = {
            "api_key": self.api_key,
            "timeout": self.timeout,
        }
        if self.base_url:
            kwargs["base_url"] = self.base_url
        self._client = Adaption(**kwargs)
        return self._client

    def generate(self, prompt: str) -> str:
        """Generate a text response using Adaption `client.responses.create`."""
        clean_prompt = (prompt or "").strip()
        if not clean_prompt:
            raise AIProviderError("Prompt for Adaption generation cannot be empty.")

        client = self._get_client()
        logger.info(
            "External AI disclosure: sending retrieved document context to Adaption AI (model=%s).",
            self.model,
        )

        try:
            response = client.responses.create(
                model=self.model,
                input=clean_prompt,
            )
            return _extract_response_text(response, self.model)
        except AIProviderError:
            raise
        except APITimeoutError as exc:
            raise AIProviderError(
                f"Timed out waiting for Adaption AI response (model: {self.model})."
            ) from exc
        except AdaptionAuthenticationError as exc:
            raise AIProviderError(
                "Adaption AI authentication failed. Check ADAPTION_API_KEY in backend/.env."
            ) from exc
        except APIConnectionError as exc:
            raise AIProviderError(
                "Unable to connect to the external Adaption AI service."
            ) from exc
        except APIStatusError as exc:
            raise AIProviderError(
                f"Adaption AI returned HTTP {exc.status_code} for model '{self.model}'."
            ) from exc
        except AdaptionError as exc:
            raise AIProviderError(
                f"Adaption AI request failed for model '{self.model}'."
            ) from exc
        except Exception as exc:
            raise AIProviderError(
                f"Unexpected error from Adaption AI ({exc.__class__.__name__})."
            ) from exc

    def chat(self, messages: list[dict[str, str]], format_json: bool = False) -> str:
        """Generate a response from structured chat messages via the Responses API."""
        prompt = _format_messages_as_prompt(messages, format_json=format_json)
        return self.generate(prompt)
