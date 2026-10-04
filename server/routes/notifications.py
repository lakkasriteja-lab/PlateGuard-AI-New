"""
PlateGuard AI — Multi-Channel Security Notification Routes
"""

from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import List, Optional

from database import get_db
from models import Notification
from schemas import NotificationResponse
from utils.auth import get_current_user, get_tenant_org_id

router = APIRouter(prefix="/api/v1/notifications", tags=["Security Notifications"])


@router.get("", response_model=List[NotificationResponse])
async def list_notifications(
    limit: int = Query(50, le=200),
    org_id: str = Depends(get_tenant_org_id),
    db: Session = Depends(get_db),
):
    """
    List chronological notifications for active organization.
    """
    return db.query(Notification).filter(
        Notification.organization_id == org_id,
    ).order_by(Notification.created_at.desc()).limit(limit).all()


@router.get("/unread-count")
async def get_unread_count(
    org_id: str = Depends(get_tenant_org_id),
    db: Session = Depends(get_db),
):
    """
    Get total count of unread notifications for badge indicator.
    """
    count = db.query(Notification).filter(
        Notification.organization_id == org_id,
        Notification.read == False,
    ).count()
    return {"unreadCount": count}


@router.patch("/{notif_id}/read", response_model=NotificationResponse)
async def mark_notification_read(
    notif_id: str,
    org_id: str = Depends(get_tenant_org_id),
    db: Session = Depends(get_db),
):
    """
    Mark a specific notification as read.
    """
    notif = db.query(Notification).filter(
        Notification.id == notif_id,
        Notification.organization_id == org_id,
    ).first()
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
    """
    Mark all unread notifications as read for current organization.
    """
    db.query(Notification).filter(
        Notification.organization_id == org_id,
        Notification.read == False,
    ).update({"read": True})
    db.commit()
    return {"status": "SUCCESS", "message": "All notifications marked as read."}
