"""Serial, bounded pacing for authorized, idempotent offline ingestion writes.

No database access on import. No secrets or raw response bodies logged.
Per-process pacing cannot promise a global quota across concurrent jobs.
"""
import random
import time
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from urllib.error import HTTPError, URLError

TRANSIENT = frozenset({429, 500, 502, 503, 504})
MIN_GAP_SECONDS = 5.5
MAX_BACKOFF_SECONDS = 60

class IngestionPacer:
    def __init__(self, *, clock=time.monotonic, sleeper=time.sleep, jitter=random.random, wall_clock=lambda: datetime.now(timezone.utc)):
        self.clock, self.sleeper, self.jitter, self.wall_clock = clock, sleeper, jitter, wall_clock
        self.next_at = 0.0

    def wait(self):
        remaining = self.next_at - self.clock()
        if remaining > 0:
            self.sleeper(remaining)

    def finished(self):
        self.next_at = max(self.next_at, self.clock() + MIN_GAP_SECONDS)

    def retry(self, attempt, error=None):
        # Respect both delay-seconds and HTTP-date Retry-After. If the server
        # requests a long pause, stop the run instead of hammering it.
        delay = MIN_GAP_SECONDS * (2 ** attempt) + self.jitter()
        header = error.headers.get("Retry-After") if isinstance(error, HTTPError) and error.headers else None
        if header:
            try:
                if header.strip().isdigit():
                    requested = int(header.strip())
                else:
                    parsed = parsedate_to_datetime(header)
                    if parsed.tzinfo is None:
                        parsed = parsed.replace(tzinfo=timezone.utc)
                    requested = max(0, (parsed - self.wall_clock()).total_seconds())
            except (ValueError, TypeError, OverflowError):
                requested = 0
            delay = max(delay, requested)
        if delay > MAX_BACKOFF_SECONDS:
            raise RuntimeError("Ingestion paused: upstream retry window exceeds safe limit") from None
        self.next_at = max(self.next_at, self.clock() + delay)

    def run(self, operation, *, attempts=3):
        if not 1 <= attempts <= 4:
            raise ValueError("Invalid ingestion attempt limit")
        for attempt in range(attempts):
            self.wait()
            try:
                return operation()
            except HTTPError as error:
                if error.code not in TRANSIENT or attempt + 1 == attempts:
                    raise RuntimeError("Ingestion request failed (HTTP " + str(error.code) + ")") from None
                self.retry(attempt, error)
            except (URLError, TimeoutError):
                if attempt + 1 == attempts:
                    raise RuntimeError("Ingestion endpoint unavailable") from None
                self.retry(attempt)
            finally:
                self.finished()
