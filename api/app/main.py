# api/app/main.py
from fastapi import FastAPI
from pydantic import BaseModel, conint
from fastapi.middleware.cors import CORSMiddleware
from pathlib import Path
import json
from datetime import datetime

app = FastAPI()

# CORS（フロントから呼べるように許可）
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DATA_FILE = Path(__file__).parent / "data.json"
if not DATA_FILE.exists():
    DATA_FILE.write_text("[]", encoding="utf-8")

# 0を禁止（>0）
class HealthData(BaseModel):
    date: str
    steps: conint(gt=0)
    calories: conint(gt=0)

@app.get("/")
def root():
    return {"ok": True, "message": "Health API is running"}

@app.post("/save_health_data")
def save_health_data(data: HealthData):
    items = json.loads(DATA_FILE.read_text(encoding="utf-8"))
    payload = data.model_dump()
    if not payload.get("date"):
        payload["date"] = datetime.utcnow().isoformat()
    items.append(payload)
    DATA_FILE.write_text(json.dumps(items, ensure_ascii=False, indent=2), encoding="utf-8")
    return {"message": "Data saved successfully", "data": payload}

@app.get("/health_data")
def list_health_data():
    items = json.loads(DATA_FILE.read_text(encoding="utf-8"))
    return {"items": items}
