from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles

from backend.app.api.routes import router
from backend.app.config import DATA_DIR, transfer_minutes
from backend.app.models.schemas import EstimateMetadata
from backend.app.services.data_loader import load_data
from backend.app.services.graph import build_graph

FRONTEND_DIR = Path(__file__).resolve().parents[2] / "frontend" / "dist"


def initialise_app(app: FastAPI) -> None:
    penalty = transfer_minutes()
    app.state.graph = build_graph(*load_data(DATA_DIR), penalty)
    app.state.estimate = EstimateMetadata(transfer_minutes=penalty)


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    initialise_app(app)
    yield


def create_app(frontend_dir: Path | None = FRONTEND_DIR) -> FastAPI:
    app = FastAPI(title="MeetWhere API", version="0.1.0", lifespan=lifespan)
    app.include_router(router)

    # mount last so the api takes priority over static files
    if frontend_dir is not None and (frontend_dir / "index.html").is_file():
        app.mount("/", StaticFiles(directory=frontend_dir, html=True), name="frontend")
    return app


app = create_app()
