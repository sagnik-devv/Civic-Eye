import pytest
from app import create_app
from app.extensions import db
from app.models.district import District
from app.models.user import User
from app.utils.security import hash_password


@pytest.fixture()
def app():
    application = create_app("testing")
    with application.app_context():
        db.create_all()
        db.session.add(
            District(
                district_name="Ludhiana",
                state="Punjab",
                official_source_url="https://punjab.gov.in",
                verification_status="verified",
            )
        )
        db.session.add(
            District(
                district_name="Amritsar",
                state="Punjab",
                official_source_url="https://punjab.gov.in",
                verification_status="verified",
            )
        )
        db.session.commit()
        yield application
        db.session.remove()
        db.drop_all()


@pytest.fixture()
def client(app):
    return app.test_client()


@pytest.fixture()
def admin_headers(app, client):
    with app.app_context():
        admin = User(
            full_name="Test Admin",
            email="admin@civiceye.org",
            password_hash=hash_password("StrongAdminPass123!"),
            role="administrator",
            account_status="active",
            email_verified=True,
        )
        db.session.add(admin)
        db.session.commit()

    res = client.post(
        "/api/v1/auth/login",
        json={"email": "admin@civiceye.org", "password": "StrongAdminPass123!"},
    )
    token = res.get_json()["data"]["access_token"]
    return {"Authorization": f"Bearer {token}"}
