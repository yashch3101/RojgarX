import uuid
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.security import get_current_user_id
from app.db.database import get_db
from app.models.notification import Notification
from pydantic import BaseModel
from app.models.user import User
import httpx

router = APIRouter(
    prefix="/notifications",
    tags=["Notifications"],
)

class PushTokenRequest(BaseModel):
    expo_push_token: str

def parse_user_id(user_id: str | uuid.UUID) -> uuid.UUID:
    if isinstance(user_id, uuid.UUID):
        return user_id
    try:
        return uuid.UUID(str(user_id))
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid user identity",
        )

@router.post("/register-token")
def register_push_token(
    payload: PushTokenRequest,
    user_id: str = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    uid = parse_user_id(user_id)
    user = db.query(User).filter(User.id == uid).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    user.expo_push_token = payload.expo_push_token.strip()
    db.commit()
    return {"message": "Push token registered"}

def send_expo_push(expo_push_token: str, title: str, body: str, data: dict | None = None):
    if not expo_push_token or not expo_push_token.startswith("ExponentPushToken"):
        return

    try:
        httpx.post(
            "https://exp.host/--/api/v2/push/send",
            json={
                "to": expo_push_token,
                "title": title,
                "body": body,
                "sound": "default",
                "data": data or {},
            },
            timeout=10.0,
        )
    except Exception as exc:
        print("EXPO PUSH ERROR:", str(exc))


def create_notification(
    db: Session,
    user_id: uuid.UUID,
    title: str,
    message: str,
    notif_type: str = "system",
) -> Notification:
    notif = Notification(
        user_id=user_id,
        title=title,
        message=message,
        notif_type=notif_type,
        is_read=False,
    )
    db.add(notif)
    db.commit()
    db.refresh(notif)

    user = db.query(User).filter(User.id == user_id).first()
    if user and user.expo_push_token:
        send_expo_push(
            expo_push_token=user.expo_push_token,
            title=title,
            body=message,
            data={"notif_type": notif_type, "notification_id": str(notif.id)},
        )
    return notif


@router.get("")
def list_notifications(
    limit: int = Query(default=20, ge=1, le=50),
    user_id: str = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    uid = parse_user_id(user_id)

    items = (
        db.query(Notification)
        .filter(Notification.user_id == uid)
        .order_by(Notification.created_at.desc())
        .limit(limit)
        .all()
    )

    unread_count = (
        db.query(Notification)
        .filter(
            Notification.user_id == uid,
            Notification.is_read.is_(False),
        )
        .count()
    )

    return {
        "unread_count": unread_count,
        "items": [
            {
                "id": str(n.id),
                "title": n.title,
                "message": n.message,
                "notif_type": n.notif_type,
                "is_read": n.is_read,
                "created_at": n.created_at,
            }
            for n in items
        ],
    }


@router.patch("/{notification_id}/read")
def mark_notification_read(
    notification_id: uuid.UUID,
    user_id: str = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    uid = parse_user_id(user_id)

    notif = (
        db.query(Notification)
        .filter(
            Notification.id == notification_id,
            Notification.user_id == uid,
        )
        .first()
    )

    if not notif:
        raise HTTPException(status_code=404, detail="Notification not found")

    notif.is_read = True
    db.commit()
    return {"message": "Marked as read", "id": str(notif.id)}


@router.post("/read-all")
def mark_all_notifications_read(
    user_id: str = Depends(get_current_user_id),
    db: Session = Depends(get_db),
):
    uid = parse_user_id(user_id)

    db.query(Notification).filter(
        Notification.user_id == uid,
        Notification.is_read.is_(False),
    ).update({"is_read": True}, synchronize_session=False)

    db.commit()
    return {"message": "All notifications marked as read"}