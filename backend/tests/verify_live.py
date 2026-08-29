import httpx

def test_live_servers():
    print("Testing Frontend on http://127.0.0.1:5173/ ...")
    r_front = httpx.get("http://127.0.0.1:5173/")
    assert r_front.status_code == 200
    print("Frontend Online: 200 OK")

    print("\nTesting Backend Root on http://127.0.0.1:8000/ ...")
    r_back = httpx.get("http://127.0.0.1:8000/")
    assert r_back.status_code == 200
    print("Backend Online:", r_back.json())

    print("\nTesting Admin Login...")
    r_login = httpx.post("http://127.0.0.1:8000/api/v1/auth/login", json={
        "email": "admin@camis.in",
        "password": "admin123"
    })
    assert r_login.status_code == 200
    token_data = r_login.json()
    token = token_data["access_token"]
    print(f"Login Success! User: {token_data['user']['full_name']} ({token_data['user']['role']})")

    headers = {"Authorization": f"Bearer {token}"}

    print("\nTesting KPI Analytics...")
    r_kpis = httpx.get("http://127.0.0.1:8000/api/v1/analytics/kpis", headers=headers)
    assert r_kpis.status_code == 200
    print("KPIs:", r_kpis.json())

    print("\nTesting Compliance Matrix...")
    r_matrix = httpx.get("http://127.0.0.1:8000/api/v1/analytics/compliance-matrix", headers=headers)
    assert r_matrix.status_code == 200
    matrix = r_matrix.json()
    print(f"Compliance Matrix Generated for {len(matrix['rows'])} clients across periods: {matrix['periods']}")

    print("\nTesting Client Master...")
    r_clients = httpx.get("http://127.0.0.1:8000/api/v1/clients", headers=headers)
    assert r_clients.status_code == 200
    clients = r_clients.json()
    print(f"Total Clients in Master: {len(clients)}")

    print("\nTesting Tasks Pipeline...")
    r_tasks = httpx.get("http://127.0.0.1:8000/api/v1/tasks", headers=headers)
    assert r_tasks.status_code == 200
    tasks = r_tasks.json()
    print(f"Total Tasks in Pipeline: {len(tasks)}")

    print("\nTesting Recurring Compliance Generator Engine for period '2026-10'...")
    r_gen = httpx.post(
        "http://127.0.0.1:8000/api/v1/tasks/generate-recurring",
        json={"filing_period": "2026-10"},
        headers=headers
    )
    assert r_gen.status_code == 200
    print("Recurring Generator:", r_gen.json())

    print("\nALL LIVE END-TO-END VERIFICATIONS PASSED SUCCESSFULLY!")

if __name__ == "__main__":
    test_live_servers()
