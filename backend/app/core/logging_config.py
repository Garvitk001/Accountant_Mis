import logging
import traceback
from collections import deque
from datetime import datetime, timezone
from typing import List, Dict, Any, Optional

# In-memory circular ring buffer for real-time developer log streaming (stores last 600 records)
MAX_LOG_RECORDS = 600
_log_ring_buffer: deque = deque(maxlen=MAX_LOG_RECORDS)

class MemoryRingBufferHandler(logging.Handler):
    """
    Custom logging handler that intercepts log records and stores them in a memory ring buffer
    for real-time inspection in the Developer Console.
    """
    def emit(self, record: logging.LogRecord):
        try:
            stack_trace = None
            if record.exc_info:
                stack_trace = "".join(traceback.format_exception(*record.exc_info))

            log_entry = {
                "id": f"log_{record.created}_{len(_log_ring_buffer)}",
                "timestamp": datetime.fromtimestamp(record.created, tz=timezone.utc).isoformat(),
                "level": record.levelname,
                "name": record.name,
                "module": record.module,
                "filename": record.filename,
                "lineno": record.lineno,
                "funcName": record.funcName,
                "message": record.getMessage(),
                "stack_trace": stack_trace,
            }
            _log_ring_buffer.append(log_entry)
        except Exception:
            self.handleError(record)

_handler_instance: Optional[MemoryRingBufferHandler] = None

def setup_dev_logging():
    global _handler_instance
    if _handler_instance is None:
        _handler_instance = MemoryRingBufferHandler()
        _handler_instance.setLevel(logging.INFO)
        formatter = logging.Formatter("[%(asctime)s] %(levelname)s in %(module)s: %(message)s")
        _handler_instance.setFormatter(formatter)

        root_logger = logging.getLogger()
        root_logger.addHandler(_handler_instance)
        root_logger.setLevel(logging.INFO)

        # Log initial system startup entry
        logging.getLogger("app.dev_console").info("Developer Telemetry & Logging Ring Buffer initialized.")

def get_recent_logs(
    level: Optional[str] = None,
    search: Optional[str] = None,
    limit: int = 150
) -> List[Dict[str, Any]]:
    """
    Query recent logs from the ring buffer with optional level filter and keyword search.
    """
    logs = list(_log_ring_buffer)
    logs.reverse()  # Newest first

    if level and level.upper() != "ALL":
        lvl = level.upper()
        logs = [l for l in logs if l["level"] == lvl]

    if search:
        s = search.lower()
        logs = [
            l for l in logs
            if s in l["message"].lower()
            or s in l["module"].lower()
            or (l["stack_trace"] and s in l["stack_trace"].lower())
        ]

    return logs[:limit]

def record_custom_dev_log(level: str, module: str, message: str, stack_trace: Optional[str] = None):
    """
    Directly insert a custom dev log entry (e.g., security event or orphan scan alert).
    """
    entry = {
        "id": f"dev_{datetime.now(timezone.utc).timestamp()}_{len(_log_ring_buffer)}",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "level": level.upper(),
        "name": "app.security",
        "module": module,
        "filename": f"{module}.py",
        "lineno": 0,
        "funcName": "audit",
        "message": message,
        "stack_trace": stack_trace,
    }
    _log_ring_buffer.append(entry)
