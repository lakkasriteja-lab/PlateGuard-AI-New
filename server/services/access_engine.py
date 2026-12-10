"""
PlateGuard AI — IEEE Vehicle-Centric Access Decision Engine
Implements the exact 12-step algorithm specified in the IEEE research paper:
1. Normalize plate
2. Search current organization's vehicle registry
3. Deny unknown vehicles and create alerts
4. Deny suspended vehicles
5. Deny watchlisted / blacklisted vehicles
6. Evaluate organization-specific access policies
7. Evaluate gate and camera context
8. Evaluate time-based restrictions
9. Count recent denials
10. Raise repeated-denial alerts at configured threshold
11. Write an audit record for every decision
12. Never mutate presence on DENY (presence updated only on allowed entry)
"""

from datetime import datetime, timedelta
from typing import Optional
from sqlalchemy.orm import Session

from models import AccessEvent, AccessPolicy, AuditEvent, Camera, Vehicle
from services.plate_utils import normalize_plate_string
from services.security_service import SecurityAlertService


class AccessDecisionEngine:
    @staticmethod
    def get_or_create_policy(db: Session, organization_id: str) -> AccessPolicy:
        policy = db.query(AccessPolicy).filter(
            AccessPolicy.organization_id == organization_id
        ).first()
        if not policy:
            policy = AccessPolicy(
                organization_id=organization_id,
                name="Default Organization Access Policy",
                description="IEEE vehicle-centric zero-trust access policy.",
                allow_whitelist=True,
                allow_registered=True,
                allow_visitors=False,
                block_blacklist=True,
                block_suspended=True,
                after_hours_restriction=False,
                start_hour=6,
                end_hour=22,
                repeated_denial_threshold=3,
                repeated_denial_window_minutes=30,
                require_registered_vehicle=True,
                is_active=True,
            )
            db.add(policy)
            db.flush()
        return policy

    @staticmethod
    def evaluate(
        db: Session,
        organization_id: str,
        plate_number: str,
        gate_id: str = "MAIN_GATE",
        gate_lane: str = "Lane 1",
        camera_id: Optional[str] = None,
        ocr_confidence: float = 95.0,
        operator_id: str = "autonomous",
        operator_name: str = "Autonomous ANPR",
        evaluation_time: Optional[datetime] = None,
    ) -> AccessEvent:
        now = evaluation_time or datetime.utcnow()

        # Step 1: Normalize the plate
        normalized = normalize_plate_string(plate_number)

        # Step 2: Search the current organization's registry
        vehicle = (
            db.query(Vehicle)
            .filter(
                Vehicle.organization_id == organization_id,
                Vehicle.normalized_plate == normalized,
            )
            .first()
            if normalized
            else None
        )

        policy = AccessDecisionEngine.get_or_create_policy(db, organization_id)

        decision = "ALLOW"
        reason_code = "AUTHORIZED_VEHICLE"
        reason_message = "Vehicle authorized under organization policy."
        alert_type: Optional[str] = None
        alert_severity = "MEDIUM"

        # Step 3: Deny unknown vehicles and create alerts
        if not vehicle:
            decision = "DENY"
            reason_code = "UNKNOWN_VEHICLE"
            reason_message = (
                f"Vehicle '{plate_number}' is not registered in this organization's directory."
            )
            alert_type = "UNKNOWN_VEHICLE"
            alert_severity = "MEDIUM"

        # Step 4: Deny suspended / inactive vehicles
        elif (vehicle.access_status or "").upper() == "SUSPENDED" or (
            vehicle.registration_status or ""
        ).upper() == "INACTIVE":
            decision = "DENY"
            reason_code = "SUSPENDED_VEHICLE"
            reason_message = (
                f"Vehicle '{vehicle.plate_number}' access is suspended or registration is inactive."
            )
            alert_type = "SUSPENDED_VEHICLE"
            alert_severity = "HIGH"

        # Step 5: Deny watchlisted / blacklisted / restricted vehicles
        elif (vehicle.classification or "").upper() in ("BLACKLIST", "WATCHLIST") or (
            vehicle.access_status or ""
        ).upper() in ("RESTRICTED", "WATCHLIST"):
            decision = "DENY"
            if (vehicle.classification or "").upper() == "WATCHLIST" or (
                vehicle.access_status or ""
            ).upper() == "WATCHLIST":
                reason_code = "WATCHLIST_VEHICLE"
                reason_message = f"CRITICAL: Vehicle '{vehicle.plate_number}' matched active security watchlist."
                alert_type = "WATCHLIST_VEHICLE"
            else:
                reason_code = "BLACKLISTED_VEHICLE"
                reason_message = f"CRITICAL: Vehicle '{vehicle.plate_number}' is blacklisted / restricted."
                alert_type = "WATCHLIST_VEHICLE"
            alert_severity = "CRITICAL"

        # Step 6: Evaluate organization-specific access policies
        elif not policy.is_active:
            decision = "DENY"
            reason_code = "POLICY_INACTIVE"
            reason_message = "Organization access policy is currently disabled; barrier locked."
            alert_type = "ACCESS_DENIED"
            alert_severity = "HIGH"
        elif (vehicle.classification or "").upper() == "VISITOR" and not policy.allow_visitors:
            decision = "DENY"
            reason_code = "VISITORS_NOT_PERMITTED"
            reason_message = "Visitor vehicles are not permitted under current organization policy."
            alert_type = "ACCESS_DENIED"
            alert_severity = "MEDIUM"
        elif (vehicle.classification or "").upper() == "WHITELIST" and not policy.allow_whitelist:
            decision = "DENY"
            reason_code = "WHITELIST_DISABLED"
            reason_message = "Whitelist lane clearance is disabled under current policy."
            alert_type = "ACCESS_DENIED"
            alert_severity = "MEDIUM"
        elif not policy.allow_registered and (vehicle.category or "").upper() not in ("EMERGENCY", "VIP"):
            decision = "DENY"
            reason_code = "REGISTERED_CLEARANCE_DISABLED"
            reason_message = "General registered vehicle clearance is restricted under current policy."
            alert_type = "ACCESS_DENIED"
            alert_severity = "MEDIUM"

        # Step 7: Evaluate gate and camera context
        if decision == "ALLOW" and camera_id:
            camera = (
                db.query(Camera)
                .filter(Camera.id == camera_id, Camera.organization_id == organization_id)
                .first()
            )
            if not camera:
                decision = "DENY"
                reason_code = "INVALID_CAMERA_CONTEXT"
                reason_message = f"Camera '{camera_id}' is not authorized for this organization."
                alert_type = "UNAUTHORIZED_MOVEMENT"
                alert_severity = "HIGH"
            elif not camera.enabled or (camera.status or "").upper() == "STOPPED":
                decision = "DENY"
                reason_code = "CAMERA_DISABLED"
                reason_message = f"Camera '{camera.name}' is disabled/stopped; automated clearance halted."
                alert_type = "ACCESS_DENIED"
                alert_severity = "MEDIUM"

        if decision == "ALLOW" and policy.allowed_gates:
            allowed_list = [str(g).upper() for g in policy.allowed_gates]
            if "ALL" not in allowed_list and (gate_id or "").upper() not in allowed_list:
                if (vehicle.category or "").upper() != "EMERGENCY":
                    decision = "DENY"
                    reason_code = "GATE_RESTRICTED"
                    reason_message = f"Vehicle is not permitted through gate '{gate_id}'."
                    alert_type = "UNAUTHORIZED_MOVEMENT"
                    alert_severity = "HIGH"

        # Step 8: Evaluate time-based restrictions
        if decision == "ALLOW" and policy.after_hours_restriction:
            current_hour = now.hour
            start_h = policy.start_hour if policy.start_hour is not None else 6
            end_h = policy.end_hour if policy.end_hour is not None else 22
            if start_h <= end_h:
                in_hours = start_h <= current_hour < end_h
            else:
                in_hours = current_hour >= start_h or current_hour < end_h

            if not in_hours and (vehicle.category or "").upper() not in ("EMERGENCY", "VIP"):
                decision = "DENY"
                reason_code = "AFTER_HOURS_RESTRICTION"
                reason_message = (
                    f"Access denied outside authorized hours ({start_h:02d}:00 - {end_h:02d}:00)."
                )
                alert_type = "UNAUTHORIZED_MOVEMENT"
                alert_severity = "HIGH"

        if decision == "ALLOW" and vehicle:
            reason_message = f"Access granted for registered {vehicle.category} vehicle at {gate_id}."

        # Persist AccessEvent
        access_event = AccessEvent(
            organization_id=organization_id,
            plate_number=plate_number,
            normalized_plate=normalized,
            decision=decision,
            reason_code=reason_code,
            reason_message=reason_message,
            gate_id=gate_id or "MAIN_GATE",
            gate_lane=gate_lane or "Lane 1",
            operator_id=operator_id or "autonomous",
            operator_name=operator_name or "Autonomous ANPR",
            ocr_confidence=ocr_confidence,
            vehicle_id=vehicle.id if vehicle else None,
            camera_id=camera_id,
            timestamp=now,
        )
        db.add(access_event)
        db.flush()

        # Steps 9 & 10: Raise primary alert + count recent denials for repeated-denial threshold
        if decision == "DENY":
            SecurityAlertService.raise_or_merge_alert(
                db=db,
                organization_id=organization_id,
                event_type=alert_type or "ACCESS_DENIED",
                severity=alert_severity,
                title=f"Access Denied ({reason_code}): {plate_number}",
                description=reason_message,
                plate_number=plate_number,
                gate_id=gate_id,
                camera_id=camera_id,
                evidence_data={
                    "reasonCode": reason_code,
                    "accessEventId": access_event.id,
                    "vehicleId": vehicle.id if vehicle else None,
                },
            )

            threshold = max(2, int(policy.repeated_denial_threshold or 3))
            window_mins = max(1, int(policy.repeated_denial_window_minutes or 30))
            window_start = now - timedelta(minutes=window_mins)
            recent_denials = (
                db.query(AccessEvent)
                .filter(
                    AccessEvent.organization_id == organization_id,
                    AccessEvent.normalized_plate == normalized,
                    AccessEvent.decision == "DENY",
                    AccessEvent.timestamp >= window_start,
                )
                .count()
            )
            if recent_denials >= threshold:
                SecurityAlertService.raise_or_merge_alert(
                    db=db,
                    organization_id=organization_id,
                    event_type="REPEATED_ACCESS_DENIAL",
                    severity="HIGH",
                    title=f"Repeated Access Denials ({recent_denials}x): {plate_number}",
                    description=(
                        f"Plate {plate_number} denied {recent_denials} times within {window_mins} minutes "
                        f"(threshold: {threshold})."
                    ),
                    plate_number=plate_number,
                    gate_id=gate_id,
                    camera_id=camera_id,
                    evidence_data={
                        "denialCount": recent_denials,
                        "windowMinutes": window_mins,
                        "threshold": threshold,
                        "latestAccessEventId": access_event.id,
                    },
                )

        # Step 11: Write an audit record for EVERY decision
        db.add(
            AuditEvent(
                organization_id=organization_id,
                action=f"ACCESS_{decision}",
                category="ACCESS_CONTROL",
                details=f"[{reason_code}] {plate_number} at {gate_id}/{gate_lane}: {reason_message}",
                operator_id=operator_id or "autonomous",
                operator_name=operator_name or "Autonomous ANPR",
                target_resource_type="ACCESS_EVENT",
                target_resource_id=access_event.id,
                timestamp=now,
            )
        )
        db.flush()
        return access_event
