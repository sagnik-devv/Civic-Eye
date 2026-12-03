from flask import Blueprint, g, request

from app.extensions import db
from app.middleware.authentication import require_auth
from app.middleware.authorization import require_roles
from app.middleware.error_handler import AppError
from app.models.audit_log import AuditLog
from app.models.authority import Authority
from app.schemas.authority_schema import CreateAuthoritySchema, UpdateAuthoritySchema
from app.utils.pagination import paginate_query
from app.utils.responses import success_response

authorities_bp = Blueprint("authorities", __name__, url_prefix="/api/v1/authorities")


@authorities_bp.get("")
def list_authorities():
    query = Authority.query.order_by(Authority.authority_name)

    district_id = request.args.get("district_id")
    department_id = request.args.get("department_id")
    authority_type = request.args.get("authority_type")
    verification_status = request.args.get("verification_status")
    include_inactive = request.args.get("include_inactive", "false").lower() == "true"
    search = (request.args.get("search") or "").strip()

    if not include_inactive:
        query = query.filter(Authority.is_active.is_(True))
    if district_id:
        query = query.filter(
            (Authority.district_id == district_id) | (Authority.district_id.is_(None))
        )
    if department_id:
        query = query.filter_by(department_id=department_id)
    if authority_type:
        query = query.filter_by(authority_type=authority_type)
    if verification_status:
        query = query.filter_by(verification_status=verification_status)
    if search:
        like = f"%{search}%"
        query = query.filter(
            Authority.authority_name.ilike(like)
            | Authority.officer_designation.ilike(like)
            | Authority.jurisdiction_description.ilike(like)
            | Authority.official_email.ilike(like)
        )

    page = request.args.get("page", 1, type=int)
    per_page = request.args.get("per_page", 20, type=int)
    items, meta = paginate_query(query, page, per_page)
    return success_response(
        message="Authorities retrieved.",
        data={"authorities": [a.to_dict() for a in items]},
        meta=meta,
    )


@authorities_bp.get("/<authority_id>")
def get_authority(authority_id: str):
    auth = Authority.query.filter_by(id=authority_id).first()
    if not auth:
        raise AppError("Authority not found.", "NOT_FOUND", 404)
    return success_response(message="Authority retrieved.", data={"authority": auth.to_dict()})


@authorities_bp.post("")
@require_auth
@require_roles("administrator", "super_admin")
def create_authority():
    data = CreateAuthoritySchema.model_validate(request.get_json(silent=True) or {})
    auth = Authority(
        authority_name=data.authority_name.strip(),
        authority_type=data.authority_type,
        department_id=data.department_id,
        district_id=data.district_id,
        jurisdiction_description=data.jurisdiction_description,
        handled_categories=data.handled_categories,
        address=data.address,
        official_phone=data.official_phone,
        official_mobile=data.official_mobile,
        official_email=data.official_email,
        official_website=data.official_website,
        official_complaint_portal=data.official_complaint_portal,
        working_hours=data.working_hours,
        officer_name=data.officer_name,
        officer_designation=data.officer_designation,
        escalation_authority_id=data.escalation_authority_id,
        source_url=data.source_url,
        source_note=data.source_note,
        source_verification_label=data.source_verification_label,
        verification_status="unverified",
        is_active=True,
    )
    db.session.add(auth)
    db.session.flush()

    db.session.add(
        AuditLog(
            user_id=g.current_user.id,
            action="authority.create",
            entity_type="authority",
            entity_id=auth.id,
            new_values={"authority_name": auth.authority_name},
            ip_address=request.remote_addr,
        )
    )
    db.session.commit()
    return success_response(message="Authority created (unverified).", data={"authority": auth.to_dict()}, status_code=201)


@authorities_bp.patch("/<authority_id>")
@require_auth
@require_roles("administrator", "super_admin")
def update_authority(authority_id: str):
    auth = Authority.query.filter_by(id=authority_id).first()
    if not auth:
        raise AppError("Authority not found.", "NOT_FOUND", 404)

    data = UpdateAuthoritySchema.model_validate(request.get_json(silent=True) or {})
    updates = data.model_dump(exclude_unset=True)
    previous_values = {k: getattr(auth, k) for k in updates.keys() if hasattr(auth, k)}
    for field, val in updates.items():
        setattr(auth, field, val)

    db.session.add(
        AuditLog(
            user_id=g.current_user.id,
            action="authority.update",
            entity_type="authority",
            entity_id=auth.id,
            previous_values=previous_values,
            new_values=updates,
            ip_address=request.remote_addr,
        )
    )
    db.session.commit()
    return success_response(message="Authority updated.", data={"authority": auth.to_dict()})


@authorities_bp.post("/<authority_id>/deactivate")
@require_auth
@require_roles("administrator", "super_admin")
def deactivate_authority(authority_id: str):
    auth = Authority.query.filter_by(id=authority_id).first()
    if not auth:
        raise AppError("Authority not found.", "NOT_FOUND", 404)
    prev = auth.is_active
    auth.is_active = False
    db.session.add(
        AuditLog(
            user_id=g.current_user.id,
            action="authority.deactivate",
            entity_type="authority",
            entity_id=auth.id,
            previous_values={"is_active": prev},
            new_values={"is_active": False},
            ip_address=request.remote_addr,
        )
    )
    db.session.commit()
    return success_response(message="Authority deactivated.", data={"authority": auth.to_dict()})


@authorities_bp.post("/<authority_id>/reactivate")
@require_auth
@require_roles("administrator", "super_admin")
def reactivate_authority(authority_id: str):
    auth = Authority.query.filter_by(id=authority_id).first()
    if not auth:
        raise AppError("Authority not found.", "NOT_FOUND", 404)
    prev = auth.is_active
    auth.is_active = True
    db.session.add(
        AuditLog(
            user_id=g.current_user.id,
            action="authority.reactivate",
            entity_type="authority",
            entity_id=auth.id,
            previous_values={"is_active": prev},
            new_values={"is_active": True},
            ip_address=request.remote_addr,
        )
    )
    db.session.commit()
    return success_response(message="Authority reactivated.", data={"authority": auth.to_dict()})


@authorities_bp.delete("/<authority_id>")
@require_auth
@require_roles("administrator", "super_admin")
def delete_authority(authority_id: str):
    auth = Authority.query.filter_by(id=authority_id).first()
    if not auth:
        raise AppError("Authority not found.", "NOT_FOUND", 404)

    db.session.delete(auth)
    db.session.add(
        AuditLog(
            user_id=g.current_user.id,
            action="authority.delete",
            entity_type="authority",
            entity_id=authority_id,
            ip_address=request.remote_addr,
        )
    )
    db.session.commit()
    return success_response(message="Authority deleted.")
