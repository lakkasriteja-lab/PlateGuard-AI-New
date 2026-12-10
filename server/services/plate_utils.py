"""
PlateGuard AI — Shared License Plate Normalization & Validation Utilities
"""

import re


def normalize_plate_string(plate: str) -> str:
    """Standardizes plate text into uppercase alphanumeric characters."""
    if not plate:
        return ""
    return re.sub(r"[^A-Z0-9]", "", str(plate).upper())
