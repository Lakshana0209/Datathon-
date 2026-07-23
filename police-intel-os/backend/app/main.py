import asyncio
import random
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from app.routers import health, command_map, predictions, network, copilot, field_ops, patrol, alerts, governance
from app.database import Base, engine
from app.routers.command_map import MOCK_PATROL_UNITS

# Create tables if they do not exist
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Karnataka AI Police Intelligence OS Backend",
    description="Mission Control API & Realtime Stream Server",
    version="1.0.0"
)

# CORS configuration for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(health.router)
app.include_router(command_map.router)
app.include_router(predictions.router)
app.include_router(network.router)
app.include_router(copilot.router)
app.include_router(field_ops.router)
app.include_router(patrol.router)
app.include_router(alerts.router)
app.include_router(governance.router)

# Realtime Connection & Telemetry Broadcast Manager
class ConnectionManager:
    def __init__(self):
        self.active_connections: list[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)

    async def broadcast(self, message: dict):
        for connection in self.active_connections:
            try:
                await connection.send_json(message)
            except Exception:
                pass

manager = ConnectionManager()

# Background task simulating patrol vehicle telemetry updates
async def simulate_patrol_telemetry():
    while True:
        await asyncio.sleep(2.5)
        if manager.active_connections:
            # Simulate slight GPS position drift for moving patrol units
            for unit in MOCK_PATROL_UNITS:
                if unit["status"] != "STATIONARY":
                    unit["lat"] = round(unit["lat"] + random.uniform(-0.0008, 0.0008), 5)
                    unit["lng"] = round(unit["lng"] + random.uniform(-0.0008, 0.0008), 5)
                    unit["speed_kmh"] = max(10, min(60, unit["speed_kmh"] + random.randint(-4, 4)))
                    unit["heading"] = (unit["heading"] + random.randint(-15, 15)) % 360

            payload = {
                "event": "patrol_telemetry_update",
                "timestamp": asyncio.get_event_loop().time(),
                "patrols": MOCK_PATROL_UNITS
            }
            await manager.broadcast(payload)

@app.on_event("startup")
async def startup_event():
    asyncio.create_task(simulate_patrol_telemetry())

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        await websocket.send_json({
            "event": "connected",
            "message": "Connected to Karnataka AI Police Digital Twin Live Stream"
        })
        while True:
            data = await websocket.receive_text()
            await websocket.send_json({"event": "ack", "received": data})
    except WebSocketDisconnect:
        manager.disconnect(websocket)

@app.get("/")
def root():
    return {
        "message": "Karnataka AI Police Intelligence OS — Operational Backend",
        "docs": "/docs",
        "health": "/health",
        "command_map": "/api/command-map/crimes",
        "predictions": "/api/predictions/risk-map",
        "network": "/api/network/graph",
        "copilot": "/api/copilot/cases",
        "field_ops": "/api/field-ops/missing-persons/queue",
        "patrol": "/api/patrol/roster/today",
        "alerts": "/api/alerts/active",
        "governance": "/api/governance/models/drift"
    }
