from fastapi import FastAPI
from mangum import Mangum

from backend.app.main import app, initialise_app


def create_handler(application: FastAPI) -> Mangum:
    # build the graph once per lambda execution environment
    initialise_app(application)
    return Mangum(application, lifespan="off")


handler = create_handler(app)
