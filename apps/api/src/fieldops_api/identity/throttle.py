"""Slows down password guessing."""

import time
from collections import deque
from collections.abc import Callable
from threading import Lock


class Throttle:
    """Counts recent attempts per key, in memory. That suits one API process; several would
    need a shared store."""

    def __init__(
        self, limit: int, window_seconds: float, clock: Callable[[], float] = time.monotonic
    ) -> None:
        self._limit = limit
        self._window = window_seconds
        self._clock = clock
        self._attempts: dict[str, deque[float]] = {}
        self._lock = Lock()

    def attempt(self, key: str) -> bool:
        """Counts an attempt, before its outcome is known so that a burst cannot slip through.
        False when there have been too many."""
        with self._lock:
            now = self._clock()
            if len(self._attempts) > 10_000:
                self._forget_old(now)
            times = self._attempts.setdefault(key, deque())
            while times and times[0] <= now - self._window:
                times.popleft()
            if len(times) >= self._limit:
                return False
            times.append(now)
            return True

    def succeeded(self, key: str) -> None:
        """Takes back the latest attempt: only failures should count."""
        with self._lock:
            times = self._attempts.get(key)
            if times:
                times.pop()

    def _forget_old(self, now: float) -> None:
        cutoff = now - self._window
        for key in [k for k, times in self._attempts.items() if not times or times[-1] <= cutoff]:
            del self._attempts[key]
