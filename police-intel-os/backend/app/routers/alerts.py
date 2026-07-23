from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from typing import Optional
from sqlalchemy.orm import Session
from app.database import get_db
from app.websocket.alert_engine import (
    get_active_alerts_stream,
    acknowledge_alert_record,
    trigger_test_alert_simulation
)

router = APIRouter(prefix="/api/alerts", tags=["Alerting & Command Escalation Engine"])

class AcknowledgeAlertRequest(BaseModel):
    officer_id: Optional[str] = "OFF-101"

@router.get("/active")
def get_active_alerts(db: Session = Depends(get_db)):
    """
    Returns active priority alert stream formatted with routing and escalation SLA timers.
    """
    return {
        "active_alerts": get_active_alerts_stream(db)
    }

@router.post("/{alert_id}/acknowledge")
def acknowledge_alert(alert_id: str, req: AcknowledgeAlertRequest, db: Session = Depends(get_db)):
    """
    Officer acknowledgement endpoint that halts escalation countdown and logs response metrics.
    """
    result = acknowledge_alert_record(db, alert_id, req.officer_id or "OFF-101")
    if not result.get("success"):
        raise HTTPException(status_code=404, detail=result.get("message"))
    return result

@router.post("/trigger-simulation")
def trigger_alert_simulation(db: Session = Depends(get_db)):
    """
    Fires a live closed-loop test alert simulation for interactive demoing.
    """
    return trigger_test_alert_simulation(db)
