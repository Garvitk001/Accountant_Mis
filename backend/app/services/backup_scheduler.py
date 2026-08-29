import os
import shutil
import gzip
import hashlib
import sqlite3
from datetime import datetime, timezone
from pathlib import Path
from typing import List, Dict, Any, Optional

BACKUP_DIR = Path("backend/backups")
DATABASE_PATH = Path("accountant_mis.db")

def ensure_backup_dir():
    BACKUP_DIR.mkdir(parents=True, exist_ok=True)

def compute_file_sha256(file_path: Path) -> str:
    hasher = hashlib.sha256()
    with open(file_path, "rb") as f:
        while chunk := f.read(65536):
            hasher.update(chunk)
    return hasher.hexdigest()

def create_database_snapshot(tag: str = "manual") -> Dict[str, Any]:
    """
    Creates an atomic, timestamped, gzip-compressed snapshot of the SQLite database.
    """
    ensure_backup_dir()

    if not DATABASE_PATH.exists():
        raise FileNotFoundError(f"Database file not found at {DATABASE_PATH}")

    now = datetime.now(timezone.utc)
    timestamp_str = now.strftime("%Y%m%d_%H%M%S")
    backup_filename = f"backup_accountant_mis_{timestamp_str}_{tag}.sqlite.bak.gz"
    dest_path = BACKUP_DIR / backup_filename
    temp_raw_path = BACKUP_DIR / f"temp_{timestamp_str}.sqlite"

    try:
        # Atomic SQLite backup using sqlite3.Connection.backup
        src_conn = sqlite3.connect(DATABASE_PATH)
        dst_conn = sqlite3.connect(temp_raw_path)
        with dst_conn:
            src_conn.backup(dst_conn, pages=100)
        dst_conn.close()
        src_conn.close()

        # Compress into gzip archive
        with open(temp_raw_path, "rb") as f_in:
            with gzip.open(dest_path, "wb") as f_out:
                shutil.copyfileobj(f_in, f_out)

        # Cleanup temp raw file
        if temp_raw_path.exists():
            temp_raw_path.unlink()

        # Calculate metrics
        size_bytes = dest_path.stat().st_size
        checksum = compute_file_sha256(dest_path)

        return {
            "filename": backup_filename,
            "path": str(dest_path),
            "size_bytes": size_bytes,
            "size_formatted": f"{size_bytes / 1024:.1f} KB" if size_bytes < 1024 * 1024 else f"{size_bytes / (1024 * 1024):.2f} MB",
            "checksum_sha256": checksum,
            "created_at": now.isoformat(),
            "tag": tag,
            "status": "success"
        }
    except Exception as e:
        if temp_raw_path.exists():
            temp_raw_path.unlink()
        raise RuntimeError(f"Database backup failed: {str(e)}")

def list_backups() -> List[Dict[str, Any]]:
    """
    List all created database backup snapshots.
    """
    ensure_backup_dir()
    backups = []

    for file_path in BACKUP_DIR.glob("*.sqlite.bak*"):
        if file_path.name.startswith("temp_"):
            continue

        stat = file_path.stat()
        size_bytes = stat.st_size
        size_formatted = f"{size_bytes / 1024:.1f} KB" if size_bytes < 1024 * 1024 else f"{size_bytes / (1024 * 1024):.2f} MB"
        created_time = datetime.fromtimestamp(stat.st_mtime, tz=timezone.utc).isoformat()

        backups.append({
            "filename": file_path.name,
            "size_bytes": size_bytes,
            "size_formatted": size_formatted,
            "created_at": created_time,
            "is_compressed": file_path.name.endswith(".gz"),
        })

    # Sort newest first
    backups.sort(key=lambda b: b["created_at"], reverse=True)
    return backups

def get_backup_path(filename: str) -> Optional[Path]:
    """
    Validate filename and return full path if safe.
    """
    ensure_backup_dir()
    # Prevent path traversal
    safe_name = os.path.basename(filename)
    target = BACKUP_DIR / safe_name
    if target.exists() and target.is_file():
        return target
    return None

def get_automated_backup_info() -> Dict[str, Any]:
    """
    Returns automated weekly backup configuration & cloud export guide.
    """
    backups = list_backups()
    last_backup = backups[0] if backups else None

    return {
        "schedule": "Weekly (Every Sunday at 02:00 AM IST)",
        "retention_policy": "Keep last 12 weekly snapshots",
        "total_backups_stored": len(backups),
        "last_backup": last_backup,
        "supported_destinations": [
            "Local Disk Archive (backend/backups/)",
            "Google Drive (via rclone or Google Drive API)",
            "Free Cloud Storage / Webhook (S3 / Cloudflare R2 / Mega)"
        ],
        "google_drive_script_ready": True,
        "cloud_sync_command": "python -m app.services.backup_scheduler --sync-cloud"
    }
