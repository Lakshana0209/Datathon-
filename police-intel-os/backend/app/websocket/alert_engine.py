import json
import random
from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from app.models.models import Alert

def calculate_priority_score(severity: str, confidence_score: float) -> float:
    """
    Computes priority score (0-100) combining severity weight and AI confidence score.
    """
    base_weight = 90.0 if severity == "critical" else 75.0 if severity == "high" else 50.0
    score = (base_weight * 0.6) + (confidence_score * 40.0)
    return round(min(99.9, score), 1)

def determine_command_level(severity: str, priority_score: float) -> dict:
    """
    Routes alert to appropriate command level based on priority score.
    """
    if priority_score >= 85.0 or severity == "critical":
        return {
            "command_level": "LEVEL 3: STATE COMMAND HQ & SUPERINTENDENT",
            "target_unit": "State Intelligence & QRT Rapid Response",
            "escalation_sla_seconds": 45,
            "badge_color": "#ff2a5f"
        }
    elif priority_score >= 65.0 or severity == "high":
        return {
            "command_level": "LEVEL 2: DISTRICT HQ & STATION INSPECTOR",
            "target_unit": "Station Crime Response Team",
            "escalation_sla_seconds": 60,
            "badge_color": "#ff8c00"
        }
    else:
        return {
            "command_level": "LEVEL 1: LOCAL BEAT OFFICER",
            "target_unit": "Beat Patrol Vehicle",
            "escalation_sla_seconds": 120,
            "badge_color": "#ffb703"
        }

def get_active_alerts_stream(db: Session):
    """
    Fetches active priority alerts formatted with routing and escalation metadata.
    """
    alerts = db.query(Alert).order_by(Alert.created_at.desc()).limit(20).all()
    
    results = []
    for a in alerts:
        p_score = calculate_priority_score(a.severity, a.confidence_score)
        cmd_meta = determine_command_level(a.severity, p_score)
        top_factors = json.loads(a.top_factors_json) if a.top_factors_json else []

        results.append({
            "id": a.id,
            "type": a.type,
            "severity": a.severity,
            "district": a.district,
            "station": a.station,
            "message": a.message,
            "confidence_score": a.confidence_score,
            "priority_score": p_score,
            "command_routing": cmd_meta,
            "top_factors": top_factors,
            "status": a.status,
            "created_at": a.created_at.isoformat() if a.created_at else None
        })

    return results

def acknowledge_alert_record(db: Session, alert_id: str, officer_id: str = "OFF-101"):
    """
    Acknowledges alert, halting escalation timer and recording response metrics.
    """
    alert = db.query(Alert).filter(Alert.id == alert_id).first()
    if not alert:
        return {"success": False, "message": "Alert record not found"}

    alert.status = "acknowledged"
    db.commit()

    return {
        "success": True,
        "alert_id": alert_id,
        "status": "acknowledged",
        "acknowledged_by": officer_id,
        "acknowledged_at": datetime.utcnow().isoformat(),
        "message": f"Alert {alert_id} acknowledged by {officer_id}. Escalation timer halted."
    }

def trigger_test_alert_simulation(db: Session):
    """
    Fires a live closed-loop test alert for interactive demoing.
    """
    new_id = f"ALT-TEST-{random.randint(1000, 9999)}"
    districts = ["Bengaluru City", "Mysuru", "Mangaluru", "Hubballi-Dharwad"]
    stations = ["Indiranagar", "Koramangala", "Whitefield", "Vijayanagar", "Urwa"]
    
    district = random.choice(districts)
    station = random.choice(stations)
    
    top_factors = [
        "Real-time DBSCAN spatial clustering density > 88%",
        "Predicted theft velocity spike in upcoming 2-hour window",
        "Unacknowledged local incident report in beat area"
    ]

    alert = Alert(
        id=new_id,
        type="CRITICAL HOTSPOT SPIKE",
        severity="critical",
        district=district,
        station=station,
        message=f"CRITICAL ANOMALY: Immediate high-risk crime spike detected near {station} ({district}). Patrol deployment required.",
        confidence_score=0.96,
        top_factors_json=json.dumps(top_factors),
        status="active",
        created_at=datetime.utcnow()
    )

    db.add(alert)
    db.commit()

    p_score = calculate_priority_score(alert.severity, alert.confidence_score)
    cmd_meta = determine_command_level(alert.severity, p_score)

    return {
        "event": "alert_triggered",
        "alert": {
            "id": alert.id,
            "type": alert.type,
            "severity": alert.severity,
            "district": alert.district,
            "station": alert.station,
            "message": alert.message,
            "confidence_score": alert.confidence_score,
            "priority_score": p_score,
            "command_routing": cmd_meta,
            "top_factors": top_factors,
            "status": "active",
            "created_at": alert.created_at.isoformat()
        }
    }
