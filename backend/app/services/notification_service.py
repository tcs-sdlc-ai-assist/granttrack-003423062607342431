import uuid

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.exceptions import NotFoundError
from app.models.notification import Notification
from app.schemas.notification import NotificationSendRequest


async def send_notification(
    db: AsyncSession,
    request: NotificationSendRequest,
) -> Notification:
    """Create and persist a new notification."""
    notification = Notification(
        user_id=request.user_id,
        event_type=request.event_type,
        message=request.message,
        related_entity_id=request.related_entity_id,
    )
    db.add(notification)
    await db.flush()
    await db.refresh(notification)
    return notification


async def list_notifications(
    db: AsyncSession,
    user_id: uuid.UUID,
    page: int = 1,
    page_size: int = 20,
) -> tuple[list[Notification], int]:
    """Return paginated notifications for a user, ordered by newest first."""
    # Total count
    count_result = await db.execute(
        select(func.count()).select_from(Notification).where(
            Notification.user_id == user_id
        )
    )
    total = count_result.scalar_one()

    # Paginated items
    offset = (page - 1) * page_size
    items_result = await db.execute(
        select(Notification)
        .where(Notification.user_id == user_id)
        .order_by(Notification.created_at.desc())
        .offset(offset)
        .limit(page_size)
    )
    items = list(items_result.scalars().all())

    return items, total


async def mark_read(
    db: AsyncSession,
    notification_id: uuid.UUID,
) -> Notification:
    """Mark a notification as read."""
    result = await db.execute(
        select(Notification).where(Notification.id == notification_id)
    )
    notification = result.scalar_one_or_none()
    if notification is None:
        raise NotFoundError("Notification not found")

    notification.is_read = True
    await db.flush()
    await db.refresh(notification)
    return notification
