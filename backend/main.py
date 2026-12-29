"""The server only stores public plans. Student records stay on their device."""
from contextlib import closing
import json
import os
from pathlib import Path
import sqlite3
from typing import Annotated, Literal

from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, ConfigDict, Field

from .forecast import simulate

ROOT = Path(__file__).resolve().parents[1]
DB = os.getenv("SWIPEWISE_DB", str(ROOT / "plans.sqlite3"))
app = FastAPI(title="SwipeWise", version="1.0")

def seed(path):
    catalog = json.loads((ROOT / "data/plans.json").read_text())
    with closing(sqlite3.connect(path)) as conn, conn:
        conn.execute("CREATE TABLE IF NOT EXISTS plans (id TEXT PRIMARY KEY, first_year INTEGER, details TEXT)")
        conn.execute("DELETE FROM plans")
        conn.executemany("INSERT INTO plans VALUES (?,?,?)",
                         [(p["id"], p["first"], json.dumps(p)) for p in catalog])

seed(DB)

@app.get("/api/plans")
def plans(group: Literal["first", "returning", "barnard"] | None = None):
    with closing(sqlite3.connect(DB)) as conn:
        rows = conn.execute("SELECT details FROM plans ORDER BY rowid")
        result = [json.loads(item) for item, in rows]
        def audience(plan):
            if plan["barnard"]:
                return "barnard"
            return "first" if plan["first"] else "returning"
        return [p for p in result if group is None or audience(p) == group]

class Scenario(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    plan: str = Field(min_length=1, max_length=10)
    swipes: int = Field(ge=0, le=1000)
    daily: list[Annotated[float, Field(ge=0, le=4, allow_inf_nan=False)]] = Field(min_length=1, max_length=150)

@app.post("/api/forecast")
def forecast(s: Scenario):
    with closing(sqlite3.connect(DB)) as conn:
        row = conn.execute("SELECT details FROM plans WHERE id=?", (s.plan,)).fetchone()
    if not row:
        raise HTTPException(404, "Unknown plan")
    plan = json.loads(row[0])
    if not plan["meals"]:
        raise HTTPException(422, "Points-only plans do not use swipe forecasts")
    if plan["weekly"] and (len(s.daily) > 7 or s.swipes > plan["meals"]):
        raise HTTPException(422, "Use the remaining part of one week")
    return simulate(s.swipes, s.daily)

app.mount("/", StaticFiles(directory=ROOT / "frontend/dist", html=True, check_dir=False), name="web")
