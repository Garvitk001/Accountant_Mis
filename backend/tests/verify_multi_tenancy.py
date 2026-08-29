import httpx

API_BASE = "http://127.0.0.1:8000/api/v1"

def test_multi_tenancy_isolation():
    print("==================================================")
    print("Testing Multi-Tenant Self-Serve Practice Registration & Strict Data Isolation...")

    # 1. Register Practice 2: Pinnacle Tax Advisors
    reg_payload = {
        "firm_name": "Pinnacle Tax Advisors",
        "full_name": "Rohan Gupta",
        "email": "rohan@pinnacletax.in",
        "password": "pinnaclepass123",
        "phone": "+91 99887 66554",
        "city": "Bengaluru",
        "designation": "Managing Partner & Senior Tax Advocate"
    }
    reg_res = httpx.post(f"{API_BASE}/auth/register", json=reg_payload)
    if reg_res.status_code == 400 and "already registered" in reg_res.text:
        # Already registered, just login
        login_res = httpx.post(f"{API_BASE}/auth/login", json={"email": "rohan@pinnacletax.in", "password": "pinnaclepass123"})
        assert login_res.status_code == 200
        rohan_token = login_res.json()["access_token"]
    else:
        assert reg_res.status_code == 201, f"Register failed: {reg_res.text}"
        rohan_token = reg_res.json()["access_token"]

    rohan_headers = {"Authorization": f"Bearer {rohan_token}"}
    print("   Success: Practice 'Pinnacle Tax Advisors' registered with Admin Rohan Gupta")

    # 2. Check Rohan's isolated data (should be 0 clients, 0 tasks, 1 user)
    rohan_clients = httpx.get(f"{API_BASE}/clients", headers=rohan_headers).json()
    rohan_tasks = httpx.get(f"{API_BASE}/tasks", headers=rohan_headers).json()
    rohan_team = httpx.get(f"{API_BASE}/users", headers=rohan_headers).json()

    print(f"   Rohan's Data -> Clients: {len(rohan_clients)}, Tasks: {len(rohan_tasks)}, Team Members: {len(rohan_team)}")
    assert len(rohan_clients) == 0, f"Data leak! Rohan sees {len(rohan_clients)} clients"
    assert len(rohan_tasks) == 0, f"Data leak! Rohan sees {len(rohan_tasks)} tasks"
    assert len(rohan_team) == 1, f"Data leak! Rohan sees {len(rohan_team)} users"
    print("   Success: 100% Data isolation verified for new accountant!")

    # 3. Create a client for Rohan
    new_client_res = httpx.post(f"{API_BASE}/clients", json={
        "business_name": "Bangalore Tech Innovations Pvt Ltd",
        "gstin": "29AABCB9999Z1Z1",
        "pan": "AABCB9999Z",
        "contact_person": "Rohan Gupta (Director)"
    }, headers=rohan_headers)
    assert new_client_res.status_code == 201
    rohan_client_id = new_client_res.json()["id"]

    # 4. Log in as Practice 1: Alex Morgan (Apex Accounting)
    alex_login = httpx.post(f"{API_BASE}/auth/login", json={"email": "admin@camis.in", "password": "admin123"})
    assert alex_login.status_code == 200
    alex_token = alex_login.json()["access_token"]
    alex_headers = {"Authorization": f"Bearer {alex_token}"}

    # Verify Alex cannot see Rohan's client
    alex_clients = httpx.get(f"{API_BASE}/clients", headers=alex_headers).json()
    alex_client_ids = [c["id"] for c in alex_clients]
    assert rohan_client_id not in alex_client_ids, "Cross-tenant data leak! Alex can see Rohan's client!"

    print("   Success: Apex Accounting cannot see Pinnacle Tax client. Cross-tenant isolation 100% verified!")
    print("==================================================")

if __name__ == "__main__":
    test_multi_tenancy_isolation()
