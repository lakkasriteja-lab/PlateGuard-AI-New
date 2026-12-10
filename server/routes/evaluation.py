"""
PlateGuard AI — Reproducible IEEE Evaluation & Benchmark API Routes
Allows authenticated operators/administrators to trigger real multi-trial
evaluations, poll progress, inspect past runs, and download JSON/CSV/MD reports.
"""

import re
from typing import Literal, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field

from services.evaluation_service import (
    EVAL_DIR,
    EVALUATION_PROFILES,
    IEEE_PAPER_REFERENCE,
    get_run_status,
    list_evaluation_runs,
    load_evaluation_run,
    load_latest_evaluation,
    start_evaluation_async,
)
from utils.auth import get_current_user, require_roles

router = APIRouter(prefix="/api/v1/evaluation", tags=["IEEE Research Evaluation"])

_SAFE_RUN_ID_RE = re.compile(r"^[a-zA-Z0-9_-]{4,80}$")


class StartEvaluationRequest(BaseModel):
    profile: Literal["small", "standard", "stress"] = "standard"
    anpr_trials: Optional[int] = Field(None, ge=1, le=60)
    api_trials: Optional[int] = Field(None, ge=1, le=200)
    run_tests: bool = True


def _validate_run_id(run_id: str) -> str:
    if not _SAFE_RUN_ID_RE.match(run_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid evaluation run identifier.",
        )
    return run_id


@router.get("/profiles")
async def get_evaluation_profiles(user=Depends(get_current_user)):
    """Return supported benchmark profiles and published IEEE paper reference baselines."""
    return {
        "profiles": EVALUATION_PROFILES,
        "reference": IEEE_PAPER_REFERENCE,
    }


@router.get("/latest")
async def get_latest_evaluation(user=Depends(get_current_user)):
    """Return the latest saved reproducible evaluation report (or empty placeholder)."""
    data = load_latest_evaluation()
    if not data:
        return {
            "available": False,
            "reference": IEEE_PAPER_REFERENCE,
            "profiles": EVALUATION_PROFILES,
        }
    return {
        "available": True,
        "reference": IEEE_PAPER_REFERENCE,
        "profiles": EVALUATION_PROFILES,
        **data,
    }


@router.get("/runs")
async def get_evaluation_runs(user=Depends(get_current_user)):
    """List saved historical evaluation runs."""
    return {"runs": list_evaluation_runs()}


@router.get("/runs/{run_id}")
async def get_evaluation_run_detail(run_id: str, user=Depends(get_current_user)):
    """Load the full JSON evaluation report for a specific run_id."""
    _validate_run_id(run_id)
    data = load_evaluation_run(run_id)
    if not data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Evaluation run not found.")
    return {"available": True, "reference": IEEE_PAPER_REFERENCE, "profiles": EVALUATION_PROFILES, **data}


@router.get("/status/{run_id}")
async def get_evaluation_run_status(run_id: str, user=Depends(get_current_user)):
    """Poll live progress of a running or completed evaluation job."""
    _validate_run_id(run_id)
    state = get_run_status(run_id)
    if not state:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Evaluation run not found.")
    return state


@router.post("/run", status_code=status.HTTP_202_ACCEPTED)
async def trigger_evaluation_run(
    payload: StartEvaluationRequest = StartEvaluationRequest(),
    user=Depends(require_roles(["admin", "operator", "super_admin"])),
):
    """Launch an asynchronous multi-trial IEEE evaluation & pytest run."""
    run_id = start_evaluation_async(
        profile=payload.profile,
        anpr_trials=payload.anpr_trials,
        api_trials=payload.api_trials,
        run_tests=payload.run_tests,
    )
    return {
        "run_id": run_id,
        "status": "RUNNING",
        "profile": payload.profile,
        "message": "Evaluation job started.",
    }


@router.get("/report/{run_id}")
async def download_evaluation_report(
    run_id: str,
    format: Literal["json", "csv", "md"] = Query("json"),
    user=Depends(get_current_user),
):
    """Download the generated evaluation report artifact as JSON, CSV, or Markdown."""
    _validate_run_id(run_id)
    artifact_path = EVAL_DIR / f"{run_id}.{format}"
    if not artifact_path.exists():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Requested report file does not exist.")

    media_types = {
        "json": "application/json",
        "csv": "text/csv; charset=utf-8",
        "md": "text/markdown; charset=utf-8",
    }
    return FileResponse(
        path=str(artifact_path),
        media_type=media_types[format],
        filename=f"plateguard_{run_id}.{format}",
    )
