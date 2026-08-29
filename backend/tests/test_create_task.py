import httpx

API_BASE = "http://127.0.0.1:8000/api/v1"

def test_create_task():
    # 1. Login as admin
    login_res = httpx.post(f"{API_BASE}/auth/login", json={"email": "admin@camis.in", "password": "admin123"})
    assert login_res.status_code == 200, f"Login failed: {login_res.text}"
    token = login_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # 2. Get clients
    clients_res = httpx.get(f"{API_BASE}/clients", headers=headers)
    assert clients_res.status_code == 200, f"Get clients failed: {clients_res.text}"
    clients = clients_res.json()
    assert len(clients) > 0, "No clients found"
    client_id = clients[0]["id"]

    # 3. Create task
    task_payload = {
        "client_id": client_id,
        "title": "GST File Test",
        "category": "GST",
        "priority": "low",
        "status": "pending_documents",
        "received_date": "2026-08-29",
        "due_date": "2026-09-29",
        "filing_period": "2026-08",
        "notes": "Testing task creation"
    }

    create_res = httpx.post(f"{API_BASE}/tasks", json=task_payload, headers=headers)
    print("Create task status:", create_res.status_code)
    print("Create task response:", create_res.text)

if __name__ == "__main__":
    test_create_task()
