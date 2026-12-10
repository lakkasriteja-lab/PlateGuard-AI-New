"""
PlateGuard AI — Safe Evaluation Data Cleanup Utility
Removes ONLY evaluation-tagged organizations (eval_*) and their dependent child
records in strict foreign-key order while preserving all genuine organizations,
admin accounts, and saved evaluation reports.
"""

import argparse
import sys
from pathlib import Path
from sqlalchemy import text

REPO_ROOT = Path(__file__).resolve().parents[2]
SERVER_DIR = REPO_ROOT / "server"
if str(SERVER_DIR) not in sys.path:
    sys.path.insert(0, str(SERVER_DIR))

from database import SessionLocal  # noqa: E402

EVAL_CHILD_TABLES = [
    "notifications",
    "audit_events",
    "alerts",
    "parking_events",
    "parking_slots",
    "parking_areas",
    "parking_tariffs",
    "entry_exit_events",
    "vehicle_presence",
    "access_events",
    "access_policies",
    "recognition_events",
    "cameras",
    "vehicles",
]


def cleanup_evaluation_run(eval_run_id: str | None = None) -> dict:
    """
    Deletes temporary organizations belonging to `eval_run_id` (or all `eval_%`
    organizations if eval_run_id is None). Never touches genuine organizations.
    """
    db = SessionLocal()
    try:
        if eval_run_id:
            pattern = f"{eval_run_id}_%"
        else:
            pattern = "eval_%"

        org_rows = db.execute(
            text("SELECT id FROM organizations WHERE id LIKE :pat"),
            {"pat": pattern},
        ).fetchall()
        org_ids = [r[0] for r in org_rows]
        if not org_ids:
            return {"deleted_orgs": 0, "tables": {}}

        deleted = {}
        for table in EVAL_CHILD_TABLES:
            res = db.execute(
                text(f'DELETE FROM "{table}" WHERE organization_id = ANY(:oids)'),
                {"oids": org_ids},
            )
            deleted[table] = res.rowcount

        res_users = db.execute(
            text("DELETE FROM users WHERE organization_id = ANY(:oids) AND role != 'super_admin'"),
            {"oids": org_ids},
        )
        deleted["users"] = res_users.rowcount

        res_orgs = db.execute(
            text("DELETE FROM organizations WHERE id = ANY(:oids)"),
            {"oids": org_ids},
        )
        deleted["organizations"] = res_orgs.rowcount
        db.commit()
        return {"deleted_orgs": len(org_ids), "tables": deleted}
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Clean temporary PlateGuard evaluation data")
    parser.add_argument("--run-id", default=None, help="Specific eval_run_id prefix to remove")
    args = parser.parse_args()
    summary = cleanup_evaluation_run(args.run_id)
    print("Evaluation cleanup summary:", summary)
