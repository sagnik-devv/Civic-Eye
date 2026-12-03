from datetime import datetime, timezone
from flask import Blueprint, g, request

from app.extensions import db
from app.middleware.authentication import require_auth
from app.middleware.authorization import require_roles
from app.middleware.error_handler import AppError
from app.models.audit_log import AuditLog
from app.models.authority import Authority
from app.utils.pagination import paginate_query
from app.utils.responses import success_response

admin_bp = Blueprint("admin", __name__, url_prefix="/api/v1/admin")


@admin_bp.post("/authorities/<authority_id>/verify")
@require_auth
@require_roles("administrator", "super_admin")
def verify_authority(authority_id: str):
    auth = Authority.query.filter_by(id=authority_id).first()
    if not auth:
        raise AppError("Authority not found.", "NOT_FOUND", 404)

    body = request.get_json(silent=True) or {}
    source_url = body.get("source_url") or auth.source_url
    if not source_url:
        raise AppError(
            "An official source_url is required to mark an authority as verified.",
            "VALIDATION_ERROR",
            422,
        )

    prev = auth.verification_status
    auth.source_url = source_url
    auth.verification_status = "verified"
    auth.last_verified_at = datetime.now(timezone.utc)

    db.session.add(
        AuditLog(
            user_id=g.current_user.id,
            action="authority.verify",
            entity_type="authority",
            entity_id=auth.id,
            previous_values={"verification_status": prev},
            new_values={"verification_status": "verified", "source_url": source_url},
            ip_address=request.remote_addr,
        )
    )
    db.session.commit()
    return success_response(message="Authority marked as verified.", data={"authority": auth.to_dict()})


@admin_bp.post("/authorities/<authority_id>/reject")
@require_auth
@require_roles("administrator", "super_admin")
def reject_authority(authority_id: str):
    auth = Authority.query.filter_by(id=authority_id).first()
    if not auth:
        raise AppError("Authority not found.", "NOT_FOUND", 404)

    prev = auth.verification_status
    auth.verification_status = "rejected"
    db.session.add(
        AuditLog(
            user_id=g.current_user.id,
            action="authority.reject",
            entity_type="authority",
            entity_id=auth.id,
            previous_values={"verification_status": prev},
            new_values={"verification_status": "rejected"},
            ip_address=request.remote_addr,
        )
    )
    db.session.commit()
    return success_response(message="Authority marked as rejected.", data={"authority": auth.to_dict()})


@admin_bp.post("/authorities/import-csv")
@require_auth
@require_roles("administrator", "super_admin")
def admin_import_authorities_csv():
    from app.services.authority_seed_service import import_authorities_from_csv

    result = import_authorities_from_csv()
    db.session.add(
        AuditLog(
            user_id=g.current_user.id,
            action="authority.csv_import",
            entity_type="authority",
            entity_id="seed_csv",
            new_values=result,
            ip_address=request.remote_addr,
        )
    )
    db.session.commit()
    return success_response(
        message="Punjab authority directory CSV imported.",
        data=result,
    )


@admin_bp.post("/authorities/verify-all")
@require_auth
@require_roles("administrator", "super_admin")
def admin_verify_all_authorities():
    now = datetime.now(timezone.utc)
    candidates = Authority.query.filter(
        Authority.is_active.is_(True),
        Authority.source_url.isnot(None),
        Authority.verification_status != "verified",
    ).all()

    verified_count = 0
    for auth in candidates:
        if (auth.source_url or "").strip():
            auth.verification_status = "verified"
            auth.last_verified_at = now
            verified_count += 1

    db.session.add(
        AuditLog(
            user_id=g.current_user.id,
            action="authority.verify_all",
            entity_type="authority",
            entity_id="bulk",
            new_values={"verified_count": verified_count},
            ip_address=request.remote_addr,
        )
    )
    db.session.commit()
    return success_response(
        message=f"Verified {verified_count} authority records with official source URLs.",
        data={"verified_count": verified_count},
    )


@admin_bp.get("/audit-logs")
@require_auth
@require_roles("administrator", "super_admin")
def list_audit_logs():
    page = request.args.get("page", 1, type=int)
    per_page = request.args.get("per_page", 30, type=int)
    query = AuditLog.query.order_by(AuditLog.created_at.desc())
    items, meta = paginate_query(query, page, per_page)
    return success_response(
        message="Audit logs retrieved.",
        data={"audit_logs": [row.to_dict() for row in items]},
        meta=meta,
    )
