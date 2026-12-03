import io
from PIL import Image


def _register_citizen(client, email="cit@example.com"):
    res = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Citizen Reporter",
            "email": email,
            "password": "Password1234",
            "preferred_language": "pa",
        },
    )
    return {"Authorization": f"Bearer {res.get_json()['data']['access_token']}"}


def test_complaint_lifecycle_routing_and_idor_protection(client, admin_headers):
    cit1_headers = _register_citizen(client, "cit1@example.com")
    cit2_headers = _register_citizen(client, "cit2@example.com")

    districts = client.get("/api/v1/districts").get_json()["data"]["districts"]
    ludhiana_id = next(d["id"] for d in districts if d["district_name"] == "Ludhiana")

    # 1. Create a DRAFT complaint
    create_res = client.post(
        "/api/v1/complaints",
        headers=cit1_headers,
        json={
            "title": "Deep pothole near Sarabha Nagar",
            "original_description": "ਸਰਾਭਾ ਨਗਰ ਨੇੜੇ ਸੜਕ ਵਿੱਚ ਵੱਡਾ ਟੋਆ ਹੈ।",
            "preferred_language": "pa",
            "category": "Road Damage",
            "severity": "high",
            "priority": "high",
            "district_id": ludhiana_id,
            "locality": "Sarabha Nagar",
            "latitude": 30.8924,
            "longitude": 75.8221,
        },
    )
    assert create_res.status_code == 201
    complaint_id = create_res.get_json()["data"]["complaint"]["id"]

    # 2. IDOR check: Citizen 2 cannot read Citizen 1's complaint
    idor_res = client.get(f"/api/v1/complaints/{complaint_id}", headers=cit2_headers)
    assert idor_res.status_code == 403

    # 3. Unresolved routing when no verified authority exists yet
    route_res = client.get(f"/api/v1/complaints/{complaint_id}/authority", headers=cit1_headers)
    assert route_res.status_code == 200
    assert route_res.get_json()["data"]["authority_found"] is False

    # 4. Admin creates & verifies a real authority
    auth_create = client.post(
        "/api/v1/authorities",
        headers=admin_headers,
        json={
            "authority_name": "Municipal Corporation Ludhiana",
            "authority_type": "Urban Local Body",
            "district_id": ludhiana_id,
            "handled_categories": ["Road Damage"],
            "source_url": "https://mcludhiana.gov.in",
        },
    )
    assert auth_create.status_code == 201
    auth_id = auth_create.get_json()["data"]["authority"]["id"]

    verify_res = client.post(
        f"/api/v1/admin/authorities/{auth_id}/verify",
        headers=admin_headers,
        json={"source_url": "https://mcludhiana.gov.in"},
    )
    assert verify_res.status_code == 200

    # 5. Submit complaint -> now routes to verified authority & creates notification
    sub_res = client.post(f"/api/v1/complaints/{complaint_id}/submit", headers=cit1_headers)
    assert sub_res.status_code == 200
    assert sub_res.get_json()["data"]["complaint"]["status"] == "SUBMITTED"
    assert sub_res.get_json()["data"]["complaint"]["assigned_authority_id"] == auth_id

    # 6. Citizen cannot update official status
    cit_status = client.post(
        f"/api/v1/complaints/{complaint_id}/status",
        headers=cit1_headers,
        json={"new_status": "VERIFIED"},
    )
    assert cit_status.status_code == 403

    # 7. Admin verifies, assigns, marks in-progress, and resolves with remarks
    v_res = client.post(
        f"/api/v1/complaints/{complaint_id}/status",
        headers=admin_headers,
        json={"new_status": "VERIFIED", "remarks": "Verified by Ludhiana engineer."},
    )
    assert v_res.status_code == 200

    a_res = client.post(
        f"/api/v1/complaints/{complaint_id}/status",
        headers=admin_headers,
        json={"new_status": "ASSIGNED", "authority_id": auth_id, "remarks": "Assigned to MC Ludhiana."},
    )
    assert a_res.status_code == 200

    p_res = client.post(
        f"/api/v1/complaints/{complaint_id}/status",
        headers=admin_headers,
        json={"new_status": "IN_PROGRESS", "remarks": "Crew dispatched on site."},
    )
    assert p_res.status_code == 200

    r_res = client.post(
        f"/api/v1/complaints/{complaint_id}/status",
        headers=admin_headers,
        json={"new_status": "RESOLVED", "remarks": "Hot-mix asphalt patch completed."},
    )
    assert r_res.status_code == 200
    assert r_res.get_json()["data"]["complaint"]["status"] == "RESOLVED"

    # 8. Timeline & Notifications persisted
    tl = client.get(f"/api/v1/complaints/{complaint_id}/timeline", headers=cit1_headers)
    assert len(tl.get_json()["data"]["timeline"]) == 6

    notifs = client.get("/api/v1/notifications", headers=cit1_headers)
    assert notifs.get_json()["data"]["unread_count"] >= 2


def test_image_validation_rejects_non_image_and_missing_s3_config(client):
    cit_headers = _register_citizen(client, "imgcit@example.com")
    districts = client.get("/api/v1/districts").get_json()["data"]["districts"]
    ludhiana_id = districts[0]["id"]

    c_res = client.post(
        "/api/v1/complaints",
        headers=cit_headers,
        json={
            "title": "Garbage pile test",
            "original_description": "Waste accumulation near main chowk.",
            "category": "Garbage Accumulation",
            "district_id": ludhiana_id,
        },
    )
    cid = c_res.get_json()["data"]["complaint"]["id"]

    # Non-image payload rejected with 400
    bad = client.post(
        f"/api/v1/complaints/{cid}/images",
        headers=cit_headers,
        data={"file": (io.BytesIO(b"not an image"), "test.txt")},
        content_type="multipart/form-data",
    )
    assert bad.status_code == 400

    # Valid PNG rejected with 503 when S3 credentials are not configured (never fakes upload)
    buf = io.BytesIO()
    Image.new("RGB", (10, 10), color="green").save(buf, format="PNG")
    buf.seek(0)
    missing_s3 = client.post(
        f"/api/v1/complaints/{cid}/images",
        headers=cit_headers,
        data={"file": (buf, "valid.png")},
        content_type="multipart/form-data",
    )
    assert missing_s3.status_code == 503
