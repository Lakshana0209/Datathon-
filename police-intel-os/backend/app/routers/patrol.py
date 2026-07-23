from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from typing import Optional
from sqlalchemy.orm import Session
from app.database import get_db
from app.ml.patrol_optimizer import (
    solve_patrol_vrp,
    get_duty_roster,
    predict_staffing_gaps
)

router = APIRouter(prefix="/api/patrol", tags=["Patrol & Resource Operations"])

class OptimizePatrolRequest(BaseModel):
    num_officers: Optional[int] = 4
    district: Optional[str] = "Bengaluru City"

@router.post("/optimize")
def optimize_patrol_routes(req: OptimizePatrolRequest, db: Session = Depends(get_db)):
    """
    VRP Route Optimizer matching available officers to crime hotspots for maximum coverage.
    """
    return solve_patrol_vrp(db, req.num_officers or 4, req.district or "Bengaluru City")

@router.get("/roster/today")
def get_today_duty_roster():
    """
    Returns active officer duty roster, shift assignments, and equipment status.
    """
    return get_duty_roster()

@router.get("/staffing/gaps")
def get_staffing_shortfalls():
    """
    Auto-flagged understaffed shift alerts based on demand vs capacity regression.
    """
    return predict_staffing_gaps()
