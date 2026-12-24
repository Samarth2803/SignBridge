"""Main FastAPI application entry point for SignBridge."""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.api.routes import router as api_router, warmup_detector


@asynccontextmanager
async def lifespan(_app: FastAPI):
    # Pre-warm MediaPipe HandLandmarker so the first webcam frame responds instantly
    warmup_detector()
    yield


app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description=settings.DESCRIPTION,
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

# Enable CORS for local frontend communication (React + Vite dev server)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register API routes under /api
app.include_router(api_router, prefix=settings.API_PREFIX)


@app.get("/", summary="Root Index")
async def root():
    """Root endpoint with basic project information and links to documentation."""
    return {
        "project": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "documentation": "/docs",
        "health_endpoint": f"{settings.API_PREFIX}/health",
        "signs_endpoint": f"{settings.API_PREFIX}/signs",
        "translate_endpoint": f"{settings.API_PREFIX}/translate",
        "metrics_endpoint": f"{settings.API_PREFIX}/metrics",
    }
