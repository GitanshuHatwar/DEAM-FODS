# Configures the FastAPI application, CORS middleware, exception handlers, health checks, and API routers.
import asyncio
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.exceptions import RequestValidationError, HTTPException
from fastapi.responses import JSONResponse

from app.config import settings
from app.errors import validation_exception_handler, http_exception_handler
from app.routers import auth, assets, tickets, rfid, admin_users, admin_scanners, admin_audit

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Capture the event loop for the SSE publisher (single worker assumption)
    from app.services.events import set_loop

    set_loop(asyncio.get_running_loop())
    logger.info("DEAM backend started")
    yield
    logger.info("DEAM backend shutting down")


app = FastAPI(
    title="DEAM Industrial Ticketing API",
    description="Industrial Ticketing + AI Triage + RFID Tap System",
    version="1.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_origin_regex=settings.cors_origin_regex,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.add_exception_handler(RequestValidationError, validation_exception_handler)
app.add_exception_handler(HTTPException, http_exception_handler)


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    logger.exception("Unhandled error on %s %s", request.method, request.url.path)
    return JSONResponse(
        status_code=500,
        content={"error": {"code": "internal_error", "message": str(exc)}},
    )

# Routers
app.include_router(auth.router, tags=["Auth"])
app.include_router(assets.router, prefix="/assets", tags=["Assets"])
app.include_router(tickets.router, prefix="/tickets", tags=["Tickets"])
app.include_router(rfid.router, prefix="/rfid", tags=["RFID"])
app.include_router(admin_users.router, prefix="/admin/users", tags=["Admin: Users"])
app.include_router(admin_scanners.router, prefix="/admin/scanners", tags=["Admin: Scanners"])
app.include_router(admin_audit.router, prefix="/admin/audit-log", tags=["Admin: Audit"])


@app.get("/", tags=["Health"])
def root():
    return {
        "service": "DEAM Industrial Ticketing API",
        "status": "ok",
        "health": "/health",
        "docs": "/docs",
    }


@app.api_route("/health", methods=["GET", "HEAD"], tags=["Health"])
def health():
    return {"status": "ok"}
