import csv
import os
from pathlib import Path
from sqlalchemy import func

from app.extensions import db
from app.middleware.error_handler import AppError
from app.models.authority import Authority
from app.models.department import Department
from app.models.district import District

DISTRICT_ALIASES = {
    "s.a.s. nagar (mohali)": "SAS Nagar (Mohali)",
    "sas nagar (mohali)": "SAS Nagar (Mohali)",
    "sas nagar": "SAS Nagar (Mohali)",
    "mohali": "SAS Nagar (Mohali)",
    "s.b.s. nagar": "Shaheed Bhagat Singh Nagar",
    "sbs nagar": "Shaheed Bhagat Singh Nagar",
}


def resolve_seed_csv_path(explicit_path: str | None = None) -> Path:
    if explicit_path:
        return Path(explicit_path)
    env_path = os.getenv("AUTHORITY_SEED_CSV_PATH")
    if env_path:
        return Path(env_path)
    # Check civiceye-backend/assets first (Railway standalone deploy), then repo root assets/
    backend_candidate = Path(__file__).resolve().parents[2] / "assets" / "civiceye_punjab_authority_directory_seed.csv"
    if backend_candidate.exists():
        return backend_candidate
    repo_root = Path(__file__).resolve().parents[3]
    candidate = repo_root / "assets" / "civiceye_punjab_authority_directory_seed.csv"
    if candidate.exists():
        return candidate
    # Fallback relative to current working directory
    return Path("assets") / "civiceye_punjab_authority_directory_seed.csv"


def _normalize_district_name(raw_name: str) -> str:
    cleaned = (raw_name or "").strip()
    return DISTRICT_ALIASES.get(cleaned.lower(), cleaned)


def _clean(val: str | None) -> str | None:
    if val is None:
        return None
    s = val.strip()
    return s if s else None


def import_authorities_from_csv(csv_path: str | None = None) -> dict:
    """
    Idempotently seeds Punjab authorities from assets/civiceye_punjab_authority_directory_seed.csv.
    - Preserves existing admin-edited records and complaint relationships.
    - Never fabricates missing contact details or marks unverified contacts as verified.
    """
    path = resolve_seed_csv_path(csv_path)
    if not path.exists():
        raise AppError(
            f"Authority seed CSV not found at {path}.",
            "SEED_CSV_NOT_FOUND",
            404,
        )

    created_count = 0
    skipped_count = 0
    total_rows = 0

    with path.open("r", encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        for row in reader:
            total_rows += 1
            authority_name = _clean(row.get("authority_name"))
            if not authority_name:
                skipped_count += 1
                continue

            district_name = _normalize_district_name(row.get("district") or "")
            district = None
            if district_name:
                district = District.query.filter(
                    func.lower(District.district_name) == district_name.lower()
                ).first()
                if not district:
                    district = District(district_name=district_name, state="Punjab")
                    db.session.add(district)
                    db.session.flush()

            dept_name = _clean(row.get("department"))
            authority_type = _clean(row.get("authority_type")) or "District Administration"
            official_portal = _clean(row.get("official_portal"))
            source_url = _clean(row.get("source_url"))

            department = None
            if dept_name:
                department = Department.query.filter(
                    func.lower(Department.department_name) == dept_name.lower()
                ).first()
                if not department:
                    department = Department(
                        department_name=dept_name,
                        department_category=authority_type,
                        official_website=official_portal,
                        source_url=source_url,
                        verification_status="unverified",
                    )
                    db.session.add(department)
                    db.session.flush()

            raw_cats = _clean(row.get("complaint_categories")) or ""
            handled_categories = [c.strip() for c in raw_cats.split(";") if c.strip()]

            existing = Authority.query.filter(
                func.lower(Authority.authority_name) == authority_name.lower(),
                Authority.district_id == (district.id if district else None),
            ).first()

            source_note = _clean(row.get("source_note"))
            source_ver_label = _clean(row.get("verification_status"))
            complaint_portal = _clean(row.get("complaint_portal"))

            if existing:
                # Preserve live DB edits; only backfill newly added metadata fields if empty
                if not existing.source_note and source_note:
                    existing.source_note = source_note
                if not existing.source_verification_label and source_ver_label:
                    existing.source_verification_label = source_ver_label
                if not existing.official_complaint_portal and complaint_portal:
                    existing.official_complaint_portal = complaint_portal
                skipped_count += 1
                continue

            auth = Authority(
                authority_name=authority_name,
                authority_type=authority_type,
                department_id=department.id if department else None,
                district_id=district.id if district else None,
                jurisdiction_description=source_note,
                handled_categories=handled_categories,
                address=_clean(row.get("address")),
                official_phone=_clean(row.get("phone")),
                official_mobile=_clean(row.get("mobile")),
                official_email=_clean(row.get("email")),
                official_website=official_portal,
                official_complaint_portal=complaint_portal,
                officer_designation=_clean(row.get("designation")),
                source_url=source_url,
                source_note=source_note,
                source_verification_label=source_ver_label,
                verification_status="unverified",
                is_active=True,
            )
            db.session.add(auth)
            created_count += 1

    db.session.commit()
    return {
        "csv_path": str(path),
        "total_rows": total_rows,
        "created": created_count,
        "skipped_existing": skipped_count,
    }
