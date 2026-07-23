# Karnataka AI Police Intelligence OS (`police-intel-os`)

A mission-critical AI-driven Command & Intelligence OS built for Karnataka Police intelligence, predictive policing, entity network analysis, automated dispatch, and live operational monitoring.

---

## 🏗 Tech Stack

- **Frontend**: React 18, Vite, Tailwind CSS, Leaflet (`react-leaflet`), Recharts, `react-force-graph-2d`, Framer Motion, Lucide Icons.
- **Backend**: Python 3.10+, FastAPI, Uvicorn, SQLAlchemy (SQLite ORM setup, ready for PostgreSQL/Supabase), WebSockets.
- **Data & Analytics**: NetworkX (Graph Analysis), Scikit-Learn, XGBoost, SHAP (Explainable AI), Sentence-Transformers (Local Embeddings).
- **LLM/RAG Integration**: Anthropic Claude API stub with in-memory Cosine Similarity.

---

## 📁 Project Structure

```
police-intel-os/
├── frontend/
│   ├── src/
│   │   ├── components/       # Shared UI components (map, charts, graph, chat)
│   │   ├── modules/          # Core operational modules (command-map, predictions, network, copilot, field-ops, patrol, alerts, governance)
│   │   ├── lib/               # API client (axios/fetch), WebSocket stream client
│   │   ├── App.jsx            # Mission control dashboard wrapper
│   │   ├── main.jsx
│   │   └── index.css          # Dark command-center theme & custom typography
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   ├── vite.config.js
│   ├── .env.example
│   └── package.json
├── backend/
│   ├── app/
│   │   ├── models/            # SQLAlchemy database models (Crime, Entity, Relationship, Alert, Case)
│   │   ├── routers/          # FastAPI routers per module
│   │   ├── ml/                # Predictive models & SHAP explainability
│   │   ├── graph/             # NetworkX relationship & link analysis
│   │   ├── rag/                # Semantic embeddings & LLM assistant client
│   │   ├── websocket/         # Real-time WebSocket connection manager
│   │   ├── seed_data/          # Synthetic data seeder (Bengaluru & Karnataka districts)
│   │   ├── database.py        # SQLite / SQLAlchemy connection session
│   │   └── main.py            # FastAPI entry point & CORS
│   ├── requirements.txt
│   └── .env.example
├── README.md
└── .gitignore
```

---

## ⚡ Quick Start Instructions

### 1. Backend Setup

```bash
# Navigate to backend directory
cd backend

# Create & activate a virtual environment
python -m venv venv
# On Windows:
venv\Scripts\activate
# On Linux/macOS:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Copy environment variables
cp .env.example .env

# Run the synthetic data seeder script (~200 realistic records)
python -m app.seed_data.seed

# Start the FastAPI backend server
uvicorn app.main:app --reload --port 8000
```
Backend API will be running at `http://localhost:8000` with Swagger docs available at `http://localhost:8000/docs` and Health endpoint at `http://localhost:8000/health`.

---

### 2. Frontend Setup

```bash
# Navigate to frontend directory
cd frontend

# Install Node dependencies
npm install

# Copy environment variables
cp .env.example .env

# Run Vite dev server
npm run dev
```
Frontend App will be running at `http://localhost:5173`.

---

## 🗄 Database Schema

1. **Crime**: `id`, `type`, `lat`, `lng`, `timestamp`, `district`, `station`, `severity` (low/medium/high), `status` (open/closed).
2. **Entity**: `id`, `type` (person/vehicle/phone/account), `name`, `metadata_json`.
3. **Relationship**: `id`, `source_entity_id`, `target_entity_id`, `relationship_type`, `weight`, `timestamp`.
4. **Alert**: `id`, `type`, `severity`, `district`, `station`, `message`, `confidence_score`, `top_factors_json`, `status`, `created_at`.
5. **Case**: `id`, `crime_id`, `narrative_text`, `status`, `assigned_officer`, `created_at`.
