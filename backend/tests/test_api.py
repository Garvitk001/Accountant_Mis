import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_root_endpoint():
    response = client.get("/")
    assert response.status_code == 200
    assert response.json()["status"] == "online"

def test_login_admin():
    response = client.post("/api/v1/auth/login", json={
        "email": "admin@camis.in",
        "password": "admin123"
    })
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["user"]["role"] == "admin"
    return data["access_token"]

def test_login_invalid_password():
    response = client.post("/api/v1/auth/login", json={
        "email": "admin@camis.in",
        "password": "wrongpassword"
    })
    assert response.status_code == 401

def test_get_current_user_profile():
    token = test_login_admin()
    headers = {"Authorization": f"Bearer {token}"}
    response = client.get("/api/v1/auth/me", headers=headers)
    assert response.status_code == 200
    assert response.json()["email"] == "admin@camis.in"

def test_list_clients_and_gstin_validation():
    token = test_login_admin()
    headers = {"Authorization": f"Bearer {token}"}

    # List clients
    res = client.get("/api/v1/clients", headers=headers)
    assert res.status_code == 200
    clients = res.json()
    assert len(clients) >= 8

    # Create new client with valid GSTIN and PAN
    new_client = {
        "business_name": "Test Global Enterprises LLP",
        "trade_name": "Test Global",
        "gstin": "27AAACG1234F1Z1",
        "pan": "AAACG1234F",
        "contact_person": "Rahul Sen",
        "phone": "+91 99999 88888",
        "email": "rahul@testglobal.com"
    }
    create_res = client.post("/api/v1/clients", json=new_client, headers=headers)
    assert create_res.status_code in [201, 400]  # 400 if already exists

    # Test invalid GSTIN format
    invalid_client = {
        "business_name": "Bad GSTIN Corp",
        "gstin": "INVALID123"
    }
    bad_res = client.post("/api/v1/clients", json=invalid_client, headers=headers)
    assert bad_res.status_code == 422  # validation error

def test_tasks_crud_and_status_patch():
    token = test_login_admin()
    headers = {"Authorization": f"Bearer {token}"}

    # Fetch tasks
    res = client.get("/api/v1/tasks", headers=headers)
    assert res.status_code == 200
    tasks = res.json()
    assert len(tasks) > 0

    first_task = tasks[0]
    task_id = first_task["id"]

    # Patch status
    patch_res = client.patch(
        f"/api/v1/tasks/{task_id}/status",
        json={"status": "review", "remark": "Automated test review remark"},
        headers=headers
    )
    assert patch_res.status_code == 200
    assert patch_res.json()["status"] == "review"

    # Add remark
    remark_res = client.post(
        f"/api/v1/tasks/{task_id}/remarks",
        json={"remark": "Verified books and bank statements."},
        headers=headers
    )
    assert remark_res.status_code == 200
    assert remark_res.json()["remark"] == "Verified books and bank statements."

def test_kpis_and_compliance_matrix():
    token = test_login_admin()
    headers = {"Authorization": f"Bearer {token}"}

    kpi_res = client.get("/api/v1/analytics/kpis", headers=headers)
    assert kpi_res.status_code == 200
    kpis = kpi_res.json()
    assert "active_clients" in kpis
    assert "overdue_filings" in kpis

    matrix_res = client.get("/api/v1/analytics/compliance-matrix", headers=headers)
    assert matrix_res.status_code == 200
    matrix = matrix_res.json()
    assert "rows" in matrix
    assert len(matrix["rows"]) > 0

def test_recurring_compliance_task_generation():
    token = test_login_admin()
    headers = {"Authorization": f"Bearer {token}"}

    gen_res = client.post(
        "/api/v1/tasks/generate-recurring",
        json={"filing_period": "2026-09"},
        headers=headers
    )
    assert gen_res.status_code == 200
    data = gen_res.json()
    assert "tasks_created" in data
    assert data["period"] == "2026-09"
