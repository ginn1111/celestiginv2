from typing import Literal

from fastapi import FastAPI
from pydantic import BaseModel


class Health(BaseModel):
    status: Literal["ok"]


app = FastAPI(title="Celestigin API")


@app.get("/api/health")
def health() -> Health:
    return Health(status="ok")
