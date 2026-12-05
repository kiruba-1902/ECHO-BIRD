"""Domain exceptions for ECHO-BIRD services."""


class ServiceError(Exception):
    """Base exception for domain and infrastructure errors."""


class DocumentValidationError(ServiceError):
    """Raised when an uploaded file is unsupported, empty, or unreadable."""


class DocumentNotFoundError(ServiceError):
    """Raised when a referenced document ID does not exist in the index."""


class OllamaUnavailableError(ServiceError):
    """Raised when Ollama cannot be reached or fails during embedding/chat."""


class AIProviderError(ServiceError):
    """Raised when an external AI provider (such as Adaption) fails or is misconfigured."""


class VectorStoreError(ServiceError):
    """Raised when Supabase vector store or Storage operations fail."""


class AuthenticationError(ServiceError):
    """Raised when a user authentication token is missing, invalid, or expired."""
