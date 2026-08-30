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

import json
from app.core.database import SessionLocal
from app.models.firm import Firm
from app.models.user import User
from app.models.client import Client
from app.models.task import Task
from app.models.remark import TaskRemark
from app.models.audit import AuditLog
from app.models.template import ComplianceTemplate

def create_database_snapshot(tag: str = "manual") -> Dict[str, Any]:
    """
    Creates an atomic, timestamped, gzip-compressed snapshot of SQLite or PostgreSQL database.
    """
    ensure_backup_dir()

    now = datetime.now(timezone.utc)
    timestamp_str = now.strftime("%Y%m%d_%H%M%S")

    if DATABASE_PATH.exists():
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
                "engine": "SQLite Atomic Backup",
                "status": "success"
            }
        except Exception as e:
            if temp_raw_path.exists():
                temp_raw_path.unlink()
            raise RuntimeError(f"Database backup failed: {str(e)}")
    else:
        # PostgreSQL / SQLAlchemy Multi-table JSON Dump
        backup_filename = f"backup_accountant_mis_{timestamp_str}_{tag}.json.gz"
        dest_path = BACKUP_DIR / backup_filename

        try:
            db = SessionLocal()
            try:
                firms = [f.__dict__ for f in db.query(Firm).all()]
                users = [u.__dict__ for u in db.query(User).all()]
                clients = [c.__dict__ for c in db.query(Client).all()]
                tasks = [t.__dict__ for t in db.query(Task).all()]
                remarks = [r.__dict__ for r in db.query(TaskRemark).all()]
                templates = [tp.__dict__ for tp in db.query(ComplianceTemplate).all()]
                audits = [a.__dict__ for a in db.query(AuditLog).order_by(AuditLog.created_at.desc()).limit(1000).all()]

                # Clean SQLAlchemy state
                for dataset in [firms, users, clients, tasks, remarks, templates, audits]:
                    for item in dataset:
                        item.pop("_sa_instance_state", None)
                        for k, v in item.items():
                            if isinstance(v, (datetime, Path)):
                                item[k] = str(v)
                            elif hasattr(v, 'value'):
                                item[k] = v.value

                export_data = {
                    "version": "1.0",
                    "exported_at": now.isoformat(),
                    "engine": "PostgreSQL",
                    "tag": tag,
                    "firms_count": len(firms),
                    "users_count": len(users),
                    "clients_count": len(clients),
                    "tasks_count": len(tasks),
                    "data": {
                        "firms": firms,
                        "users": users,
                        "clients": clients,
                        "tasks": tasks,
                        "remarks": remarks,
                        "templates": templates,
                        "audits": audits,
                    }
                }

                json_str = json.dumps(export_data, indent=2)
                with gzip.open(dest_path, "wt", encoding="utf-8") as f_out:
                    f_out.write(json_str)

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
                    "engine": "PostgreSQL Enterprise JSON Snapshot",
                    "status": "success"
                }
            finally:
                db.close()
        except Exception as e:
            raise RuntimeError(f"Database snapshot export failed: {str(e)}")

def list_backups() -> List[Dict[str, Any]]:
    """
    List all created database backup snapshots.
    """
    ensure_backup_dir()
    backups = []

    for file_path in BACKUP_DIR.glob("backup_accountant_mis_*.bak.gz*"):
        stat = file_path.stat()
        size_bytes = stat.st_size
        size_formatted = f"{size_bytes / 1024:.1f} KB" if size_bytes < 1024 * 1024 else f"{size_bytes / (1024 * 1024):.2f} MB"
        created_time = datetime.fromtimestamp(stat.st_mtime, tz=timezone.utc).isoformat()

        backups.append({
            "filename": file_path.name,
            "size_bytes": size_bytes,
            "size_formatted": size_formatted,
            "created_at": created_time,
            "is_compressed": True,
            "type": "SQLite Snapshot" if "sqlite" in file_path.name else "Database Backup"
        })

    for file_path in BACKUP_DIR.glob("backup_accountant_mis_*.json.gz*"):
        stat = file_path.stat()
        size_bytes = stat.st_size
        size_formatted = f"{size_bytes / 1024:.1f} KB" if size_bytes < 1024 * 1024 else f"{size_bytes / (1024 * 1024):.2f} MB"
        created_time = datetime.fromtimestamp(stat.st_mtime, tz=timezone.utc).isoformat()

        backups.append({
            "filename": file_path.name,
            "size_bytes": size_bytes,
            "size_formatted": size_formatted,
            "created_at": created_time,
            "is_compressed": True,
            "type": "PostgreSQL JSON Snapshot"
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
        "retention_policy": "Retain last 12 snapshots (~3 months)",
        "cloud_sync": "Automated Render PostgreSQL Storage Dump + Gzip Mirror",
        "last_auto_snapshot": snapshots[0]["created_at"] if snapshots else "Never",
        "total_snapshots": len(snapshots),
    }

def purge_expired_soft_deleted_records() -> Dict[str, int]:
    """
    Permanently purges firms and users whose 15-day recovery window has passed.
    Due to cascade='all, delete-orphan' relationships on Firm:
    Deleting the expired Firm automatically permanently deletes:
    - All Users under the firm (Admins & Team members)
    - All Clients belonging to the firm
    - All Compliance Tasks, Remarks, and Attachments
    """
    now = datetime.now(timezone.utc)
    purged_counts = {"firms": 0, "users": 0}

    with SessionLocal() as db:
        # Find firms past 15-day recovery window
        expired_firms = db.query(Firm).filter(
            Firm.is_deleted == True,
            Firm.scheduled_permanent_delete_at.isnot(None),
            Firm.scheduled_permanent_delete_at <= now
        ).all()

        for firm in expired_firms:
            db.delete(firm)
            purged_counts["firms"] += 1

        # Find standalone users past 15-day recovery window
        expired_users = db.query(User).filter(
            User.is_deleted == True,
            User.scheduled_permanent_delete_at.isnot(None),
            User.scheduled_permanent_delete_at <= now
        ).all()

        for user in expired_users:
            db.delete(user)
            purged_counts["users"] += 1

        db.commit()

    return purged_counts
