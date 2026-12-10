"""
PlateGuard AI — Safe, Dependency-Aware Trial Data Cleanup Script

Safely backs up the active PostgreSQL database, classifies genuine configuration
vs. confirmed trial/demo seed data, inspects foreign-key dependencies, and
removes only confirmed trial records in strict child-to-parent order.

Usage:
    python server/scripts/cleanup_demo_data.py --dry-run
    python server/scripts/cleanup_demo_data.py --execute
"""

import argparse
import json
import os
import shutil
import subprocess
import sys
from datetime import datetime
from pathlib import Path
from urllib.parse import urlparse, unquote

from sqlalchemy import create_engine, text

REPO_ROOT = Path(__file__).resolve().parents[2]
SERVER_DIR = REPO_ROOT / "server"
sys.path.insert(0, str(SERVER_DIR))

from config import settings  # noqa: E402

CONFIRMED_DEMO_ORG_IDS = ("org_nexus_01", "org_apollo_02", "org_demo_judging")
CONFIRMED_DEMO_USER_EMAILS = (
    "admin@nexus.ai",
    "operator@nexus.ai",
    "admin@apollo.org",
    "demo.admin@plateguard.local",
    "demo.operator@plateguard.local",
)
PRESERVED_SUPER_ADMIN_EMAILS = ("superadmin@plateguard.ai",)

# Strict child -> parent order respecting all FK constraints
ORG_SCOPED_TABLES_IN_DELETE_ORDER = [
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


def get_postgres_url() -> str:
    url = settings.DATABASE_URL
    if not url.startswith("postgresql"):
        raise RuntimeError(f"Expected PostgreSQL DATABASE_URL, got: {url}")
    if url.startswith("postgresql://"):
        return url.replace("postgresql://", "postgresql+psycopg2://", 1)
    return url


def find_pg_dump() -> str | None:
    on_path = shutil.which("pg_dump")
    if on_path:
        return on_path
    pg_base = Path(r"C:\Program Files\PostgreSQL")
    if pg_base.exists():
        for version_dir in sorted(pg_base.iterdir(), reverse=True):
            candidate = version_dir / "bin" / "pg_dump.exe"
            if candidate.exists():
                return str(candidate)
    return None


def create_backup(engine, raw_url: str, backup_dir: Path) -> dict:
    backup_dir.mkdir(parents=True, exist_ok=True)
    ts = datetime.now().strftime("%Y%m%d_%H%M%S")
    sql_path = backup_dir / f"plateguard_pg_backup_{ts}.sql"
    json_path = backup_dir / f"plateguard_pg_backup_{ts}.json"

    pg_dump_bin = find_pg_dump()
    pg_dump_used = False
    if pg_dump_bin:
        parsed = urlparse(raw_url)
        env = os.environ.copy()
        if parsed.password:
            env["PGPASSWORD"] = unquote(parsed.password)
        cmd = [
            pg_dump_bin,
            "-h",
            parsed.hostname or "localhost",
            "-p",
            str(parsed.port or 5432),
            "-U",
            unquote(parsed.username or "postgres"),
            "-d",
            parsed.path.lstrip("/"),
            "-f",
            str(sql_path),
        ]
        res = subprocess.run(cmd, env=env, capture_output=True, text=True)
        if res.returncode == 0 and sql_path.exists():
            pg_dump_used = True
        else:
            print(f"[WARN] pg_dump returned {res.returncode}: {res.stderr.strip()}")

    # Always write a complete JSON snapshot as an inspectable secondary backup
    snapshot = {"timestamp": ts, "tables": {}}
    with engine.connect() as conn:
        tables = [
            r[0]
            for r in conn.execute(
                text(
                    "SELECT tablename FROM pg_tables "
                    "WHERE schemaname = 'public' ORDER BY tablename"
                )
            ).fetchall()
        ]
        for table in tables:
            rows = conn.execute(text(f'SELECT * FROM "{table}"')).mappings().all()
            snapshot["tables"][table] = [
                {k: (v.isoformat() if hasattr(v, "isoformat") else v) for k, v in dict(r).items()}
                for r in rows
            ]
    json_path.write_text(json.dumps(snapshot, indent=2), encoding="utf-8")

    return {
        "sql_backup": str(sql_path) if pg_dump_used else None,
        "json_backup": str(json_path),
    }


def analyze_database(conn) -> dict:
    orgs = conn.execute(
        text("SELECT id, name, contact_email, status FROM organizations ORDER BY created_at")
    ).mappings().all()
    users = conn.execute(
        text("SELECT id, organization_id, name, email, role FROM users ORDER BY created_at")
    ).mappings().all()

    demo_orgs = [dict(o) for o in orgs if o["id"] in CONFIRMED_DEMO_ORG_IDS]
    preserved_orgs = [dict(o) for o in orgs if o["id"] not in CONFIRMED_DEMO_ORG_IDS]

    demo_users = [
        dict(u)
        for u in users
        if (
            u["organization_id"] in CONFIRMED_DEMO_ORG_IDS
            or u["email"] in CONFIRMED_DEMO_USER_EMAILS
            or (u["email"] or "").endswith("@demo.plateguard.ai")
        )
        and u["email"] not in PRESERVED_SUPER_ADMIN_EMAILS
        and u["role"] != "super_admin"
    ]
    preserved_users = [dict(u) for u in users if u["id"] not in {du["id"] for du in demo_users}]

    table_counts = {}
    for table in ORG_SCOPED_TABLES_IN_DELETE_ORDER:
        total = conn.execute(text(f'SELECT COUNT(*) FROM "{table}"')).scalar()
        demo_count = conn.execute(
            text(f'SELECT COUNT(*) FROM "{table}" WHERE organization_id = ANY(:org_ids)'),
            {"org_ids": list(CONFIRMED_DEMO_ORG_IDS)},
        ).scalar()
        table_counts[table] = {
            "total": total,
            "trial_to_delete": demo_count,
            "preserved": total - demo_count,
        }

    return {
        "demo_orgs": demo_orgs,
        "preserved_orgs": preserved_orgs,
        "demo_users": demo_users,
        "preserved_users": preserved_users,
        "table_counts": table_counts,
    }


def execute_cleanup(conn, demo_user_ids: list[str]) -> dict:
    deleted = {}
    for table in ORG_SCOPED_TABLES_IN_DELETE_ORDER:
        res = conn.execute(
            text(f'DELETE FROM "{table}" WHERE organization_id = ANY(:org_ids)'),
            {"org_ids": list(CONFIRMED_DEMO_ORG_IDS)},
        )
        deleted[table] = res.rowcount

    if demo_user_ids:
        res_users = conn.execute(
            text("DELETE FROM users WHERE id = ANY(:user_ids)"),
            {"user_ids": demo_user_ids},
        )
        deleted["users"] = res_users.rowcount
    else:
        deleted["users"] = 0

    res_orgs = conn.execute(
        text("DELETE FROM organizations WHERE id = ANY(:org_ids)"),
        {"org_ids": list(CONFIRMED_DEMO_ORG_IDS)},
    )
    deleted["organizations"] = res_orgs.rowcount
    return deleted


def verify_no_orphans(conn) -> list[str]:
    orphans = []
    for table in ORG_SCOPED_TABLES_IN_DELETE_ORDER:
        cnt = conn.execute(
            text(
                f'SELECT COUNT(*) FROM "{table}" t '
                "LEFT JOIN organizations o ON t.organization_id = o.id "
                "WHERE o.id IS NULL"
            )
        ).scalar()
        if cnt:
            orphans.append(f"{table}: {cnt} orphaned rows")
    user_orphans = conn.execute(
        text(
            "SELECT COUNT(*) FROM users u "
            "LEFT JOIN organizations o ON u.organization_id = o.id "
            "WHERE u.organization_id IS NOT NULL AND o.id IS NULL"
        )
    ).scalar()
    if user_orphans:
        orphans.append(f"users: {user_orphans} orphaned rows")
    return orphans


def main():
    parser = argparse.ArgumentParser(description="Safe PlateGuard AI trial data cleanup")
    parser.add_argument("--execute", action="store_true", help="Perform deletion after backup")
    parser.add_argument("--dry-run", action="store_true", help="Preview only (default)")
    parser.add_argument(
        "--backup-dir",
        default=str(REPO_ROOT / "database-backups"),
        help="Directory to write database backups",
    )
    args = parser.parse_args()

    pg_url = get_postgres_url()
    engine = create_engine(pg_url)

    print("=== PlateGuard AI Safe Trial Data Cleanup ===")
    print(f"Target PostgreSQL: {pg_url.split('@')[-1]}")
    print(f"Mode: {'EXECUTE' if args.execute else 'DRY-RUN'}")

    backup_info = create_backup(engine, settings.DATABASE_URL, Path(args.backup_dir))
    print("Backup created:")
    print(f"  SQL dump : {backup_info['sql_backup'] or 'N/A (JSON backup created)'}")
    print(f"  JSON dump: {backup_info['json_backup']}")

    with engine.begin() as conn:
        analysis = analyze_database(conn)
        print("\nPreserved Organizations:")
        for o in analysis["preserved_orgs"]:
            print(f"  - {o['id']} | {o['name']} ({o['contact_email']})")
        print("Confirmed Trial Organizations to Remove:")
        for o in analysis["demo_orgs"]:
            print(f"  - {o['id']} | {o['name']} ({o['contact_email']})")

        print("\nPreserved Users (Admin / Genuine Accounts):")
        for u in analysis["preserved_users"]:
            print(f"  - {u['email']} (role={u['role']}, org={u['organization_id']})")
        print("Confirmed Trial Users to Remove:")
        for u in analysis["demo_users"]:
            print(f"  - {u['email']} (role={u['role']}, org={u['organization_id']})")

        print("\nTable Classification Summary:")
        for table, counts in analysis["table_counts"].items():
            print(
                f"  - {table:<20} total={counts['total']:<4} "
                f"delete={counts['trial_to_delete']:<4} preserve={counts['preserved']}"
            )

        if args.execute:
            demo_user_ids = [u["id"] for u in analysis["demo_users"]]
            deleted = execute_cleanup(conn, demo_user_ids)
            orphans = verify_no_orphans(conn)
            print("\nDeletion Summary:")
            for tbl, cnt in deleted.items():
                print(f"  - {tbl:<20} deleted={cnt}")
            if orphans:
                raise RuntimeError(f"Orphaned records detected: {orphans}")
            print("Integrity check passed: 0 orphaned records.")
        else:
            print("\nDry-run complete. Re-run with --execute to delete confirmed trial records.")


if __name__ == "__main__":
    main()
