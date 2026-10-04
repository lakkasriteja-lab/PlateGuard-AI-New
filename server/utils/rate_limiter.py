"""
PlateGuard AI — In-Memory Sliding Window Rate Limiter & Abuse Protection
Provides lightweight protection against brute force and DDoS on sensitive routes (auth, ANPR scan).
"""

import time
import threading
from typing import Dict, List
from fastapi import Request, HTTPException, status


class SlidingWindowRateLimiter:
    def __init__(self):
        self._lock = threading.Lock()
        self._requests: Dict[str, List[float]] = {}

    def is_allowed(self, key: str, max_requests: int, window_seconds: int) -> bool:
        """
        Check if a request from 'key' is allowed within the sliding time window.
        """
        now = time.time()
        cutoff = now - window_seconds

        with self._lock:
            if key not in self._requests:
                self._requests[key] = []

            # Purge timestamps older than the sliding window
            self._requests[key] = [t for t in self._requests[key] if t > cutoff]

            if len(self._requests[key]) >= max_requests:
                return False

            self._requests[key].append(now)
            return True

    def cleanup(self):
        """Clean up stale keys to prevent memory growth."""
        now = time.time()
        with self._lock:
            keys_to_delete = []
            for key, timestamps in self._requests.items():
                active = [t for t in timestamps if t > (now - 3600)]
                if not active:
                    keys_to_delete.append(key)
                else:
                    self._requests[key] = active
            for k in keys_to_delete:
                del self._requests[k]


limiter = SlidingWindowRateLimiter()


def rate_limit(max_requests: int = 30, window_seconds: int = 60):
    """
    FastAPI dependency for endpoint-level rate limiting.
    Keyed by Client IP address.
    """
    async def dependency(request: Request):
        client_ip = request.client.host if request.client else "127.0.0.1"
        endpoint = request.url.path
        key = f"{client_ip}:{endpoint}"

        if not limiter.is_allowed(key, max_requests=max_requests, window_seconds=window_seconds):
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail=f"Rate limit exceeded ({max_requests} requests per {window_seconds}s). Please retry shortly.",
                headers={"Retry-After": str(window_seconds)},
            )
        return True

    return dependency
