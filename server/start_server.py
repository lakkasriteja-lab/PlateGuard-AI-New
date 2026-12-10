"""
PlateGuard AI — Reliable Windows-Compatible Backend Launcher
Verifies port availability (protecting against Windows WinError 10013/10048
excluded or occupied ports), verifies PostgreSQL connectivity, and starts Uvicorn
without Windows WatchFiles reloader socket-orphaning issues.

Usage (inside server/ with .venv active):
    python start_server.py
    python start_server.py --port 8000 --host 127.0.0.1
"""

import argparse
import os
import socket
import sys
from pathlib import Path

SERVER_DIR = Path(__file__).resolve().parent
if str(SERVER_DIR) not in sys.path:
    sys.path.insert(0, str(SERVER_DIR))

from config import settings  # noqa: E402


def is_port_bindable(host: str, port: int) -> tuple[bool, str | None]:
    """Check whether (host, port) can actually be bound and listened on Windows."""
    sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    try:
        if os.name == "nt" and hasattr(socket, "SO_EXCLUSIVEADDRUSE"):
            sock.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
        sock.bind((host, port))
        sock.listen(1)
        return True, None
    except OSError as exc:
        return False, str(exc)
    finally:
        try:
            sock.close()
        except OSError:
            pass


def find_available_port(host: str, preferred_port: int, candidates: tuple[int, ...] = (8000, 8001, 8002, 8005, 8080)) -> int:
    ordered = [preferred_port] + [p for p in candidates if p != preferred_port]
    for port in ordered:
        ok, _ = is_port_bindable(host, port)
        if ok:
            return port
    raise RuntimeError(f"No available TCP ports found on {host} among {ordered}.")


def main():
    parser = argparse.ArgumentParser(description="Start PlateGuard AI FastAPI backend safely on Windows.")
    parser.add_argument("--host", default=settings.SERVER_HOST or "127.0.0.1", help="Bind address (default: 127.0.0.1)")
    parser.add_argument("--port", type=int, default=settings.SERVER_PORT or 8000, help="Preferred TCP port (default: 8000)")
    parser.add_argument("--reload", action="store_true", help="Enable hot-reload (single-process mode is recommended on Windows)")
    args = parser.parse_args()

    host = args.host
    ok, err = is_port_bindable(host, args.port)
    if not ok:
        print(f"[PlateGuard AI] WARNING: {host}:{args.port} cannot be bound ({err}).")
        if host == "0.0.0.0":
            print("[PlateGuard AI] Hint: Use --host 127.0.0.1 on Windows to avoid wildcard WinError 10013 conflicts.")
        fallback_port = find_available_port(host, args.port)
        print(f"[PlateGuard AI] Selecting available port {fallback_port} instead.")
        port = fallback_port
    else:
        port = args.port

    # Import database check cleanly before launching Uvicorn
    from database import check_db_health  # noqa: E402
    db_health = check_db_health()
    if not db_health.get("connected"):
        print(f"[PlateGuard AI] ERROR: PostgreSQL check failed: {db_health.get('error')}")
        sys.exit(1)

    display_host = "127.0.0.1" if host == "0.0.0.0" else host
    print(f"[PlateGuard AI] PostgreSQL connected ({db_health.get('latency_ms')} ms).")
    print(f"[PlateGuard AI] Launching API on http://{display_host}:{port} (Docs: http://{display_host}:{port}/docs)")

    import uvicorn  # noqa: E402
    if args.reload:
        uvicorn.run("main:app", host=host, port=port, reload=True)
    else:
        from main import app  # noqa: E402
        uvicorn.run(app, host=host, port=port, log_level="info")


if __name__ == "__main__":
    main()
