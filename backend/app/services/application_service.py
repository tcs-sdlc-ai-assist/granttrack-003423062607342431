import uuid
from datetime import datetime, timezone

from sqlalchemy import and_, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.exceptions import NotFoundError, ValidationError
from app.models.application import Application
from app.models.application_version import ApplicationVersion
from app.models.grant_cycle import GrantCycle
from app.schemas.application import ApplicationDraftCreate
from app.services.eligibility_service import validate_completeness, validate_eligibility


async def save_draft(
    db: AsyncSession, applicant_id: uuid.UUID, draft_data: ApplicationDraftCreate
) -> Application:
    """Upsert a draft application.

    If a draft already exists for the (applicant_id, cycle_id, version=1,
    status='draft') combination it is updated; otherwise a new row is created.
    """
    result = await db.execute(
        select(Application).where(
            and_(
                Application.applicant_id == applicant_id,
                Application.cycle_id == draft_data.cycle_id,
                Application.version == 1,
                Application.status == "draft",
            )
        )
    )
    application = result.scalar_one_or_none()

    if application is not None:
        application.application_data = draft_data.application_data
        application.attachments = draft_data.attachments
    else:
        application = Application(
            applicant_id=applicant_id,
            cycle_id=draft_data.cycle_id,
            application_data=draft_data.application_data,
            attachments=draft_data.attachments,
            status="draft",
            version=1,
        )
        db.add(application)

    await db.flush()
    await db.refresh(application)
    return application


async def get_draft(
    db: AsyncSession, applicant_id: uuid.UUID, cycle_id: uuid.UUID
) -> Application:
    """Retrieve the current draft application for a given applicant and cycle."""
    result = await db.execute(
        select(Application).where(
            and_(
                Application.applicant_id == applicant_id,
                Application.cycle_id == cycle_id,
                Application.status == "draft",
            )
        )
    )
    application = result.scalar_one_or_none()
    if application is None:
        raise NotFoundError("Draft application not found")
    return application


async def submit_application(
    db: AsyncSession, application_id: uuid.UUID
) -> Application:
    """Submit a draft application after eligibility and completeness checks."""
    # 1. Fetch the application
    result = await db.execute(
        select(Application).where(Application.id == application_id)
    )
    application = result.scalar_one_or_none()
    if application is None:
        raise NotFoundError("Application not found")

    # 2. Ensure it is still a draft
    if application.status != "draft":
        raise ValidationError("Only draft applications can be submitted")

    # 3. Fetch the associated grant cycle
    cycle_result = await db.execute(
        select(GrantCycle).where(GrantCycle.id == application.cycle_id)
    )
    cycle = cycle_result.scalar_one_or_none()
    if cycle is None:
        raise NotFoundError("Associated grant cycle not found")

    # 4. Run eligibility and completeness validations
    eligibility_errors = validate_eligibility(cycle, application.application_data)
    completeness_errors = validate_completeness(cycle, application.application_data)

    all_errors: list[str] = []
    if eligibility_errors:
        all_errors.extend(eligibility_errors)
    if completeness_errors:
        all_errors.extend(
            [f"Missing required field: {f}" for f in completeness_errors]
        )

    if all_errors:
        raise ValidationError("; ".join(all_errors))

    # 5. Transition to submitted
    now = datetime.now(timezone.utc)
    application.status = "submitted"
    application.submitted_at = now

    receipt_id = uuid.uuid4()
    application.confirmation_receipt = {
        "receipt_id": str(receipt_id),
        "submitted_at": now.isoformat(),
        "application_id": str(application.id),
    }

    # 6. Create an ApplicationVersion snapshot
    version_snapshot = ApplicationVersion(
        application_id=application.id,
        version=application.version,
        application_data=application.application_data,
        attachments=application.attachments,
        submitted_at=now,
    )
    db.add(version_snapshot)

    await db.flush()
    await db.refresh(application)
    return application


async def get_application(
    db: AsyncSession, application_id: uuid.UUID
) -> Application:
    """Retrieve an application by its primary key."""
    result = await db.execute(
        select(Application).where(Application.id == application_id)
    )
    application = result.scalar_one_or_none()
    if application is None:
        raise NotFoundError("Application not found")
    return application


async def list_applications_for_cycle(
    db: AsyncSession,
    cycle_id: uuid.UUID,
    page: int = 1,
    page_size: int = 20,
) -> tuple[list[Application], int]:
    """Return a paginated list of applications for a cycle and the total count."""
    offset = (page - 1) * page_size

    count_result = await db.execute(
        select(func.count())
        .select_from(Application)
        .where(Application.cycle_id == cycle_id)
    )
    total = count_result.scalar_one()

    items_result = await db.execute(
        select(Application)
        .where(Application.cycle_id == cycle_id)
        .offset(offset)
        .limit(page_size)
    )
    items = list(items_result.scalars().all())

    return items, total
