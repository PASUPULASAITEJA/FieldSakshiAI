"""Serve the built React application and authenticated field commands."""
import os
from typing import Annotated, Literal
from uuid import UUID
from pathlib import Path

import httpx
from fastapi import FastAPI, Depends, HTTPException, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, ConfigDict, Field, StringConstraints

URL = os.getenv("SUPABASE_URL", "https://vfjqjuhvzwccujdmraee.supabase.co").rstrip("/")
KEY = os.getenv("SUPABASE_PUBLISHABLE_KEY", "sb_publishable_AMP8oqH2ybP5N_H5HhYKOg_uI_Ex19W")
if not KEY.startswith("sb_publishable_") or not URL.startswith("https://"):
    raise RuntimeError("Expected HTTPS and a publishable key")
app = FastAPI(title="FieldSakshi Assistant")
Text = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=4000)]


class Command(BaseModel):
    model_config = ConfigDict(extra="forbid")


class Load(Command):
    action: Literal["load"]


class Invite(Command):
    action: Literal["invite"]
    role: Literal["operations", "supervisor", "worker", "expert"]
    value: Text = Field(max_length=254, pattern=r"^[^ @]+@[^ @]+[.][^ @]+$")


class CancelInvite(Command):
    action: Literal["cancel_invite"]
    value: Text = Field(max_length=254)


class Create(Command):
    action: Literal["create"]
    worker: UUID
    value: Text = Field(max_length=160)
    steps: list[Annotated[Text, Field(max_length=300)]] = Field(min_length=1, max_length=40)


class Task(Command):
    id: UUID
    version: int = Field(ge=0, strict=True)


class Save(Task):
    action: Literal["save"]
    step: int = Field(ge=1, le=40, strict=True)
    value: Text


class Submit(Task):
    action: Literal["submit"]


class Decision(Task):
    action: Literal["review", "escalate", "return", "close"]
    value: Text


@app.middleware("http")
async def private_api(request: Request, call_next):
    response = await call_next(request)
    if request.url.path.startswith("/api/"):
        response.headers["Cache-Control"] = "no-store"
    return response


@app.get("/api/config")
def config():
    return {"url": URL, "key": KEY}


@app.post("/api/workflow")
async def workflow(
    command: Annotated[Load | Invite | CancelInvite | Create | Save | Submit | Decision, Field(discriminator="action")],
    token: HTTPAuthorizationCredentials = Depends(HTTPBearer()),
):
    # PostgREST verifies the user JWT and calls the atomic state transition as that user.
    headers = {"apikey": KEY, "Authorization": "Bearer " + token.credentials}
    try:
        async with httpx.AsyncClient(timeout=15) as client:
            res = await client.post(URL + "/rest/v1/rpc/field_command", headers=headers,
                                    json={"p": command.model_dump(mode="json")})
    except httpx.HTTPError:
        raise HTTPException(503, "Connection lost. Refresh before retrying.")
    if res.is_success:
        return res.json()
    errors = {401: "Sign in again.", 403: "Check your verified email, membership and role.",
              409: "Refresh before retrying. Record changed or invitation already exists.",
              400: "Check required observations and workflow status."}
    raise HTTPException(res.status_code if res.status_code in errors else 502,
                        errors.get(res.status_code, "Workflow unavailable. Refresh before retrying."))


dist = Path(__file__).resolve().parents[1] / "dist"
if dist.is_dir():
    app.mount("/", StaticFiles(directory=dist, html=True))
