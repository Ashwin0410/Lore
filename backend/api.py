import json
from datetime import datetime, date, timedelta
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from .db import get_db
from .models import User, Progress, Attempt, Event
from .auth import get_current_user

router = APIRouter(prefix="/api", tags=["api"])

COURSES_DIR = Path(__file__).resolve().parents[1] / "content" / "courses"
STAR_TARGETS = {1: 10, 2: 25, 3: 50, 4: 40, 5: 30}

def load_courses():
    out = {}
    for f in sorted(COURSES_DIR.glob("*.json")):
        c = json.loads(f.read_text(encoding="utf-8"))
        out[c["course"]["id"]] = c
    return out

COURSES = load_courses()

def get_progress(db, user_id, course_id):
    p = db.query(Progress).filter_by(user_id=user_id, course_id=course_id).first()
    if not p:
        p = Progress(user_id=user_id, course_id=course_id, star_progress={})
        db.add(p)
        db.commit()
    return p

@router.get("/courses")
def list_courses(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    mine = {p.course_id: p for p in db.query(Progress).filter_by(user_id=user.id).all()}
    out = []
    for cid, c in COURSES.items():
        h = c["course"]
        p = mine.get(cid)
        out.append({
            "id": cid,
            "number": h["number"],
            "title": h["title"],
            "part": h.get("part", ""),
            "channel": h["channel"],
            "tag": h.get("tag", "CORE"),
            "minutes": h.get("minutes", 30),
            "concepts": len(h.get("concepts", [])),
            "total_cards": len(c.get("feed", [])),
            "card_index": p.card_index if p else 0,
            "completed": p.completed if p else False,
            "stars": p.stars if p else 0,
            "trophy": p.trophy if p else 0,
        })
    out.sort(key=lambda x: x["number"])
    return out

@router.get("/courses/{course_id}")
def get_course(course_id: str, user: User = Depends(get_current_user)):
    if course_id not in COURSES:
        raise HTTPException(404, "no such course")
    return COURSES[course_id]

class ProgressIn(BaseModel):
    card_index: int = 0
    completed: bool = False
    trophy: int | None = None

@router.put("/progress/{course_id}")
def save_progress(course_id: str, body: ProgressIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    p = get_progress(db, user.id, course_id)
    p.card_index = max(p.card_index, body.card_index)
    newly_completed = body.completed and not p.completed
    if body.completed:
        p.completed = True
    if body.trophy is not None:
        p.trophy = max(p.trophy, min(body.trophy, 3))
    db.commit()
    return {"completed": p.completed, "newly_completed": newly_completed, "card_index": p.card_index, "stars": p.stars, "trophy": p.trophy}

class AttemptIn(BaseModel):
    course_id: str
    card_id: str
    correct: bool
    context: str = "feed"

@router.post("/attempt")
def record_attempt(a: AttemptIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    db.add(Attempt(user_id=user.id, course_id=a.course_id, card_id=a.card_id, correct=a.correct, context=a.context))
    p = get_progress(db, user.id, a.course_id)
    star_earned = 0
    if a.context == "practice" and a.correct and p.stars < 5:
        sp = dict(p.star_progress or {})
        sp["correct"] = sp.get("correct", 0) + 1
        days = set(sp.get("days", []))
        days.add(date.today().isoformat())
        sp["days"] = sorted(days)
        next_star = p.stars + 1
        target = STAR_TARGETS[next_star]
        days_ok = len(sp["days"]) >= 3 if next_star == 5 else True
        if sp["correct"] >= target and days_ok:
            p.stars = next_star
            star_earned = next_star
            sp = {}
        p.star_progress = sp
    db.commit()
    nxt = p.stars + 1
    return {
        "stars": p.stars,
        "star_earned": star_earned,
        "star_correct": (p.star_progress or {}).get("correct", 0),
        "star_target": STAR_TARGETS.get(nxt, 0),
        "star_days": len((p.star_progress or {}).get("days", [])),
    }

class EventIn(BaseModel):
    type: str
    payload: dict = {}

@router.post("/events")
def record_events(events: list[EventIn], user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    for e in events[:100]:
        db.add(Event(user_id=user.id, type=e.type, payload=e.payload))
    db.commit()
    return {"saved": min(len(events), 100)}

def streak_days(db, user_id):
    rows = db.query(Event.ts).filter(Event.user_id == user_id).all()
    days = {r[0].date() for r in rows}
    if not days:
        return 0
    d = date.today()
    if d not in days:
        d = d - timedelta(days=1)
        if d not in days:
            return 0
    n = 0
    while d in days:
        n += 1
        d = d - timedelta(days=1)
    return n

@router.get("/me")
def me(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    plist = db.query(Progress).filter_by(user_id=user.id).all()
    badges = [p.course_id for p in plist if p.completed]
    return {
        "name": user.name,
        "email": user.email,
        "streak": streak_days(db, user.id),
        "badges": badges,
        "sheets": badges,
        "stars": {p.course_id: p.stars for p in plist},
        "trophies": {p.course_id: p.trophy for p in plist if p.trophy > 0},
        "courses_done": len(badges),
    }