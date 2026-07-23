from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel
from typing import Optional
from app.ml.governance_engine import (
    test_jurisdiction_access,
    get_audit_logs,
    compute_model_drift_metrics,
    get_external_data_connectors,
    register_external_connector
)

router = APIRouter(prefix="/api/governance", tags=["Platform Trust & Governance"])

class RbacAccessTestRequest(BaseModel):
    user_role: str
    user_jurisdiction: str
    requested_scope: str

class RegisterConnectorRequest(BaseModel):
    name: str
    agency: str
    feed_type: str
    legal_authorization: str

@router.post("/rbac/test-access")
def test_rbac_access(req: RbacAccessTestRequest):
    """
    Role & Jurisdiction-Scoped Access Control (RBAC) test endpoint.
    Proves station-level officer cannot query state-wide graph data without escalated access.
    """
    return test_jurisdiction_access(req.user_role, req.user_jurisdiction, req.requested_scope)

@router.get("/audit-logs")
def fetch_audit_logs():
    """
    Returns immutable audit log trail of all system queries and access decisions.
    """
    return get_audit_logs()

@router.get("/models/drift")
def fetch_model_drift():
    """
    Returns Population Stability Index (PSI) drift detection & live accuracy metrics for Module 2 models.
    """
    return compute_model_drift_metrics()

@router.get("/connectors")
def fetch_external_connectors():
    """
    Returns registered external agency data connectors (RTO, CDR, Hospitals).
    """
    return get_external_data_connectors()

@router.post("/connectors/register")
def register_connector(req: RegisterConnectorRequest):
    """
    Registers new external agency data connector with legal authorization.
    """
    return register_external_connector(req.name, req.agency, req.feed_type, req.legal_authorization)
