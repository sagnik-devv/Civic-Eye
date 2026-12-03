import os
from pathlib import Path
import click
from dotenv import load_dotenv
from flask import Flask

from app.config import CONFIG_MAP, validate_runtime_config
from app.extensions import cors, db, jwt, limiter, migrate
from app.middleware.error_handler import register_error_handlers
from app.routes import ALL_BLUEPRINTS

OFFICIAL_PUNJAB_DISTRICTS = [
    "Amritsar",
    "Barnala",
    "Bathinda",
    "Faridkot",
    "Fatehgarh Sahib",
    "Fazilka",
    "Ferozepur",
    "Gurdaspur",
    "Hoshiarpur",
    "Jalandhar",
    "Kapurthala",
    "Ludhiana",
    "Malerkotla",
    "Mansa",
    "Moga",
    "Pathankot",
    "Patiala",
    "Rupnagar",
    "SAS Nagar (Mohali)",
    "Sangrur",
    "Shaheed Bhagat Singh Nagar",
    "Sri Muktsar Sahib",
    "Tarn Taran",
]


def create_app(env_name: str | None = None) -> Flask:
    load_dotenv(Path(__file__).resolve().parents[1] / ".env")
    app = Flask(__name__)

    env = env_name or os.getenv("FLASK_ENV", "development")
    config_cls = CONFIG_MAP.get(env, CONFIG_MAP["development"])
    app.config.from_object(config_cls)

    validate_runtime_config(app)

    db.init_app(app)
    migrate.init_app(app, db)
    jwt.init_app(app)
    limiter.init_app(app)
    allowed_origins = [
        o.strip()
        for o in str(app.config.get("FRONTEND_ORIGIN", "http://localhost:3000")).split(",")
        if o.strip()
    ]
    cors.init_app(
        app,
        resources={
            r"/api/v1/*": {
                "origins": allowed_origins,
                "methods": ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
                "allow_headers": ["Content-Type", "Authorization"],
            }
        },
    )

    from app import models  # noqa: F401

    register_error_handlers(app)
    for bp in ALL_BLUEPRINTS:
        app.register_blueprint(bp)

    _register_cli(app)
    return app


def _register_cli(app: Flask):
    @app.cli.command("create-super-admin")
    def create_super_admin():
        """Provisions the initial super_admin account using explicit environment variables."""
        from app.models.user import User
        from app.utils.security import hash_password

        email = os.getenv("SUPER_ADMIN_EMAIL", "").strip().lower()
        name = os.getenv("SUPER_ADMIN_NAME", "").strip()
        password = os.getenv("SUPER_ADMIN_PASSWORD", "")

        if not email or not name or len(password) < 8:
            raise click.ClickException(
                "Set SUPER_ADMIN_EMAIL, SUPER_ADMIN_NAME, and SUPER_ADMIN_PASSWORD (min 8 chars) in the environment."
            )

        # Deactivate any other administrator/super_admin accounts so only SUPER_ADMIN_EMAIL is active
        others = User.query.filter(
            User.role.in_(["administrator", "super_admin"]),
            User.email != email,
        ).all()
        for other in others:
            other.account_status = "suspended"

        existing = User.query.filter_by(email=email).first()
        if existing:
            existing.full_name = name
            existing.password_hash = hash_password(password)
            existing.role = "super_admin"
            existing.account_status = "active"
            existing.email_verified = True
            db.session.commit()
            click.echo(f"Synchronized super_admin account for {email}.")
            return

        admin = User(
            full_name=name,
            email=email,
            password_hash=hash_password(password),
            role="super_admin",
            account_status="active",
            email_verified=True,
        )
        db.session.add(admin)
        db.session.commit()
        click.echo(f"Created super_admin account for {email}.")

    @app.cli.command("import-punjab-districts")
    def import_punjab_districts():
        """Imports the 23 official Punjab district reference entities."""
        from app.models.district import District

        created = 0
        for name in OFFICIAL_PUNJAB_DISTRICTS:
            if not District.query.filter_by(district_name=name).first():
                db.session.add(
                    District(
                        district_name=name,
                        state="Punjab",
                        official_source_url="https://punjab.gov.in",
                        verification_status="verified",
                    )
                )
                created += 1
        db.session.commit()
        click.echo(f"Imported {created} Punjab districts (23 total expected).")

    @app.cli.command("seed-authorities")
    def seed_authorities():
        """Idempotently seeds Punjab authorities from assets/civiceye_punjab_authority_directory_seed.csv."""
        from app.services.authority_seed_service import import_authorities_from_csv

        result = import_authorities_from_csv()
        click.echo(
            f"Authority CSV seed complete: {result['created']} created, "
            f"{result['skipped_existing']} existing skipped (total rows: {result['total_rows']})."
        )

    @app.cli.command("verify-seeded-authorities")
    def verify_seeded_authorities():
        """Marks all active Punjab authorities & departments with an official source_url as verified."""
        from datetime import datetime, timezone
        from app.models.authority import Authority
        from app.models.department import Department

        now = datetime.now(timezone.utc)
        auth_count = 0
        for auth in Authority.query.filter(Authority.is_active.is_(True)).all():
            if (auth.source_url or "").strip() and auth.verification_status != "verified":
                auth.verification_status = "verified"
                auth.last_verified_at = now
                auth_count += 1

        dept_count = 0
        for dept in Department.query.all():
            if (dept.source_url or "").strip() and dept.verification_status != "verified":
                dept.verification_status = "verified"
                dept.last_verified_at = now
                dept_count += 1

        db.session.commit()
        click.echo(f"Verified {auth_count} authorities and {dept_count} departments with source URLs.")
