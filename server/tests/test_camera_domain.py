"""
PlateGuard AI — Multi-Camera Ingestion & Bounded Queue Domain Test Suite (25 Tests)
Verifies per-camera registration, frame sampling, bounded queues, stale-frame dropping,
overflow alerts, health derivation, fault isolation, and tenant scoping.
"""

from datetime import datetime, timedelta
import uuid
import pytest

from database import SessionLocal
from models import Alert, Camera, Organization
from services.camera_ingestion import CameraIngestionManager


def _create_camera(org_id: str, name: str = "Gate Cam", target_fps: int = 3, queue_cap: int = 5, enabled: bool = True):
    db = SessionLocal()
    if not db.query(Organization).filter(Organization.id == org_id).first():
        db.add(Organization(id=org_id, name=f"Org {org_id}", status="active"))
    cam = Camera(
        id=f"CAM-{uuid.uuid4().hex[:6]}",
        organization_id=org_id,
        name=name,
        gate_id="MAIN_GATE",
        lane="Lane 1",
        direction="IN",
        enabled=enabled,
        inference_enabled=True,
        target_inference_fps=target_fps,
        display_fps=30,
        queue_capacity=queue_cap,
        status="ONLINE" if enabled else "STOPPED",
    )
    db.add(cam)
    db.commit()
    db.refresh(cam)
    db.close()
    return cam.id


def test_01_camera_initial_worker_state():
    mgr = CameraIngestionManager()
    org_id = f"org_cam_{uuid.uuid4().hex[:6]}"
    cam_id = _create_camera(org_id)
    db = SessionLocal()
    try:
        cam = db.query(Camera).filter(Camera.id == cam_id).first()
        res = mgr.enqueue_frame(db, cam, {"seq": 1, "force_sample": True})
        assert res["accepted"] is True
        assert res["queueDepth"] == 1
    finally:
        db.close()


def test_02_disabled_camera_rejects_frames():
    mgr = CameraIngestionManager()
    org_id = f"org_cam_{uuid.uuid4().hex[:6]}"
    cam_id = _create_camera(org_id, enabled=False)
    db = SessionLocal()
    try:
        cam = db.query(Camera).filter(Camera.id == cam_id).first()
        res = mgr.enqueue_frame(db, cam, {"seq": 1, "force_sample": True})
        assert res["accepted"] is False
        assert res["reason"] == "CAMERA_DISABLED_OR_STOPPED"
    finally:
        db.close()


def test_03_inference_switch_off_skips_sampling():
    mgr = CameraIngestionManager()
    org_id = f"org_cam_{uuid.uuid4().hex[:6]}"
    cam_id = _create_camera(org_id)
    db = SessionLocal()
    try:
        cam = db.query(Camera).filter(Camera.id == cam_id).first()
        cam.inference_enabled = False
        res = mgr.enqueue_frame(db, cam, {"seq": 1})
        assert res["accepted"] is True
        assert res["sampled"] is False
        assert res["reason"] == "INFERENCE_SWITCH_OFF"
    finally:
        db.close()


def test_04_frame_sampling_enforces_target_fps():
    mgr = CameraIngestionManager()
    org_id = f"org_cam_{uuid.uuid4().hex[:6]}"
    cam_id = _create_camera(org_id, target_fps=2)  # min interval 0.5s
    db = SessionLocal()
    try:
        cam = db.query(Camera).filter(Camera.id == cam_id).first()
        t0 = datetime(2026, 12, 8, 12, 0, 0)
        r1 = mgr.enqueue_frame(db, cam, {"seq": 1}, now=t0)
        r2 = mgr.enqueue_frame(db, cam, {"seq": 2}, now=t0 + timedelta(milliseconds=100))
        r3 = mgr.enqueue_frame(db, cam, {"seq": 3}, now=t0 + timedelta(milliseconds=600))
        assert r1["sampled"] is True
        assert r2["sampled"] is False
        assert r2["reason"] == "FRAME_SKIPPED_BY_SAMPLER"
        assert r3["sampled"] is True
    finally:
        db.close()


def test_05_frame_sampling_counts_all_received_frames():
    mgr = CameraIngestionManager()
    org_id = f"org_cam_{uuid.uuid4().hex[:6]}"
    cam_id = _create_camera(org_id, target_fps=1)
    db = SessionLocal()
    try:
        cam = db.query(Camera).filter(Camera.id == cam_id).first()
        t0 = datetime(2026, 12, 8, 12, 0, 0)
        for i in range(10):
            mgr.enqueue_frame(db, cam, {"seq": i}, now=t0 + timedelta(milliseconds=i * 50))
        db.commit()
        assert cam.total_frames_received == 10
        assert cam.queue_depth == 1
    finally:
        db.close()


def test_06_bounded_queue_never_exceeds_capacity():
    mgr = CameraIngestionManager()
    org_id = f"org_cam_{uuid.uuid4().hex[:6]}"
    cam_id = _create_camera(org_id, queue_cap=4)
    db = SessionLocal()
    try:
        cam = db.query(Camera).filter(Camera.id == cam_id).first()
        for i in range(12):
            mgr.enqueue_frame(db, cam, {"seq": i, "force_sample": True})
        assert cam.queue_depth == 4
        assert cam.stale_frames_dropped == 8
    finally:
        db.close()


def test_07_stale_frame_dropping_evicts_oldest_frame():
    mgr = CameraIngestionManager()
    org_id = f"org_cam_{uuid.uuid4().hex[:6]}"
    cam_id = _create_camera(org_id, queue_cap=2)
    db = SessionLocal()
    try:
        cam = db.query(Camera).filter(Camera.id == cam_id).first()
        mgr.enqueue_frame(db, cam, {"tag": "oldest", "force_sample": True})
        mgr.enqueue_frame(db, cam, {"tag": "middle", "force_sample": True})
        r3 = mgr.enqueue_frame(db, cam, {"tag": "newest", "force_sample": True})
        assert r3["droppedStale"] is True
        p1 = mgr.process_next_frame(db, cam)
        p2 = mgr.process_next_frame(db, cam)
        assert p1["payload"]["tag"] == "middle"
        assert p2["payload"]["tag"] == "newest"
    finally:
        db.close()


def test_08_queue_overflow_raises_overflow_alert():
    mgr = CameraIngestionManager()
    org_id = f"org_cam_{uuid.uuid4().hex[:6]}"
    cam_id = _create_camera(org_id, queue_cap=2)
    db = SessionLocal()
    try:
        cam = db.query(Camera).filter(Camera.id == cam_id).first()
        for i in range(4):
            mgr.enqueue_frame(db, cam, {"seq": i, "force_sample": True})
        db.commit()
        alert = db.query(Alert).filter(Alert.organization_id == org_id, Alert.event_type == "QUEUE_OVERFLOW").first()
        assert alert is not None
        assert cam.status == "DEGRADED"
        assert cam.overflow_count == 2
    finally:
        db.close()


def test_09_process_next_frame_decrements_queue_depth():
    mgr = CameraIngestionManager()
    org_id = f"org_cam_{uuid.uuid4().hex[:6]}"
    cam_id = _create_camera(org_id, queue_cap=5)
    db = SessionLocal()
    try:
        cam = db.query(Camera).filter(Camera.id == cam_id).first()
        mgr.enqueue_frame(db, cam, {"seq": 1, "force_sample": True})
        mgr.enqueue_frame(db, cam, {"seq": 2, "force_sample": True})
        assert cam.queue_depth == 2
        mgr.process_next_frame(db, cam, latency_ms=28.0)
        assert cam.queue_depth == 1
        assert cam.total_frames_processed == 1
    finally:
        db.close()


def test_10_process_empty_queue_returns_none():
    mgr = CameraIngestionManager()
    org_id = f"org_cam_{uuid.uuid4().hex[:6]}"
    cam_id = _create_camera(org_id)
    db = SessionLocal()
    try:
        cam = db.query(Camera).filter(Camera.id == cam_id).first()
        assert mgr.process_next_frame(db, cam) is None
    finally:
        db.close()


def test_11_high_latency_marks_camera_degraded_and_alerts():
    mgr = CameraIngestionManager()
    org_id = f"org_cam_{uuid.uuid4().hex[:6]}"
    cam_id = _create_camera(org_id)
    db = SessionLocal()
    try:
        cam = db.query(Camera).filter(Camera.id == cam_id).first()
        mgr.enqueue_frame(db, cam, {"seq": 1, "force_sample": True})
        mgr.process_next_frame(db, cam, latency_ms=950.0)
        db.commit()
        assert cam.status == "DEGRADED"
        alert = db.query(Alert).filter(Alert.organization_id == org_id, Alert.event_type == "CAMERA_DEGRADED").first()
        assert alert is not None
    finally:
        db.close()


def test_12_offline_timeout_marks_camera_offline_and_alerts():
    mgr = CameraIngestionManager()
    org_id = f"org_cam_{uuid.uuid4().hex[:6]}"
    cam_id = _create_camera(org_id)
    db = SessionLocal()
    try:
        cam = db.query(Camera).filter(Camera.id == cam_id).first()
        cam.last_frame_at = datetime.utcnow() - timedelta(minutes=5)
        status_val = mgr.evaluate_camera_health(db, cam)
        db.commit()
        assert status_val == "OFFLINE"
        alert = db.query(Alert).filter(Alert.organization_id == org_id, Alert.event_type == "CAMERA_OFFLINE").first()
        assert alert is not None
    finally:
        db.close()


def test_13_fault_isolation_overloaded_camera_does_not_affect_peer():
    mgr = CameraIngestionManager()
    org_id = f"org_cam_{uuid.uuid4().hex[:6]}"
    cam1_id = _create_camera(org_id, name="Overloaded Cam", queue_cap=2)
    cam2_id = _create_camera(org_id, name="Healthy Cam", queue_cap=5)
    db = SessionLocal()
    try:
        cam1 = db.query(Camera).filter(Camera.id == cam1_id).first()
        cam2 = db.query(Camera).filter(Camera.id == cam2_id).first()
        for i in range(10):
            mgr.enqueue_frame(db, cam1, {"seq": i, "force_sample": True})
        r_peer = mgr.enqueue_frame(db, cam2, {"seq": 1, "force_sample": True})
        mgr.process_next_frame(db, cam2, latency_ms=25.0)
        assert cam1.status == "DEGRADED"
        assert r_peer["accepted"] is True
        assert cam2.status == "ONLINE"
        assert cam2.total_frames_dropped == 0
    finally:
        db.close()


def test_14_recognition_counter_increments_when_plate_detected():
    mgr = CameraIngestionManager()
    org_id = f"org_cam_{uuid.uuid4().hex[:6]}"
    cam_id = _create_camera(org_id)
    db = SessionLocal()
    try:
        cam = db.query(Camera).filter(Camera.id == cam_id).first()
        mgr.enqueue_frame(db, cam, {"seq": 1, "force_sample": True})
        mgr.process_next_frame(db, cam, latency_ms=30.0, recognized_plate="TS09AB4821")
        assert cam.total_recognitions == 1
    finally:
        db.close()


def test_15_average_latency_updates_incrementally():
    mgr = CameraIngestionManager()
    org_id = f"org_cam_{uuid.uuid4().hex[:6]}"
    cam_id = _create_camera(org_id)
    db = SessionLocal()
    try:
        cam = db.query(Camera).filter(Camera.id == cam_id).first()
        mgr.enqueue_frame(db, cam, {"seq": 1, "force_sample": True})
        mgr.process_next_frame(db, cam, latency_ms=20.0)
        mgr.enqueue_frame(db, cam, {"seq": 2, "force_sample": True})
        mgr.process_next_frame(db, cam, latency_ms=40.0)
        assert cam.avg_latency_ms == 30.0
    finally:
        db.close()


def test_16_healthy_frame_recovers_degraded_camera_when_queue_clears():
    mgr = CameraIngestionManager()
    org_id = f"org_cam_{uuid.uuid4().hex[:6]}"
    cam_id = _create_camera(org_id, queue_cap=2)
    db = SessionLocal()
    try:
        cam = db.query(Camera).filter(Camera.id == cam_id).first()
        for i in range(4):
            mgr.enqueue_frame(db, cam, {"seq": i, "force_sample": True})
        assert cam.status == "DEGRADED"
        mgr.process_next_frame(db, cam, latency_ms=30.0)
        assert cam.status == "ONLINE"
    finally:
        db.close()


def test_17_evaluate_health_stopped_when_disabled():
    mgr = CameraIngestionManager()
    org_id = f"org_cam_{uuid.uuid4().hex[:6]}"
    cam_id = _create_camera(org_id, enabled=False)
    db = SessionLocal()
    try:
        cam = db.query(Camera).filter(Camera.id == cam_id).first()
        assert mgr.evaluate_camera_health(db, cam) == "STOPPED"
    finally:
        db.close()


def test_18_last_frame_timestamp_updated_on_enqueue():
    mgr = CameraIngestionManager()
    org_id = f"org_cam_{uuid.uuid4().hex[:6]}"
    cam_id = _create_camera(org_id)
    db = SessionLocal()
    try:
        cam = db.query(Camera).filter(Camera.id == cam_id).first()
        assert cam.last_frame_at is None
        ts = datetime(2026, 12, 8, 15, 30, 0)
        mgr.enqueue_frame(db, cam, {"seq": 1}, now=ts)
        assert cam.last_frame_at == ts
    finally:
        db.close()


def test_19_queue_capacity_updates_dynamically():
    mgr = CameraIngestionManager()
    org_id = f"org_cam_{uuid.uuid4().hex[:6]}"
    cam_id = _create_camera(org_id, queue_cap=3)
    db = SessionLocal()
    try:
        cam = db.query(Camera).filter(Camera.id == cam_id).first()
        cam.queue_capacity = 6
        for i in range(5):
            r = mgr.enqueue_frame(db, cam, {"seq": i, "force_sample": True})
            assert r["droppedStale"] is False
        assert cam.queue_depth == 5
    finally:
        db.close()


def test_20_reset_clears_in_memory_workers():
    mgr = CameraIngestionManager()
    org_id = f"org_cam_{uuid.uuid4().hex[:6]}"
    cam_id = _create_camera(org_id)
    db = SessionLocal()
    try:
        cam = db.query(Camera).filter(Camera.id == cam_id).first()
        mgr.enqueue_frame(db, cam, {"seq": 1, "force_sample": True})
        mgr.reset()
        assert mgr.process_next_frame(db, cam) is None
    finally:
        db.close()


def test_21_stopped_camera_status_blocks_enqueue_even_if_enabled_flag_true():
    mgr = CameraIngestionManager()
    org_id = f"org_cam_{uuid.uuid4().hex[:6]}"
    cam_id = _create_camera(org_id)
    db = SessionLocal()
    try:
        cam = db.query(Camera).filter(Camera.id == cam_id).first()
        cam.status = "STOPPED"
        res = mgr.enqueue_frame(db, cam, {"seq": 1, "force_sample": True})
        assert res["accepted"] is False
    finally:
        db.close()


def test_22_duplicate_overflow_alerts_merged():
    mgr = CameraIngestionManager()
    org_id = f"org_cam_{uuid.uuid4().hex[:6]}"
    cam_id = _create_camera(org_id, queue_cap=1)
    db = SessionLocal()
    try:
        cam = db.query(Camera).filter(Camera.id == cam_id).first()
        for i in range(5):
            mgr.enqueue_frame(db, cam, {"seq": i, "force_sample": True})
        db.commit()
        alerts = db.query(Alert).filter(Alert.organization_id == org_id, Alert.event_type == "QUEUE_OVERFLOW").all()
        assert len(alerts) == 1
        assert alerts[0].occurrence_count == 4
    finally:
        db.close()


def test_23_high_fps_sampling_allows_more_frames():
    mgr = CameraIngestionManager()
    org_id = f"org_cam_{uuid.uuid4().hex[:6]}"
    cam_id = _create_camera(org_id, target_fps=10)  # min interval 0.1s
    db = SessionLocal()
    try:
        cam = db.query(Camera).filter(Camera.id == cam_id).first()
        t0 = datetime(2026, 12, 8, 12, 0, 0)
        sampled = 0
        for i in range(5):
            r = mgr.enqueue_frame(db, cam, {"seq": i}, now=t0 + timedelta(milliseconds=i * 120))
            if r["sampled"]:
                sampled += 1
        assert sampled == 5
    finally:
        db.close()


def test_24_multi_tenant_camera_isolation():
    org_a = f"org_ca_{uuid.uuid4().hex[:6]}"
    org_b = f"org_cb_{uuid.uuid4().hex[:6]}"
    cam_a = _create_camera(org_a, name="Org A Cam")
    cam_b = _create_camera(org_b, name="Org B Cam")
    db = SessionLocal()
    try:
        cams_a = db.query(Camera).filter(Camera.organization_id == org_a).all()
        cams_b = db.query(Camera).filter(Camera.organization_id == org_b).all()
        assert [c.id for c in cams_a] == [cam_a]
        assert [c.id for c in cams_b] == [cam_b]
    finally:
        db.close()


def test_25_camera_health_remains_online_within_timeout():
    mgr = CameraIngestionManager()
    org_id = f"org_cam_{uuid.uuid4().hex[:6]}"
    cam_id = _create_camera(org_id)
    db = SessionLocal()
    try:
        cam = db.query(Camera).filter(Camera.id == cam_id).first()
        now = datetime.utcnow()
        cam.last_frame_at = now - timedelta(seconds=10)
        cam.avg_latency_ms = 35.0
        assert mgr.evaluate_camera_health(db, cam, now=now) == "ONLINE"
    finally:
        db.close()
