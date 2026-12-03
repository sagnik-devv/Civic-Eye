def test_register_login_refresh_and_logout(client):
    reg = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Harpreet Singh",
            "email": "harpreet@example.com",
            "password": "SecurePassword123",
            "preferred_language": "pa",
        },
    )
    assert reg.status_code == 201
    body = reg.get_json()
    assert body["success"] is True
    assert "password_hash" not in body["data"]["user"]
    assert body["data"]["user"]["role"] == "citizen"

    login = client.post(
        "/api/v1/auth/login",
        json={"email": "harpreet@example.com", "password": "SecurePassword123"},
    )
    assert login.status_code == 200
    tokens = login.get_json()["data"]
    access = tokens["access_token"]
    refresh = tokens["refresh_token"]

    me = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {access}"})
    assert me.status_code == 200
    assert me.get_json()["data"]["user"]["email"] == "harpreet@example.com"

    rotated = client.post("/api/v1/auth/refresh", json={"refresh_token": refresh})
    assert rotated.status_code == 200
    new_refresh = rotated.get_json()["data"]["refresh_token"]
    assert new_refresh != refresh

    # Old refresh token must be revoked after rotation
    reused = client.post("/api/v1/auth/refresh", json={"refresh_token": refresh})
    assert reused.status_code == 401

    logout = client.post(
        "/api/v1/auth/logout",
        json={"refresh_token": new_refresh},
        headers={"Authorization": f"Bearer {access}"},
    )
    assert logout.status_code == 200


def test_citizen_cannot_access_admin_users(client):
    reg = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Citizen One",
            "email": "citizen1@example.com",
            "password": "Password1234",
        },
    )
    token = reg.get_json()["data"]["access_token"]
    res = client.get("/api/v1/users", headers={"Authorization": f"Bearer {token}"})
    assert res.status_code == 403
