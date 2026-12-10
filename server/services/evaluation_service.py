"""
PlateGuard AI — Reproducible IEEE Evaluation & Comparison Service
Executes genuine multi-trial ANPR inference, multi-org PostgreSQL API benchmarks,
end-to-end lifecycle verification, and optional 6-suite pytest execution.
"""

import csv
import io
import json
import math
import os
import platform
import subprocess
import sys
import threading
import time
import uuid
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from pathlib import Path

from typing import TYPE_CHECKING

import cv2
import numpy as np

if TYPE_CHECKING:
    from fastapi.testclient import TestClient

REPO_ROOT = Path(__file__).resolve().parents[2]
SERVER_DIR = REPO_ROOT / "server"
EVAL_DIR = REPO_ROOT / "docs" / "evaluation_runs"

if str(SERVER_DIR) not in sys.path:
    sys.path.insert(0, str(SERVER_DIR))
if str(SERVER_DIR / "scripts") not in sys.path:
    sys.path.insert(0, str(SERVER_DIR / "scripts"))

from cleanup_evaluation_data import cleanup_evaluation_run  # noqa: E402
from database import SessionLocal, check_db_health, init_db  # noqa: E402
from seed_evaluation_data import seed_evaluation_dataset  # noqa: E402

EVALUATION_PROFILES = {
    "small": {"anpr_trials": 6, "api_trials": 15, "label": "Small Smoke Profile"},
    "standard": {"anpr_trials": 20, "api_trials": 30, "label": "Standard IEEE Profile"},
    "stress": {"anpr_trials": 40, "api_trials": 60, "label": "Stress Profile"},
}

IEEE_PAPER_REFERENCE = {
    "ai_mean_ms": 30.54,
    "ai_min_ms": 14.19,
    "ai_max_ms": 62.11,
    "backend_p95": {
        "Plate lookup": 19.94,
        "Parking inventory and statistics": 17.53,
        "Active vehicle roster": 65.62,
        "Camera fleet telemetry": 14.52,
        "Security alerts and metrics": 15.67,
        "Operational telemetry snapshot": 31.72,
    },
    "suites": [
        {"name": "Backend API", "file": "server/tests/test_backend_api.py", "expected": 12},
        {"name": "ANPR service", "file": "server/tests/test_anpr.py", "expected": 8},
        {"name": "Camera domain", "file": "server/tests/test_camera_domain.py", "expected": 25},
        {"name": "Entry-exit domain", "file": "server/tests/test_entry_exit_domain.py", "expected": 25},
        {"name": "Parking domain", "file": "server/tests/test_parking_domain.py", "expected": 20},
        {"name": "Access-control domain", "file": "server/tests/test_access_control_domain.py", "expected": 9},
    ],
}

SAMPLE_PLATES = [
    "TS 09 AB 4821",
    "KA 05 EV 2024",
    "DL 01 CZ 9999",
    "MH 12 PK 3456",
    "AP 28 TX 1122",
]

_ACTIVE_RUNS_LOCK = threading.Lock()
_ACTIVE_RUNS: dict[str, dict] = {}


def nearest_rank_percentile(samples: list[float], p: float) -> float:
    if not samples:
        return 0.0
    ordered = sorted(samples)
    idx = min(len(ordered) - 1, max(0, math.ceil(p * len(ordered)) - 1))
    return round(ordered[idx], 2)


def compare_against_reference(actual: float | None, reference: float | None) -> dict:
    if actual is None or reference is None:
        return {
            "reference_ms": reference,
            "actual_ms": actual,
            "diff_ms": None,
            "diff_pct": None,
            "status": "Not measured",
        }
    diff = round(actual - reference, 2)
    diff_pct = round((diff / reference) * 100.0, 1) if reference > 0 else 0.0
    if abs(diff_pct) <= 15.0:
        status_label = "Within reference"
    elif actual > reference:
        status_label = "Above reference"
    else:
        status_label = "Below reference"
    return {
        "reference_ms": reference,
        "actual_ms": round(actual, 2),
        "diff_ms": diff,
        "diff_pct": diff_pct,
        "status": status_label,
    }


def _make_plate_image_bytes(plate_text: str) -> bytes:
    img = np.ones((140, 440, 3), dtype=np.uint8) * 255
    cv2.rectangle(img, (6, 6), (434, 134), (0, 0, 0), 3)
    cv2.rectangle(img, (10, 10), (48, 130), (200, 90, 0), -1)
    cv2.putText(img, plate_text, (62, 92), cv2.FONT_HERSHEY_SIMPLEX, 1.4, (0, 0, 0), 4, cv2.LINE_AA)
    _, enc = cv2.imencode(".jpg", img)
    return enc.tobytes()


def _make_blank_image_bytes() -> bytes:
    img = np.ones((240, 320, 3), dtype=np.uint8) * 110
    _, enc = cv2.imencode(".jpg", img)
    return enc.tobytes()


def _run_pytest_suites() -> dict:
    EVAL_DIR.mkdir(parents=True, exist_ok=True)
    xml_path = EVAL_DIR / f"pytest_{uuid.uuid4().hex[:8]}.xml"
    log_path = EVAL_DIR / f"pytest_{uuid.uuid4().hex[:8]}.log"
    suite_files = [s["file"] for s in IEEE_PAPER_REFERENCE["suites"]]
    cmd = [sys.executable, "-m", "pytest", *suite_files, f"--junitxml={xml_path}", "-q"]
    env = os.environ.copy()
    env.setdefault("OMP_NUM_THREADS", "1")
    env.setdefault("MKL_NUM_THREADS", "1")
    with open(log_path, "w", encoding="utf-8") as log_f:
        proc = subprocess.run(
            cmd,
            cwd=str(REPO_ROOT),
            stdin=subprocess.DEVNULL,
            stdout=log_f,
            stderr=subprocess.STDOUT,
            env=env,
            timeout=180,
        )
    try:
        if log_path.exists():
            log_path.unlink()
    except OSError:
        pass

    suite_results = []
    file_to_counts: dict[str, dict] = {}
    if xml_path.exists():
        try:
            tree = ET.parse(xml_path)
            root = tree.getroot()
            for tc in root.iter("testcase"):
                classname = tc.attrib.get("classname", "")
                matched_key = next(
                    (
                        Path(s["file"]).stem
                        for s in IEEE_PAPER_REFERENCE["suites"]
                        if Path(s["file"]).stem in classname
                    ),
                    "unknown",
                )
                bucket = file_to_counts.setdefault(
                    matched_key, {"total": 0, "passed": 0, "failed": 0, "skipped": 0}
                )
                bucket["total"] += 1
                if tc.find("skipped") is not None:
                    bucket["skipped"] += 1
                elif tc.find("failure") is not None or tc.find("error") is not None:
                    bucket["failed"] += 1
                else:
                    bucket["passed"] += 1
        finally:
            try:
                xml_path.unlink()
            except OSError:
                pass

    total_all = passed_all = failed_all = skipped_all = 0
    for s in IEEE_PAPER_REFERENCE["suites"]:
        stem = Path(s["file"]).stem
        c = file_to_counts.get(stem, {"total": 0, "passed": 0, "failed": 0, "skipped": 0})
        total_all += c["total"]
        passed_all += c["passed"]
        failed_all += c["failed"]
        skipped_all += c["skipped"]
        suite_results.append({
            "suite": s["name"],
            "file": s["file"],
            "paper_expected": s["expected"],
            "total": c["total"],
            "passed": c["passed"],
            "failed": c["failed"],
            "skipped": c["skipped"],
            "status": "PASS" if c["total"] > 0 and c["failed"] == 0 and c["skipped"] == 0 else "FAIL",
        })

    return {
        "exit_code": proc.returncode,
        "suites": suite_results,
        "summary": {
            "total": total_all,
            "passed": passed_all,
            "failed": failed_all,
            "skipped": skipped_all,
        },
    }


def _run_e2e_lifecycle_probe(client: "TestClient", headers: dict, org_beta_headers: dict) -> dict:
    steps = []
    plate = f"TS 09 EV {uuid.uuid4().hex[:4].upper()}"
    norm_plate = plate.replace(" ", "").upper()

    # 1. Vehicle registration
    r_reg = client.post(
        "/api/v1/vehicles",
        json={"plate_number": plate, "vehicle_type": "EV", "category": "VIP", "classification": "VIP", "owner_name": "E2E Eval Driver"},
        headers=headers,
    )
    steps.append(("Vehicle registration", r_reg.status_code == 201))

    # 2. Cross-tenant isolation check
    veh_id = r_reg.json().get("id")
    r_iso = client.get(f"/api/v1/vehicles/{veh_id}", headers=org_beta_headers)
    steps.append(("Cross-tenant isolation (404)", r_iso.status_code == 404))

    # 3. ANPR image scan
    plate_img = _make_plate_image_bytes(norm_plate)
    r_scan = client.post(
        "/api/v1/anpr/scan-and-process",
        files={"file": ("e2e.jpg", plate_img, "image/jpeg")},
        data={"gate_id": "MAIN_GATE", "direction": "IN", "auto_process_movement": "false"},
        headers=headers,
    )
    steps.append(("ANPR recognition scan", r_scan.status_code == 200))

    # 4. Authorization + Entry + Parking allocation
    r_ent = client.post("/api/v1/entry-exit/entry", json={"plate_number": plate, "gate_id": "MAIN_GATE"}, headers=headers)
    steps.append(("Entry + priority slot allocation", r_ent.status_code == 200 and r_ent.json().get("access_decision") == "ALLOW"))

    # 5. Telemetry snapshot reflects active inside
    r_snap = client.get("/api/v1/telemetry/snapshot", headers=headers)
    steps.append(("Telemetry snapshot check", r_snap.status_code == 200 and r_snap.json().get("vehiclesInside", 0) >= 1))

    # 6. Exit + slot release + dwell
    r_exit = client.post("/api/v1/entry-exit/exit", json={"plate_number": plate, "gate_id": "EXIT_GATE"}, headers=headers)
    steps.append(("Exit + dwell + slot release", r_exit.status_code == 200 and r_exit.json().get("movement_type") == "EXIT"))

    # 7. Alert generation & resolution
    r_deny = client.post("/api/v1/access/evaluate", json={"plate_number": "XX 00 EV 9999"}, headers=headers)
    alerts = client.get("/api/v1/alerts", headers=headers).json()
    ack_ok = False
    if alerts:
        aid = alerts[0]["id"]
        ack_ok = client.patch(f"/api/v1/alerts/{aid}/status", json={"status": "RESOLVED"}, headers=headers).status_code == 200
    steps.append(("Denial alert & resolution", r_deny.json().get("decision") == "DENY" and ack_ok))

    # 8. Unified timeline retrieval
    r_tl = client.get(f"/api/v1/entry-exit/timeline/{norm_plate}", headers=headers)
    steps.append(("Unified timeline retrieval", r_tl.status_code == 200 and len(r_tl.json().get("timeline", [])) >= 3))

    passed = all(ok for _, ok in steps)
    return {
        "status": "PASS" if passed else "FAIL",
        "steps": [{"step": name, "passed": ok} for name, ok in steps],
    }


def _update_run_state(run_id: str, **fields):
    with _ACTIVE_RUNS_LOCK:
        if run_id in _ACTIVE_RUNS:
            _ACTIVE_RUNS[run_id].update(fields)


def get_run_status(run_id: str) -> dict | None:
    with _ACTIVE_RUNS_LOCK:
        if run_id in _ACTIVE_RUNS:
            return dict(_ACTIVE_RUNS[run_id])
    saved = load_evaluation_run(run_id)
    if saved:
        return {"run_id": run_id, "status": "COMPLETED", "stage": "Completed", "progress": 100}
    return None


def list_evaluation_runs() -> list[dict]:
    EVAL_DIR.mkdir(parents=True, exist_ok=True)
    items = []
    for f in sorted(EVAL_DIR.glob("eval_*.json"), reverse=True):
        try:
            data = json.loads(f.read_text(encoding="utf-8"))
            items.append({
                "run_id": data.get("run_id"),
                "timestamp": data.get("timestamp"),
                "profile": data.get("profile"),
                "anpr_mean_ms": data.get("anpr_pipeline", {}).get("mean_ms"),
                "tests_passed": data.get("functional_suites", {}).get("summary", {}).get("passed"),
                "tests_total": data.get("functional_suites", {}).get("summary", {}).get("total"),
                "e2e_status": data.get("e2e_lifecycle", {}).get("status"),
            })
        except Exception:
            continue
    return items


def load_evaluation_run(run_id: str) -> dict | None:
    path = EVAL_DIR / f"{run_id}.json"
    if not path.exists():
        return None
    return json.loads(path.read_text(encoding="utf-8"))


def load_latest_evaluation() -> dict | None:
    latest = EVAL_DIR / "latest.json"
    if not latest.exists():
        return None
    return json.loads(latest.read_text(encoding="utf-8"))


def _save_evaluation_artifacts(report: dict):
    EVAL_DIR.mkdir(parents=True, exist_ok=True)
    run_id = report["run_id"]

    json_path = EVAL_DIR / f"{run_id}.json"
    latest_path = EVAL_DIR / "latest.json"
    csv_path = EVAL_DIR / f"{run_id}.csv"
    md_path = EVAL_DIR / f"{run_id}.md"

    payload_str = json.dumps(report, indent=2)
    json_path.write_text(payload_str, encoding="utf-8")
    latest_path.write_text(payload_str, encoding="utf-8")

    # CSV table of metric comparisons
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(["Category", "Metric", "IEEE Reference (ms)", "Actual Client P95/Val (ms)", "Server P95 (ms)", "Diff (ms)", "Diff (%)", "Status"])
    ai = report["anpr_pipeline"]
    for label, comp in [
        ("AI Pipeline Mean", ai["comparison"]["mean"]),
        ("AI Pipeline Min", ai["comparison"]["min"]),
        ("AI Pipeline Max", ai["comparison"]["max"]),
    ]:
        writer.writerow(["ANPR", label, comp["reference_ms"], comp["actual_ms"], "", comp["diff_ms"], comp["diff_pct"], comp["status"]])
    for op, info in report["backend_endpoints"].items():
        comp = info["comparison"]
        writer.writerow(["Backend P95", op, comp["reference_ms"], info["client_p95_ms"], info["server_p95_ms"], comp["diff_ms"], comp["diff_pct"], comp["status"]])
    csv_path.write_text(buf.getvalue(), encoding="utf-8")

    # Markdown report
    env = report["environment"]
    lines = [
        f"# PlateGuard AI Evaluation Report — `{run_id}`",
        "",
        f"- **Timestamp:** {report['timestamp']}",
        f"- **Profile:** {report['profile']} (`anpr_trials={ai['valid_samples']}`, `api_trials={report['config']['api_trials']}`)",
        f"- **Environment:** {env['os']} · {env['processor']} · Python {env['python']}",
        f"- **Database:** {env['database']} (`connected={env['db_connected']}`)",
        f"- **AI Models:** YOLOv8 (`yolo_ready={env['yolo_ready']}`), OpenCV (`opencv_ready={env['opencv_ready']}`), EasyOCR (`easyocr_ready={env['easyocr_ready']}`), Device: `{env['device']}`",
        f"- **Camera Mode:** {report['camera_test_mode']}",
        "",
        "## AI Pipeline Latency Comparison",
        "",
        "| Metric | IEEE Reference | Actual Measured | Diff | Status |",
        "|---|---:|---:|---:|---|",
        f"| Mean inference time | {ai['comparison']['mean']['reference_ms']} ms | {ai['mean_ms']} ms | {ai['comparison']['mean']['diff_ms']:+} ms | {ai['comparison']['mean']['status']} |",
        f"| Minimum inference time | {ai['comparison']['min']['reference_ms']} ms | {ai['min_ms']} ms | {ai['comparison']['min']['diff_ms']:+} ms | {ai['comparison']['min']['status']} |",
        f"| Maximum inference time | {ai['comparison']['max']['reference_ms']} ms | {ai['max_ms']} ms | {ai['comparison']['max']['diff_ms']:+} ms | {ai['comparison']['max']['status']} |",
        f"| P50 / P95 inference time | — | {ai['p50_ms']} ms / {ai['p95_ms']} ms | — | Measured |",
        "",
        "## Backend API P95 Comparison",
        "",
        "| Operation | IEEE Reference P95 | Actual Client P95 | Server Processing P95 | Diff (Client vs Ref) | Status |",
        "|---|---:|---:|---:|---:|---|",
    ]
    for op, info in report["backend_endpoints"].items():
        c = info["comparison"]
        lines.append(
            f"| {op} | {c['reference_ms']} ms | {info['client_p95_ms']} ms | {info['server_p95_ms']} ms | {c['diff_ms']:+} ms ({c['diff_pct']:+}%) | {c['status']} |"
        )
    lines.extend([
        "",
        "## Functional Verification Suites",
        "",
        "| Suite | Paper Expected | Total | Passed | Failed | Skipped | Status |",
        "|---|---:|---:|---:|---:|---:|---|",
    ])
    for s in report["functional_suites"]["suites"]:
        lines.append(f"| {s['suite']} | {s['paper_expected']} | {s['total']} | {s['passed']} | {s['failed']} | {s['skipped']} | {s['status']} |")
    sm = report["functional_suites"]["summary"]
    lines.extend([
        "",
        f"**Overall Suites:** {sm['passed']}/{sm['total']} passed, {sm['failed']} failed, {sm['skipped']} skipped. **E2E Lifecycle:** {report['e2e_lifecycle']['status']}.",
    ])
    md_path.write_text("\n".join(lines), encoding="utf-8")


def execute_evaluation(
    profile: str = "standard",
    anpr_trials: int | None = None,
    api_trials: int | None = None,
    run_tests: bool = True,
    run_id: str | None = None,
) -> dict:
    from main import app  # local import avoids circular startup import
    from routes.anpr import detector, ocr_engine

    prof_cfg = EVALUATION_PROFILES.get(profile, EVALUATION_PROFILES["standard"])
    n_anpr = max(2, int(anpr_trials or prof_cfg["anpr_trials"]))
    n_api = max(5, int(api_trials or prof_cfg["api_trials"]))

    eval_run_id = run_id or f"eval_{datetime.now(timezone.utc).strftime('%Y%m%d_%H%M%S')}_{uuid.uuid4().hex[:6]}"
    with _ACTIVE_RUNS_LOCK:
        _ACTIVE_RUNS[eval_run_id] = {
            "run_id": eval_run_id,
            "status": "RUNNING",
            "stage": "Checking database & AI readiness",
            "progress": 10,
        }

    try:
        init_db()
        detector.wait_until_ready(timeout=15.0)
        ocr_engine.wait_until_ready(timeout=20.0)
        db_health = check_db_health()

        _update_run_state(eval_run_id, stage="Seeding isolated evaluation dataset", progress=20)
        db = SessionLocal()
        try:
            seed_info = seed_evaluation_dataset(db, eval_run_id)
        finally:
            db.close()

        from fastapi.testclient import TestClient

        client = TestClient(app)
        health_res = client.get("/health")
        assert health_res.status_code == 200

        auth_alpha = client.post(
            "/api/v1/auth/login",
            json={"email": seed_info["admin_alpha_email"], "password": seed_info["admin_alpha_password"]},
        ).json()
        auth_beta = client.post(
            "/api/v1/auth/login",
            json={"email": seed_info["admin_beta_email"], "password": seed_info["admin_beta_password"]},
        ).json()
        headers_alpha = {"Authorization": f"Bearer {auth_alpha['token']}", "X-Organization-ID": seed_info["org_alpha_id"]}
        headers_beta = {"Authorization": f"Bearer {auth_beta['token']}", "X-Organization-ID": seed_info["org_beta_id"]}

        # Warmup ANPR
        _update_run_state(eval_run_id, stage=f"Running {n_anpr} AI ANPR trials", progress=35)
        plate_buffers = {p: _make_plate_image_bytes(p.replace(" ", "")) for p in SAMPLE_PLATES}
        blank_bytes = _make_blank_image_bytes()
        client.post("/api/v1/anpr/scan-image", files={"file": ("warmup.jpg", plate_buffers[SAMPLE_PLATES[0]], "image/jpeg")})

        valid_latencies: list[float] = []
        valid_server_latencies: list[float] = []
        recognized_count = 0
        no_plate_valid_trials = 0
        for idx in range(n_anpr):
            plate = SAMPLE_PLATES[idx % len(SAMPLE_PLATES)]
            t0 = time.perf_counter()
            r = client.post("/api/v1/anpr/scan-image", files={"file": (f"sample_{idx}.jpg", plate_buffers[plate], "image/jpeg")})
            elapsed = (time.perf_counter() - t0) * 1000.0
            if r.status_code == 200:
                body = r.json()
                valid_latencies.append(elapsed)
                valid_server_latencies.append(float(body.get("inference_latency_ms") or elapsed))
                if body.get("no_plate_found"):
                    no_plate_valid_trials += 1
                else:
                    recognized_count += 1

        # Negative blank-image trial check (recorded separately)
        r_blank = client.post("/api/v1/anpr/scan-image", files={"file": ("blank.jpg", blank_bytes, "image/jpeg")})
        blank_handled_cleanly = r_blank.status_code == 200 and r_blank.json().get("no_plate_found") is True

        ai_mean = round(sum(valid_latencies) / len(valid_latencies), 2) if valid_latencies else 0.0
        ai_min = round(min(valid_latencies), 2) if valid_latencies else 0.0
        ai_max = round(max(valid_latencies), 2) if valid_latencies else 0.0
        ai_p50 = nearest_rank_percentile(valid_latencies, 0.50)
        ai_p95 = nearest_rank_percentile(valid_latencies, 0.95)

        # Backend API trials
        _update_run_state(eval_run_id, stage=f"Running {n_api} trials across 6 backend operations", progress=55)
        endpoint_specs = [
            ("Plate lookup", "/api/v1/vehicles/lookup/TS09AB4821"),
            ("Parking inventory and statistics", "/api/v1/parking/stats"),
            ("Active vehicle roster", "/api/v1/entry-exit/active"),
            ("Camera fleet telemetry", "/api/v1/cameras/telemetry/summary"),
            ("Security alerts and metrics", "/api/v1/alerts/metrics/summary"),
            ("Operational telemetry snapshot", "/api/v1/telemetry/snapshot"),
        ]
        backend_results = {}
        for label, ep in endpoint_specs:
            client.get(ep, headers=headers_alpha)  # warmup
            client_samples: list[float] = []
            server_samples: list[float] = []
            ok_cnt = 0
            fail_cnt = 0
            for _ in range(n_api):
                t0 = time.perf_counter()
                resp = client.get(ep, headers=headers_alpha)
                dt_ms = (time.perf_counter() - t0) * 1000.0
                if resp.status_code == 200:
                    ok_cnt += 1
                    client_samples.append(dt_ms)
                    srv_hdr = resp.headers.get("x-process-time-ms")
                    server_samples.append(float(srv_hdr) if srv_hdr else dt_ms)
                else:
                    fail_cnt += 1

            c_p95 = nearest_rank_percentile(client_samples, 0.95)
            s_p95 = nearest_rank_percentile(server_samples, 0.95)
            c_p50 = nearest_rank_percentile(client_samples, 0.50)
            c_mean = round(sum(client_samples) / len(client_samples), 2) if client_samples else 0.0
            c_min = round(min(client_samples), 2) if client_samples else 0.0
            c_max = round(max(client_samples), 2) if client_samples else 0.0
            ref_val = IEEE_PAPER_REFERENCE["backend_p95"][label]
            backend_results[label] = {
                "requests": n_api,
                "successful": ok_cnt,
                "failed": fail_cnt,
                "mean_ms": c_mean,
                "min_ms": c_min,
                "max_ms": c_max,
                "median_ms": c_p50,
                "client_p95_ms": c_p95,
                "server_p95_ms": s_p95,
                "raw_client_samples_ms": [round(x, 2) for x in client_samples],
                "raw_server_samples_ms": [round(x, 2) for x in server_samples],
                "comparison": compare_against_reference(c_p95, ref_val),
            }

        # Measure real bcrypt password hashing & verification latency (Section VI-A)
        from utils.auth import hash_password, verify_password
        tb0 = time.perf_counter()
        sample_hash = hash_password("Benchmark_Bcrypt_2026!")
        bcrypt_hash_ms = round((time.perf_counter() - tb0) * 1000.0, 2)
        tb1 = time.perf_counter()
        verify_password("Benchmark_Bcrypt_2026!", sample_hash)
        bcrypt_verify_ms = round((time.perf_counter() - tb1) * 1000.0, 2)

        # End-to-end lifecycle verification
        _update_run_state(eval_run_id, stage="Running end-to-end vehicle lifecycle scenario", progress=72)
        e2e_res = _run_e2e_lifecycle_probe(client, headers_alpha, headers_beta)

        # Functional test suites
        if run_tests:
            _update_run_state(eval_run_id, stage="Executing 6 IEEE pytest suites (99 tests)", progress=82)
            suites_res = _run_pytest_suites()
        else:
            suites_res = {
                "exit_code": None,
                "suites": [
                    {
                        "suite": s["name"],
                        "file": s["file"],
                        "paper_expected": s["expected"],
                        "total": 0,
                        "passed": 0,
                        "failed": 0,
                        "skipped": 0,
                        "status": "NOT_RUN",
                    }
                    for s in IEEE_PAPER_REFERENCE["suites"]
                ],
                "summary": {"total": 0, "passed": 0, "failed": 0, "skipped": 0},
            }

        _update_run_state(eval_run_id, stage="Cleaning up isolated evaluation data", progress=94)
        cleanup_summary = cleanup_evaluation_run(eval_run_id)

        report = {
            "run_id": eval_run_id,
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "profile": profile,
            "config": {"anpr_trials": n_anpr, "api_trials": n_api, "run_tests": run_tests},
            "environment": {
                "os": platform.platform(),
                "processor": platform.processor(),
                "python": platform.python_version(),
                "database": db_health.get("engine"),
                "db_connected": db_health.get("connected"),
                "db_latency_ms": db_health.get("latency_ms"),
                "model_name": f"{detector.model_name} + {ocr_engine.engine_name}",
                "device": detector.get_device(),
                "yolo_ready": detector.yolo_ready,
                "opencv_ready": detector.opencv_ready,
                "easyocr_ready": ocr_engine.is_ready,
            },
            "camera_test_mode": "Software Test Mode / Simulated Ingestion (Physical RTSP not connected)",
            "anpr_pipeline": {
                "valid_samples": len(valid_latencies),
                "plates_extracted": recognized_count,
                "no_plate_on_valid_samples": no_plate_valid_trials,
                "blank_negative_rejected_cleanly": blank_handled_cleanly,
                "mean_ms": ai_mean,
                "min_ms": ai_min,
                "max_ms": ai_max,
                "p50_ms": ai_p50,
                "p95_ms": ai_p95,
                "server_inference_mean_ms": round(sum(valid_server_latencies) / len(valid_server_latencies), 2)
                if valid_server_latencies
                else 0.0,
                "raw_samples_ms": [round(x, 2) for x in valid_latencies],
                "raw_server_samples_ms": [round(x, 2) for x in valid_server_latencies],
                "comparison": {
                    "mean": compare_against_reference(ai_mean, IEEE_PAPER_REFERENCE["ai_mean_ms"]),
                    "min": compare_against_reference(ai_min, IEEE_PAPER_REFERENCE["ai_min_ms"]),
                    "max": compare_against_reference(ai_max, IEEE_PAPER_REFERENCE["ai_max_ms"]),
                },
            },
            "security_crypto": {
                "bcrypt_hash_ms": bcrypt_hash_ms,
                "bcrypt_verify_ms": bcrypt_verify_ms,
                "paper_reference_hash_ms": 358.53,
                "paper_reference_verify_ms": 402.80,
            },
            "backend_endpoints": backend_results,
            "functional_suites": suites_res,
            "e2e_lifecycle": e2e_res,
            "cleanup": cleanup_summary,
            "limitations": [
                "Recognition accuracy is not claimed because no labeled external ANPR ground-truth benchmark dataset was evaluated.",
                "Night-time and adverse weather OCR require physical IR illumination and field validation.",
                "Physical RTSP IP camera feeds and relay barriers were not connected; camera ingestion was validated in software test mode.",
                "Original IEEE paper latencies came from a separate development machine and dataset; current values reflect live CPU + PostgreSQL execution on this host.",
            ],
        }

        _save_evaluation_artifacts(report)
        _update_run_state(eval_run_id, status="COMPLETED", stage="Completed", progress=100)
        return report
    except Exception as exc:
        cleanup_evaluation_run(eval_run_id)
        _update_run_state(eval_run_id, status="FAILED", stage=f"Failed: {exc}", progress=100, error=str(exc))
        raise


def start_evaluation_async(
    profile: str = "standard",
    anpr_trials: int | None = None,
    api_trials: int | None = None,
    run_tests: bool = True,
) -> str:
    run_id = f"eval_{datetime.now(timezone.utc).strftime('%Y%m%d_%H%M%S')}_{uuid.uuid4().hex[:6]}"
    with _ACTIVE_RUNS_LOCK:
        _ACTIVE_RUNS[run_id] = {
            "run_id": run_id,
            "status": "RUNNING",
            "stage": "Queued evaluation run",
            "progress": 5,
        }

    def _worker():
        try:
            execute_evaluation(
                profile=profile,
                anpr_trials=anpr_trials,
                api_trials=api_trials,
                run_tests=run_tests,
                run_id=run_id,
            )
        except Exception:
            pass

    threading.Thread(target=_worker, daemon=True).start()
    return run_id
