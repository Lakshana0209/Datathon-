import React, { useState, useEffect } from 'react';
import { 
  Radio, 
  Mic, 
  FileCheck, 
  UserX, 
  Smartphone, 
  Maximize2, 
  CheckCircle2, 
  AlertTriangle, 
  Upload, 
  Clock, 
  MapPin, 
  ShieldAlert,
  Send,
  RefreshCw,
  Plus,
  Search,
  Sparkles,
  Download,
  FileText
} from 'lucide-react';
import api from '../../lib/api';
import { KARNATAKA_DISTRICTS } from '../../constants/districts';

export default function FieldOpsModule() {
  const [activeTab, setActiveTab] = useState('voice'); // 'voice', 'ocr', 'missing'
  const [isMobileFrame, setIsMobileFrame] = useState(false);

  // Voice-to-FIR States
  const [isRecording, setIsRecording] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState('');
  const [structuredFir, setStructuredFir] = useState(null);
  const [voiceLoading, setVoiceLoading] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  // OCR Document Scanner States
  const [ocrText, setOcrText] = useState('');
  const [extractedDoc, setExtractedDoc] = useState(null);
  const [ocrLoading, setOcrLoading] = useState(false);

  // Missing Persons Queue States
  const [missingQueue, setMissingQueue] = useState([]);
  const [missingLoading, setMissingLoading] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [newMissingForm, setNewMissingForm] = useState({
    name: '', age: '', gender: 'Female', last_seen_location: '', district: 'Bengaluru Urban', station: 'Indiranagar', clothing_description: ''
  });

  // Load Missing Persons Queue
  const loadMissingQueue = async () => {
    setMissingLoading(true);
    try {
      const res = await api.get('/api/field-ops/missing-persons/queue');
      setMissingQueue(res.queue || []);
    } catch (err) {
      console.error("Missing persons queue error:", err);
    } finally {
      setMissingLoading(false);
    }
  };

  useEffect(() => {
    loadMissingQueue();
  }, []);

  // Handle Voice-to-FIR Parsing
  const handleParseVoice = async (transcriptText) => {
    const text = transcriptText || voiceTranscript;
    if (!text.trim()) return;
    setVoiceLoading(true);
    try {
      const res = await api.post('/api/field-ops/voice-fir', { transcript: text, language: 'auto' });
      setStructuredFir(res.structured_fir);
      setSubmitSuccess(false);
    } catch (err) {
      console.error("Voice-to-FIR error:", err);
    } finally {
      setVoiceLoading(false);
    }
  };

  // Handle FIR PDF Download Trigger
  const handleDownloadPdf = async () => {
    if (!structuredFir) return;
    setDownloadingPdf(true);
    try {
      const response = await fetch('http://127.0.0.1:8000/api/field-ops/fir/download-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...structuredFir,
          status: 'OFFICIAL_REGISTERED_FIR'
        })
      });

      if (!response.ok) throw new Error("Failed to generate PDF");

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${structuredFir.fir_number}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error("PDF Download error:", err);
    } finally {
      setDownloadingPdf(false);
    }
  };

  // Handle OCR Extraction
  const handleExtractOcr = async (docText) => {
    const text = docText || ocrText;
    if (!text.trim()) return;
    setOcrLoading(true);
    try {
      const res = await api.post('/api/field-ops/documents/extract', { document_text: text });
      setExtractedDoc(res);
    } catch (err) {
      console.error("OCR extraction error:", err);
    } finally {
      setOcrLoading(false);
    }
  };

  // Submit New Missing Person Report
  const handleReportMissing = async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/field-ops/missing-persons/report', {
        ...newMissingForm,
        age: parseInt(newMissingForm.age, 10)
      });
      setShowReportModal(false);
      loadMissingQueue();
    } catch (err) {
      console.error("Report missing person error:", err);
    }
  };

  const sampleVoiceAudios = [
    {
      lang: 'English (En-IN)',
      text: "Two male suspects on a black Pulsar motorcycle stole a gold chain near Koramangala 5th Block at 8:30pm and fled towards HSR Layout."
    },
    {
      lang: 'Kannada (Kn-IN)',
      text: "ಇಂದಿರಾನಗರ 100ಫೀಟ್ ರಸ್ತೆಯಲ್ಲಿ ಇಬ್ಬರು ವ್ಯಕ್ತಿಗಳು ಸೈಬರ್ ಬ್ಯಾಂಕ್ ಖಾತೆಯಿಂದ ಕಳವು ಮಾಡಿದ್ದು, ಮೋಟಾರ್ ಸೈಕಲ್ ಮೇಲೆ ಪರಾರಿಯಾಗಿದ್ದಾರೆ."
    }
  ];

  const sampleOcrDocs = [
    {
      title: "Seizure Memo (Panchnama) #402",
      text: "POLICE SEIZURE MEMO: Recovered 1x iPhone 14 Pro, 2x KA License Plates, ₹45,000 INR from Suspect Arjun Rao near Whitefield Station Yard. Witness: Suresh Gowda."
    },
    {
      title: "Handwritten FIR Intake Form",
      text: "HANDWRITTEN FIR FORM: Complainant Deepak Naik reports robbery at MG Road junction. Knife threat by unknown assailant. Witness: Rajesh Paramesh."
    }
  ];

  return (
    <div className="h-full w-full flex flex-col bg-[#0a0e14] overflow-hidden font-sans text-slate-200 select-none">
      {/* Top Header & Frame Toggle */}
      <div className="bg-[#121824] border-b border-slate-800 p-3 z-30 flex flex-wrap items-center justify-between gap-3 shadow-xl backdrop-blur">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-emerald-950/60 border border-emerald-500/40 rounded-lg text-emerald-400">
            <Radio className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-mono text-sm font-bold tracking-wider text-slate-100 uppercase">
                Field Operations & Intake Suite
              </h2>
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-950/80 text-emerald-400 border border-emerald-500/30">
                Mobile Field Ready
              </span>
            </div>
            <p className="text-[11px] text-slate-400 font-mono">
              Multilingual Voice-to-FIR, OCR Document Extraction & Missing-Persons Triage
            </p>
          </div>
        </div>

        {/* Tab Selection */}
        <div className="flex items-center gap-2 font-mono text-xs">
          <div className="flex items-center gap-1 bg-[#0a0e14] p-1 rounded border border-slate-800">
            <button
              onClick={() => setActiveTab('voice')}
              className={`px-3 py-1 rounded transition font-bold flex items-center gap-1.5 ${
                activeTab === 'voice' ? 'bg-emerald-500 text-black' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Mic className="w-3.5 h-3.5" /> Voice-to-FIR
            </button>

            <button
              onClick={() => setActiveTab('ocr')}
              className={`px-3 py-1 rounded transition font-bold flex items-center gap-1.5 ${
                activeTab === 'ocr' ? 'bg-emerald-500 text-black' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <FileCheck className="w-3.5 h-3.5" /> OCR Document Scanner
            </button>

            <button
              onClick={() => setActiveTab('missing')}
              className={`px-3 py-1 rounded transition font-bold flex items-center gap-1.5 ${
                activeTab === 'missing' ? 'bg-emerald-500 text-black' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <UserX className="w-3.5 h-3.5" /> Missing Persons Triage ({missingQueue.length})
            </button>
          </div>

          <button
            onClick={() => setIsMobileFrame(!isMobileFrame)}
            className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
            title="Toggle Mobile Simulator Frame"
          >
            <Smartphone className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className={`flex-1 overflow-y-auto p-4 flex justify-center ${isMobileFrame ? 'bg-black/60 backdrop-blur' : ''}`}>
        <div className={`w-full ${isMobileFrame ? 'max-w-md bg-[#0a0e14] border-4 border-slate-700 rounded-[32px] p-4 shadow-2xl my-auto min-h-[750px] relative' : 'max-w-6xl'}`}>
          {isMobileFrame && (
            <div className="w-32 h-4 bg-slate-700 rounded-full mx-auto mb-4 flex items-center justify-center">
              <span className="w-3 h-3 rounded-full bg-slate-900 inline-block"></span>
            </div>
          )}

          {activeTab === 'voice' ? (
            /* Voice-to-FIR Sub-Module */
            <div className="space-y-4 font-mono">
              <div className="bg-[#121824] border border-slate-800 rounded-xl p-4 shadow-xl space-y-3">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <span className="font-bold text-slate-200 text-xs uppercase flex items-center gap-2">
                    <Mic className="w-4 h-4 text-emerald-400" /> Multilingual Audio Intake
                  </span>
                  <span className="text-[10px] text-slate-400">Kannada & English Supported</span>
                </div>

                {/* Sample Audio Prompts */}
                <div className="space-y-1.5">
                  <span className="text-[10px] text-slate-500 uppercase font-bold block">Select Audio Sample:</span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {sampleVoiceAudios.map((sa, i) => (
                      <button
                        key={i}
                        onClick={() => {
                          setVoiceTranscript(sa.text);
                          handleParseVoice(sa.text);
                        }}
                        className="p-2 rounded bg-[#0a0e14] hover:bg-slate-800 border border-slate-800 text-left text-xs transition"
                      >
                        <span className="text-emerald-400 font-bold text-[10px] block">{sa.lang}</span>
                        <span className="text-slate-300 text-[11px] line-clamp-2">{sa.text}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Mic Recorder Simulator */}
                <div className="bg-[#0a0e14] p-4 rounded-xl border border-slate-800 text-center space-y-3">
                  <button
                    onClick={() => {
                      setIsRecording(!isRecording);
                      if (!isRecording) {
                        setVoiceTranscript(sampleVoiceAudios[0].text);
                        handleParseVoice(sampleVoiceAudios[0].text);
                      }
                    }}
                    className={`w-16 h-16 rounded-full mx-auto flex items-center justify-center transition ${
                      isRecording 
                        ? 'bg-red-500 animate-ping text-white' 
                        : 'bg-emerald-950 border-2 border-emerald-500 text-emerald-400 hover:scale-105'
                    }`}
                  >
                    <Mic className="w-7 h-7" />
                  </button>
                  <p className="text-xs text-slate-400">
                    {isRecording ? 'Listening in Kannada/English...' : 'Tap mic to speak field report'}
                  </p>
                </div>

                {/* Transcript Input */}
                <div className="space-y-2">
                  <textarea
                    rows={3}
                    placeholder="Or type spoken report here..."
                    value={voiceTranscript}
                    onChange={(e) => setVoiceTranscript(e.target.value)}
                    className="w-full bg-[#0a0e14] border border-slate-700 rounded p-2.5 text-xs text-slate-200 focus:border-emerald-400 outline-none"
                  />
                  <button
                    onClick={() => handleParseVoice()}
                    disabled={!voiceTranscript.trim() || voiceLoading}
                    className="w-full py-2 rounded bg-emerald-500 text-black font-bold text-xs hover:bg-emerald-400 transition flex items-center justify-center gap-1.5"
                  >
                    {voiceLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                    Parse Voice into Digital FIR Draft
                  </button>
                </div>
              </div>

              {/* Structured FIR Draft Preview & Download Section */}
              {structuredFir && (
                <div className="bg-[#121824] border border-emerald-500/40 rounded-xl p-4 shadow-xl space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <div>
                      <span className="font-bold text-emerald-400 text-sm">{structuredFir.fir_number}</span>
                      <span className="text-xs text-slate-400 block">Status: {submitSuccess ? 'OFFICIAL_REGISTERED_FIR' : structuredFir.status}</span>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-500/40 text-xs font-bold">
                      Conf: {(structuredFir.ai_confidence_score * 100).toFixed(0)}%
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="bg-[#0a0e14] p-2 rounded border border-slate-800">
                      <span className="text-slate-500 text-[10px] block">Crime Type:</span>
                      <span className="text-slate-100 font-bold">{structuredFir.crime_type}</span>
                    </div>
                    <div className="bg-[#0a0e14] p-2 rounded border border-slate-800">
                      <span className="text-slate-500 text-[10px] block">Station & Beat:</span>
                      <span className="text-slate-100 font-bold">{structuredFir.station} ({structuredFir.beat})</span>
                    </div>
                    <div className="bg-[#0a0e14] p-2 rounded border border-slate-800 col-span-2">
                      <span className="text-slate-500 text-[10px] block">Suspect Description:</span>
                      <span className="text-amber-300 font-bold">{structuredFir.suspect_description}</span>
                    </div>
                  </div>

                  {/* Submission and PDF Download Action Buttons */}
                  <div className="space-y-2">
                    {!submitSuccess ? (
                      <button
                        onClick={() => setSubmitSuccess(true)}
                        className="w-full py-2 rounded bg-emerald-600 hover:bg-emerald-500 text-black font-bold text-xs transition flex items-center justify-center gap-1.5"
                      >
                        <CheckCircle2 className="w-4 h-4" /> Submit Official Digital FIR
                      </button>
                    ) : (
                      <div className="space-y-2">
                        <div className="p-3 bg-emerald-950/60 border border-emerald-500/40 rounded text-emerald-300 text-xs text-center font-bold">
                          ✅ Digital FIR Submitted Successfully! Broadcasted to Beat Command Map.
                        </div>

                        {/* Download FIR PDF Button */}
                        <button
                          onClick={handleDownloadPdf}
                          disabled={downloadingPdf}
                          className="w-full py-2.5 rounded bg-cyan-500 hover:bg-cyan-400 text-black font-bold text-xs transition flex items-center justify-center gap-2 shadow-lg shadow-cyan-950/50"
                        >
                          {downloadingPdf ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                          Download Official FIR PDF ({structuredFir.fir_number}.pdf)
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          ) : activeTab === 'ocr' ? (
            /* OCR Document Scanner Sub-Module */
            <div className="space-y-4 font-mono">
              <div className="bg-[#121824] border border-slate-800 rounded-xl p-4 shadow-xl space-y-3">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <span className="font-bold text-slate-200 text-xs uppercase flex items-center gap-2">
                    <FileCheck className="w-4 h-4 text-emerald-400" /> OCR Document Intelligence Scanner
                  </span>
                  <span className="text-[10px] text-slate-400">Handwritten FIRs & Seizure Memos</span>
                </div>

                {/* Sample Document Buttons */}
                <div className="space-y-1.5">
                  <span className="text-[10px] text-slate-500 uppercase font-bold block">Select Sample Document:</span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {sampleOcrDocs.map((doc, idx) => (
                      <button
                        key={idx}
                        onClick={() => {
                          setOcrText(doc.text);
                          handleExtractOcr(doc.text);
                        }}
                        className="p-2 rounded bg-[#0a0e14] hover:bg-slate-800 border border-slate-800 text-left text-xs transition"
                      >
                        <span className="text-emerald-400 font-bold text-[10px] block">{doc.title}</span>
                        <span className="text-slate-300 text-[11px] line-clamp-2">{doc.text}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <textarea
                  rows={4}
                  placeholder="Paste scanned document text or upload document..."
                  value={ocrText}
                  onChange={(e) => setOcrText(e.target.value)}
                  className="w-full bg-[#0a0e14] border border-slate-700 rounded p-2.5 text-xs text-slate-200 focus:border-emerald-400 outline-none"
                />

                <button
                  onClick={() => handleExtractOcr()}
                  disabled={!ocrText.trim() || ocrLoading}
                  className="w-full py-2 rounded bg-emerald-500 text-black font-bold text-xs hover:bg-emerald-400 transition flex items-center justify-center gap-1.5"
                >
                  {ocrLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                  Extract Structured Digital Form Fields
                </button>
              </div>

              {/* OCR Extracted Payload */}
              {extractedDoc && (
                <div className="bg-[#121824] border border-emerald-500/40 rounded-xl p-4 shadow-xl space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <div>
                      <span className="font-bold text-emerald-400 text-sm">{extractedDoc.document_type}</span>
                      <span className="text-xs text-slate-400 block">{extractedDoc.extracted_fields.form_id}</span>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-500/40 text-xs font-bold">
                      OCR Conf: {(extractedDoc.extracted_fields.ocr_confidence * 100).toFixed(0)}%
                    </span>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div className="bg-[#0a0e14] p-2.5 rounded border border-slate-800">
                      <span className="text-slate-500 text-[10px] block font-bold">Seized Items / Property:</span>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {extractedDoc.extracted_fields.seizure_items.map((item, i) => (
                          <span key={i} className="px-2 py-0.5 rounded bg-slate-800 text-slate-200 text-[11px]">
                            {item}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div className="bg-[#0a0e14] p-2 rounded border border-slate-800">
                        <span className="text-slate-500 text-[10px] block">Suspect Name:</span>
                        <span className="text-red-400 font-bold">{extractedDoc.extracted_fields.suspect_name}</span>
                      </div>
                      <div className="bg-[#0a0e14] p-2 rounded border border-slate-800">
                        <span className="text-slate-500 text-[10px] block">Witness:</span>
                        <span className="text-slate-200 font-bold">{extractedDoc.extracted_fields.witness_name}</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* Missing Persons Triage Queue Sub-Module */
            <div className="space-y-4 font-mono">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wider flex items-center gap-2">
                    <UserX className="w-4 h-4 text-emerald-400" /> Missing Persons Triage Queue
                  </h3>
                  <p className="text-xs text-slate-400">Risk-prioritized search queue for missing minors and seniors</p>
                </div>

                <button
                  onClick={() => setShowReportModal(true)}
                  className="px-3 py-1.5 rounded bg-emerald-500 text-black font-bold text-xs hover:bg-emerald-400 transition flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Report Missing Person
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {missingQueue.map((m) => (
                  <div key={m.id} className="bg-[#121824] border border-slate-800 rounded-xl p-4 shadow-xl space-y-2">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                      <div>
                        <span className="font-bold text-slate-100 text-sm">{m.name} ({m.age}y/o, {m.gender})</span>
                        <span className="text-[10px] text-slate-400 block">{m.station} ({m.district})</span>
                      </div>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        m.risk_level.includes('CRITICAL') ? 'bg-red-950 text-red-400 border border-red-500/40 animate-pulse' : 'bg-amber-950 text-amber-400 border border-amber-500/40'
                      }`}>
                        {m.risk_level}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                      <div className="bg-[#0a0e14] p-2 rounded border border-slate-800">
                        <span className="text-slate-500 text-[10px] block">Missing Duration:</span>
                        <span className="text-amber-400 font-bold">{m.missing_since_hours} Hours</span>
                      </div>
                      <div className="bg-[#0a0e14] p-2 rounded border border-slate-800">
                        <span className="text-slate-500 text-[10px] block">Vulnerability Index:</span>
                        <span className="text-emerald-400 font-bold">{m.vulnerability_score} / 100</span>
                      </div>
                    </div>

                    <div className="text-xs text-slate-300">
                      <span className="text-slate-500">Clothing:</span> {m.clothing_description}
                    </div>

                    <div className="text-[10px] text-cyan-400 font-bold bg-[#0a0e14] p-2 rounded border border-slate-800 flex items-center justify-between">
                      <span>🔗 Vector Match: {m.similar_case_match}</span>
                      <span className="text-emerald-400">{m.status}</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Report Missing Person Modal (With 31 Districts) */}
              {showReportModal && (
                <div className="fixed inset-0 bg-black/80 backdrop-blur z-50 flex items-center justify-center p-4">
                  <div className="bg-[#121824] border border-slate-800 rounded-xl p-5 w-full max-w-md space-y-4">
                    <h3 className="font-bold text-slate-100 text-sm uppercase">Report New Missing Person</h3>
                    <form onSubmit={handleReportMissing} className="space-y-3 text-xs">
                      <input
                        type="text"
                        placeholder="Full Name"
                        required
                        value={newMissingForm.name}
                        onChange={(e) => setNewMissingForm({...newMissingForm, name: e.target.value})}
                        className="w-full bg-[#0a0e14] border border-slate-700 rounded p-2 text-slate-100"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="number"
                          placeholder="Age"
                          required
                          value={newMissingForm.age}
                          onChange={(e) => setNewMissingForm({...newMissingForm, age: e.target.value})}
                          className="bg-[#0a0e14] border border-slate-700 rounded p-2 text-slate-100"
                        />
                        <select
                          value={newMissingForm.gender}
                          onChange={(e) => setNewMissingForm({...newMissingForm, gender: e.target.value})}
                          className="bg-[#0a0e14] border border-slate-700 rounded p-2 text-slate-100"
                        >
                          <option value="Female">Female</option>
                          <option value="Male">Male</option>
                        </select>
                      </div>

                      {/* District Dropdown (All 31 Karnataka Districts) */}
                      <select
                        value={newMissingForm.district}
                        onChange={(e) => setNewMissingForm({...newMissingForm, district: e.target.value})}
                        className="w-full bg-[#0a0e14] border border-slate-700 rounded p-2 text-slate-100"
                      >
                        {KARNATAKA_DISTRICTS.map(d => (
                          <option key={d} value={d}>{d}</option>
                        ))}
                      </select>

                      <input
                        type="text"
                        placeholder="Last Seen Location"
                        required
                        value={newMissingForm.last_seen_location}
                        onChange={(e) => setNewMissingForm({...newMissingForm, last_seen_location: e.target.value})}
                        className="w-full bg-[#0a0e14] border border-slate-700 rounded p-2 text-slate-100"
                      />
                      <textarea
                        rows={2}
                        placeholder="Clothing & Appearance Description"
                        value={newMissingForm.clothing_description}
                        onChange={(e) => setNewMissingForm({...newMissingForm, clothing_description: e.target.value})}
                        className="w-full bg-[#0a0e14] border border-slate-700 rounded p-2 text-slate-100"
                      />
                      <div className="flex justify-end gap-2 pt-2">
                        <button
                          type="button"
                          onClick={() => setShowReportModal(false)}
                          className="px-3 py-1.5 rounded bg-slate-800 text-slate-300"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="px-4 py-1.5 rounded bg-emerald-500 text-black font-bold"
                        >
                          Submit Report
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
