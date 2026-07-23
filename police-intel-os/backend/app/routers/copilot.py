from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional
from app.database import get_db
from app.models.models import Case, Crime
from app.rag.rag_engine import (
    query_copilot_rag,
    perform_semantic_search,
    generate_case_brief
)

router = APIRouter(prefix="/api/copilot", tags=["AI Copilot & Investigation Suite"])

class AskQueryRequest(BaseModel):
    question: str

class SemanticSearchRequest(BaseModel):
    query: str
    top_k: Optional[int] = 5

@router.post("/ask")
def ask_copilot(req: AskQueryRequest, db: Session = Depends(get_db)):
    """
    Natural Language RAG Copilot endpoint returning cited, grounded answers.
    """
    if not req.question.strip():
        raise HTTPException(status_code=400, detail="Question text cannot be empty")
        
    return query_copilot_rag(db, req.question)

@router.post("/search/semantic")
def search_cases_semantic(req: SemanticSearchRequest, db: Session = Depends(get_db)):
    """
    Semantic vector search over FIR text corpus & case narratives using Cosine Similarity.
    """
    if not req.query.strip():
        raise HTTPException(status_code=400, detail="Query text cannot be empty")

    results = perform_semantic_search(db, req.query, top_k=req.top_k or 5)
    return {
        "query": req.query,
        "results_count": len(results),
        "results": results
    }

@router.get("/cases")
def list_investigation_cases(
    district: Optional[str] = None,
    status: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """
    Returns list of investigation cases for case detail briefs.
    """
    query = db.query(Case)
    if status and status != 'ALL':
        query = query.filter(Case.status == status)

    cases = query.order_by(Case.created_at.desc()).all()
    
    results = []
    for c in cases:
        crime = db.query(Crime).filter(Crime.id == c.crime_id).first()
        if district and district != 'ALL' and crime and crime.district != district:
            continue
            
        results.append({
            "id": c.id,
            "crime_id": c.crime_id,
            "crime_type": crime.type if crime else "Incident",
            "district": crime.district if crime else "Unknown",
            "station": crime.station if crime else "Unknown",
            "assigned_officer": c.assigned_officer,
            "narrative": c.narrative_text,
            "status": c.status,
            "created_at": c.created_at.isoformat() if c.created_at else None
        })

    return {
        "count": len(results),
        "cases": results
    }

@router.get("/cases/{case_id}/ai-summary")
def get_case_ai_summary(case_id: str, db: Session = Depends(get_db)):
    """
    Auto-generates an AI Investigation Brief for a case (narrative, timeline, suspect links, next steps).
    """
    brief = generate_case_brief(db, case_id)
    if not brief:
        raise HTTPException(status_code=404, detail="Case not found")
    return brief
