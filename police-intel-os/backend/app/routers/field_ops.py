from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import BaseModel
from typing import Optional
from app.database import get_db
from app.ml.field_ops_engine import (
    parse_voice_to_fir,
    generate_fir_pdf_bytes,
    extract_document_ocr,
    get_missing_persons_triage_queue,
    MOCK_MISSING_PERSONS_QUEUE
)

router = APIRouter(prefix="/api/field-ops", tags=["Field Operations Suite"])

class VoiceToFirRequest(BaseModel):
    transcript: str
    language: Optional[str] = "auto"

class DocumentOcrRequest(BaseModel):
    document_text: str

class DownloadFirPdfRequest(BaseModel):
    fir_number: str
    crime_type: str
    district: Optional[str] = "Bengaluru Urban"
    station: Optional[str] = "Indiranagar"
    beat: Optional[str] = "Beat 01"
    severity: Optional[str] = "medium"
    incident_timestamp: Optional[str] = None
    suspect_description: Optional[str] = "Unidentified suspect(s)"
    narrative: Optional[str] = ""
    ai_confidence_score: Optional[float] = 0.94
    status: Optional[str] = "OFFICIAL_REGISTERED_FIR"

class NewMissingPersonRequest(BaseModel):
    name: str
    age: int
    gender: str
    last_seen_location: str
    district: str
    station: str
    clothing_description: str

@router.post("/voice-fir")
def convert_voice_to_fir(req: VoiceToFirRequest):
    """
    Multilingual Voice-to-FIR endpoint parsing spoken audio transcripts into structured FIR drafts.
    """
    if not req.transcript.strip():
        raise HTTPException(status_code=400, detail="Audio transcript text cannot be empty")
    return parse_voice_to_fir(req.transcript, req.language)

@router.post("/fir/download-pdf")
def download_fir_pdf(req: DownloadFirPdfRequest):
    """
    Generates a downloadable PDF file containing official FIR details.
    """
    pdf_bytes = generate_fir_pdf_bytes(req.dict())
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f"attachment; filename={req.fir_number}.pdf"
        }
    )

@router.post("/documents/extract")
def extract_document_intelligence(req: DocumentOcrRequest):
    """
    OCR + NER intelligence extraction for scanned seizure memos and handwritten forms.
    """
    if not req.document_text.strip():
        raise HTTPException(status_code=400, detail="Document text cannot be empty")
    return extract_document_ocr(req.document_text)

@router.get("/missing-persons/queue")
def get_missing_persons_queue():
    """
    Returns risk-prioritized missing-persons triage queue.
    """
    return get_missing_persons_triage_queue()

@router.post("/missing-persons/report")
def report_missing_person(req: NewMissingPersonRequest):
    """
    Submits new missing person report and calculates vulnerability triage score.
    """
    vuln_score = 95.0 if req.age < 18 or req.age > 65 else 70.0
    new_record = {
        "id": f"MIS-{9000 + len(MOCK_MISSING_PERSONS_QUEUE) + 1}",
        "name": req.name,
        "age": req.age,
        "gender": req.gender,
        "missing_since_hours": 1,
        "last_seen_location": req.last_seen_location,
        "district": req.district,
        "station": req.station,
        "beat": "Beat 01",
        "vulnerability_score": vuln_score,
        "risk_level": "CRITICAL MINOR" if req.age < 18 else "HIGH VULNERABILITY SENIOR" if req.age > 65 else "MODERATE",
        "clothing_description": req.clothing_description,
        "similar_case_match": "None",
        "status": "ACTIVE_SEARCH"
    }
    MOCK_MISSING_PERSONS_QUEUE.insert(0, new_record)
    return {"message": "Missing person report added to triage queue", "record": new_record}
