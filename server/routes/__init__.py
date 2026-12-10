"""
PlateGuard AI — Routes Package
"""

from .anpr import router as anpr_router
from .auth import router as auth_router
from .organizations import router as org_router
from .users import router as user_router
from .vehicles import router as vehicle_router
from .access import router as access_router
from .parking import router as parking_router
from .entry_exit import router as entry_exit_router
from .cameras import router as camera_router
from .alerts import router as alert_router
from .notifications import router as notification_router
from .audit import router as audit_router
from .telemetry import router as telemetry_router
from .reports import router as report_router
from .evaluation import router as evaluation_router
