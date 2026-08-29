import httpx

API_BASE = "http://127.0.0.1:8000/api/v1"

def test_security_phone_and_otp():
    print("==================================================")
    print("1. Testing Phone Number + Password Login...")
    # Admin CA phone login (+91 98200 12345)
    res_phone = httpx.post(
        f"{API_BASE}/auth/login-phone",
        json={"phone": "+91 98200 12345", "password": "admin123"}
    )
    assert res_phone.status_code == 200, f"Phone login failed: {res_phone.text}"
    admin_user = res_phone.json()["user"]
    assert admin_user["email"] == "admin@camis.in"
    print(f"   Success: Logged in via Phone (+91 98200 12345) as {admin_user['full_name']} ({admin_user['role']})")

    # Staff phone login without country code (9724067890)
    res_staff_phone = httpx.post(
        f"{API_BASE}/auth/login-phone",
        json={"phone": "9724067890", "password": "staff123"}
    )
    assert res_staff_phone.status_code == 200
    staff_user = res_staff_phone.json()["user"]
    assert staff_user["email"] == "amit@camis.in"
    print(f"   Success: Normalized phone login (9724067890) for {staff_user['full_name']}")

    print("\n2. Testing 6-Digit OTP Request & Verification Flow...")
    # Request OTP for Mobile Phone
    otp_req = httpx.post(
        f"{API_BASE}/auth/otp/request",
        json={"identifier": "+91 98200 12345"}
    )
    assert otp_req.status_code == 200
    otp_data = otp_req.json()
    mock_otp = otp_data.get("mock_otp")
    assert len(mock_otp) == 6, "OTP must be 6 digits"
    print(f"   Success: Generated 6-digit secure OTP for {otp_data['identifier']}: [{mock_otp}]")

    # Test Invalid OTP attempt
    res_bad_otp = httpx.post(
        f"{API_BASE}/auth/otp/verify",
        json={"identifier": "+91 98200 12345", "otp": "000000"}
    )
    assert res_bad_otp.status_code == 400
    print(f"   Success: Incorrect OTP rejected properly: {res_bad_otp.json()['detail']}")

    # Verify Correct OTP
    res_verify = httpx.post(
        f"{API_BASE}/auth/otp/verify",
        json={"identifier": "+91 98200 12345", "otp": mock_otp}
    )
    assert res_verify.status_code == 200
    auth_data = res_verify.json()
    assert auth_data["access_token"]
    print(f"   Success: OTP verified! Issued JWT token for {auth_data['user']['full_name']}")

    # Verify Re-use of same OTP is blocked
    res_reuse = httpx.post(
        f"{API_BASE}/auth/otp/verify",
        json={"identifier": "+91 98200 12345", "otp": mock_otp}
    )
    assert res_reuse.status_code == 400
    print(f"   Success: One-time use enforced (Re-used OTP blocked)")

    # Request & Verify OTP via Email
    print("\n3. Testing OTP Flow via Email...")
    otp_email_req = httpx.post(
        f"{API_BASE}/auth/otp/request",
        json={"identifier": "amit@camis.in"}
    )
    assert otp_email_req.status_code == 200
    email_otp = otp_email_req.json()["mock_otp"]

    res_email_verify = httpx.post(
        f"{API_BASE}/auth/otp/verify",
        json={"identifier": "amit@camis.in", "otp": email_otp}
    )
    assert res_email_verify.status_code == 200
    print(f"   Success: Email OTP verified for {res_email_verify.json()['user']['full_name']}")

    print("\n4. Testing Strict RBAC & Data Manipulation Guardrails...")
    staff_token = res_staff_phone.json()["access_token"]
    staff_headers = {"Authorization": f"Bearer {staff_token}"}

    # Attempt to access admin team stats
    res_forbidden = httpx.get(f"{API_BASE}/users/team-stats", headers=staff_headers)
    assert res_forbidden.status_code == 403
    print("   Success: Staff forbidden from team admin metrics (403 OK)")

    print("\n==================================================")
    print("ALL SECURITY, PHONE LOGIN & OTP VERIFICATIONS PASSED 100%!")
    print("==================================================")

if __name__ == "__main__":
    test_security_phone_and_otp()
