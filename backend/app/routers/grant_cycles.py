import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user, require_role
from app.models.user import User
from app.schemas.common import PaginatedResponse
from app.schemas.grant_cycle import GrantCycleCreate, GrantCycleResponse, GrantCycleUpdate
from app.services import grant_cycle_service

router = APIRouter(prefix="/api/v1/grant-cycles", tags=["grant-cycles"])


@router.post(
    "/",
    response_model=GrantCycleResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_grant_cycle(
    cycle_data: GrantCycleCreate,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(require_role(["program_manager"]))],
) -> GrantCycleResponse:
    """Create a new grant cycle."""
    cycle = await grant_cycle_service.create_cycle(db, cycle_data, current_user.id)
    return GrantCycleResponse.model_validate(cycle)


@router.put("/{cycle_id}", response_model=GrantCycleResponse)
async def update_grant_cycle(
    cycle_id: uuid.UUID,
    cycle_data: GrantCycleUpdate,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(require_role(["program_manager"]))],
) -> GrantCycleResponse:
    """Update an existing grant cycle."""
    cycle = await grant_cycle_service.update_cycle(db, cycle_id, cycle_data)
    return GrantCycleResponse.model_validate(cycle)


@router.get("/{cycle_id}", response_model=GrantCycleResponse)
async def get_grant_cycle(
    cycle_id: uuid.UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> GrantCycleResponse:
    """Retrieve a single grant cycle by ID."""
    cycle = await grant_cycle_service.get_cycle(db, cycle_id)
    return GrantCycleResponse.model_validate(cycle)


@router.get("/", response_model=PaginatedResponse[GrantCycleResponse])
async def list_grant_cycles(
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
    page: int = Query(1, ge=1, description="Page number"),
    page_size: int = Query(20, ge=1, le=100, description="Items per page"),
) -> PaginatedResponse[GrantCycleResponse]:
    """Return a paginated list of grant cycles."""
    items, total = await grant_cycle_service.list_cycles(db, page, page_size)
    return PaginatedResponse[GrantCycleResponse](
        items=[GrantCycleResponse.model_validate(c) for c in items],
        total=total,
        page=page,
        page_size=page_size,
    )
