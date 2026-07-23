from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from datetime import datetime
from app.database import get_db
from app.models.models import Crime, Entity, Relationship, Alert, Case

router = APIRouter(tags=["Health"])

@router.get("/health")
def check_health(db: Session = Depends(get_db)):
    try:
        crimes_count = db.query(Crime).count()
        entities_count = db.query(Entity).count()
        relationships_count = db.query(Relationship).count()
        alerts_count = db.query(Alert).count()
        cases_count = db.query(Case).count()
        
        return {
            "status": "online",
            "system": "Karnataka AI Police Intelligence OS Backend",
            "timestamp": datetime.utcnow().isoformat(),
            "database": {
                "status": "connected",
                "counts": {
                    "crimes": crimes_count,
                    "entities": entities_count,
                    "relationships": relationships_count,
                    "alerts": alerts_count,
                    "cases": cases_count
                }
            }
        }
    except Exception as e:
        return {
            "status": "degraded",
            "system": "Karnataka AI Police Intelligence OS Backend",
            "timestamp": datetime.utcnow().isoformat(),
            "database": {
                "status": "error",
                "error_details": str(e)
            }
        }
