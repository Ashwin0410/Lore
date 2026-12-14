# Lore (working title)

A scroll-to-learn app. A vertical feed of micro lessons that takes someone from zero in math and programming to real ML, DL and RL knowledge, entirely on a phone. Drag and drop practice, guided projects, badges, stars and trophies. Make every scroll count.

## What this repo is

- FastAPI backend serving the API and the frontend
- Vanilla JS frontend, phone first, installable to the home screen
- Postgres for users, progress and event logging
- Course content as static JSON files, generated against a fixed card schema and verified by executing every piece of code before shipping

## Stack

- Python 3.11+, FastAPI, SQLAlchemy, Postgres
- Frontend: plain HTML, CSS, JS. No framework.
- Hosting: Render (one web service plus one Postgres)
- Anthropic API used for exactly one endpoint: grading typed explainer answers

## Folder layout

- backend/ : FastAPI app (auth, api, grading, models)
- frontend/ : the app itself (feed, cards, practice, projects, path, profile)
- content/courses/ : one JSON file per course
- tools/ : course verifier
- notebooks/ : retention analysis later

## Run locally

1. python -m venv venv
2. venv\Scripts\activate (Windows) or source venv/bin/activate
3. pip install -r requirements.txt
4. copy .env.example to .env and fill it
5. uvicorn backend.main:app --reload
6. open http://localhost:8000

Without a DATABASE_URL it falls back to a local sqlite file, so it runs with zero setup for development.

## Deploy on Render

1. Push this repo to GitHub
2. Render: New Blueprint, pick the repo. render.yaml creates the web service and the Postgres.
3. Set env vars on the web service: SECRET_KEY (any long random string), ANTHROPIC_API_KEY (optional, grading stays off without it). DATABASE_URL comes from Render automatically.
4. Open the URL on your phone, add to home screen, sign up.

Free tier note: the server sleeps when idle, first open of the day takes around 30 seconds.

## Env vars

- DATABASE_URL : Postgres connection string (Render sets this)
- SECRET_KEY : signs login tokens
- ANTHROPIC_API_KEY : optional, enables explainer grading

## Rules this project lives by

- Content is verified by execution, never trusted
- One move per step, nothing skipped
- Drag and drop only, no typing code on a phone
- Cute wrapper, serious content
- Honest claims only

Full spec, curriculum, card schema and build plan live in the Claude project docs.