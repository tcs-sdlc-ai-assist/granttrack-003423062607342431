from fastapi import APIRouter

router = APIRouter(prefix="/api/v1", tags=["health"])


@router.get("/health", status_code=200)
async def health_check() -> dict[str, str]:
    """Return service health status."""
    return {"status": "healthy", "version": "1.0.0"}
