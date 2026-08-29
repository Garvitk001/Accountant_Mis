import re
import secrets
from datetime import datetime, timedelta, timezone
from typing import Optional, Any, Dict
from jose import jwt, JWTError
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError, VerificationError, InvalidHashError
import bcrypt
from app.core.config import settings

# Initialize Argon2 password hasher (memory-hard, resistant to GPU attacks)
ph = PasswordHasher(
    time_cost=2,
    memory_cost=65536,  # 64 MB memory
    parallelism=2,
    hash_len=32,
    salt_len=16,
)

def get_password_hash(password: str) -> str:
    """Hashes password using memory-hard Argon2id."""
    return ph.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verifies plain password against Argon2 hash, with fallback to legacy bcrypt."""
    if not hashed_password or not plain_password:
        return False

    # Check if hash is Argon2
    if hashed_password.startswith("$argon2"):
        try:
            return ph.verify(hashed_password, plain_password)
        except (VerifyMismatchError, VerificationError, InvalidHashError):
            return False

    # Legacy bcrypt fallback
    elif hashed_password.startswith("$2b$") or hashed_password.startswith("$2a$"):
        try:
            return bcrypt.checkpw(
                plain_password.encode('utf-8'),
                hashed_password.encode('utf-8')
            )
        except Exception:
            return False

    return False

def create_access_token(subject: str | Any, role: str, expires_delta: Optional[timedelta] = None) -> str:
    """Generates short-lived JWT Access Token (default 30 mins)."""
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)

    to_encode = {
        "exp": expire,
        "sub": str(subject),
        "role": role,
        "token_type": "access",
        "iat": datetime.now(timezone.utc),
    }
    return jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)

def create_refresh_token(subject: str | Any, role: str, expires_delta: Optional[timedelta] = None) -> str:
    """Generates long-lived JWT Refresh Token (default 7 days)."""
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(days=7)

    to_encode = {
        "exp": expire,
        "sub": str(subject),
        "role": role,
        "token_type": "refresh",
        "iat": datetime.now(timezone.utc),
    }
    return jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)

def decode_token(token: str, expected_type: str = "access") -> Optional[Dict[str, Any]]:
    """Decodes and validates token type and expiration."""
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        token_type = payload.get("token_type")
        if token_type and token_type != expected_type:
            return None
        return payload
    except JWTError:
        return None

def generate_secure_otp() -> str:
    """Generates a cryptographically random 6-digit numeric OTP."""
    code = secrets.randbelow(900000) + 100000
    return str(code)

def normalize_phone(phone: str) -> str:
    """Normalizes phone number by removing spaces, dashes, and extra prefixes."""
    digits = re.sub(r'\D', '', phone)
    # If standard 10 digit Indian number with leading 91, strip or keep last 10
    if len(digits) > 10 and digits.startswith('91'):
        digits = digits[2:]
    return digits[-10:] if len(digits) >= 10 else digits
