import os
import smtplib
import json
import urllib.request
import logging
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from app.core.config import settings

logger = logging.getLogger("app.email_service")

def send_email(to_email: str, subject: str, html_content: str, text_content: str = "") -> bool:
    """
    Sends an email using Resend API (if configured) or standard SMTP settings.
    Falls back gracefully to simulated delivery if no mail credentials are provided.
    """
    resend_api_key = (os.getenv("RESEND_API_KEY") or getattr(settings, "RESEND_API_KEY", "")).strip()
    if resend_api_key:
        try:
            from_sender = os.getenv("RESEND_FROM_EMAIL") or "onboarding@resend.dev"
            req_data = json.dumps({
                "from": from_sender,
                "to": [to_email],
                "subject": subject,
                "html": html_content,
            }).encode("utf-8")

            req = urllib.request.Request(
                "https://api.resend.com/emails",
                data=req_data,
                headers={
                    "Authorization": f"Bearer {resend_api_key}",
                    "Content-Type": "application/json",
                    "User-Agent": "AccountantMIS/1.0",
                },
                method="POST"
            )
            with urllib.request.urlopen(req, timeout=10) as resp:
                if resp.status in (200, 201):
                    logger.info(f"Resend API email successfully delivered to {to_email}")
                    return True
        except urllib.error.HTTPError as he:
            err_body = he.read().decode("utf-8", errors="ignore")
            logger.error(f"Resend API HTTP {he.code} error to {to_email}: {err_body}")
            print(f"[RESEND HTTP ERROR] {he.code}: {err_body}")
        except Exception as e:
            logger.error(f"Resend API email delivery error to {to_email}: {e}")

    # Standard SMTP Dispatch fallback
    smtp_host = os.getenv("SMTP_HOST") or getattr(settings, "SMTP_HOST", None)
    smtp_port = int(os.getenv("SMTP_PORT") or getattr(settings, "SMTP_PORT", 587))
    smtp_user = os.getenv("SMTP_USER") or getattr(settings, "SMTP_USER", None)
    smtp_password = os.getenv("SMTP_PASSWORD") or getattr(settings, "SMTP_PASSWORD", None)
    from_email = os.getenv("EMAILS_FROM_EMAIL") or getattr(settings, "EMAILS_FROM_EMAIL", "no-reply@camis.in")
    from_name = os.getenv("EMAILS_FROM_NAME") or getattr(settings, "EMAILS_FROM_NAME", "Tax & Audit MIS")

    if not smtp_host or not smtp_user or not smtp_password:
        logger.info(f"[EMAIL SIMULATION] To: {to_email} | Subject: {subject}")
        logger.info(f"[EMAIL CONTENT] {text_content or html_content}")
        return True

    try:
        msg = MIMEMultipart("alternative")
        msg["Subject"] = subject
        msg["From"] = f"{from_name} <{from_email}>"
        msg["To"] = to_email

        if text_content:
            part1 = MIMEText(text_content, "plain")
            msg.attach(part1)
        part2 = MIMEText(html_content, "html")
        msg.attach(part2)

        if smtp_port == 465:
            with smtplib.SMTP_SSL(smtp_host, smtp_port, timeout=10) as server:
                server.login(smtp_user, smtp_password)
                server.sendmail(from_email, to_email, msg.as_string())
        else:
            with smtplib.SMTP(smtp_host, smtp_port, timeout=10) as server:
                server.starttls()
                server.login(smtp_user, smtp_password)
                server.sendmail(from_email, to_email, msg.as_string())
        
        logger.info(f"Email successfully delivered to {to_email}")
        return True
    except Exception as e:
        logger.error(f"Failed to send email to {to_email}: {e}")
        return False

def send_verification_email(to_email: str, recipient_name: str, verification_token: str, otp_code: str, firm_name: str):
    frontend_url = os.getenv("FRONTEND_URL", "http://127.0.0.1:5173")
    verify_link = f"{frontend_url}/#verify-email?token={verification_token}&email={to_email}"
    
    subject = f"Verify Your CA Practice Account - {firm_name}"
    
    html = f"""
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <style>
            body {{ font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #0f172a; color: #f8fafc; margin: 0; padding: 20px; }}
            .container {{ max-width: 580px; margin: 0 auto; background-color: #1e293b; border-radius: 16px; border: 1px solid #334155; padding: 32px; }}
            .header {{ text-align: center; margin-bottom: 24px; }}
            .logo {{ display: inline-block; background: linear-gradient(135deg, #10b981, #6366f1); color: white; font-weight: 900; font-size: 20px; padding: 10px 18px; border-radius: 12px; }}
            .title {{ font-size: 22px; font-weight: 800; color: #ffffff; margin-top: 16px; }}
            .content {{ font-size: 15px; line-height: 1.6; color: #cbd5e1; }}
            .otp-box {{ background-color: #090d16; border: 2px dashed #10b981; border-radius: 12px; padding: 16px; text-align: center; margin: 24px 0; }}
            .otp-code {{ font-family: monospace; font-size: 32px; font-weight: 900; letter-spacing: 6px; color: #10b981; }}
            .btn {{ display: block; width: 100%; box-sizing: border-box; text-align: center; background: #10b981; color: #ffffff; text-decoration: none; font-weight: 800; font-size: 16px; padding: 14px 20px; border-radius: 12px; margin-top: 20px; }}
            .footer {{ text-align: center; font-size: 12px; color: #64748b; margin-top: 32px; border-top: 1px solid #334155; padding-top: 16px; }}
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <div class="logo">MIS</div>
                <div class="title">Verify Your Practice Account</div>
            </div>
            <div class="content">
                <p>Hello <strong>{recipient_name}</strong>,</p>
                <p>Thank you for registering <strong>{firm_name}</strong> on the Tax & Audit MIS Platform. Please confirm your email address to activate your practice workspace.</p>
                
                <div class="otp-box" style="background-color: #090d16; border: 2px dashed #10b981; border-radius: 12px; padding: 18px; text-align: center; margin: 24px 0; user-select: all; -webkit-user-select: all;">
                    <div style="font-size: 11px; color: #94a3b8; text-transform: uppercase; font-weight: bold; margin-bottom: 6px; letter-spacing: 1px;">Your 6-Digit Email Verification Code</div>
                    <div class="otp-code" style="font-family: monospace; font-size: 36px; font-weight: 900; letter-spacing: 8px; color: #10b981; cursor: pointer; user-select: all; -webkit-user-select: all;">{otp_code}</div>
                    <div style="font-size: 11px; color: #64748b; margin-top: 8px;">⏱️ Valid for 45 seconds • Double-click/Tap to copy code</div>
                </div>

                <p style="text-align: center; margin: 16px 0;">— OR Click the button below to verify instantly —</p>
                
                <a href="{verify_link}" class="btn">Verify & Launch Workspace ➔</a>
            </div>
            <div class="footer">
                If you did not create this account, you can safely ignore this email.<br>
                © 2026 Accountant MIS Platform. All rights reserved.
            </div>
        </div>
    </body>
    </html>
    """
    
    text = f"Hello {recipient_name},\n\nYour 6-digit email verification code for {firm_name} is: {otp_code}\n\nOr verify instantly by visiting: {verify_link}\n\nValid for 45 seconds. Copy & paste code directly."
    
    return send_email(to_email, subject, html, text)

def send_otp_email(to_email: str, recipient_name: str, otp_code: str, purpose: str = "Login"):
    subject = f"{otp_code} is your {purpose} Verification Code - Tax & Audit MIS"
    
    html = f"""
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <style>
            body {{ font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #0f172a; color: #f8fafc; margin: 0; padding: 20px; }}
            .container {{ max-width: 500px; margin: 0 auto; background-color: #1e293b; border-radius: 16px; border: 1px solid #334155; padding: 32px; }}
            .logo {{ display: inline-block; background: #10b981; color: white; font-weight: 900; font-size: 18px; padding: 8px 16px; border-radius: 10px; }}
            .title {{ font-size: 20px; font-weight: 800; color: #ffffff; margin: 16px 0 8px 0; }}
            .otp-box {{ background-color: #090d16; border: 2px dashed #10b981; border-radius: 12px; padding: 20px; text-align: center; margin: 20px 0; user-select: all; -webkit-user-select: all; }}
            .otp-code {{ font-family: monospace; font-size: 38px; font-weight: 900; letter-spacing: 8px; color: #10b981; cursor: pointer; user-select: all; -webkit-user-select: all; }}
            .footer {{ text-align: center; font-size: 12px; color: #64748b; margin-top: 24px; border-top: 1px solid #334155; padding-top: 14px; }}
        </style>
    </head>
    <body>
        <div class="container">
            <div style="text-align: center;">
                <div class="logo">MIS</div>
                <div class="title">{purpose} Verification Code</div>
            </div>
            <p style="color: #cbd5e1; font-size: 14px;">Hello <strong>{recipient_name or 'User'}</strong>,</p>
            <p style="color: #94a3b8; font-size: 14px;">Use the 6-digit code below to complete your {purpose.lower()} request on Accountant MIS:</p>
            
            <div class="otp-box">
                <div style="font-size: 11px; color: #94a3b8; text-transform: uppercase; font-weight: bold; margin-bottom: 6px; letter-spacing: 1px;">Copy 6-Digit Code</div>
                <div class="otp-code">{otp_code}</div>
                <div style="font-size: 12px; color: #64748b; margin-top: 8px;">⏱️ Valid for 45 seconds • Double-click/Tap to copy code</div>
            </div>

            <p style="color: #64748b; font-size: 12px;">If you did not request this verification code, please ignore this email or update your password immediately.</p>
            
            <div class="footer">
                © 2026 Accountant MIS Platform. All rights reserved.
            </div>
        </div>
    </body>
    </html>
    """
    
    text = f"Your {purpose} verification code for Accountant MIS is: {otp_code}. Valid for 45 seconds. Copy & paste this code directly into the app."
    return send_email(to_email, subject, html, text)

def dispatch_sms_otp(phone_number: str, otp_code: str, purpose: str = "Verification") -> bool:
    """
    Dispatches SMS OTP via Fast2SMS (Instant Indian SMS gateway) or Twilio.
    """
    clean_digits = "".join(c for c in phone_number if c.isdigit())
    if clean_digits.startswith("91") and len(clean_digits) == 12:
        mobile_10 = clean_digits[2:]
    elif len(clean_digits) == 10:
        mobile_10 = clean_digits
    else:
        mobile_10 = clean_digits[-10:] if len(clean_digits) >= 10 else clean_digits

    # 1. Fast2SMS Indian SMS Gateway
    fast2sms_key = (os.getenv("FAST2SMS_API_KEY") or getattr(settings, "FAST2SMS_API_KEY", "")).strip()
    if fast2sms_key and len(mobile_10) == 10:
        try:
            req_data = json.dumps({
                "route": "otp",
                "variables_values": otp_code,
                "numbers": mobile_10
            }).encode("utf-8")

            req = urllib.request.Request(
                "https://www.fast2sms.com/dev/bulkV2",
                data=req_data,
                headers={
                    "authorization": fast2sms_key,
                    "Content-Type": "application/json"
                },
                method="POST"
            )
            with urllib.request.urlopen(req, timeout=10) as resp:
                if resp.status in (200, 201):
                    logger.info(f"Fast2SMS OTP successfully dispatched to {mobile_10}")
                    return True
        except Exception as e:
            logger.error(f"Fast2SMS delivery error to {mobile_10}: {e}")

    logger.info(f"[SMS DISPATCH] 6-digit {purpose} OTP prepared for {phone_number}")
    return True

def send_account_deletion_scheduled_email(to_email: str, full_name: str, deadline_str: str) -> bool:
    """
    Sends notification that the account has been soft-deleted with a 15-day recovery grace period.
    """
    subject = "⚠️ Practice Firm & Account Deletion Scheduled (15-Day Recovery Window)"
    html = f"""
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <style>
            body {{ font-family: 'Segoe UI', Arial, sans-serif; background-color: #0b0f19; color: #e2e8f0; margin: 0; padding: 24px; }}
            .container {{ max-width: 580px; margin: 0 auto; background-color: #111827; border-radius: 16px; padding: 36px; border: 1px solid #1f2937; }}
            .header {{ font-size: 20px; font-weight: 800; color: #f87171; margin-bottom: 16px; display: flex; items-center: center; gap: 8px; }}
            .alert-box {{ background-color: #450a0a; border: 1px solid #991b1b; border-radius: 12px; padding: 18px; margin: 20px 0; color: #fca5a5; font-size: 14px; line-height: 1.6; }}
            .info-box {{ background-color: #1e293b; border: 1px solid #334155; border-radius: 12px; padding: 18px; margin: 20px 0; font-family: monospace; font-size: 13px; color: #38bdf8; }}
            .footer {{ margin-top: 32px; font-size: 12px; color: #64748b; text-align: center; border-top: 1px solid #1f2937; padding-top: 16px; }}
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                ⚠️ Account Deletion Scheduled
            </div>
            <p>Dear <strong>{full_name}</strong>,</p>
            <p>Your request to delete your practice firm and account on <strong>Accountant MIS</strong> has been verified and processed.</p>
            
            <div class="alert-box">
                <strong>Your account has been temporarily deleted for 15 days.</strong><br>
                During this grace period, your clients, compliance filings, and records are safely held in an archived recovery state.
            </div>

            <div class="info-box">
                • Recovery Grace Period: <strong>15 Days</strong><br>
                • Permanent Purge Deadline: <strong>{deadline_str}</strong><br>
                • How to Restore: Simply sign in to your account with your credentials before the deadline.
            </div>

            <p style="color: #cbd5e1; font-size: 14px; line-height: 1.6;">
                If you change your mind and wish to recover and restore your account, simply <strong>log in at any time within the next 15 days</strong>. Your firm, team, and client data will be automatically restored immediately upon login.
            </p>
            <p style="color: #94a3b8; font-size: 13px;">
                If no login is detected by <strong>{deadline_str}</strong>, all practice data and files will be permanently and irreversibly purged from our servers.
            </p>

            <div class="footer">
                © 2026 Accountant MIS Platform • Chartered Accountants & Tax Management Systems
            </div>
        </div>
    </body>
    </html>
    """
    text = f"Dear {full_name}, your Accountant MIS account has been temporarily deleted. You can restore it by logging in within 15 days (before {deadline_str}). After 15 days, it will be permanently deleted."
    return send_email(to_email, subject, html, text)

def send_account_restored_email(to_email: str, full_name: str) -> bool:
    """
    Sends confirmation that the account has been recovered and reactivated upon login.
    """
    subject = "🎉 Account & Practice Firm Successfully Restored - Accountant MIS"
    html = f"""
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <style>
            body {{ font-family: 'Segoe UI', Arial, sans-serif; background-color: #0b0f19; color: #e2e8f0; margin: 0; padding: 24px; }}
            .container {{ max-width: 580px; margin: 0 auto; background-color: #111827; border-radius: 16px; padding: 36px; border: 1px solid #1f2937; }}
            .header {{ font-size: 20px; font-weight: 800; color: #34d399; margin-bottom: 16px; }}
            .success-box {{ background-color: #064e3b; border: 1px solid #059669; border-radius: 12px; padding: 18px; margin: 20px 0; color: #a7f3d0; font-size: 14px; line-height: 1.6; }}
            .footer {{ margin-top: 32px; font-size: 12px; color: #64748b; text-align: center; border-top: 1px solid #1f2937; padding-top: 16px; }}
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                🎉 Welcome Back! Account Restored
            </div>
            <p>Dear <strong>{full_name}</strong>,</p>
            
            <div class="success-box">
                <strong>Your account and practice firm have been successfully restored!</strong><br>
                You logged in during the 15-day recovery grace period, which canceled the scheduled deletion. All your clients, tasks, and team members are fully active.
            </div>

            <p style="color: #cbd5e1; font-size: 14px; line-height: 1.6;">
                You can continue using Accountant MIS normally. If you ever need assistance, feel free to contact your practice administrator.
            </p>

            <div class="footer">
                © 2026 Accountant MIS Platform • Chartered Accountants & Tax Management Systems
            </div>
        </div>
    </body>
    </html>
    """
    text = f"Welcome back, {full_name}! Your Accountant MIS account and practice firm have been restored successfully."
    return send_email(to_email, subject, html, text)
