"""Routes about the user's own data."""

from fastapi import APIRouter, Response

from celestigin.http.deps import CurrentUserId, DbSession
from celestigin.profile import delete_all_user_data

router = APIRouter(prefix="/api/me", tags=["me"])


@router.delete("/data", status_code=204)
async def delete_my_data(user_id: CurrentUserId, db: DbSession) -> Response:
    """Delete all my data: every Season Profile, the Suggestion history and the selfie consent."""
    await delete_all_user_data(db, user_id)
    return Response(status_code=204)
