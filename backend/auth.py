import os
from datetime import datetime, timedelta

import jwt
from fastapi import APIRouter, Depends, HTTPException, Header
from passlib.hash import bcrypt
from pydantic import BaseModel
from sqlalchemy.orm import Session

from .db import get_db
from .models import User

SECRET = os.getenv("SECRET_KEY", "dev-secret")
router = APIRouter(prefix="/auth", tags=["auth"])

class Creds(BaseModel):
    email: str
    password: str
    name: str = ""

def make_token(user_id: int) -> str:
    payload = {"sub": str(user_id), "exp": datetime.utcnow() + timedelta(days=90)}
    return jwt.encode(payload, SECRET, algorithm="HS256")

def get_current_user(authorization: str = Header(""), db: Session = Depends(get_db)) -> User:
    user = None
    try:
        token = authorization.replace("Bearer ", "").strip()
        data = jwt.decode(token, SECRET, algorithms=["HS256"])
        user = db.get(User, int(data["sub"]))
    except Exception:
        user = None
    if not user:
        raise HTTPException(401, "not logged in")
    return user

@router.post("/signup")
def signup(c: Creds, db: Session = Depends(get_db)):
    email = c.email.strip().lower()
    if "@" not in email:
        raise HTTPException(400, "that doesn't look like an email")
    if len(c.password) < 8:
        raise HTTPException(400, "password needs at least 8 characters")
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(400, "email already registered, try logging in")
    user = User(email=email, password_hash=bcrypt.hash(c.password), name=c.name.strip())
    db.add(user)
    db.commit()
    return {"token": make_token(user.id), "name": user.name, "email": user.email}

@router.post("/login")
def login(c: Creds, db: Session = Depends(get_db)):
    email = c.email.strip().lower()
    user = db.query(User).filter(User.email == email).first()
    if not user or not bcrypt.verify(c.password, user.password_hash):
        raise HTTPException(401, "wrong email or password")
    return {"token": make_token(user.id), "name": user.name, "email": user.email}