from pathlib import Path

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles

from .db import Base, engine
from . import models
from .auth import router as auth_router
from .api import router as api_router
from .grade import router as grade_router

Base.metadata.create_all(bind=engine)

app = FastAPI(title="Lore")

@app.get("/healthz")
def healthz():
    return {"ok": True}

app.include_router(auth_router)
app.include_router(api_router)
app.include_router(grade_router)

frontend = Path(__file__).resolve().parents[1] / "frontend"
app.mount("/", StaticFiles(directory=str(frontend), html=True), name="frontend")