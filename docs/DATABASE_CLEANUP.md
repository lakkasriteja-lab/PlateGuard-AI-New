# PlateGuard AI — Safe Trial Data Cleanup Documentation

**Cleanup Date:** 2026-12-08  
**Target Database:** PostgreSQL (`localhost:5432/plateguard_db`)  
**Cleanup Script:** [cleanup_demo_data.py](file:///E:/Projects/PlateGuard-AI-Recovery/server/scripts/cleanup_demo_data.py)

---

## 1. Pre-Cleanup Inventory & Classification

Before deletion, the active PostgreSQL database (`plateguard_db`) was inspected across all 15 tables:

### Preserved Genuine & Essential Infrastructure Records
| Entity | Identifier | Reason Preserved |
|---|---|---|
| Organization | `06fdbec3-9a3c-48b9-88f3-4e62f0c2e173` (`Vardhaman College of engineering`) | Genuine user-registered organization (`cos.5467423.9@gmail.com`) |
| User | `a954d181-ef35-4254-a58c-198dd5400c2d` (`Lakka Sriteja`, `cos.5467423.9@gmail.com`, role `admin`) | Genuine organization administrator |
| User | `usr_super_01` (`System Overseer`, `superadmin@plateguard.ai`, role `super_admin`) | Essential platform super-administrator infrastructure |

### Confirmed Trial / Demo Seed Records (from `server/seed.py`)
| Table | Deleted Rows | Description |
|---|---:|---|
| `organizations` | 2 | `org_nexus_01` (*Nexus Tech City & Innovation Park*), `org_apollo_02` (*Apollo Multi-Specialty Hospital*) |
| `users` | 3 | `admin@nexus.ai`, `operator@nexus.ai`, `admin@apollo.org` |
| `vehicles` | 6 | Sample seeded vehicles (`veh_01`–`veh_06`) |
| `access_policies` | 2 | `pol_nexus_01`, `pol_apollo_02` |
| `parking_areas` | 1 | `area_nx_01` |
| `parking_slots` | 24 | `slot_nx_a01`–`slot_nx_c06` |
| `parking_tariffs` | 4 | `tar_car_nx`, `tar_bike_nx`, `tar_suv_nx`, `tar_ev_nx` |
| `cameras` | 4 | `CAM-NX-01`–`CAM-NX-03`, `CAM-AP-01` |
| `audit_events` | 2 | `aud_01`, `aud_02` |
| `access_events`, `alerts`, `entry_exit_events`, `notifications`, `parking_events`, `vehicle_presence` | 0 | Already empty in PostgreSQL |

---

## 2. Backup Verification

Backups are created automatically prior to every dry-run or execution in `database-backups/` (git-ignored):
- **Initial Pre-Cleanup Backup (`pg_dump` + JSON):** `database-backups/plateguard_pg_backup_20261209_002005.{sql,json}`
- **Post-Evaluation Verified Clean Backup (`pg_dump` + JSON):** `database-backups/plateguard_pg_backup_20261209_135625.{sql,json}`

Post-evaluation cleanup verification (`cleanup_evaluation_data.py` + `cleanup_demo_data.py --dry-run`) confirmed `0` demo/eval records, `0` orphans, `1` preserved genuine `access_policies` record for `Vardhaman College of engineering`, and `0` rows across all 13 operational/telemetry tables.

---

## 3. Foreign-Key Safe Deletion Order

All deletions execute inside a single PostgreSQL transaction in strict child-to-parent order:
1. `notifications`, `audit_events`, `alerts`
2. `parking_events`, `parking_slots`, `parking_areas`, `parking_tariffs`
3. `entry_exit_events`, `vehicle_presence`
4. `access_events`, `access_policies`
5. `cameras`, `vehicles`
6. `users` (excluding `super_admin` and preserved accounts)
7. `organizations` (`org_nexus_01`, `org_apollo_02`)

Post-deletion integrity checks verify `0` orphaned rows across all foreign-key relationships.

---

## 4. Reusable CLI Usage

```bash
# Preview backup + classification without modifying data
python server/scripts/cleanup_demo_data.py --dry-run

# Create fresh backup and remove confirmed demo/trial records
python server/scripts/cleanup_demo_data.py --execute

# Remove any temporary eval_* evaluation organizations while preserving reports in docs/
python server/scripts/cleanup_evaluation_data.py
```

Auto-seeding on startup is disabled by default (`AUTO_SEED_DEMO_DATA=False` in `server/config.py`) so cleaned states remain clean across backend restarts.
