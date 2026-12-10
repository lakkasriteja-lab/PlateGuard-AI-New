"""
PlateGuard AI — Multi-Channel Notification Dispatch Service
Supports IN_APP, EMAIL, and WEBHOOK channels with honest delivery status tracking:
DELIVERED | LOGGED | NOT_CONFIGURED | FAILED.
Never marks a logged/unconfigured notification as DELIVERED.
"""

import json
import logging
import smtplib
from email.message import EmailMessage
from typing import Optional
from urllib import request as urllib_request
from urllib import error as urllib_error
from sqlalchemy.orm import Session

from config import settings
from models import Notification, Organization

logger = logging.getLogger("plateguard.notifications")


class NotificationService:
    @staticmethod
    def dispatch(
        db: Session,
        organization_id: str,
        notif_type: str,
        title: str,
        message: str,
        severity: str = "MEDIUM",
        channels: Optional[list[str]] = None,
        metadata: Optional[dict] = None,
    ) -> list[Notification]:
        target_channels = channels or ["IN_APP"]
        org = db.query(Organization).filter(Organization.id == organization_id).first()
        created: list[Notification] = []

        for ch in target_channels:
            channel = (ch or "IN_APP").upper()
            if channel == "IN_APP":
                status_val = "DELIVERED"
                detail_meta = {**(metadata or {}), "deliveryMode": "IN_APP_PERSISTED"}
            elif channel == "EMAIL":
                status_val, detail_meta = NotificationService._dispatch_email(
                    org=org, title=title, message=message, metadata=metadata
                )
            elif channel == "WEBHOOK":
                status_val, detail_meta = NotificationService._dispatch_webhook(
                    org=org,
                    notif_type=notif_type,
                    title=title,
                    message=message,
                    severity=severity,
                    metadata=metadata,
                )
            else:
                status_val = "NOT_CONFIGURED"
                detail_meta = {**(metadata or {}), "reason": f"Unsupported channel: {channel}"}

            notif = Notification(
                organization_id=organization_id,
                type=notif_type,
                title=title,
                message=message,
                severity=severity,
                channel=channel,
                status=status_val,
                read=(channel != "IN_APP"),
                metadata_json=detail_meta,
            )
            db.add(notif)
            created.append(notif)

        db.flush()
        return created

    @staticmethod
    def _dispatch_email(
        org: Optional[Organization],
        title: str,
        message: str,
        metadata: Optional[dict],
    ) -> tuple[str, dict]:
        recipient = (org.notification_email or org.contact_email) if org else None
        if not recipient:
            return "NOT_CONFIGURED", {**(metadata or {}), "reason": "No organization email recipient configured"}

        if not settings.SMTP_HOST:
            logger.info("[DEV EMAIL LOG] To=%s Subject=%s Body=%s", recipient, title, message)
            return "LOGGED", {
                **(metadata or {}),
                "recipient": recipient,
                "reason": "SMTP not configured; logged in development mode (not externally delivered)",
            }

        try:
            msg = EmailMessage()
            msg["Subject"] = f"[PlateGuard AI] {title}"
            msg["From"] = settings.SMTP_FROM or settings.SMTP_USER or "noreply@plateguard.local"
            msg["To"] = recipient
            msg.set_content(message)

            with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=5) as server:
                if settings.SMTP_USER and settings.SMTP_PASSWORD:
                    server.starttls()
                    server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
                server.send_message(msg)
            return "DELIVERED", {**(metadata or {}), "recipient": recipient}
        except Exception as exc:
            logger.warning("Email delivery failed for %s: %s", recipient, exc)
            return "FAILED", {**(metadata or {}), "recipient": recipient, "error": str(exc)}

    @staticmethod
    def _dispatch_webhook(
        org: Optional[Organization],
        notif_type: str,
        title: str,
        message: str,
        severity: str,
        metadata: Optional[dict],
    ) -> tuple[str, dict]:
        webhook_url = org.webhook_url if org else None
        if not webhook_url:
            return "NOT_CONFIGURED", {**(metadata or {}), "reason": "No organization webhook URL configured"}

        payload = json.dumps({
            "organizationId": org.id if org else None,
            "type": notif_type,
            "severity": severity,
            "title": title,
            "message": message,
            "metadata": metadata or {},
        }).encode("utf-8")

        if webhook_url.startswith("log://"):
            logger.info("[DEV WEBHOOK LOG] URL=%s Payload=%s", webhook_url, payload.decode("utf-8"))
            return "LOGGED", {
                **(metadata or {}),
                "webhookUrl": webhook_url,
                "reason": "Development log:// webhook target; logged locally",
            }

        try:
            req = urllib_request.Request(
                webhook_url,
                data=payload,
                headers={"Content-Type": "application/json"},
                method="POST",
            )
            with urllib_request.urlopen(req, timeout=settings.WEBHOOK_TIMEOUT_SECONDS) as resp:
                return "DELIVERED", {**(metadata or {}), "webhookUrl": webhook_url, "httpStatus": resp.status}
        except (urllib_error.URLError, Exception) as exc:
            logger.warning("Webhook delivery failed (%s): %s", webhook_url, exc)
            return "FAILED", {**(metadata or {}), "webhookUrl": webhook_url, "error": str(exc)}
