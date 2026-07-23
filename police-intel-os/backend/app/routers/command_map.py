from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from datetime import datetime, timedelta
from typing import Optional, List
from app.database import get_db
from app.models.models import Crime
from app.ml.kde_dbscan import compute_kde_grid, compute_dbscan_clusters

router = APIRouter(prefix="/api/command-map", tags=["Command Map & Digital Twin"])

# Synthetic Patrol Unit Database across Karnataka Stations
MOCK_PATROL_UNITS = [
    {"unit_id": "PATROL-101", "district": "Bengaluru City", "station": "Indiranagar", "beat": "Beat 01", "officer": "Sub-Insp. Kumar", "lat": 12.9784, "lng": 77.6408, "speed_kmh": 34, "status": "PATROLLING", "heading": 45},
    {"unit_id": "PATROL-102", "district": "Bengaluru City", "station": "Koramangala", "beat": "Beat 02", "officer": "Insp. Swamy", "lat": 12.9352, "lng": 77.6245, "speed_kmh": 22, "status": "RESPONDING", "heading": 120},
    {"unit_id": "PATROL-103", "district": "Bengaluru City", "station": "Whitefield", "beat": "Beat 01", "officer": "Sub-Insp. Reddy", "lat": 12.9698, "lng": 77.7499, "speed_kmh": 40, "status": "PATROLLING", "heading": 270},
    {"unit_id": "PATROL-104", "district": "Bengaluru City", "station": "MG Road", "beat": "Beat 03", "officer": "Insp. Sharma", "lat": 12.9756, "lng": 77.6066, "speed_kmh": 0, "status": "STATIONARY", "heading": 0},
    {"unit_id": "PATROL-105", "district": "Mysuru", "station": "Vijayanagar", "beat": "Beat 01", "officer": "Insp. Gowda", "lat": 12.3100, "lng": 76.6200, "speed_kmh": 28, "status": "PATROLLING", "heading": 180},
    {"unit_id": "PATROL-106", "district": "Mangaluru", "station": "Urwa", "beat": "Beat 02", "officer": "Sub-Insp. Naik", "lat": 12.8900, "lng": 74.8400, "speed_kmh": 31, "status": "PATROLLING", "heading": 90},
    {"unit_id": "PATROL-107", "district": "Hubballi-Dharwad", "station": "Vidyanagar", "beat": "Beat 01", "officer": "Insp. Patil", "lat": 15.3600, "lng": 75.1200, "speed_kmh": 15, "status": "PATROLLING", "heading": 315},
]

@router.get("/districts")
def get_district_hierarchy(db: Session = Depends(get_db)):
    """
    Returns 4-level hierarchy: State -> District -> Station -> Beat list.
    """
    results = db.query(Crime.district, Crime.station, Crime.beat).distinct().all()
    hierarchy = {}
    for district, station, beat in results:
        if district not in hierarchy:
            hierarchy[district] = {}
        if station not in hierarchy[district]:
            hierarchy[district][station] = []
        if beat and beat not in hierarchy[district][station]:
            hierarchy[district][station].append(beat)
            
    # Sort beats
    for dist in hierarchy:
        for st in hierarchy[dist]:
            hierarchy[dist][st].sort()

    return {"state": "Karnataka", "districts": hierarchy}

@router.get("/crimes")
def get_crimes(
    district: Optional[str] = None,
    station: Optional[str] = None,
    beat: Optional[str] = None,
    severity: Optional[str] = None,
    status: Optional[str] = None,
    days_back: Optional[int] = Query(180, description="Timeline window in days"),
    db: Session = Depends(get_db)
):
    """
    Fetches filtered crimes with 4-level drilldown (District, Station, Beat).
    """
    query = db.query(Crime)
    
    if district and district != 'ALL':
        query = query.filter(Crime.district == district)
    if station and station != 'ALL':
        query = query.filter(Crime.station == station)
    if beat and beat != 'ALL':
        query = query.filter(Crime.beat == beat)
    if severity and severity != 'ALL':
        query = query.filter(Crime.severity == severity)
    if status and status != 'ALL':
        query = query.filter(Crime.status == status)
        
    if days_back:
        cutoff = datetime.utcnow() - timedelta(days=days_back)
        query = query.filter(Crime.timestamp >= cutoff)

    crimes = query.order_by(Crime.timestamp.desc()).all()
    
    return {
        "count": len(crimes),
        "crimes": [
            {
                "id": c.id,
                "type": c.type,
                "lat": c.lat,
                "lng": c.lng,
                "timestamp": c.timestamp.isoformat() if c.timestamp else None,
                "district": c.district,
                "station": c.station,
                "beat": c.beat or "Beat 01",
                "severity": c.severity,
                "status": c.status
            }
            for c in crimes
        ]
    }

@router.get("/hotspots")
def get_hotspots_kde_dbscan(
    district: Optional[str] = None,
    station: Optional[str] = None,
    beat: Optional[str] = None,
    days_back: Optional[int] = Query(180),
    db: Session = Depends(get_db)
):
    """
    Runs KDE spatial density estimation and DBSCAN cluster detection.
    """
    query = db.query(Crime)
    if district and district != 'ALL':
        query = query.filter(Crime.district == district)
    if station and station != 'ALL':
        query = query.filter(Crime.station == station)
    if beat and beat != 'ALL':
        query = query.filter(Crime.beat == beat)
    if days_back:
        cutoff = datetime.utcnow() - timedelta(days=days_back)
        query = query.filter(Crime.timestamp >= cutoff)

    crimes = query.all()
    crime_points = [
        {
            "id": c.id, "lat": c.lat, "lng": c.lng, 
            "severity": c.severity, "district": c.district, "station": c.station, "beat": c.beat
        } 
        for c in crimes
    ]

    kde_density_grid = compute_kde_grid(crime_points, bandwidth=0.012, grid_resolution=24)
    dbscan_clusters = compute_dbscan_clusters(crime_points, eps=0.02, min_samples=3)

    return {
        "summary": {
            "total_crimes_analyzed": len(crimes),
            "kde_grid_cells": len(kde_density_grid),
            "dbscan_clusters_detected": len(dbscan_clusters)
        },
        "kde_grid": kde_density_grid,
        "clusters": dbscan_clusters
    }

@router.get("/patrols")
def get_live_patrol_vehicles(district: Optional[str] = None):
    """
    Returns active patrol vehicles telemetry.
    """
    if district and district != 'ALL':
        filtered = [p for p in MOCK_PATROL_UNITS if p['district'] == district]
        return {"count": len(filtered), "patrols": filtered}
    return {"count": len(MOCK_PATROL_UNITS), "patrols": MOCK_PATROL_UNITS}
