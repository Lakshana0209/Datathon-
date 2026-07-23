from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from typing import Optional
from app.database import get_db
from app.models.models import Crime
from app.ml.predictive_engine import (
    predict_station_risks,
    generate_forecast_timeline,
    detect_anomalies,
    compute_shap_explainability
)

router = APIRouter(prefix="/api/predictions", tags=["Predictive Crime Risk & Anomaly Engine"])

@router.get("/risk-map")
def get_station_risk_rankings(
    district: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """
    Returns AI predictive risk rankings (0-100) per station across Karnataka.
    """
    query = db.query(Crime)
    if district and district != 'ALL':
        query = query.filter(Crime.district == district)
    
    crimes = query.all()
    station_risks = predict_station_risks(crimes)

    return {
        "total_stations": len(station_risks),
        "district_filter": district or "ALL",
        "station_risks": station_risks
    }

@router.get("/forecast")
def get_risk_forecast(
    station: Optional[str] = Query("ALL"),
    db: Session = Depends(get_db)
):
    """
    Returns 24-hour hourly and 7-day daily risk likelihood forecasts.
    """
    query = db.query(Crime)
    crimes = query.all()

    forecast_data = generate_forecast_timeline(crimes, station_filter=station)
    return {
        "station": station,
        "forecast": forecast_data
    }

@router.get("/anomalies")
def get_detected_anomalies(
    district: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """
    Runs Isolation Forest model to detect statistical crime spikes and outliers.
    """
    query = db.query(Crime)
    if district and district != 'ALL':
        query = query.filter(Crime.district == district)

    crimes = query.all()
    anomalies = detect_anomalies(crimes)

    return {
        "anomaly_count": len(anomalies),
        "district_filter": district or "ALL",
        "anomalies": anomalies
    }

@router.get("/explainability")
def get_shap_explainability_factors(
    station: Optional[str] = Query("Indiranagar")
):
    """
    Returns SHAP waterfall feature contributions explaining AI risk predictions.
    """
    shap_data = compute_shap_explainability(station_name=station)
    return shap_data
