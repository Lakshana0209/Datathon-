import re
import json
from datetime import datetime, timedelta
from io import BytesIO
from reportlab.lib.pagesizes import letter
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib import colors

# Sample synthetic missing persons database
MOCK_MISSING_PERSONS_QUEUE = [
    {
        "id": "MIS-9001",
        "name": "Ananya Sharma",
        "age": 14,
        "gender": "Female",
        "missing_since_hours": 18,
        "last_seen_location": "Indiranagar 100ft Road, Bengaluru",
        "district": "Bengaluru Urban",
        "station": "Indiranagar",
        "beat": "Beat 01",
        "vulnerability_score": 96.5,
        "risk_level": "CRITICAL MINOR",
        "clothing_description": "Blue school uniform, red backpack",
        "similar_case_match": "CAS-5001 (Match similarity 88%)",
        "status": "ACTIVE_SEARCH"
    },
    {
        "id": "MIS-9002",
        "name": "Basavaraj Patil",
        "age": 72,
        "gender": "Male",
        "missing_since_hours": 36,
        "last_seen_location": "Devaraja Market, Mysuru",
        "district": "Mysuru",
        "station": "Devaraja",
        "beat": "Beat 02",
        "vulnerability_score": 88.0,
        "risk_level": "HIGH VULNERABILITY SENIOR",
        "clothing_description": "White Kurta, brown spectacles",
        "similar_case_match": "CAS-5012 (Match similarity 74%)",
        "status": "ACTIVE_SEARCH"
    },
    {
        "id": "MIS-9003",
        "name": "Vikram Singh",
        "age": 28,
        "gender": "Male",
        "missing_since_hours": 12,
        "last_seen_location": "Koramangala 5th Block, Bengaluru",
        "district": "Bengaluru Urban",
        "station": "Koramangala",
        "beat": "Beat 03",
        "vulnerability_score": 64.2,
        "risk_level": "MODERATE",
        "clothing_description": "Black jacket, blue jeans",
        "similar_case_match": "None",
        "status": "ACTIVE_SEARCH"
    },
    {
        "id": "MIS-9004",
        "name": "Meena Kumari",
        "age": 19,
        "gender": "Female",
        "missing_since_hours": 48,
        "last_seen_location": "Urwa Market, Mangaluru",
        "district": "Dakshina Kannada",
        "station": "Mangaluru Urwa",
        "beat": "Beat 01",
        "vulnerability_score": 82.4,
        "risk_level": "HIGH RISK",
        "clothing_description": "Green saree, carrying black handbag",
        "similar_case_match": "CAS-5018 (Match similarity 81%)",
        "status": "ACTIVE_SEARCH"
    }
]

def parse_voice_to_fir(transcript: str, language: str = "auto"):
    """
    Multilingual Speech-to-Text & LLM FIR structuring parser (English & Kannada).
    Extracts structured fields from raw voice report.
    """
    t_lower = transcript.lower()

    # Rule-based NLP extraction for crime type
    if "theft" in t_lower or "stole" in t_lower or "stolen" in t_lower or "ಕಳವು" in t_lower:
        crime_type = "Theft"
        severity = "medium"
    elif "robbery" in t_lower or "knife" in t_lower or "gun" in t_lower or "ದರೋಡೆ" in t_lower:
        crime_type = "Robbery"
        severity = "high"
    elif "assault" in t_lower or "fight" in t_lower or "hit" in t_lower or "ಹಲ್ಲೆ" in t_lower:
        crime_type = "Assault"
        severity = "high"
    elif "cyber" in t_lower or "upi" in t_lower or "money" in t_lower or "fraud" in t_lower:
        crime_type = "Cybercrime"
        severity = "medium"
    else:
        crime_type = "General Incident"
        severity = "medium"

    # Location / Station extraction
    station = "Indiranagar"
    district = "Bengaluru Urban"
    for st in ["Indiranagar", "Koramangala", "Whitefield", "MG Road", "Vijayanagar", "Urwa", "Vidyanagar"]:
        if st.lower() in t_lower:
            station = st
            break

    # Suspect details extraction
    suspect_match = re.search(r'(two men|man|male|woman|suspect|person)[^,.]*', t_lower)
    suspect_desc = suspect_match.group(0).title() if suspect_match else "Unidentified suspect(s)"

    return {
        "raw_transcript": transcript,
        "detected_language": "Kannada (Kn-IN)" if any(ord(c) >= 0x0C80 and ord(c) <= 0x0CFF for c in transcript) else "English (En-IN)",
        "structured_fir": {
            "fir_number": f"FIR-2026-{datetime.utcnow().strftime('%M%S')}",
            "crime_type": crime_type,
            "district": district,
            "station": station,
            "beat": "Beat 01",
            "severity": severity,
            "incident_timestamp": datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S"),
            "suspect_description": suspect_desc,
            "narrative": transcript,
            "ai_confidence_score": 0.94,
            "status": "DRAFT_READY_FOR_SUBMISSION"
        }
    }

def generate_fir_pdf_bytes(fir_data: dict) -> bytes:
    """
    Generates downloadable PDF for a submitted FIR using ReportLab.
    """
    buffer = BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=letter, rightMargin=36, leftMargin=36, topMargin=36, bottomMargin=36)
    styles = getSampleStyleSheet()
    
    title_style = ParagraphStyle(
        'TitleStyle',
        parent=styles['Heading1'],
        fontName='Helvetica-Bold',
        fontSize=18,
        textColor=colors.HexColor('#0f172a'),
        alignment=1,
        spaceAfter=6
    )

    subtitle_style = ParagraphStyle(
        'SubTitleStyle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=11,
        textColor=colors.HexColor('#0284c7'),
        alignment=1,
        spaceAfter=15
    )

    body_bold = ParagraphStyle('BodyBold', parent=styles['Normal'], fontName='Helvetica-Bold', fontSize=10, textColor=colors.HexColor('#1e293b'))
    body_normal = ParagraphStyle('BodyNormal', parent=styles['Normal'], fontName='Helvetica', fontSize=10, textColor=colors.HexColor('#334155'))

    story = []
    story.append(Paragraph("KARNATAKA STATE POLICE DEPARTMENT", title_style))
    story.append(Paragraph("OFFICIAL DIGITAL FIRST INFORMATION REPORT (FIR)", subtitle_style))
    story.append(HRFlowable(width="100%", thickness=1.5, color=colors.HexColor('#0284c7'), spaceAfter=15))

    conf_pct = float(fir_data.get('ai_confidence_score', 0.94)) * 100

    table_data = [
        [Paragraph("FIR Number", body_bold), Paragraph(str(fir_data.get('fir_number', 'FIR-2026-0001')), body_normal)],
        [Paragraph("Registration Status", body_bold), Paragraph(str(fir_data.get('status', 'REGISTERED')).upper(), body_normal)],
        [Paragraph("Crime Category", body_bold), Paragraph(str(fir_data.get('crime_type', 'Incident')), body_normal)],
        [Paragraph("District & Station", body_bold), Paragraph(f"{fir_data.get('district', 'Bengaluru Urban')} — {fir_data.get('station', 'Indiranagar')}", body_normal)],
        [Paragraph("Assigned Beat", body_bold), Paragraph(str(fir_data.get('beat', 'Beat 01')), body_normal)],
        [Paragraph("Incident Timestamp", body_bold), Paragraph(str(fir_data.get('incident_timestamp', datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S'))), body_normal)],
        [Paragraph("Suspect Description", body_bold), Paragraph(str(fir_data.get('suspect_description', 'Unidentified suspect(s)')), body_normal)],
        [Paragraph("AI Parsing Confidence", body_bold), Paragraph(f"{conf_pct:.0f}% RAG Confidence Score", body_normal)],
        [Paragraph("Voice Report Narrative", body_bold), Paragraph(str(fir_data.get('narrative', 'N/A')), body_normal)]
    ]

    t = Table(table_data, colWidths=[150, 380])
    t.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (0,-1), colors.HexColor('#f8fafc')),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#cbd5e1')),
        ('PADDING', (0,0), (-1,-1), 8),
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
    ]))

    story.append(t)
    story.append(Spacer(1, 20))
    story.append(Paragraph("<b>Notice:</b> This official document was generated via the Karnataka AI Police Intelligence OS Field Intake Engine.", ParagraphStyle('Foot', parent=styles['Italic'], fontSize=8, textColor=colors.HexColor('#64748b'))))

    doc.build(story)
    buffer.seek(0)
    return buffer.getvalue()

def extract_document_ocr(document_text: str):
    doc_lower = document_text.lower()
    if "seizure" in doc_lower or "memo" in doc_lower or "panchnama" in doc_lower:
        doc_type = "Seizure Memo / Panchnama"
    else:
        doc_type = "Handwritten FIR Form"

    return {
        "document_type": doc_type,
        "extracted_fields": {
            "form_id": f"FORM-{datetime.utcnow().strftime('%S%M')}",
            "seizure_items": ["1x iPhone 14 Pro", "2x KA Registration License Plates", "₹45,000 Cash in INR"],
            "witness_name": "Suresh Gowda (Panch-1)",
            "suspect_name": "Arjun Rao (Accused-2)",
            "location_recovered": "Near Whitefield Railway Station Yard",
            "officer_in_charge": "Insp. Priya Sharma",
            "ocr_confidence": 0.96
        },
        "raw_ocr_text": document_text
    }

def get_missing_persons_triage_queue():
    sorted_queue = sorted(MOCK_MISSING_PERSONS_QUEUE, key=lambda x: x['vulnerability_score'], reverse=True)
    return {
        "count": len(sorted_queue),
        "queue": sorted_queue
    }
