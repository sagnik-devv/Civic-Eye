def _citizen_headers(client, email="citizen_e2e@example.com"):
    res = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "E2E Citizen",
            "email": email,
            "password": "CitizenPassword123",
            "preferred_language": "en",
        },
    )
    return {"Authorization": f"Bearer {res.get_json()['data']['access_token']}"}


def test_workflow_unassigned_then_manual_assign_and_staff_resolution(client, admin_headers):
    # 1. Admin login via /api/v1/admin/auth/login
    admin_login = client.post(
        "/api/v1/admin/auth/login",
        json={"email": "admin@civiceye.org", "password": "StrongAdminPass123!"},
    )
    assert admin_login.status_code == 200
    assert admin_login.get_json()["data"]["user"]["role"] == "administrator"

    # Citizen cannot log into /api/v1/admin/auth/login
    cit_headers = _citizen_headers(client, "cit_e2e@example.com")
    cit_admin_attempt = client.post(
        "/api/v1/admin/auth/login",
        json={"email": "cit_e2e@example.com", "password": "CitizenPassword123"},
    )
    assert cit_admin_attempt.status_code == 403

    districts = client.get("/api/v1/districts").get_json()["data"]["districts"]
    ludhiana_id = next(d["id"] for d in districts if d["district_name"] == "Ludhiana")

    # 2. Workflow 5: Submit complaint when NO eligible staff exists -> UNASSIGNED
    c_res = client.post(
        "/api/v1/complaints",
        headers=cit_headers,
        json={
            "title": "Broken culvert on Mall Road",
            "original_description": "Road drain culvert collapsed near Mall Road.",
            "category": "Open Drains",
            "severity": "critical",
            "priority": "critical",
            "district_id": ludhiana_id,
            "submit_immediately": True,
        },
    )
    assert c_res.status_code == 201
    complaint_id = c_res.get_json()["data"]["complaint"]["id"]
    assert c_res.get_json()["data"]["complaint"]["assignment_status"] == "UNASSIGNED"

    unassigned = client.get("/api/v1/admin/complaints/unassigned", headers=admin_headers)
    assert unassigned.status_code == 200
    assert any(c["id"] == complaint_id for c in unassigned.get_json()["data"]["complaints"])

    # 3. Admin registers a genuine staff member
    staff_res = client.post(
        "/api/v1/admin/staff",
        headers=admin_headers,
        json={
            "full_name": "Gurinder Pal",
            "email": "gurinder.staff@civiceye.org",
            "password": "StaffPassword123!",
            "designation": "Junior Engineer (Roads)",
            "district_id": ludhiana_id,
            "maximum_active_workload": 5,
        },
    )
    assert staff_res.status_code == 201
    staff_id = staff_res.get_json()["data"]["staff"]["id"]

    # 4. Workflow 3: Admin manually assigns complaint to registered staff
    assign_res = client.post(
        f"/api/v1/admin/complaints/{complaint_id}/assign",
        headers=admin_headers,
        json={"staff_id": staff_id, "reason": "Assigned to Ludhiana JE"},
    )
    assert assign_res.status_code == 200
    assert assign_res.get_json()["data"]["complaint"]["assigned_staff_id"] == staff_id
    assert assign_res.get_json()["data"]["complaint"]["assigned_staff_name"] == "Gurinder Pal"

    # Citizen sees assigned officer via /complaints/<id>/assignment
    cit_assign = client.get(f"/api/v1/complaints/{complaint_id}/assignment", headers=cit_headers)
    assert cit_assign.status_code == 200
    assert cit_assign.get_json()["data"]["active_assignment"]["staff_name"] == "Gurinder Pal"

    # 5. Workflow 4: Staff logs in via /api/v1/authority/auth/login, accepts & resolves
    staff_login = client.post(
        "/api/v1/authority/auth/login",
        json={"email": "gurinder.staff@civiceye.org", "password": "StaffPassword123!"},
    )
    assert staff_login.status_code == 200
    staff_headers = {"Authorization": f"Bearer {staff_login.get_json()['data']['access_token']}"}

    assigned_list = client.get("/api/v1/authority/complaints", headers=staff_headers)
    assert assigned_list.status_code == 200
    assert any(c["id"] == complaint_id for c in assigned_list.get_json()["data"]["complaints"])

    acc = client.post(f"/api/v1/authority/complaints/{complaint_id}/accept", headers=staff_headers)
    assert acc.status_code == 200

    prog = client.patch(
        f"/api/v1/authority/complaints/{complaint_id}/status",
        headers=staff_headers,
        json={"new_status": "IN_PROGRESS", "remarks": "Crew on site replacing slab."},
    )
    assert prog.status_code == 200

    res = client.post(
        f"/api/v1/authority/complaints/{complaint_id}/resolution",
        headers=staff_headers,
        json={"remarks": "New RCC slab installed and cured."},
    )
    assert res.status_code == 200
    assert res.get_json()["data"]["complaint"]["status"] == "RESOLVED"


def test_workflow_automatic_assignment_on_submission(client, admin_headers):
    districts = client.get("/api/v1/districts").get_json()["data"]["districts"]
    amritsar_id = next(d["id"] for d in districts if d["district_name"] == "Amritsar")

    # Register two eligible staff in Amritsar
    s1 = client.post(
        "/api/v1/admin/staff",
        headers=admin_headers,
        json={
            "full_name": "Officer Alpha",
            "email": "alpha@civiceye.org",
            "password": "StaffPassword123!",
            "designation": "Sanitary Inspector",
            "district_id": amritsar_id,
        },
    ).get_json()["data"]["staff"]

    s2 = client.post(
        "/api/v1/admin/staff",
        headers=admin_headers,
        json={
            "full_name": "Officer Beta",
            "email": "beta@civiceye.org",
            "password": "StaffPassword123!",
            "designation": "Sanitary Inspector",
            "district_id": amritsar_id,
        },
    ).get_json()["data"]["staff"]

    cit_headers = _citizen_headers(client, "asr_cit@example.com")

    # First complaint -> auto-assigned to Officer Alpha (workload 0)
    c1 = client.post(
        "/api/v1/complaints",
        headers=cit_headers,
        json={
            "title": "Garbage dump near Hall Gate",
            "original_description": "Overflowing community waste bin.",
            "category": "Garbage Accumulation",
            "district_id": amritsar_id,
            "submit_immediately": True,
        },
    ).get_json()["data"]["complaint"]
    assert c1["assignment_status"] == "ASSIGNED"
    assert c1["assigned_staff_id"] == s1["id"]

    # Second complaint -> auto-assigned to Officer Beta (lowest workload 0 < 1)
    c2 = client.post(
        "/api/v1/complaints",
        headers=cit_headers,
        json={
            "title": "Street waste near Lawrence Road",
            "original_description": "Uncollected waste pile.",
            "category": "Garbage Accumulation",
            "district_id": amritsar_id,
            "submit_immediately": True,
        },
    ).get_json()["data"]["complaint"]
    assert c2["assignment_status"] == "ASSIGNED"
    assert c2["assigned_staff_id"] == s2["id"]
