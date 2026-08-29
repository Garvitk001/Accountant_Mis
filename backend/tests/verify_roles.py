import httpx

API_BASE = "http://127.0.0.1:8000/api/v1"

def test_roles_and_guardrails():
    # 1. Admin Login
    print("1. Testing Admin Login (CA Ramesh Sharma)...")
    res = httpx.post(f"{API_BASE}/auth/login", json={"email": "admin@camis.in", "password": "admin123"})
    assert res.status_code == 200
    admin_token = res.json()["access_token"]
    admin_headers = {"Authorization": f"Bearer {admin_token}"}
    print("   Admin Login OK.")

    # 2. Staff Associate Login
    print("\n2. Testing Staff Associate Login (Priya Verma)...")
    res_staff = httpx.post(f"{API_BASE}/auth/login", json={"email": "priya@camis.in", "password": "staff123"})
    assert res_staff.status_code == 200
    staff_token = res_staff.json()["access_token"]
    staff_headers = {"Authorization": f"Bearer {staff_token}"}
    print("   Staff Login OK.")

    # 3. Team Management & Audit Feed
    print("\n3. Testing Team Management Endpoint (Admin Only)...")
    res_team = httpx.get(f"{API_BASE}/users/team-stats", headers=admin_headers)
    assert res_team.status_code == 200
    team_data = res_team.json()
    print(f"   Team Members Count: {len(team_data['members'])}")
    print(f"   Activity Logs Count: {len(team_data['recent_activities'])}")

    # Staff forbidden on team-stats
    res_team_staff = httpx.get(f"{API_BASE}/users/team-stats", headers=staff_headers)
    assert res_team_staff.status_code == 403
    print("   Staff Forbidden on Team Stats: 403 OK.")

    # 4. Task Completion Guardrail
    print("\n4. Testing Task Completion Permission Guardrail...")
    tasks_res = httpx.get(f"{API_BASE}/tasks?limit=5", headers=staff_headers)
    assert tasks_res.status_code == 200
    task_id = tasks_res.json()[0]["id"]

    # Staff trying to mark filed_done -> Must be 403
    res_fail = httpx.patch(
        f"{API_BASE}/tasks/{task_id}/status",
        json={"status": "filed_done", "remark": "Staff trying to complete"},
        headers=staff_headers
    )
    assert res_fail.status_code == 403
    print(f"   Staff blocked from marking Filed/Done: {res_fail.json()['detail']}")

    # Staff advancing to review -> Must be 200
    res_review = httpx.patch(
        f"{API_BASE}/tasks/{task_id}/status",
        json={"status": "review", "remark": "Submitted for CA Review by Associate"},
        headers=staff_headers
    )
    assert res_review.status_code == 200
    print("   Staff successfully submitted task for CA Review: 200 OK.")

    # Admin approving to filed_done -> Must be 200
    res_admin_done = httpx.patch(
        f"{API_BASE}/tasks/{task_id}/status",
        json={"status": "filed_done", "remark": "Verified by Partner CA Ramesh Sharma"},
        headers=admin_headers
    )
    assert res_admin_done.status_code == 200
    print("   Admin Partner approved and finalized task: 200 OK.")

    # 5. Client Delete Guardrail
    print("\n5. Testing Client Deletion Permissions...")
    clients_res = httpx.get(f"{API_BASE}/clients", headers=admin_headers)
    assert clients_res.status_code == 200
    client_id = clients_res.json()[-1]["id"]

    # Staff delete client -> Must be 403
    res_del_staff = httpx.delete(f"{API_BASE}/clients/{client_id}", headers=staff_headers)
    assert res_del_staff.status_code == 403
    print("   Staff blocked from deleting client: 403 OK.")

    # 6. Profile Settings Update
    print("\n6. Testing Profile Settings Update...")
    res_prof = httpx.put(
        f"{API_BASE}/users/profile",
        json={
            "phone": "+91 98110 99999",
            "city": "Bengaluru Office",
            "designation": "Lead Direct Tax Associate",
            "bio": "Expert in Section 44AB tax audit verification and advance tax computations."
        },
        headers=staff_headers
    )
    assert res_prof.status_code == 200
    updated_user = res_prof.json()
    assert updated_user["city"] == "Bengaluru Office"
    assert updated_user["designation"] == "Lead Direct Tax Associate"
    print(f"   Profile Updated for {updated_user['full_name']}: {updated_user['designation']} ({updated_user['city']})")

    print("\nALL ROLE-BASED GUARDRAILS & DUAL DASHBOARD CHECKS PASSED SUCCESSFULLY!")

if __name__ == "__main__":
    test_roles_and_guardrails()
