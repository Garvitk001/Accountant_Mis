import httpx
import sqlite3

API_BASE = "http://127.0.0.1:8000/api/v1"

def test_enterprise_security_suite():
    print("==================================================")
    print("1. Testing Argon2 Password Hashing in Database...")
    conn = sqlite3.connect("accountant_mis.db")
    cursor = conn.cursor()
    cursor.execute("SELECT email, hashed_password FROM users")
    rows = cursor.fetchall()
    conn.close()

    for email, hash_val in rows:
        assert hash_val.startswith("$argon2id$"), f"User {email} password is not Argon2: {hash_val}"
        print(f"   Success: {email} stored with memory-hard Argon2id: {hash_val[:35]}...")

    print("\n2. Testing JWT Access Token + Refresh Token Flow...")
    login_res = httpx.post(
        f"{API_BASE}/auth/login",
        json={"email": "admin@camis.in", "password": "admin123"}
    )
    assert login_res.status_code == 200, f"Login failed: {login_res.text}"
    auth_data = login_res.json()
    access_token = auth_data.get("access_token")
    refresh_token = auth_data.get("refresh_token")

    assert access_token, "Access token missing"
    assert refresh_token, "Refresh token missing"
    print(f"   Success: Received Access Token ({access_token[:20]}...) and Refresh Token ({refresh_token[:20]}...)")

    # Test Refresh Token endpoint
    refresh_res = httpx.post(
        f"{API_BASE}/auth/refresh",
        json={"refresh_token": refresh_token}
    )
    assert refresh_res.status_code == 200, f"Token refresh failed: {refresh_res.text}"
    new_auth_data = refresh_res.json()
    assert new_auth_data["access_token"]
    assert new_auth_data["refresh_token"]
    print("   Success: Seamless token refresh successful (exchanged refresh token for fresh access token)")

    print("\n3. Testing Phone Number + Password Login & 6-Digit OTP...")
    phone_res = httpx.post(
        f"{API_BASE}/auth/login-phone",
        json={"phone": "+91 98200 12345", "password": "admin123"}
    )
    assert phone_res.status_code == 200
    print("   Success: Phone + Password login verified")

    # OTP Request
    otp_req = httpx.post(
        f"{API_BASE}/auth/otp/request",
        json={"identifier": "+91 98200 12345"}
    )
    assert otp_req.status_code == 200
    otp_code = otp_req.json()["mock_otp"]
    assert len(otp_code) == 6

    # OTP Verify
    otp_verify = httpx.post(
        f"{API_BASE}/auth/otp/verify",
        json={"identifier": "+91 98200 12345", "otp": otp_code}
    )
    assert otp_verify.status_code == 200
    assert otp_verify.json()["access_token"]
    assert otp_verify.json()["refresh_token"]
    print(f"   Success: 6-Digit OTP [{otp_code}] verified with Access & Refresh tokens issued")

    print("\n4. Testing Strict RBAC & Backend Permission Checks...")
    staff_login = httpx.post(
        f"{API_BASE}/auth/login",
        json={"email": "priya@camis.in", "password": "staff123"}
    )
    assert staff_login.status_code == 200
    staff_token = staff_login.json()["access_token"]
    staff_headers = {"Authorization": f"Bearer {staff_token}"}

    # Attempt admin endpoint as staff
    res_forbidden = httpx.get(f"{API_BASE}/users/team-stats", headers=staff_headers)
    assert res_forbidden.status_code == 403
    print("   Success: Staff blocked from Admin team metrics (403 Forbidden OK)")

    # Attempt audit logs as staff
    res_audit_forbidden = httpx.get(f"{API_BASE}/auth/audit-logs", headers=staff_headers)
    assert res_audit_forbidden.status_code == 403
    print("   Success: Staff blocked from Security Audit Logs (403 Forbidden OK)")

    print("\n5. Testing Enterprise Audit Logging...")
    admin_headers = {"Authorization": f"Bearer {access_token}"}
    audit_res = httpx.get(f"{API_BASE}/auth/audit-logs", headers=admin_headers)
    assert audit_res.status_code == 200
    logs = audit_res.json()
    assert len(logs) > 0, "No audit logs recorded"
    print(f"   Success: {len(logs)} audit log events verified in audit_logs table (Latest: {logs[0]['event_type']} - {logs[0]['description']})")

    print("\n==================================================")
    print("ALL ENTERPRISE SECURITY, ARGON2, JWT & RBAC TESTS PASSED 100%!")
    print("==================================================")

if __name__ == "__main__":
    test_enterprise_security_suite()
