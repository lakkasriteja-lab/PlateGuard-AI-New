"""
PlateGuard AI — Pydantic Validation & Serialization Schemas
"""

from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime


# ==============================================================================
# AUTH & USER SCHEMAS
# ==============================================================================
class UserLoginRequest(BaseModel):
    email: str
    password: str


class DemoLoginRequest(BaseModel):
    role: str = "admin"  # admin, operator, super_admin
    org_id: Optional[str] = "org_nexus_01"


class UserRegisterRequest(BaseModel):
    name: str
    email: str
    password: str
    organization_name: str
    category: Optional[str] = "Campus"
    subscription_plan: Optional[str] = "Pro"


class UserResponse(BaseModel):
    id: str
    organization_id: Optional[str] = None
    name: str
    email: str
    role: str
    is_active: bool
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class AuthResponse(BaseModel):
    token: str
    user: UserResponse
    organization: Optional[Dict[str, Any]] = None


# ==============================================================================
# ORGANIZATION SCHEMAS
# ==============================================================================
class OrganizationCreate(BaseModel):
    name: str
    category: str = "Campus"
    subscription_plan: str = "Pro"
    status: str = "active"
    contact_email: Optional[str] = None


class UserCreate(BaseModel):
    name: str
    email: str
    password: str
    role: str = "operator"  # admin, operator


class OrganizationUpdate(BaseModel):
    name: Optional[str] = None
    category: Optional[str] = None
    subscription_plan: Optional[str] = None
    contact_email: Optional[str] = None
    notification_email: Optional[str] = None
    webhook_url: Optional[str] = None
    timezone: Optional[str] = None


class OrganizationResponse(BaseModel):
    id: str
    name: str
    category: str
    subscription_plan: str
    status: str
    contact_email: Optional[str] = None
    notification_email: Optional[str] = None
    webhook_url: Optional[str] = None
    timezone: Optional[str] = "Asia/Kolkata"
    created_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


# ==============================================================================
# VEHICLE SCHEMAS
# ==============================================================================
class VehicleCreate(BaseModel):
    plate_number: str
    vehicle_type: str = "CAR"
    make: Optional[str] = "Unknown"
    model: Optional[str] = "Standard"
    color: Optional[str] = "Standard"
    manufacturing_year: Optional[int] = None
    owner_name: Optional[str] = "Registered Driver"
    owner_phone: Optional[str] = None
    department: Optional[str] = "General"
    category: Optional[str] = "EMPLOYEE"
    registration_status: Optional[str] = "REGISTERED"
    access_status: Optional[str] = "ACTIVE"
    classification: Optional[str] = "WHITELIST"
    notes: Optional[str] = None


class VehicleUpdate(BaseModel):
    plate_number: Optional[str] = None
    vehicle_type: Optional[str] = None
    make: Optional[str] = None
    model: Optional[str] = None
    color: Optional[str] = None
    manufacturing_year: Optional[int] = None
    owner_name: Optional[str] = None
    owner_phone: Optional[str] = None
    department: Optional[str] = None
    category: Optional[str] = None
    registration_status: Optional[str] = None
    access_status: Optional[str] = None
    classification: Optional[str] = None
    notes: Optional[str] = None


class VehicleResponse(BaseModel):
    id: str
    organization_id: str
    plate_number: str
    normalized_plate: str
    vehicle_type: str
    make: str
    model: str
    color: str
    manufacturing_year: Optional[int] = None
    owner_name: str
    owner_phone: Optional[str] = None
    department: str
    category: str
    registration_status: str
    access_status: str
    classification: str
    presence_state: Optional[str] = "OUTSIDE"
    last_confidence: Optional[float] = None
    recognition_metadata: Optional[Dict[str, Any]] = None
    last_seen_at: Optional[datetime] = None
    last_camera_id: Optional[str] = None
    notes: Optional[str] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


# ==============================================================================
# ACCESS CONTROL SCHEMAS
# ==============================================================================
class AccessPolicyUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    allow_whitelist: Optional[bool] = None
    allow_registered: Optional[bool] = None
    allow_visitors: Optional[bool] = None
    block_blacklist: Optional[bool] = None
    block_suspended: Optional[bool] = None
    after_hours_restriction: Optional[bool] = None
    start_hour: Optional[int] = None
    end_hour: Optional[int] = None
    repeated_denial_threshold: Optional[int] = None
    repeated_denial_window_minutes: Optional[int] = None
    allowed_gates: Optional[List[str]] = None
    require_registered_vehicle: Optional[bool] = None
    is_active: Optional[bool] = None


class AccessPolicyResponse(BaseModel):
    id: str
    organization_id: str
    name: str
    description: Optional[str] = None
    allow_whitelist: bool
    allow_registered: bool
    allow_visitors: bool
    block_blacklist: bool
    block_suspended: bool
    after_hours_restriction: bool
    start_hour: int
    end_hour: int
    repeated_denial_threshold: int = 3
    repeated_denial_window_minutes: int = 30
    allowed_gates: Optional[List[str]] = None
    require_registered_vehicle: bool = True
    is_active: bool
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class AccessEvaluateRequest(BaseModel):
    plate_number: str
    gate_id: Optional[str] = "MAIN_GATE"
    gate_lane: Optional[str] = "Lane 1"
    ocr_confidence: Optional[float] = 95.0
    camera_id: Optional[str] = None
    operator_id: Optional[str] = "autonomous"


class AccessEventResponse(BaseModel):
    id: str
    organization_id: str
    plate_number: str
    normalized_plate: str
    decision: str
    reason_code: str
    reason_message: Optional[str] = None
    gate_id: str
    gate_lane: str
    operator_id: str
    operator_name: str
    ocr_confidence: float
    vehicle_id: Optional[str] = None
    camera_id: Optional[str] = None
    timestamp: datetime

    class Config:
        from_attributes = True


# ==============================================================================
# PARKING SCHEMAS
# ==============================================================================
class ParkingSlotAllocateRequest(BaseModel):
    plate_number: str
    parking_area_id: Optional[str] = None
    preferred_slot_id: Optional[str] = None
    slot_type: Optional[str] = None
    notes: Optional[str] = None


class ParkingSlotReleaseRequest(BaseModel):
    slot_id: Optional[str] = None
    plate_number: Optional[str] = None


class ParkingSlotResponse(BaseModel):
    id: str
    organization_id: str
    parking_area_id: str
    slot_number: str
    floor: str
    zone: str
    slot_type: str
    status: str
    vehicle_id: Optional[str] = None
    normalized_plate: Optional[str] = None
    occupied_at: Optional[datetime] = None
    expected_exit_at: Optional[datetime] = None
    notes: Optional[str] = None
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class ParkingAreaCreate(BaseModel):
    name: str
    location: str = "Main Campus"
    total_slots: int = 50
    enabled: bool = True


class ParkingSlotCreate(BaseModel):
    parking_area_id: str
    slot_number: str
    floor: str = "G"
    zone: str = "Zone A"
    slot_type: str = "STANDARD"
    status: str = "AVAILABLE"
    notes: Optional[str] = None


class ParkingSlotUpdate(BaseModel):
    status: Optional[str] = None
    slot_type: Optional[str] = None
    floor: Optional[str] = None
    zone: Optional[str] = None
    notes: Optional[str] = None


class ParkingTariffUpdate(BaseModel):
    base_hours: Optional[int] = None
    base_fee: Optional[float] = None
    hourly_rate: Optional[float] = None
    grace_period_mins: Optional[int] = None


class ParkingTariffResponse(BaseModel):
    id: str
    organization_id: str
    vehicle_type: str
    base_hours: int
    base_fee: float
    hourly_rate: float
    grace_period_mins: int

    model_config = {"from_attributes": True}


class ParkingAreaResponse(BaseModel):
    id: str
    organization_id: str
    name: str
    location: str
    total_slots: int
    enabled: bool
    slots: Optional[List[ParkingSlotResponse]] = []

    model_config = {"from_attributes": True}


# ==============================================================================
# ENTRY / EXIT SCHEMAS
# ==============================================================================
class EntryRecordRequest(BaseModel):
    plate_number: str
    gate_id: Optional[str] = "MAIN_GATE"
    gate_name: Optional[str] = "Gate Alpha"
    lane: Optional[str] = "Lane 1"
    camera_id: Optional[str] = None
    ocr_confidence: Optional[float] = 95.0
    operator_id: Optional[str] = "system"


class ExitRecordRequest(BaseModel):
    plate_number: str
    gate_id: Optional[str] = "EXIT_GATE"
    gate_name: Optional[str] = "Gate Beta"
    lane: Optional[str] = "Lane 2"
    camera_id: Optional[str] = None
    ocr_confidence: Optional[float] = 95.0
    operator_id: Optional[str] = "system"


class EntryExitEventResponse(BaseModel):
    id: str
    organization_id: str
    vehicle_id: Optional[str] = None
    plate_number: str
    normalized_plate: str
    movement_type: str
    gate_id: str
    gate_name: str
    lane: str
    direction: str
    timestamp: datetime
    access_decision: str
    access_reason: Optional[str] = None
    slot_id: Optional[str] = None
    slot_number: Optional[str] = None
    ocr_confidence: float
    camera_id: Optional[str] = None
    duration_minutes: Optional[int] = None
    dwell_seconds: Optional[int] = None
    entry_event_id: Optional[str] = None

    model_config = {"from_attributes": True}


class VehiclePresenceResponse(BaseModel):
    id: str
    organization_id: str
    vehicle_id: Optional[str] = None
    plate_number: str
    normalized_plate: str
    status: str
    entry_timestamp: datetime
    entry_gate: str
    allocated_slot_id: Optional[str] = None
    allocated_slot_number: Optional[str] = None
    driver_name: str
    category: str
    vehicle_type: str

    class Config:
        from_attributes = True


# ==============================================================================
# CAMERA SCHEMAS
# ==============================================================================
class CameraCreate(BaseModel):
    name: str
    location: str = "Main Entrance"
    gate_id: str = "GATE-ALPHA"
    lane: str = "Lane 1"
    direction: str = "IN"
    camera_type: str = "ENTRY"
    source_type: str = "SIMULATED"
    stream_url: str = "mock://camera-stream"
    enabled: bool = True
    inference_enabled: bool = True
    target_inference_fps: int = 3
    display_fps: int = 30
    queue_capacity: int = 10


class CameraUpdate(BaseModel):
    name: Optional[str] = None
    location: Optional[str] = None
    gate_id: Optional[str] = None
    lane: Optional[str] = None
    direction: Optional[str] = None
    camera_type: Optional[str] = None
    source_type: Optional[str] = None
    stream_url: Optional[str] = None
    enabled: Optional[bool] = None
    inference_enabled: Optional[bool] = None
    target_inference_fps: Optional[int] = None
    queue_capacity: Optional[int] = None
    status: Optional[str] = None


class CameraResponse(BaseModel):
    id: str
    organization_id: str
    name: str
    location: str
    gate_id: str
    lane: str
    direction: str
    camera_type: str
    source_type: str
    stream_url: str
    enabled: bool
    inference_enabled: bool
    target_inference_fps: int
    display_fps: int
    status: str
    last_frame_at: Optional[datetime] = None
    total_frames_received: int
    total_frames_processed: int
    total_frames_dropped: int
    total_recognitions: int
    avg_latency_ms: float
    queue_capacity: int = 10
    queue_depth: int = 0
    overflow_count: int = 0
    stale_frames_dropped: int = 0
    degraded_reason: Optional[str] = None

    model_config = {"from_attributes": True}


# ==============================================================================
# ALERTS & NOTIFICATIONS SCHEMAS
# ==============================================================================
class AlertCreate(BaseModel):
    event_type: str
    severity: str = "MEDIUM"
    title: str
    description: Optional[str] = None
    plate_number: Optional[str] = None
    gate_id: Optional[str] = None
    camera_id: Optional[str] = None
    evidence_data: Optional[Dict[str, Any]] = None


class AlertStatusUpdate(BaseModel):
    status: str
    investigation_notes: Optional[str] = None
    assigned_to: Optional[str] = None


class AlertResponse(BaseModel):
    id: str
    organization_id: str
    event_type: str
    severity: str
    status: str
    title: str
    description: Optional[str] = None
    plate_number: Optional[str] = None
    normalized_plate: Optional[str] = None
    gate_id: Optional[str] = None
    camera_id: Optional[str] = None
    evidence_data: Optional[Dict[str, Any]] = None
    occurrence_count: int = 1
    last_seen_at: Optional[datetime] = None
    assigned_to: Optional[str] = None
    investigation_notes: Optional[str] = None
    acknowledged_at: Optional[datetime] = None
    resolved_at: Optional[datetime] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class NotificationDispatchRequest(BaseModel):
    title: str
    message: str
    type: str = "SYSTEM_TEST"
    severity: str = "MEDIUM"
    channels: List[str] = ["IN_APP", "EMAIL", "WEBHOOK"]


class RecognitionEventResponse(BaseModel):
    id: str
    organization_id: str
    vehicle_id: Optional[str] = None
    camera_id: Optional[str] = None
    gate_id: str
    plate_number: str
    normalized_plate: str
    detection_confidence: float
    ocr_confidence: float
    overall_confidence: float
    inference_latency_ms: float
    no_plate_found: bool
    device: str
    source: str
    metadata_json: Optional[Dict[str, Any]] = None
    timestamp: datetime

    model_config = {"from_attributes": True}


class NotificationResponse(BaseModel):
    id: str
    organization_id: str
    type: str
    title: str
    message: str
    severity: str
    channel: str
    status: str
    read: bool
    metadata_json: Optional[Dict[str, Any]] = None
    created_at: datetime

    class Config:
        from_attributes = True


# ==============================================================================
# AUDIT EVENT SCHEMAS
# ==============================================================================
class AuditEventCreate(BaseModel):
    action: str
    category: str = "SECURITY_OPERATIONS"
    details: Optional[str] = None
    operator_id: Optional[str] = "operator_01"
    operator_name: Optional[str] = "Security Staff"
    target_resource_type: Optional[str] = None
    target_resource_id: Optional[str] = None


class AuditEventResponse(BaseModel):
    id: str
    organization_id: str
    action: str
    category: str
    details: Optional[str] = None
    operator_id: str
    operator_name: str
    ip_address: str
    target_resource_type: Optional[str] = None
    target_resource_id: Optional[str] = None
    timestamp: datetime

    class Config:
        from_attributes = True
