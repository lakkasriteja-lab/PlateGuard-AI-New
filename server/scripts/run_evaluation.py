"""
PlateGuard AI — Reproducible IEEE Evaluation & Benchmark CLI Runner

Executes real multi-trial AI inference, multi-organization PostgreSQL backend
P95 measurements, end-to-end vehicle lifecycle verification, and the 6 IEEE
automated test suites (99 tests + project hardening suites), compares results
against published paper reference baselines, saves JSON/CSV/MD artifacts in
docs/evaluation_runs/, and cleans up its own isolated eval_* dataset.

Usage:
    python server/scripts/run_evaluation.py --profile standard
    python server/scripts/run_evaluation.py --profile stress --skip-tests
"""

import argparse
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
SERVER_DIR = REPO_ROOT / "server"
if str(SERVER_DIR) not in sys.path:
    sys.path.insert(0, str(SERVER_DIR))

from services.evaluation_service import EVALUATION_PROFILES, execute_evaluation  # noqa: E402


def main():
    parser = argparse.ArgumentParser(description="Run reproducible PlateGuard AI IEEE evaluation.")
    parser.add_argument(
        "--profile",
        choices=list(EVALUATION_PROFILES.keys()),
        default="standard",
        help="Evaluation profile controlling AI and backend trial counts (default: standard).",
    )
    parser.add_argument("--anpr-trials", type=int, default=None, help="Override ANPR trial count.")
    parser.add_argument("--api-trials", type=int, default=None, help="Override backend API trial count.")
    parser.add_argument("--skip-tests", action="store_true", help="Skip running pytest suites.")
    args = parser.parse_args()

    print(f"[Evaluation] Starting profile={args.profile} (run_tests={not args.skip_tests})...")
    report = execute_evaluation(
        profile=args.profile,
        anpr_trials=args.anpr_trials,
        api_trials=args.api_trials,
        run_tests=not args.skip_tests,
    )

    ai = report["anpr_pipeline"]
    suites = report["functional_suites"]["summary"]
    e2e = report["e2e_lifecycle"]

    print(f"\n=== Evaluation Complete: {report['run_id']} ===")
    print(f"Device: {report['environment']['device']} | DB: {report['environment']['database']} ({report['environment']['db_connected']})")
    print(
        f"ANPR Pipeline ({ai['valid_samples']} samples): "
        f"mean={ai['mean_ms']}ms, min={ai['min_ms']}ms, max={ai['max_ms']}ms, P95={ai['p95_ms']}ms"
    )
    print("\nBackend P95 Summary:")
    for op, stats in report["backend_endpoints"].items():
        cmp = stats["comparison"]
        print(
            f"  - {op}: client_p95={stats['client_p95_ms']}ms | server_p95={stats['server_p95_ms']}ms "
            f"(ref={cmp['reference_ms']}ms, status={cmp['status']})"
        )
    print(f"\nE2E Lifecycle: {e2e['status']} ({sum(1 for s in e2e['steps'] if s['passed'])}/{len(e2e['steps'])} steps)")
    if not args.skip_tests:
        print(
            f"Pytest Suites: total={suites['total']}, passed={suites['passed']}, "
            f"failed={suites['failed']}, skipped={suites['skipped']}"
        )
    print(f"Artifacts saved under: docs/evaluation_runs/{report['run_id']}.{{json,csv,md}}")

    if e2e["status"] != "PASS" or (not args.skip_tests and (suites["failed"] > 0 or suites["skipped"] > 0)):
        sys.exit(1)


if __name__ == "__main__":
    main()
