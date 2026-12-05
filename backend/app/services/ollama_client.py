"""HTTP client wrapper for local Ollama embeddings and chat generation."""

from typing import Any
from urllib.parse import urlparse

import httpx

from app.core.config import Settings
from app.services.exceptions import OllamaUnavailableError


def _should_trust_env(base_url: str) -> bool:
    """Bypass proxy environment variables when connecting to local Ollama."""
    host = (urlparse(base_url).hostname or "").lower()
    return host not in {"127.0.0.1", "localhost", "::1"}


class OllamaClient:
    """Thin, explicit client for Ollama's REST API."""

    def __init__(self, settings: Settings) -> None:
        self.base_url = settings.ollama_base_url.rstrip("/")
        self.chat_model = settings.ollama_chat_model
        self.embed_model = settings.ollama_embed_model
        self.timeout = settings.ollama_timeout_seconds
        self.trust_env = _should_trust_env(self.base_url)

    def _raise_for_http_error(self, response: httpx.Response, model: str) -> None:
        """Translate Ollama HTTP errors into clear `OllamaUnavailableError` messages."""
        detail = ""
        try:
            payload = response.json()
            if isinstance(payload, dict) and payload.get("error"):
                detail = str(payload["error"])
        except Exception:
            detail = response.text.strip()

        if response.status_code == 404 or "not found" in detail.lower():
            raise OllamaUnavailableError(
                f"Ollama model '{model}' is not available ({detail or '404 Not Found'}). "
                f"Pull it with: ollama pull {model}"
            )

        if response.status_code == 501 or "does not support embeddings" in detail.lower():
            raise OllamaUnavailableError(
                f"Ollama model '{model}' does not support embeddings ({detail}). "
                f"Set OLLAMA_EMBED_MODEL to an embedding model such as 'nomic-embed-text' "
                f"and run: ollama pull nomic-embed-text"
            )

        raise OllamaUnavailableError(
            f"Ollama returned HTTP {response.status_code}"
            + (f": {detail}" if detail else ".")
        )

    def embed_texts(self, texts: list[str]) -> list[list[float]]:
        """Generate embedding vectors for one or more text chunks using Ollama."""
        if not texts:
            return []

        try:
            with httpx.Client(
                base_url=self.base_url,
                timeout=self.timeout,
                trust_env=self.trust_env,
            ) as client:
                response = client.post(
                    "/api/embed",
                    json={"model": self.embed_model, "input": texts},
                )

                # Fall back to legacy single-prompt endpoint if `/api/embed` is unsupported.
                if response.status_code == 404:
                    legacy_embeddings: list[list[float]] = []
                    for text in texts:
                        legacy_resp = client.post(
                            "/api/embeddings",
                            json={"model": self.embed_model, "prompt": text},
                        )
                        if legacy_resp.status_code >= 400:
                            self._raise_for_http_error(legacy_resp, self.embed_model)
                        data = legacy_resp.json()
                        vector = data.get("embedding")
                        if not isinstance(vector, list) or not vector:
                            raise OllamaUnavailableError(
                                f"Ollama returned an invalid embedding for model '{self.embed_model}'."
                            )
                        legacy_embeddings.append([float(v) for v in vector])
                    return legacy_embeddings

                if response.status_code >= 400:
                    self._raise_for_http_error(response, self.embed_model)

                payload = response.json()
                embeddings = payload.get("embeddings")
                if not isinstance(embeddings, list) or len(embeddings) != len(texts):
                    raise OllamaUnavailableError(
                        f"Ollama returned unexpected embeddings for model '{self.embed_model}'."
                    )
                return [[float(v) for v in vec] for vec in embeddings]

        except OllamaUnavailableError:
            raise
        except httpx.TimeoutException as exc:
            raise OllamaUnavailableError(
                f"Timed out waiting for Ollama embeddings at {self.base_url} "
                f"(model: {self.embed_model})."
            ) from exc
        except httpx.RequestError as exc:
            raise OllamaUnavailableError(
                f"Unable to connect to Ollama at {self.base_url}. "
                f"Ensure Ollama is running (`ollama serve`) and model '{self.embed_model}' is pulled."
            ) from exc

    def chat(self, messages: list[dict[str, str]], format_json: bool = False) -> str:
        """Generate a chat completion from Ollama."""
        request_body: dict[str, Any] = {
            "model": self.chat_model,
            "messages": messages,
            "stream": False,
            "options": {
                "temperature": 0.1,
            },
        }
        if format_json:
            request_body["format"] = "json"

        try:
            with httpx.Client(
                base_url=self.base_url,
                timeout=self.timeout,
                trust_env=self.trust_env,
            ) as client:
                response = client.post("/api/chat", json=request_body)
                if response.status_code >= 400:
                    self._raise_for_http_error(response, self.chat_model)

                payload = response.json()
                message = payload.get("message")
                if not isinstance(message, dict) or not message.get("content"):
                    raise OllamaUnavailableError(
                        f"Ollama returned an empty response for model '{self.chat_model}'."
                    )
                return str(message["content"]).strip()

        except OllamaUnavailableError:
            raise
        except httpx.TimeoutException as exc:
            raise OllamaUnavailableError(
                f"Timed out waiting for Ollama chat response at {self.base_url} "
                f"(model: {self.chat_model})."
            ) from exc
        except httpx.RequestError as exc:
            raise OllamaUnavailableError(
                f"Unable to connect to Ollama at {self.base_url}. "
                f"Ensure Ollama is running (`ollama serve`) and model '{self.chat_model}' is pulled."
            ) from exc
