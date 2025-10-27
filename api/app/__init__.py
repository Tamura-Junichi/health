from fastapi import FastAPI
from pydantic import BaseModel
from fastapi.middleware.cors import CORSMiddleware
from pathlib import Path
import json
from datetime import datetime

app = FastAPI()

# CORS（フロントのURLを許可）
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 保存先（簡易）：api/app/data.json に追記
DATA_FILE = Path(__file__).parent / "data.json"
if not DATA_FILE.exists():
    DATA_FILE.write_text("[]", encoding="utf-8")

class HealthData(BaseModel):
    date: str
    steps: int
    calories: int

@app.get("/")
def root():
    return {"ok": True, "message": "Health API is running"}

@app.post("/save_health_data")
def save_health_data(data: HealthData):
    # 既存読み込み
    items = json.loads(DATA_FILE.read_text(encoding="utf-8"))
    # ISO形式チェックが甘い場合にサーバ側でも入れておく
    payload = data.dict()
    if not payload.get("date"):
        payload["date"] = datetime.utcnow().isoformat()

    items.append(payload)
    DATA_FILE.write_text(json.dumps(items, ensure_ascii=False, indent=2), encoding="utf-8")
    return {"message": "Data saved successfully", "data": payload}

@app.get("/health_data")
def list_health_data():
    items = json.loads(DATA_FILE.read_text(encoding="utf-8"))
    return {"items": items}

