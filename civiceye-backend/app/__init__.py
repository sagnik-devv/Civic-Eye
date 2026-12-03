import os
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
    load_dotenv()
    app = Flask(__name__)

    env = env_name or os.getenv("FLASK_ENV", "development")
    config_cls = CONFIG_MAP.get(env, CONFIG_MAP["development"])
    app.config.from_object(config_cls)

    validate_runtime_config(app)

    db.init_app(app)
    migrate.init_app(app, db)
    jwt.init_app(app)
    limiter.init_app(app)
    cors.init_app(
        app,
        resources={
            r"/api/v1/*": {
                "origins": [app.config["FRONTEND_ORIGIN"]],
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

        if not email or not name or len(password) < 12:
            raise click.ClickException(
                "Set SUPER_ADMIN_EMAIL, SUPER_ADMIN_NAME, and SUPER_ADMIN_PASSWORD (min 12 chars) in the environment."
            )

        if User.query.filter_by(email=email).first():
            raise click.ClickException(f"User {email} already exists.")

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
