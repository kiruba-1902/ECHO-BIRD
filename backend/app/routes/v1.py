"""Version 1 API router.

Register all `/api/v1` feature routers here as the application grows
(e.g., documents, meeting notes, and project decisions).
"""

from fastapi import APIRouter

from app.routes.chat import router as chat_router
from app.routes.documents import router as documents_router
from app.routes.forgotten_knowledge import router as forgotten_knowledge_router
from app.routes.health import router as health_router
from app.routes.session import router as session_router

api_v1_router = APIRouter()

# Expose health check and core v1 feature routers under /api/v1.
api_v1_router.include_router(health_router)
api_v1_router.include_router(session_router)
api_v1_router.include_router(documents_router)
api_v1_router.include_router(chat_router)
api_v1_router.include_router(forgotten_knowledge_router)
