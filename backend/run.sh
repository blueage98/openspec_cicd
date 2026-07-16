#!/bin/sh
# Local dev server. Uses DATABASE_URL if set, else sqlite:///./taskflow.db
uvicorn app.main:app --reload --port 8000
