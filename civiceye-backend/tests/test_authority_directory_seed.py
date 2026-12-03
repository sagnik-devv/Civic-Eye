from app.models.authority import Authority
from app.models.district import District
from app.services.authority_routing_service import recommend_verified_authority
from app.services.authority_seed_service import import_authorities_from_csv


def test_csv_seed_idempotent_district_filter_admin_crud_and_routing(client, admin_headers, app):
    with app.app_context():
        res1 = import_authorities_from_csv()
        assert res1["total_rows"] == 46
        assert res1["created"] == 46
        assert res1["skipped_existing"] == 0

        # Second import must not duplicate records
        res2 = import_authorities_from_csv()
        assert res2["created"] == 0
        assert res2["skipped_existing"] == 46

        mohali = District.query.filter_by(district_name="SAS Nagar (Mohali)").first()
        assert mohali is not None
        mohali_id = mohali.id

        ludhiana = District.query.filter_by(district_name="Ludhiana").first()
        assert ludhiana is not None
        ludhiana_id = ludhiana.id

        # Routing must NOT route to unverified CSV authorities yet
        unverified_route = recommend_verified_authority("Road Damage", ludhiana_id)
        assert unverified_route["authority_found"] is False
        assert unverified_route["needs_admin_review"] is True
        assert unverified_route["unverified_candidates_count"] >= 1

    # Filter by district & type via public API
    list_res = client.get(f"/api/v1/authorities?district_id={mohali_id}&per_page=100")
    assert list_res.status_code == 200
    auths = list_res.get_json()["data"]["authorities"]
    assert len(auths) >= 3

    # Find Ludhiana Municipal Corporation, update & verify as admin
    ldh_res = client.get(f"/api/v1/authorities?district_id={ludhiana_id}&search=Ludhiana%20Municipal")
    assert ldh_res.status_code == 200
    ldh_mc = ldh_res.get_json()["data"]["authorities"][0]
    ldh_mc_id = ldh_mc["id"]

    patch_res = client.patch(
        f"/api/v1/authorities/{ldh_mc_id}",
        headers=admin_headers,
        json={
            "official_email": "commissioner.ldh@lgpunjab.gov.in",
            "official_phone": "0161-2749100",
        },
    )
    assert patch_res.status_code == 200
    assert patch_res.get_json()["data"]["authority"]["official_email"] == "commissioner.ldh@lgpunjab.gov.in"

    verify_res = client.post(
        f"/api/v1/admin/authorities/{ldh_mc_id}/verify",
        headers=admin_headers,
        json={"source_url": "https://lgpunjab.gov.in/"},
    )
    assert verify_res.status_code == 200
    assert verify_res.get_json()["data"]["authority"]["verification_status"] == "verified"

    # Now routing for Road Damage in Ludhiana must resolve to verified Ludhiana MC with portal & contact
    with app.app_context():
        verified_route = recommend_verified_authority("Road Damage", ludhiana_id)
        assert verified_route["authority_found"] is True
        assert verified_route["authority"]["id"] == ldh_mc_id
        assert verified_route["authority"]["official_complaint_portal"] == "https://connect.punjab.gov.in/"
        assert verified_route["authority"]["official_email"] == "commissioner.ldh@lgpunjab.gov.in"

    # Deactivate authority -> excluded from active listing and routing
    deact_res = client.post(f"/api/v1/authorities/{ldh_mc_id}/deactivate", headers=admin_headers)
    assert deact_res.status_code == 200
    assert deact_res.get_json()["data"]["authority"]["is_active"] is False

    active_check = client.get(f"/api/v1/authorities?district_id={ludhiana_id}&search=Ludhiana%20Municipal")
    assert len(active_check.get_json()["data"]["authorities"]) == 0

    with app.app_context():
        after_deact = recommend_verified_authority("Road Damage", ludhiana_id)
        assert after_deact["authority_found"] is False

    # Audit logs recorded
    logs_res = client.get("/api/v1/admin/audit-logs", headers=admin_headers)
    assert logs_res.status_code == 200
    actions = {log["action"] for log in logs_res.get_json()["data"]["audit_logs"]}
    assert "authority.update" in actions
    assert "authority.verify" in actions
    assert "authority.deactivate" in actions
