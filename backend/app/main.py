from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.database import Base, engine
from app.routers import auth, teams, tasks, messages

Base.metadata.create_all(bind=engine)

app = FastAPI(title="TaskFlow MVP API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(HTTPException)
async def api_error_handler(request: Request, exc: HTTPException):
    """Unwrap ApiError's { error: {...} } detail to the top level of the response."""
    body = exc.detail if isinstance(exc.detail, dict) and "error" in exc.detail else {"error": {"code": "ERROR", "message": str(exc.detail)}}
    return JSONResponse(status_code=exc.status_code, content=body)

app.include_router(auth.router)
app.include_router(teams.router)
app.include_router(tasks.router)
app.include_router(messages.router)


@app.get("/health")
def health():
    return {"status": "ok"}
