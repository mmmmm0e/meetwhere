from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI

from backend.app.api.routes import router
from backend.app.config import DATA_DIR, transfer_minutes
from backend.app.models.schemas import EstimateMetadata
from backend.app.services.data_loader import load_data
from backend.app.services.graph import build_graph


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    penalty = transfer_minutes()
    app.state.graph = build_graph(*load_data(DATA_DIR), penalty)
    app.state.estimate = EstimateMetadata(transfer_minutes=penalty)
    yield


app = FastAPI(title="MeetWhere API", version="0.1.0", lifespan=lifespan)
app.include_router(router)
