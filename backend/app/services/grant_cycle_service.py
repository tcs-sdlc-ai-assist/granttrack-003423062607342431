import uuid

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.exceptions import NotFoundError
from app.models.grant_cycle import GrantCycle
from app.schemas.grant_cycle import GrantCycleCreate, GrantCycleUpdate


async def create_cycle(
    db: AsyncSession, cycle_data: GrantCycleCreate, created_by: uuid.UUID
) -> GrantCycle:
    """Create a new grant cycle."""
    cycle = GrantCycle(
        **cycle_data.model_dump(),
        created_by=created_by,
    )
    db.add(cycle)
    await db.flush()
    await db.refresh(cycle)
    return cycle


async def update_cycle(
    db: AsyncSession, cycle_id: uuid.UUID, cycle_data: GrantCycleUpdate
) -> GrantCycle:
    """Update an existing grant cycle. Only non-None fields are changed."""
    result = await db.execute(select(GrantCycle).where(GrantCycle.id == cycle_id))
    cycle = result.scalar_one_or_none()
    if cycle is None:
        raise NotFoundError("Grant cycle not found")

    update_fields = cycle_data.model_dump(exclude_unset=True)
    for field, value in update_fields.items():
        setattr(cycle, field, value)

    await db.flush()
    await db.refresh(cycle)
    return cycle


async def get_cycle(db: AsyncSession, cycle_id: uuid.UUID) -> GrantCycle:
    """Retrieve a grant cycle by its primary key."""
    result = await db.execute(select(GrantCycle).where(GrantCycle.id == cycle_id))
    cycle = result.scalar_one_or_none()
    if cycle is None:
        raise NotFoundError("Grant cycle not found")
    return cycle


async def list_cycles(
    db: AsyncSession, page: int = 1, page_size: int = 20
) -> tuple[list[GrantCycle], int]:
    """Return a paginated list of grant cycles and the total count."""
    offset = (page - 1) * page_size

    count_result = await db.execute(select(func.count()).select_from(GrantCycle))
    total = count_result.scalar_one()

    items_result = await db.execute(
        select(GrantCycle).offset(offset).limit(page_size)
    )
    items = list(items_result.scalars().all())

    return items, total
