"""
PlateGuard AI — Relational Database Models (SQLAlchemy ORM)
Complete schema for Multi-Tenant Vehicle Intelligence, Access Control & Smart Parking Platform.
Includes composite indexes for high-throughput query optimization.
"""

from sqlalchemy import (
    Column,
    String,
    Integer,
    Float,
    Boolean,
    DateTime,
    Text,
    ForeignKey,
    JSON,
    DECIMAL,
    Index,
)
from sqlalchemy.orm import relationship
from datetime import datetime
import uuid
from database import Base


def generate_uuid() -> str:
    return str(uuid.uuid4())


# ==============================================================================
# 1. ORGANIZATIONS (Multi-Tenancy Root)
# ==============================================================================
class Organization(Base):
    __tablename__ = "organizations"

    id = Column(String(50), primary_key=True, default=generate_uuid)
    name = Column(String(255), nullable=False)
    category = Column(String(100), default="Campus")
    subscription_plan = Column(String(50), default="Pro")
    status = Column(String(20), default="active")
    contact_email = Column(String(255), nullable=True)
    notification_email = Column(String(255), nullable=True)
    webhook_url = Column(String(255), nullable=True)
    timezone = Column(String(100), default="Asia/Kolkata")
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    users = relationship("User", back_populates="organization", cascade="all, delete-orphan")
    vehicles = relationship("Vehicle", back_populates="organization", cascade="all, delete-orphan")
    access_policies = relationship("AccessPolicy", back_populates="organization", cascade="all, delete-orphan")
    parking_areas = relationship("ParkingArea", back_populates="organization", cascade="all, delete-orphan")
    cameras = relationship("Camera", back_populates="organization", cascade="all, delete-orphan")


# ==============================================================================
# 2. USERS & AUTHENTICATION
# ==============================================================================
class User(Base):
    __tablename__ = "users"

    id = Column(String(50), primary_key=True, default=generate_uuid)
    organization_id = Column(String(50), ForeignKey("organizations.id", ondelete="SET NULL"), nullable=True)
    name = Column(String(150), nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(50), nullable=False, default="operator")  # super_admin, admin, operator
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationship
    organization = relationship("Organization", back_populates="users")


# ==============================================================================
# 3. VEHICLES (Vehicle Intelligence Registry)
# ==============================================================================
class Vehicle(Base):
    __tablename__ = "vehicles"

    id = Column(String(50), primary_key=True, default=generate_uuid)
    organization_id = Column(String(50), ForeignKey("organizations.id", ondelete="CASCADE"), nullable=False, index=True)
    plate_number = Column(String(50), nullable=False)
    normalized_plate = Column(String(50), nullable=False, index=True)
    vehicle_type = Column(String(50), default="CAR")  # CAR, SUV, BIKE, EV, TRUCK, VAN, OTHER
    make = Column(String(100), default="Unknown")
    model = Column(String(100), default="Standard")
    color = Column(String(50), default="Standard")
    manufacturing_year = Column(Integer, nullable=True)
    owner_name = Column(String(150), default="Unregistered Visitor")
    owner_phone = Column(String(50), nullable=True)
    department = Column(String(100), default="General")
    category = Column(String(50), default="VISITOR")  # EMPLOYEE, VISITOR, RESIDENT, DELIVERY, SERVICE, EMERGENCY, VIP
    registration_status = Column(String(50), default="REGISTERED")  # REGISTERED, PENDING, INACTIVE
    access_status = Column(String(50), default="ACTIVE")  # ACTIVE, SUSPENDED, RESTRICTED, WATCHLIST
    classification = Column(String(50), default="VISITOR")  # WHITELIST, BLACKLIST, WATCHLIST, VISITOR, VIP
    presence_state = Column(String(20), default="OUTSIDE")  # OUTSIDE, INSIDE
    last_confidence = Column(Float, nullable=True)
    recognition_metadata = Column(JSON, nullable=True)
    last_seen_at = Column(DateTime, nullable=True)
    last_camera_id = Column(String(50), nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    __table_args__ = (
        Index("idx_vehicles_org_plate", "organization_id", "normalized_plate"),
        Index("idx_vehicles_org_status", "organization_id", "access_status"),
    )

    # Relationship
    organization = relationship("Organization", back_populates="vehicles")


# ==============================================================================
# 4. ACCESS CONTROL POLICIES & EVENTS
# ==============================================================================
class AccessPolicy(Base):
    __tablename__ = "access_policies"

    id = Column(String(50), primary_key=True, default=generate_uuid)
    organization_id = Column(String(50), ForeignKey("organizations.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(150), default="Default Access Policy")
    description = Column(Text, nullable=True)
    allow_whitelist = Column(Boolean, default=True)
    allow_registered = Column(Boolean, default=True)
    allow_visitors = Column(Boolean, default=True)
    block_blacklist = Column(Boolean, default=True)
    block_suspended = Column(Boolean, default=True)
    after_hours_restriction = Column(Boolean, default=False)
    start_hour = Column(Integer, default=6)
    end_hour = Column(Integer, default=22)
    repeated_denial_threshold = Column(Integer, default=3)
    repeated_denial_window_minutes = Column(Integer, default=30)
    allowed_gates = Column(JSON, nullable=True)
    require_registered_vehicle = Column(Boolean, default=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationship
    organization = relationship("Organization", back_populates="access_policies")


class AccessEvent(Base):
    __tablename__ = "access_events"

    id = Column(String(50), primary_key=True, default=generate_uuid)
    organization_id = Column(String(50), ForeignKey("organizations.id", ondelete="CASCADE"), nullable=False, index=True)
    plate_number = Column(String(50), nullable=False)
    normalized_plate = Column(String(50), nullable=False, index=True)
    decision = Column(String(50), nullable=False)  # ALLOW, DENY, REVIEW
    reason_code = Column(String(100), default="POLICY_PASS")
    reason_message = Column(Text, nullable=True)
    gate_id = Column(String(100), default="MAIN_GATE")
    gate_lane = Column(String(100), default="Lane 1")
    operator_id = Column(String(100), default="system")
    operator_name = Column(String(150), default="Autonomous ANPR")
    ocr_confidence = Column(Float, default=95.0)
    vehicle_id = Column(String(50), nullable=True)
    camera_id = Column(String(50), nullable=True)
    timestamp = Column(DateTime, default=datetime.utcnow, index=True)

    __table_args__ = (
        Index("idx_access_org_time", "organization_id", "timestamp"),
        Index("idx_access_org_plate", "organization_id", "normalized_plate"),
        Index("idx_access_org_dec_time", "organization_id", "decision", "timestamp"),
    )


# ==============================================================================
# 5. SMART PARKING & SLOTS
# ==============================================================================
class ParkingArea(Base):
    __tablename__ = "parking_areas"

    id = Column(String(50), primary_key=True, default=generate_uuid)
    organization_id = Column(String(50), ForeignKey("organizations.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(150), nullable=False)
    location = Column(String(150), default="Main Campus")
    total_slots = Column(Integer, default=50)
    enabled = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    organization = relationship("Organization", back_populates="parking_areas")
    slots = relationship("ParkingSlot", back_populates="area", cascade="all, delete-orphan")


class ParkingSlot(Base):
    __tablename__ = "parking_slots"

    id = Column(String(50), primary_key=True, default=generate_uuid)
    organization_id = Column(String(50), ForeignKey("organizations.id", ondelete="CASCADE"), nullable=False, index=True)
    parking_area_id = Column(String(50), ForeignKey("parking_areas.id", ondelete="CASCADE"), nullable=False, index=True)
    slot_number = Column(String(50), nullable=False)
    floor = Column(String(50), default="G")
    zone = Column(String(50), default="Zone A")
    slot_type = Column(String(50), default="STANDARD")  # STANDARD, VIP, STAFF, EV, ACCESSIBLE, EMERGENCY
    status = Column(String(50), default="AVAILABLE")  # AVAILABLE, OCCUPIED, RESERVED, OUT_OF_SERVICE
    vehicle_id = Column(String(50), nullable=True)
    normalized_plate = Column(String(50), nullable=True)
    entry_recognition_id = Column(String(100), nullable=True)
    occupied_at = Column(DateTime, nullable=True)
    expected_exit_at = Column(DateTime, nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    __table_args__ = (
        Index("idx_parking_slots_org_status", "organization_id", "status"),
        Index("idx_parking_slots_area_status", "parking_area_id", "status"),
        Index("idx_parking_slots_org_type_status", "organization_id", "slot_type", "status"),
    )

    # Relationship
    area = relationship("ParkingArea", back_populates="slots")


class ParkingEvent(Base):
    __tablename__ = "parking_events"

    id = Column(String(50), primary_key=True, default=generate_uuid)
    organization_id = Column(String(50), ForeignKey("organizations.id", ondelete="CASCADE"), nullable=False, index=True)
    parking_area_id = Column(String(50), nullable=True)
    slot_id = Column(String(50), nullable=True)
    vehicle_id = Column(String(50), nullable=True)
    normalized_plate = Column(String(50), nullable=False, index=True)
    event_type = Column(String(50), nullable=False)  # ENTRY, EXIT, ASSIGNMENT, RELEASE, RESERVATION
    timestamp = Column(DateTime, default=datetime.utcnow, index=True)
    duration_minutes = Column(Integer, default=0)
    fee_amount = Column(Float, default=0.0)
    recognition_id = Column(String(100), nullable=True)
    source = Column(String(50), default="AUTOMATIC")
    notes = Column(Text, nullable=True)

    __table_args__ = (
        Index("idx_parking_events_org_time", "organization_id", "timestamp"),
        Index("idx_parking_events_org_plate", "organization_id", "normalized_plate"),
    )


class ParkingTariff(Base):
    __tablename__ = "parking_tariffs"

    id = Column(String(50), primary_key=True, default=generate_uuid)
    organization_id = Column(String(50), ForeignKey("organizations.id", ondelete="CASCADE"), nullable=False, index=True)
    vehicle_type = Column(String(50), nullable=False)  # CAR, BIKE, SUV, EV, TRUCK
    base_hours = Column(Integer, default=2)
    base_fee = Column(Float, default=40.0)
    hourly_rate = Column(Float, default=20.0)
    grace_period_mins = Column(Integer, default=15)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


# ==============================================================================
# 6. ENTRY / EXIT MOVEMENTS & VEHICLE PRESENCE
# ==============================================================================
class EntryExitEvent(Base):
    __tablename__ = "entry_exit_events"

    id = Column(String(50), primary_key=True, default=generate_uuid)
    organization_id = Column(String(50), ForeignKey("organizations.id", ondelete="CASCADE"), nullable=False, index=True)
    vehicle_id = Column(String(50), nullable=True)
    plate_number = Column(String(50), nullable=False)
    normalized_plate = Column(String(50), nullable=False, index=True)
    movement_type = Column(String(50), nullable=False)  # ENTRY, EXIT
    gate_id = Column(String(100), default="MAIN_GATE")
    gate_name = Column(String(150), default="Gate Alpha")
    lane = Column(String(100), default="Lane 1")
    direction = Column(String(20), default="IN")  # IN, OUT
    timestamp = Column(DateTime, default=datetime.utcnow, index=True)
    access_decision = Column(String(50), default="ALLOW")
    access_reason = Column(String(255), nullable=True)
    access_event_id = Column(String(50), nullable=True)
    slot_id = Column(String(50), nullable=True)
    slot_number = Column(String(50), nullable=True)
    ocr_confidence = Column(Float, default=95.0)
    camera_id = Column(String(50), nullable=True)
    operator_id = Column(String(100), default="autonomous")
    operator_name = Column(String(150), default="ANPR System")
    is_duplicate_suppressed = Column(Boolean, default=False)
    duration_minutes = Column(Integer, nullable=True)
    dwell_seconds = Column(Integer, nullable=True)
    entry_event_id = Column(String(50), nullable=True)

    __table_args__ = (
        Index("idx_entry_exit_org_time", "organization_id", "timestamp"),
        Index("idx_entry_exit_org_plate", "organization_id", "normalized_plate"),
        Index("idx_entry_exit_org_type_time", "organization_id", "movement_type", "timestamp"),
    )


class VehiclePresence(Base):
    __tablename__ = "vehicle_presence"

    id = Column(String(50), primary_key=True, default=generate_uuid)
    organization_id = Column(String(50), ForeignKey("organizations.id", ondelete="CASCADE"), nullable=False, index=True)
    vehicle_id = Column(String(50), nullable=True)
    plate_number = Column(String(50), nullable=False)
    normalized_plate = Column(String(50), nullable=False, index=True)
    status = Column(String(50), default="INSIDE")  # INSIDE, OUTSIDE, UNKNOWN
    entry_event_id = Column(String(50), nullable=True)
    entry_timestamp = Column(DateTime, default=datetime.utcnow)
    entry_gate = Column(String(150), default="Gate Alpha")
    allocated_slot_id = Column(String(50), nullable=True)
    allocated_slot_number = Column(String(50), nullable=True)
    driver_name = Column(String(150), default="Visitor")
    category = Column(String(50), default="VISITOR")
    vehicle_type = Column(String(50), default="CAR")
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    __table_args__ = (
        Index("idx_presence_org_status", "organization_id", "status"),
        Index("idx_presence_org_plate", "organization_id", "normalized_plate"),
    )


# ==============================================================================
# 7. CAMERAS & EDGE INGESTION
# ==============================================================================
class Camera(Base):
    __tablename__ = "cameras"

    id = Column(String(50), primary_key=True, default=generate_uuid)
    organization_id = Column(String(50), ForeignKey("organizations.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(150), nullable=False)
    location = Column(String(150), default="Main Entrance")
    gate_id = Column(String(100), default="GATE-ALPHA")
    lane = Column(String(100), default="Lane 1")
    direction = Column(String(20), default="IN")  # IN, OUT, BOTH
    camera_type = Column(String(50), default="ENTRY")  # ENTRY, EXIT, PARKING, SECURITY
    source_type = Column(String(50), default="SIMULATED")  # WEBCAM, VIDEO_FILE, RTSP, SIMULATED
    stream_url = Column(String(255), default="mock://camera-stream")
    enabled = Column(Boolean, default=True)
    inference_enabled = Column(Boolean, default=True)
    target_inference_fps = Column(Integer, default=3)
    display_fps = Column(Integer, default=30)
    status = Column(String(50), default="ONLINE")  # ONLINE, OFFLINE, DEGRADED, STOPPED
    last_frame_at = Column(DateTime, nullable=True)
    total_frames_received = Column(Integer, default=0)
    total_frames_processed = Column(Integer, default=0)
    total_frames_dropped = Column(Integer, default=0)
    total_recognitions = Column(Integer, default=0)
    avg_latency_ms = Column(Float, default=42.0)
    queue_capacity = Column(Integer, default=10)
    queue_depth = Column(Integer, default=0)
    overflow_count = Column(Integer, default=0)
    stale_frames_dropped = Column(Integer, default=0)
    degraded_reason = Column(String(255), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    __table_args__ = (
        Index("idx_cameras_org_status", "organization_id", "status"),
    )

    # Relationship
    organization = relationship("Organization", back_populates="cameras")


# ==============================================================================
# 8. ALERTS, NOTIFICATIONS & AUDIT TRAILS
# ==============================================================================
class Alert(Base):
    __tablename__ = "alerts"

    id = Column(String(50), primary_key=True, default=generate_uuid)
    organization_id = Column(String(50), ForeignKey("organizations.id", ondelete="CASCADE"), nullable=False, index=True)
    event_type = Column(String(100), nullable=False)  # WATCHLIST_VEHICLE, RESTRICTED_VEHICLE, ACCESS_DENIED, etc.
    severity = Column(String(20), default="MEDIUM")  # LOW, MEDIUM, HIGH, CRITICAL
    status = Column(String(50), default="NEW")  # NEW, ACKNOWLEDGED, RESOLVED, DISMISSED
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    plate_number = Column(String(50), nullable=True)
    normalized_plate = Column(String(50), nullable=True, index=True)
    gate_id = Column(String(100), nullable=True)
    camera_id = Column(String(50), nullable=True)
    evidence_data = Column(JSON, nullable=True)
    occurrence_count = Column(Integer, default=1)
    last_seen_at = Column(DateTime, default=datetime.utcnow)
    assigned_to = Column(String(150), nullable=True)
    investigation_notes = Column(Text, nullable=True)
    acknowledged_at = Column(DateTime, nullable=True)
    resolved_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    __table_args__ = (
        Index("idx_alerts_org_status", "organization_id", "status"),
        Index("idx_alerts_org_time", "organization_id", "created_at"),
    )


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(String(50), primary_key=True, default=generate_uuid)
    organization_id = Column(String(50), ForeignKey("organizations.id", ondelete="CASCADE"), nullable=False, index=True)
    type = Column(String(100), nullable=False)
    title = Column(String(255), nullable=False)
    message = Column(Text, nullable=False)
    severity = Column(String(20), default="MEDIUM")
    channel = Column(String(50), default="IN_APP")  # IN_APP, EMAIL, WEBHOOK
    status = Column(String(50), default="DELIVERED")
    read = Column(Boolean, default=False, index=True)
    metadata_json = Column(JSON, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)

    __table_args__ = (
        Index("idx_notifications_org_read", "organization_id", "read"),
    )


class AuditEvent(Base):
    __tablename__ = "audit_events"

    id = Column(String(50), primary_key=True, default=generate_uuid)
    organization_id = Column(String(50), ForeignKey("organizations.id", ondelete="CASCADE"), nullable=False, index=True)
    action = Column(String(100), nullable=False)  # ALERT_ACKNOWLEDGED, BARRIER_OVERRIDE, VEHICLE_WHITELISTED, etc.
    category = Column(String(100), default="SECURITY_OPERATIONS")
    details = Column(Text, nullable=True)
    operator_id = Column(String(100), default="operator_01")
    operator_name = Column(String(150), default="Security Staff")
    ip_address = Column(String(100), default="127.0.0.1")
    target_resource_type = Column(String(100), nullable=True)
    target_resource_id = Column(String(100), nullable=True)
    timestamp = Column(DateTime, default=datetime.utcnow, index=True)

    __table_args__ = (
        Index("idx_audit_org_time", "organization_id", "timestamp"),
    )


# ==============================================================================
# 9. ANPR RECOGNITION EVENTS (Vehicle-Centric Optical Telemetry Ledger)
# ==============================================================================
class RecognitionEvent(Base):
    __tablename__ = "recognition_events"

    id = Column(String(50), primary_key=True, default=generate_uuid)
    organization_id = Column(String(50), ForeignKey("organizations.id", ondelete="CASCADE"), nullable=False, index=True)
    vehicle_id = Column(String(50), nullable=True)
    camera_id = Column(String(50), nullable=True)
    gate_id = Column(String(100), default="MAIN_GATE")
    plate_number = Column(String(50), nullable=False)
    normalized_plate = Column(String(50), nullable=False, index=True)
    detection_confidence = Column(Float, default=0.0)
    ocr_confidence = Column(Float, default=0.0)
    overall_confidence = Column(Float, default=0.0)
    inference_latency_ms = Column(Float, default=0.0)
    no_plate_found = Column(Boolean, default=False)
    device = Column(String(20), default="CPU")
    source = Column(String(50), default="IMAGE_UPLOAD")
    metadata_json = Column(JSON, nullable=True)
    timestamp = Column(DateTime, default=datetime.utcnow, index=True)

    __table_args__ = (
        Index("idx_recognition_org_time", "organization_id", "timestamp"),
        Index("idx_recognition_org_plate", "organization_id", "normalized_plate"),
        Index("idx_recognition_org_nop_time", "organization_id", "no_plate_found", "timestamp"),
    )
