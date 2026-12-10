"""
PlateGuard AI — Multi-Channel Security Notification Routes
"""

from typing import List
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from database import get_db
from models import Notification, User
from schemas import NotificationDispatchRequest, NotificationResponse
from services.notification_service import NotificationService
from utils.auth import get_current_user, get_tenant_org_id

router = APIRouter(prefix="/api/v1/notifications", tags=["Security Notifications"])


@router.get("", response_model=List[NotificationResponse])
async def list_notifications(
    limit: int = Query(50, le=200),
    org_id: str = Depends(get_tenant_org_id),
    db: Session = Depends(get_db),
):
    return (
        db.query(Notification)
        .filter(Notification.organization_id == org_id)
        .order_by(Notification.created_at.desc())
        .limit(limit)
        .all()
    )


@router.post("/test-dispatch", response_model=List[NotificationResponse])
async def dispatch_notification(
    req: NotificationDispatchRequest,
    org_id: str = Depends(get_tenant_org_id),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Dispatch notification across IN_APP, EMAIL, and WEBHOOK with honest delivery state."""
    items = NotificationService.dispatch(
        db=db,
        organization_id=org_id,
        notif_type=req.type,
        title=req.title,
        message=req.message,
        severity=req.severity,
        channels=req.channels,
        metadata={"triggeredBy": current_user.email},
    )
    db.commit()
    for item in items:
        db.refresh(item)
    return items


@router.get("/unread-count")
async def get_unread_count(
    org_id: str = Depends(get_tenant_org_id),
    db: Session = Depends(get_db),
):
    count = (
        db.query(Notification)
        .filter(
            Notification.organization_id == org_id,
            Notification.channel == "IN_APP",
            Notification.read == False,
        )
        .count()
    )
    return {"unreadCount": count}


@router.patch("/{notif_id}/read", response_model=NotificationResponse)
async def mark_notification_read(
    notif_id: str,
    org_id: str = Depends(get_tenant_org_id),
    db: Session = Depends(get_db),
):
    notif = (
        db.query(Notification)
        .filter(Notification.id == notif_id, Notification.organization_id == org_id)
        .first()
    )
    if not notif:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Notification not found.")

    notif.read = True
    db.commit()
    db.refresh(notif)
    return notif


@router.post("/mark-all-read")
async def mark_all_notifications_read(
    org_id: str = Depends(get_tenant_org_id),
    db: Session = Depends(get_db),
):
    db.query(Notification).filter(
        Notification.organization_id == org_id,
        Notification.read == False,
    ).update({"read": True})
    db.commit()
    return {"status": "SUCCESS", "message": "All notifications marked as read."}
