"""FastAPI entrypoint for AI Ocean Intelligence."""

from contextlib import asynccontextmanager
import logging
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.app.config import settings
from backend.app.database import check_db_connection
from backend.app.routers import coral, damage, dashboard, detection, ocean, water_quality
from backend.app.services.model_registry import model_registry
from backend.app.utils.file_validation import cleanup_expired_uploads

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("ai_ocean.main")


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings.UPLOADS_DIR.mkdir(parents=True, exist_ok=True)
    cleanup_expired_uploads()
    logger.info("Loading AI models at application startup...")
    model_registry.load_all()
    yield
    cleanup_expired_uploads()
    logger.info("Shutting down AI Ocean Intelligence.")


app = FastAPI(
    title=settings.APP_NAME,
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(detection.router)
app.include_router(coral.router)
app.include_router(damage.router)
app.include_router(water_quality.router)
app.include_router(dashboard.router)
app.include_router(ocean.router)


@app.get("/api/health", tags=["System"])
def health_check():
    db_ok = check_db_connection()
    models_status = model_registry.status()
    loaded_count = sum(1 for m in models_status.values() if m["loaded"])
    return {
        "status": "healthy" if db_ok and loaded_count > 0 else "degraded",
        "database_connected": db_ok,
        "models_loaded": loaded_count,
        "total_models": len(models_status),
    }


@app.get("/api/models/status", tags=["System"])
def get_models_status():
    return model_registry.status()
