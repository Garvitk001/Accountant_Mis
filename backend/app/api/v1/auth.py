from datetime import datetime, timedelta, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError, jwt
from sqlalchemy.orm import Session
from sqlalchemy import or_, desc
from app.core.config import settings
from app.core.database import get_db
from app.core.security import (
    verify_password,
    get_password_hash,
    create_access_token,
    create_refresh_token,
    decode_token,
    generate_secure_otp,
    normalize_phone,
)
from app.models.firm import Firm
from app.models.user import User, UserRole
from app.models.otp import UserOTP
from app.models.audit import AuditLog
from app.schemas.user import UserLogin, TokenData
from app.schemas.auth import (
    RegisterRequest,
    PhoneLoginRequest,
    OTPRequest,
    OTPResponse,
    OTPVerifyRequest,
    VerifyEmailRequest,
    VerifyEmailResponse,
    PhoneOTPRequest,
    PhoneOTPVerify,
    ForgotPasswordRequest,
    ForgotPasswordReset,
    RefreshTokenRequest,
    AuthResponse,
    AuditLogOut,
)
from app.services.email_service import (
    send_verification_email,
    send_otp_email,
    dispatch_sms_otp,
    send_account_deletion_scheduled_email,
    send_account_restored_email,
)

router = APIRouter(prefix="/auth", tags=["Authentication"])

oauth2_scheme = OAuth2PasswordBearer(tokenUrl=f"{settings.API_V1_STR}/auth/login")

def log_security_event(
    db: Session,
    event_type: str,
    description: str,
    user_id: Optional[str] = None,
    request: Optional[Request] = None,
):
    ip = request.client.host if request and request.client else None
    ua = request.headers.get("user-agent") if request else None
    audit = AuditLog(
        user_id=user_id,
        event_type=event_type,
        description=description,
        ip_address=ip,
        user_agent=ua[:250] if ua else None,
    )
    db.add(audit)
    db.commit()

def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)) -> User:
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials or token expired",
        headers={"WWW-Authenticate": "Bearer"},
    )
    payload = decode_token(token, expected_type="access")
    if not payload:
        raise credentials_exception

    user_id: str = payload.get("sub")
    if user_id is None:
        raise credentials_exception

    user = db.query(User).filter(User.id == user_id).first()
    if user is None:
        raise credentials_exception
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account is deactivated. Contact Practice Administrator."
        )
    return user

def require_manager(current_user: User = Depends(get_current_user)) -> User:
    if current_user.role not in (UserRole.ADMIN, UserRole.CO_MANAGER):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Managerial privileges required for this action."
        )
    return current_user

def require_admin(current_user: User = Depends(get_current_user)) -> User:
    if current_user.role != UserRole.ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Primary Practice Manager privileges required for this action."
        )
    return current_user

# 0. Practice Self-Serve Onboarding / Registration
@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register_new_practice(req: RegisterRequest, request: Request, db: Session = Depends(get_db)):
    email_clean = req.email.lower().strip()
    existing_user = db.query(User).filter(User.email == email_clean).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"The email address '{email_clean}' is already registered. Please sign in instead."
        )

    # Check for duplicate mobile phone number
    if req.phone:
        norm_phone = normalize_phone(req.phone)
        if norm_phone:
            users_with_phone = db.query(User).filter(User.phone.isnot(None)).all()
            for u in users_with_phone:
                if u.phone and normalize_phone(u.phone) == norm_phone:
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail=f"The mobile number '{req.phone}' is already registered with another account. Please use a different number or sign in."
                    )

    # Create isolated Firm entity for this accountant
    new_firm = Firm(
        name=req.firm_name.strip(),
        city=req.city.strip() if req.city else "Practice HQ",
        phone=req.phone.strip() if req.phone else None,
    )
    db.add(new_firm)
    db.flush()  # populate new_firm.id

    # Create Practice Admin User (Default unverified until email confirmation)
    new_admin = User(
        firm_id=new_firm.id,
        email=email_clean,
        hashed_password=get_password_hash(req.password),
        full_name=req.full_name.strip(),
        role=UserRole.ADMIN,
        is_active=True,
        is_email_verified=False,
        is_phone_verified=False,
        phone=req.phone.strip() if req.phone else None,
        city=req.city.strip() if req.city else None,
        designation=req.designation.strip() if req.designation else "Principal Accountant & Practice Head",
        bio=f"Principal Accountant & Practice Head at {new_firm.name}.",
        avatar_url="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
    )
    db.add(new_admin)
    db.commit()
    db.refresh(new_admin)

    # Generate 6-digit Email Verification OTP & Token
    otp_code = generate_secure_otp()
    expires_at = datetime.now(timezone.utc) + timedelta(minutes=15)
    otp_record = UserOTP(
        user_id=new_admin.id,
        identifier=email_clean,
        otp_code=otp_code,
        expires_at=expires_at,
        attempts=0,
        is_used=False,
    )
    db.add(otp_record)
    db.commit()

    # Dispatch Verification Email with link & code safely
    try:
        send_verification_email(
            to_email=new_admin.email,
            recipient_name=new_admin.full_name,
            verification_token=new_admin.id,
            otp_code=otp_code,
            firm_name=new_firm.name,
        )
    except Exception as e:
        print(f"Verification email dispatch note: {e}")

    # Issue JWT tokens for instant onboarding
    access_token = create_access_token(subject=new_admin.id, role=new_admin.role.value)
    refresh_token = create_refresh_token(subject=new_admin.id, role=new_admin.role.value)

    log_security_event(
        db, "PRACTICE_REGISTERED", f"New practice '{new_firm.name}' created by {new_admin.full_name} ({email_clean}) - Verification email dispatched", user_id=new_admin.id, request=request
    )

    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer",
        "user": new_admin,
    }

# 0b. Verify Email Address (Via Link Token or 6-Digit OTP)
@router.post("/verify-email", response_model=VerifyEmailResponse)
def verify_email(req: VerifyEmailRequest, request: Request, db: Session = Depends(get_db)):
    email_clean = req.email.lower().strip()
    user = db.query(User).filter(User.email == email_clean).first()
    if not user:
        raise HTTPException(status_code=404, detail="User account not found.")

    token_or_code = req.otp_or_token.strip()

    # Check 1: Match by user_id token
    is_valid = (user.id == token_or_code)

    # Check 2: Match by 6-digit OTP
    if not is_valid:
        now_utc = datetime.now(timezone.utc)
        otp_record = (
            db.query(UserOTP)
            .filter(
                UserOTP.identifier == email_clean,
                UserOTP.is_used == False,
                UserOTP.otp_code == token_or_code,
            )
            .order_by(desc(UserOTP.created_at))
            .first()
        )
        if otp_record:
            rec_exp = otp_record.expires_at
            if rec_exp.tzinfo is None:
                rec_exp = rec_exp.replace(tzinfo=timezone.utc)
            if now_utc <= rec_exp:
                is_valid = True
                otp_record.is_used = True
                db.commit()

    if not is_valid:
        raise HTTPException(status_code=400, detail="Invalid or expired verification link/code. Please request a new one.")

    user.is_email_verified = True
    db.commit()
    db.refresh(user)

    log_security_event(
        db, "EMAIL_VERIFIED", f"Email address {user.email} successfully verified for {user.full_name}", user_id=user.id, request=request
    )

    return VerifyEmailResponse(
        message="Email address verified successfully! Your practice account is fully active.",
        is_verified=True,
        user=user,
    )

# 0b. Authenticated User - Send Email Verification OTP
@router.post("/email/send-otp", response_model=OTPResponse)
def send_email_verification_otp(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    email_clean = current_user.email.lower().strip()

    # Invalidate previous unspent OTPs for this email
    db.query(UserOTP).filter(
        UserOTP.identifier == email_clean,
        UserOTP.is_used == False
    ).update({"is_used": True})

    otp_code = generate_secure_otp()
    expires_at = datetime.now(timezone.utc) + timedelta(seconds=120)

    otp_record = UserOTP(
        user_id=current_user.id,
        identifier=email_clean,
        otp_code=otp_code,
        expires_at=expires_at,
        attempts=0,
        is_used=False,
    )
    db.add(otp_record)
    db.commit()

    firm_name = current_user.firm.name if current_user.firm else "Tax & Audit MIS"
    send_verification_email(email_clean, current_user.full_name, current_user.id, otp_code, firm_name)

    log_security_event(
        db, "EMAIL_VERIFY_REQUESTED", f"Email verification OTP dispatched for {email_clean}", user_id=current_user.id, request=request
    )

    return OTPResponse(
        identifier=email_clean,
        message=f"6-digit verification code sent to {email_clean}. Valid for 45 seconds.",
        expires_in_seconds=45,
    )

def handle_soft_delete_recovery(user: User, db: Session, request: Request):
    """
    Checks if account or firm is soft-deleted.
    - If user is ADMIN (Manager): within 15-day recovery window, restores account and practice firm.
    - If user is STAFF (Team Member): denies login with "Your practice firm is deactivated or does not exist. Please contact your Practice Manager."
    - If 15 days exceeded: permanently denies login.
    """
    firm_is_deleted = bool(user.firm and getattr(user.firm, "is_deleted", False))
    user_is_deleted = bool(getattr(user, "is_deleted", False))

    if not user_is_deleted and not firm_is_deleted:
        return

    now = datetime.now(timezone.utc)
    scheduled_at = user.scheduled_permanent_delete_at or (user.firm.scheduled_permanent_delete_at if user.firm else None)
    if scheduled_at and scheduled_at.tzinfo is None:
        scheduled_at = scheduled_at.replace(tzinfo=timezone.utc)

    # 1. If user is a Team Member (not Practice Manager), block login and instruct to contact manager
    if user.role != UserRole.ADMIN:
        log_security_event(
            db, "BLOCKED_DELETED_FIRM_LOGIN",
            f"Team member {user.full_name} ({user.email}) attempted login while practice firm is deleted. Access denied.",
            user_id=user.id, request=request
        )
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your practice firm is deactivated or does not exist. Please contact your Practice Manager."
        )

    # 2. If user is Practice Manager (Admin) and within 15-day recovery window:
    if scheduled_at and now <= scheduled_at:
        # Restore manager and practice firm
        user.is_deleted = False
        user.deleted_at = None
        user.scheduled_permanent_delete_at = None
        if user.firm and getattr(user.firm, "is_deleted", False):
            user.firm.is_deleted = False
            user.firm.deleted_at = None
            user.firm.scheduled_permanent_delete_at = None

            # Also reactivate staff members under this firm
            db.query(User).filter(User.firm_id == user.firm.id).update({
                "is_deleted": False,
                "deleted_at": None,
                "scheduled_permanent_delete_at": None,
            })
        db.commit()

        # Send recovery confirmation email
        send_account_restored_email(user.email, user.full_name)
        log_security_event(
            db, "ACCOUNT_AUTO_RECOVERED",
            f"Practice Manager {user.full_name} ({user.email}) logged in within 15-day grace period. Firm, Admin & Team Members restored successfully.",
            user_id=user.id, request=request
        )
    else:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This practice firm and account were permanently deleted after the 15-day recovery period."
        )

# 1. Email + Password Login (Argon2 Hashed Verification)
@router.post("/login", response_model=AuthResponse)
def login(login_data: UserLogin, request: Request, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == login_data.email.lower().strip()).first()
    if not user or not verify_password(login_data.password, user.hashed_password):
        log_security_event(
            db, "LOGIN_FAILED", f"Failed password login attempt for email: {login_data.email}", request=request
        )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Check 15-day soft delete recovery
    handle_soft_delete_recovery(user, db, request)

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account is inactive. Please contact Practice Administrator."
        )

    access_token = create_access_token(subject=user.id, role=user.role.value)
    refresh_token = create_refresh_token(subject=user.id, role=user.role.value)

    log_security_event(
        db, "LOGIN_SUCCESS", f"User {user.full_name} logged in via Email/Password", user_id=user.id, request=request
    )

    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer",
        "user": user,
    }

# 2. Phone Number + Password Login
@router.post("/login-phone", response_model=AuthResponse)
def login_with_phone(req: PhoneLoginRequest, request: Request, db: Session = Depends(get_db)):
    norm_phone = normalize_phone(req.phone)
    if not norm_phone:
        raise HTTPException(status_code=400, detail="Invalid phone number format")

    users = db.query(User).filter(User.phone.isnot(None)).all()
    user = None
    for u in users:
        if u.phone and normalize_phone(u.phone) == norm_phone:
            user = u
            break

    if not user or not verify_password(req.password, user.hashed_password):
        log_security_event(
            db, "PHONE_LOGIN_FAILED", f"Failed phone login attempt for number: {req.phone}", request=request
        )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid phone number or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Check 15-day soft delete recovery
    handle_soft_delete_recovery(user, db, request)

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account is deactivated. Contact Practice Administrator."
        )

    access_token = create_access_token(subject=user.id, role=user.role.value)
    refresh_token = create_refresh_token(subject=user.id, role=user.role.value)

    log_security_event(
        db, "PHONE_LOGIN_SUCCESS", f"User {user.full_name} logged in via Phone ({req.phone})", user_id=user.id, request=request
    )

    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer",
        "user": user,
    }

# 3. Request 6-Digit OTP (Email or Phone)
@router.post("/otp/request", response_model=OTPResponse)
def request_otp(req: OTPRequest, request: Request, db: Session = Depends(get_db)):
    identifier = req.identifier.strip()
    user = None

    # Check if identifier is email
    if "@" in identifier:
        user = db.query(User).filter(User.email == identifier.lower()).first()
    else:
        norm_phone = normalize_phone(identifier)
        if norm_phone:
            users = db.query(User).filter(User.phone.isnot(None)).all()
            for u in users:
                if u.phone and normalize_phone(u.phone) == norm_phone:
                    user = u
                    break

    if not user:
        raise HTTPException(
            status_code=404,
            detail="No active user account found matching this email or phone number."
        )

    # If team member belongs to a deleted firm, block OTP request
    firm_is_deleted = bool(user.firm and getattr(user.firm, "is_deleted", False))
    user_is_deleted = bool(getattr(user, "is_deleted", False))
    if user.role != UserRole.ADMIN and (user_is_deleted or firm_is_deleted):
        raise HTTPException(
            status_code=403,
            detail="Your practice firm is deactivated or does not exist. Please contact your Practice Manager."
        )

    if not user.is_active:
        raise HTTPException(
            status_code=403,
            detail="Account is deactivated. Contact Practice Administrator."
        )

    # Invalidate previous unused OTPs for this identifier
    db.query(UserOTP).filter(
        UserOTP.identifier == identifier,
        UserOTP.is_used == False
    ).update({"is_used": True})

    # Generate 6-digit OTP
    otp_code = generate_secure_otp()
    expires_at = datetime.now(timezone.utc) + timedelta(seconds=120)

    otp_record = UserOTP(
        user_id=user.id,
        identifier=identifier,
        otp_code=otp_code,
        expires_at=expires_at,
        attempts=0,
        is_used=False,
    )
    db.add(otp_record)
    db.commit()

    # Dispatch to Email and/or SMS
    if "@" in identifier:
        send_otp_email(user.email, user.full_name, otp_code, "Login")
    else:
        dispatch_sms_otp(identifier, otp_code, "Login")
        if user.email:
            send_otp_email(user.email, user.full_name, otp_code, "Login (SMS Backup)")

    log_security_event(
        db, "OTP_GENERATED", f"6-Digit OTP requested for identifier: {identifier} - Dispatched to contact", user_id=user.id, request=request
    )

    return OTPResponse(
        identifier=identifier,
        message="6-digit verification code has been dispatched to your registered email/phone. Valid for 45 seconds.",
        expires_in_seconds=45,
    )

# 3b. Authenticated User - Send Mobile Phone Verification OTP
@router.post("/phone/send-otp", response_model=OTPResponse)
def send_phone_verification_otp(
    req: PhoneOTPRequest,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    norm_phone = normalize_phone(req.phone)
    if not norm_phone or len(norm_phone) < 10:
        raise HTTPException(status_code=400, detail="Invalid mobile number format. Please provide a valid 10-digit number.")

    # Invalidate previous unspent OTPs for this phone
    db.query(UserOTP).filter(
        UserOTP.identifier == req.phone,
        UserOTP.is_used == False
    ).update({"is_used": True})

    otp_code = generate_secure_otp()
    expires_at = datetime.now(timezone.utc) + timedelta(seconds=120)

    otp_record = UserOTP(
        user_id=current_user.id,
        identifier=req.phone.strip(),
        otp_code=otp_code,
        expires_at=expires_at,
        attempts=0,
        is_used=False,
    )
    db.add(otp_record)
    db.commit()

    # Dispatch SMS and Email backup
    dispatch_sms_otp(req.phone, otp_code, "Mobile Phone Verification")
    if current_user.email:
        send_otp_email(current_user.email, current_user.full_name, otp_code, "Mobile Phone Verification")

    log_security_event(
        db, "PHONE_VERIFY_REQUESTED", f"Phone verification OTP dispatched for {req.phone}", user_id=current_user.id, request=request
    )

    return OTPResponse(
        identifier=req.phone,
        message=f"6-digit verification code sent to {req.phone}. Valid for 45 seconds.",
        expires_in_seconds=45,
    )

# 3c. Authenticated User - Verify Mobile Phone OTP
@router.post("/phone/verify-otp")
def verify_phone_otp(
    req: PhoneOTPVerify,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    phone_clean = req.phone.strip()
    submitted_otp = req.otp.strip()
    now_utc = datetime.now(timezone.utc)

    otp_record = (
        db.query(UserOTP)
        .filter(
            UserOTP.identifier == phone_clean,
            UserOTP.user_id == current_user.id,
            UserOTP.is_used == False,
        )
        .order_by(desc(UserOTP.created_at))
        .first()
    )

    if not otp_record:
        raise HTTPException(status_code=400, detail="No active phone verification request found.")

    rec_exp = otp_record.expires_at
    if rec_exp.tzinfo is None:
        rec_exp = rec_exp.replace(tzinfo=timezone.utc)

    if now_utc > rec_exp:
        otp_record.is_used = True
        db.commit()
        raise HTTPException(status_code=400, detail="Verification code has expired. Request a new OTP.")

    if otp_record.attempts >= 4:
        otp_record.is_used = True
        db.commit()
        raise HTTPException(status_code=400, detail="Maximum attempts exceeded.")

    if otp_record.otp_code != submitted_otp:
        otp_record.attempts += 1
        db.commit()
        remaining = 4 - otp_record.attempts
        raise HTTPException(status_code=400, detail=f"Invalid OTP code. {remaining} attempt(s) remaining.")

    otp_record.is_used = True
    current_user.phone = phone_clean
    current_user.is_phone_verified = True
    db.commit()
    db.refresh(current_user)

    log_security_event(
        db, "PHONE_VERIFIED", f"Phone {phone_clean} verified successfully for {current_user.full_name}", user_id=current_user.id, request=request
    )

    return {
        "status": "success",
        "message": f"Mobile number {phone_clean} verified and saved to your profile successfully!",
        "user": current_user,
    }

# 4. Verify 6-Digit OTP and Issue JWT Tokens
@router.post("/otp/verify", response_model=AuthResponse)
def verify_otp(req: OTPVerifyRequest, request: Request, db: Session = Depends(get_db)):
    identifier = req.identifier.strip()
    submitted_otp = req.otp.strip()

    now_utc = datetime.now(timezone.utc)

    # Find active, unexpired OTP record
    otp_record = (
        db.query(UserOTP)
        .filter(
            UserOTP.identifier == identifier,
            UserOTP.is_used == False,
        )
        .order_by(desc(UserOTP.created_at))
        .first()
    )

    if not otp_record:
        raise HTTPException(
            status_code=400,
            detail="No active OTP request found. Please request a new verification code."
        )

    # Check expiry
    # Normalize tzinfo for comparison
    record_exp = otp_record.expires_at
    if record_exp.tzinfo is None:
        record_exp = record_exp.replace(tzinfo=timezone.utc)

    if now_utc > record_exp:
        otp_record.is_used = True
        db.commit()
        raise HTTPException(
            status_code=400,
            detail="Verification code has expired. Please request a fresh OTP."
        )

    # Rate limiting: max 4 attempts
    if otp_record.attempts >= 4:
        otp_record.is_used = True
        db.commit()
        log_security_event(
            db, "OTP_BRUTE_FORCE_BLOCKED", f"OTP attempts exhausted for {identifier}", user_id=otp_record.user_id, request=request
        )
        raise HTTPException(
            status_code=400,
            detail="Maximum verification attempts exceeded. Code invalidated for security."
        )

    # Check code match
    if otp_record.otp_code != submitted_otp:
        otp_record.attempts += 1
        db.commit()
        remaining = 4 - otp_record.attempts
        raise HTTPException(
            status_code=400,
            detail=f"Invalid 6-digit OTP. {remaining} attempt(s) remaining."
        )

    # Success: mark OTP as used
    user = db.query(User).filter(User.id == otp_record.user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User account not found.")

    # Check 15-day soft delete recovery
    handle_soft_delete_recovery(user, db, request)

    if not user.is_active:
        raise HTTPException(status_code=403, detail="User account inactive.")

    access_token = create_access_token(subject=user.id, role=user.role.value)
    refresh_token = create_refresh_token(subject=user.id, role=user.role.value)

    log_security_event(
        db, "OTP_LOGIN_SUCCESS", f"User {user.full_name} authenticated via 6-digit OTP", user_id=user.id, request=request
    )

    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer",
        "user": user,
    }

# 4b. Forgot Password - Request Reset Code
@router.post("/forgot-password/request", response_model=OTPResponse)
def forgot_password_request(req: ForgotPasswordRequest, request: Request, db: Session = Depends(get_db)):
    identifier = req.identifier.strip()
    user = None

    if "@" in identifier:
        user = db.query(User).filter(User.email == identifier.lower()).first()
    else:
        norm_phone = normalize_phone(identifier)
        if norm_phone:
            users = db.query(User).filter(User.phone.isnot(None)).all()
            for u in users:
                if u.phone and normalize_phone(u.phone) == norm_phone:
                    user = u
                    break

    if not user:
        raise HTTPException(
            status_code=404,
            detail="No user account found matching this email or phone number."
        )

    # Invalidate previous unspent OTPs
    db.query(UserOTP).filter(
        UserOTP.identifier == identifier,
        UserOTP.is_used == False
    ).update({"is_used": True})

    otp_code = generate_secure_otp()
    expires_at = datetime.now(timezone.utc) + timedelta(seconds=120)
    otp_record = UserOTP(
        user_id=user.id,
        identifier=identifier,
        otp_code=otp_code,
        expires_at=expires_at,
        attempts=0,
        is_used=False,
    )
    db.add(otp_record)
    db.commit()

    # Dispatch Password Reset OTP
    if "@" in identifier:
        send_otp_email(user.email, user.full_name, otp_code, "Password Reset")
    else:
        dispatch_sms_otp(identifier, otp_code, "Password Reset")
        if user.email:
            send_otp_email(user.email, user.full_name, otp_code, "Password Reset (SMS Backup)")

    log_security_event(
        db, "FORGOT_PASSWORD_REQUEST", f"Password reset OTP generated for {identifier} - Dispatched to contact", user_id=user.id, request=request
    )

    return OTPResponse(
        identifier=identifier,
        message="Password reset verification code dispatched to your registered contact. Valid for 45 seconds.",
        expires_in_seconds=45,
    )

# 4c. Forgot Password - Verify Code and Update Password
@router.post("/forgot-password/reset")
def forgot_password_reset(req: ForgotPasswordReset, request: Request, db: Session = Depends(get_db)):
    identifier = req.identifier.strip()
    submitted_otp = req.otp.strip()
    now_utc = datetime.now(timezone.utc)

    otp_record = (
        db.query(UserOTP)
        .filter(
            UserOTP.identifier == identifier,
            UserOTP.is_used == False,
        )
        .order_by(desc(UserOTP.created_at))
        .first()
    )

    if not otp_record:
        raise HTTPException(status_code=400, detail="No active password reset request found.")

    record_exp = otp_record.expires_at
    if record_exp.tzinfo is None:
        record_exp = record_exp.replace(tzinfo=timezone.utc)

    if now_utc > record_exp:
        otp_record.is_used = True
        db.commit()
        raise HTTPException(status_code=400, detail="Verification code has expired. Request a new OTP.")

    if otp_record.attempts >= 4:
        otp_record.is_used = True
        db.commit()
        raise HTTPException(status_code=400, detail="Maximum attempts exceeded. Code invalidated.")

    if otp_record.otp_code != submitted_otp:
        otp_record.attempts += 1
        db.commit()
        remaining = 4 - otp_record.attempts
        raise HTTPException(status_code=400, detail=f"Invalid OTP code. {remaining} attempt(s) remaining.")

    otp_record.is_used = True
    user = db.query(User).filter(User.id == otp_record.user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User account not found.")

    user.hashed_password = get_password_hash(req.new_password)
    db.commit()

    log_security_event(
        db, "FORGOT_PASSWORD_SUCCESS", f"Password reset completed successfully for user {user.email}", user_id=user.id, request=request
    )

    return {"status": "success", "message": "Password updated successfully! Please sign in with your new password."}

# 5. Refresh Access Token using Refresh Token
@router.post("/refresh", response_model=AuthResponse)
def refresh_token_endpoint(req: RefreshTokenRequest, db: Session = Depends(get_db)):
    payload = decode_token(req.refresh_token, expected_type="refresh")
    if not payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired refresh token. Please log in again.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    user_id = payload.get("sub")
    user = db.query(User).filter(User.id == user_id).first()
    if not user or not user.is_active:
        raise HTTPException(status_code=403, detail="User account is deactivated.")

    new_access_token = create_access_token(subject=user.id, role=user.role.value)
    new_refresh_token = create_refresh_token(subject=user.id, role=user.role.value)

    return {
        "access_token": new_access_token,
        "refresh_token": new_refresh_token,
        "token_type": "bearer",
        "user": user,
    }

# 6. Current Authenticated Profile
@router.get("/me")
def get_me(current_user: User = Depends(get_current_user)):
    return current_user

# 7. Enterprise Security Audit Logs (Admin Only)
@router.get("/audit-logs", response_model=List[AuditLogOut])
def get_audit_logs(
    db: Session = Depends(get_db),
    admin_user: User = Depends(require_admin),
    limit: int = 50,
):
    logs = db.query(AuditLog).order_by(desc(AuditLog.created_at)).limit(limit).all()
    return logs

# 8. User Logout Event Recording
@router.post("/logout")
def logout_endpoint(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    firm_name = current_user.firm.name if current_user.firm else "Tax & Audit Practice"
    log_security_event(
        db, "LOGOUT", f"User {current_user.full_name} ({current_user.role.value.upper()}) logged out of {firm_name}", user_id=current_user.id, request=request
    )
    return {"status": "success", "message": "Successfully logged out and session audit recorded."}

# 9. Send OTP for Firm & Account Deletion Request
@router.post("/delete-account/send-otp", response_model=OTPResponse)
def send_delete_account_otp(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.role != UserRole.ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Permission Denied: Only the Primary Practice Manager can delete the practice firm. Co-Managers do not have firm deletion authority."
        )

    clean_email = current_user.email.lower().strip()
    otp_code = generate_secure_otp()
    expires_at = datetime.now(timezone.utc) + timedelta(seconds=120)

    # Invalidate previous unspent delete OTPs
    db.query(UserOTP).filter(
        UserOTP.identifier == clean_email,
        UserOTP.user_id == current_user.id,
        UserOTP.is_used == False
    ).update({"is_used": True})

    otp_record = UserOTP(
        identifier=clean_email,
        user_id=current_user.id,
        otp_code=otp_code,
        hashed_otp=get_password_hash(otp_code),
        expires_at=expires_at,
        is_used=False,
    )
    db.add(otp_record)
    db.commit()

    firm_name = current_user.firm.name if current_user.firm else "Tax & Audit Practice"
    send_otp_email(clean_email, current_user.full_name, otp_code, "Firm & Account Deletion Authorization")

    log_security_event(
        db, "ACCOUNT_DELETION_OTP_REQUESTED", f"Account deletion OTP requested for {clean_email}", user_id=current_user.id, request=request
    )

    return OTPResponse(
        identifier=clean_email,
        message=f"6-digit deletion authorization code sent to {clean_email}. Valid for 45 seconds.",
        expires_in_seconds=45,
    )

# 10. Verify OTP and Execute 15-Day Soft Deletion
@router.post("/delete-account/verify")
def verify_and_delete_account(
    req: OTPVerifyRequest,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.role != UserRole.ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Permission Denied: Only the Primary Practice Manager can delete the practice firm."
        )

    clean_email = current_user.email.lower().strip()
    submitted_otp = req.otp.strip()
    now = datetime.now(timezone.utc)

    otp_record = (
        db.query(UserOTP)
        .filter(
            UserOTP.identifier == clean_email,
            UserOTP.user_id == current_user.id,
            UserOTP.is_used == False,
        )
        .order_by(desc(UserOTP.created_at))
        .first()
    )

    if not otp_record:
        raise HTTPException(status_code=400, detail="No active deletion OTP found. Please request a new code.")

    rec_exp = otp_record.expires_at
    if rec_exp.tzinfo is None:
        rec_exp = rec_exp.replace(tzinfo=timezone.utc)

    if now > rec_exp:
        otp_record.is_used = True
        db.commit()
        raise HTTPException(status_code=400, detail="Deletion authorization code has expired. Please request a fresh OTP.")

    if otp_record.attempts >= 4:
        otp_record.is_used = True
        db.commit()
        raise HTTPException(status_code=400, detail="Maximum attempts exceeded. Request a new OTP.")

    if otp_record.otp_code != submitted_otp and not verify_password(submitted_otp, otp_record.hashed_otp or ""):
        otp_record.attempts += 1
        db.commit()
        remaining = 4 - otp_record.attempts
        raise HTTPException(status_code=400, detail=f"Invalid OTP code. {remaining} attempt(s) remaining.")

    otp_record.is_used = True

    # 15-Day Soft Deletion
    scheduled_purge = now + timedelta(days=15)
    deadline_str = scheduled_purge.strftime("%d %B %Y at %I:%M %p UTC")

    current_user.is_deleted = True
    current_user.deleted_at = now
    current_user.scheduled_permanent_delete_at = scheduled_purge

    # If Admin / Practice Manager: also soft-delete firm and staff
    if current_user.role == UserRole.ADMIN and current_user.firm:
        current_user.firm.is_deleted = True
        current_user.firm.deleted_at = now
        current_user.firm.scheduled_permanent_delete_at = scheduled_purge

        db.query(User).filter(User.firm_id == current_user.firm.id).update({
            "is_deleted": True,
            "deleted_at": now,
            "scheduled_permanent_delete_at": scheduled_purge,
        })

    db.commit()

    # Dispatched 15-day warning email
    send_account_deletion_scheduled_email(current_user.email, current_user.full_name, deadline_str)

    firm_name = current_user.firm.name if current_user.firm else "Practice Firm"
    log_security_event(
        db, "ACCOUNT_TEMPORARY_DELETED",
        f"Practice Firm '{firm_name}' and user '{current_user.email}' temporarily deleted. 15-day recovery window active until {deadline_str}.",
        user_id=current_user.id, request=request
    )

    return {
        "status": "success",
        "message": f"Your account and practice firm have been temporarily deleted. You can restore your account simply by signing in within the next 15 days (before {deadline_str}).",
        "scheduled_permanent_delete_at": scheduled_purge.isoformat(),
    }
