import json
import os

from fastapi import APIRouter, Depends
from pydantic import BaseModel

from .auth import get_current_user

router = APIRouter(prefix="/api", tags=["grade"])

KEY = os.getenv("ANTHROPIC_API_KEY", "").strip()
MODEL = "claude-haiku-5-5"

class GradeIn(BaseModel):
    prompt: str
    rubric: list[str]
    answer: str

INSTRUCTIONS = """You are grading a short explanation written by a complete beginner learning to code, inside a learning app.
They were asked: {prompt}
A good answer covers these points: {rubric}
Their answer: {answer}

Grade kindly. Reply with ONLY a JSON object, no other text:
{{"feedback": "one warm specific sentence about what they got right, then if something from the rubric is missing, one short sentence starting with 'One thing missing:' in simple words", "score": a number 1 to 10}}

Rules: never mock, never lecture, score 8-10 if they covered the rubric in their own words, 5-7 if partly, below 5 only if they wrote something unrelated. Simple english, no jargon."""

@router.post("/grade")
def grade(g: GradeIn, user=Depends(get_current_user)):
    if not KEY:
        return {"available": False, "feedback": "Grading is off for now, but writing it in your own words is the part that matters. Saved.", "score": None}
    import anthropic
    client = anthropic.Anthropic(api_key=KEY)
    content = INSTRUCTIONS.format(prompt=g.prompt[:500], rubric="; ".join(g.rubric)[:500], answer=g.answer[:2000])
    try:
        msg = client.messages.create(model=MODEL, max_tokens=300, messages=[{"role": "user", "content": content}])
        text = msg.content[0].text
        data = json.loads(text[text.find("{"): text.rfind("}") + 1])
        return {"available": True, "feedback": str(data.get("feedback", ""))[:400], "score": data.get("score")}
    except Exception:
        return {"available": True, "feedback": "Could not grade right now, but your explanation is saved. Keep going.", "score": None}