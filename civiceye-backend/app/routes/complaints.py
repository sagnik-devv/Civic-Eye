from flask import Blueprint, Response, g, request

from app.extensions import db
from app.middleware.authentication import require_auth
from app.middleware.error_handler import AppError
from app.models.ai_analysis import AIAnalysis
from app.models.complaint import Complaint
from app.models.complaint_assignment import ComplaintAssignment
from app.models.complaint_comment import ComplaintComment
from app.models.complaint_image import ComplaintImage
from app.models.complaint_status_history import ComplaintStatusHistory
from app.schemas.complaint_schema import (
    CommentSchema,
    CreateComplaintSchema,
    StatusTransitionSchema,
    UpdateComplaintSchema,
)
from app.services.authority_routing_service import recommend_verified_authority
from app.services.complaint_service import (
    add_comment,
    create_complaint,
    submit_draft_complaint,
    transition_complaint_status,
)
from app.services.gemini_service import analyse_civic_issue
from app.services.image_service import (
    fetch_image_bytes,
    generate_signed_image_url,
    upload_complaint_image,
)
from app.services.notification_service import create_notification
from app.utils.pagination import paginate_query
from app.utils.responses import success_response

complaints_bp = Blueprint("complaints", __name__, url_prefix="/api/v1/complaints")


def _get_authorized_complaint(complaint_id: str) -> Complaint:
    complaint = Complaint.query.filter_by(id=complaint_id).first()
    if not complaint:
        raise AppError("Complaint not found.", "NOT_FOUND", 404)

    user = g.current_user
    if user.role == "citizen" and complaint.citizen_id != user.id:
        raise AppError("You do not have access to this complaint.", "FORBIDDEN", 403)
    if user.role == "authority" and user.district_id and complaint.district_id != user.district_id:
        raise AppError("Authority cannot access complaints outside its district.", "FORBIDDEN", 403)
    return complaint


@complaints_bp.post("")
@require_auth
def create():
    data = CreateComplaintSchema.model_validate(request.get_json(silent=True) or {})
    complaint = create_complaint(g.current_user, data.model_dump())
    return success_response(
        message="Complaint created successfully.",
        data={"complaint": complaint.to_dict()},
        status_code=201,
    )


@complaints_bp.get("")
@require_auth
def list_complaints():
    user = g.current_user
    query = Complaint.query

    if user.role == "citizen":
        query = query.filter_by(citizen_id=user.id)
    elif user.role == "authority" and user.district_id:
        query = query.filter_by(district_id=user.district_id)

    district_id = request.args.get("district_id")
    category = request.args.get("category")
    status = request.args.get("status")
    priority = request.args.get("priority")
    search = (request.args.get("search") or "").strip()

    if district_id and (user.role in ("administrator", "super_admin") or user.district_id == district_id):
        query = query.filter_by(district_id=district_id)
    if category:
        query = query.filter_by(category=category)
    if status:
        query = query.filter_by(status=status)
    if priority:
        query = query.filter_by(priority=priority)
    if search:
        like = f"%{search}%"
        query = query.filter(
            Complaint.complaint_number.ilike(like)
            | Complaint.title.ilike(like)
            | Complaint.locality.ilike(like)
        )

    query = query.order_by(Complaint.created_at.desc())
    page = request.args.get("page", 1, type=int)
    per_page = request.args.get("per_page", 20, type=int)
    items, meta = paginate_query(query, page, per_page)

    return success_response(
        message="Complaints retrieved.",
        data={"complaints": [c.to_dict() for c in items]},
        meta=meta,
    )


@complaints_bp.get("/<complaint_id>")
@require_auth
def get_complaint(complaint_id: str):
    complaint = _get_authorized_complaint(complaint_id)
    images = [
        img.to_dict(signed_url=generate_signed_image_url(img.storage_key))
        for img in complaint.images.all()
    ]
    analysis = (
        AIAnalysis.query.filter_by(id=complaint.ai_analysis_id).first().to_dict()
        if complaint.ai_analysis_id
        else None
    )
    return success_response(
        message="Complaint retrieved.",
        data={
            "complaint": complaint.to_dict(),
            "images": images,
            "ai_analysis": analysis,
        },
    )


@complaints_bp.patch("/<complaint_id>")
@require_auth
def update_complaint(complaint_id: str):
    complaint = _get_authorized_complaint(complaint_id)
    if g.current_user.role == "citizen":
        if complaint.citizen_id != g.current_user.id or complaint.status != "DRAFT":
            raise AppError(
                "Citizens can only edit their own DRAFT complaints before submission.",
                "FORBIDDEN",
                403,
            )

    data = UpdateComplaintSchema.model_validate(request.get_json(silent=True) or {})
    for field, val in data.model_dump(exclude_unset=True).items():
        setattr(complaint, field, val)
    db.session.commit()
    return success_response(message="Complaint updated.", data={"complaint": complaint.to_dict()})


@complaints_bp.delete("/<complaint_id>")
@require_auth
def delete_complaint(complaint_id: str):
    complaint = _get_authorized_complaint(complaint_id)
    if g.current_user.role == "citizen" and complaint.status != "DRAFT":
        raise AppError("Only DRAFT complaints can be deleted by citizens.", "FORBIDDEN", 403)
    db.session.delete(complaint)
    db.session.commit()
    return success_response(message="Complaint deleted.")


@complaints_bp.post("/<complaint_id>/images")
@require_auth
def upload_image(complaint_id: str):
    complaint = _get_authorized_complaint(complaint_id)
    if "file" not in request.files:
        raise AppError("No image file provided under 'file' field.", "VALIDATION_ERROR", 422)

    file = request.files["file"]
    image_type = request.form.get("image_type", "evidence")
    if image_type not in ("evidence", "resolution"):
        raise AppError("image_type must be 'evidence' or 'resolution'.", "VALIDATION_ERROR", 422)
    if image_type == "resolution" and g.current_user.role == "citizen":
        raise AppError("Citizens cannot upload official resolution photos.", "FORBIDDEN", 403)

    raw_bytes = file.read()
    storage_key, detected_mime, file_size = upload_complaint_image(
        complaint.id, raw_bytes, file.mimetype
    )

    img = ComplaintImage(
        complaint_id=complaint.id,
        storage_key=storage_key,
        original_filename=file.filename or "upload",
        mime_type=detected_mime,
        file_size=file_size,
        image_type=image_type,
    )
    db.session.add(img)
    db.session.commit()

    return success_response(
        message="Image uploaded successfully.",
        data={"image": img.to_dict(signed_url=generate_signed_image_url(storage_key))},
        status_code=201,
    )


@complaints_bp.get("/media/<path:storage_key>")
def serve_local_image(storage_key: str):
    data, mime = fetch_image_bytes(storage_key)
    return Response(data, mimetype=mime)


@complaints_bp.post("/<complaint_id>/analyse")
@require_auth
def analyse_complaint(complaint_id: str):
    complaint = _get_authorized_complaint(complaint_id)
    body = request.get_json(silent=True) or {}
    response_language = body.get("language", complaint.preferred_language or "en")

    latest_img = complaint.images.filter_by(image_type="evidence").order_by(ComplaintImage.uploaded_at.desc()).first()
    img_bytes, img_mime = (
        fetch_image_bytes(latest_img.storage_key) if latest_img else (None, None)
    )

    parsed, model_name = analyse_civic_issue(
        description=complaint.original_description,
        response_language=response_language,
        image_bytes=img_bytes,
        image_mime=img_mime,
    )

    routing = recommend_verified_authority(
        parsed.category, complaint.district_id, complaint.locality
    )

    analysis = AIAnalysis(
        complaint_id=complaint.id,
        model_name=model_name,
        detected_category=parsed.category,
        detected_subcategory=parsed.subcategory,
        generated_description=parsed.description,
        severity=parsed.severity,
        confidence_score=parsed.confidence_score,
        recommended_department=parsed.recommended_department,
        recommended_authority_id=routing["authority"]["id"] if routing["authority_found"] else None,
        safety_concern=parsed.safety_concern,
        recommended_action=parsed.recommended_action,
        additional_details=parsed.additional_details,
        detected_objects=parsed.detected_objects,
        original_language=parsed.language_detected,
        response_language=response_language,
        raw_structured_response=parsed.model_dump(),
        analysis_status="completed",
    )
    db.session.add(analysis)
    db.session.flush()

    complaint.ai_analysis_id = analysis.id
    complaint.translated_description = parsed.description
    if complaint.status == "SUBMITTED":
        prev = complaint.status
        complaint.status = "AI_ANALYSED"
        db.session.add(
            ComplaintStatusHistory(
                complaint_id=complaint.id,
                previous_status=prev,
                new_status="AI_ANALYSED",
                changed_by=g.current_user.id,
                remarks="Gemini AI analysis completed.",
            )
        )
        create_notification(
            user_id=complaint.citizen_id,
            complaint_id=complaint.id,
            title="AI Analysis Completed",
            message=f"Gemini AI analysed complaint {complaint.complaint_number}.",
            notification_type="ai_analysed",
        )

    db.session.commit()
    return success_response(
        message="AI analysis completed.",
        data={"ai_analysis": analysis.to_dict(), "routing": routing},
    )


@complaints_bp.post("/<complaint_id>/submit")
@require_auth
def submit_complaint(complaint_id: str):
    complaint = _get_authorized_complaint(complaint_id)
    updated = submit_draft_complaint(complaint, g.current_user)
    return success_response(message="Complaint submitted.", data={"complaint": updated.to_dict()})


@complaints_bp.post("/<complaint_id>/status")
@require_auth
def update_status(complaint_id: str):
    complaint = _get_authorized_complaint(complaint_id)
    data = StatusTransitionSchema.model_validate(request.get_json(silent=True) or {})
    updated = transition_complaint_status(
        complaint=complaint,
        actor=g.current_user,
        new_status=data.new_status,
        remarks=data.remarks,
        authority_id=data.authority_id,
        department_id=data.department_id,
        priority=data.priority,
        ip_address=request.remote_addr,
    )
    return success_response(message="Complaint status updated.", data={"complaint": updated.to_dict()})


@complaints_bp.get("/<complaint_id>/timeline")
@require_auth
def get_timeline(complaint_id: str):
    complaint = _get_authorized_complaint(complaint_id)
    events = (
        ComplaintStatusHistory.query.filter_by(complaint_id=complaint.id)
        .order_by(ComplaintStatusHistory.created_at.asc())
        .all()
    )
    return success_response(
        message="Complaint timeline retrieved.",
        data={"timeline": [e.to_dict() for e in events]},
    )


@complaints_bp.get("/<complaint_id>/comments")
@require_auth
def list_comments(complaint_id: str):
    complaint = _get_authorized_complaint(complaint_id)
    query = ComplaintComment.query.filter_by(complaint_id=complaint.id)
    if g.current_user.role == "citizen":
        query = query.filter_by(visibility="public")
    comments = query.order_by(ComplaintComment.created_at.asc()).all()
    return success_response(
        message="Comments retrieved.",
        data={"comments": [c.to_dict() for c in comments]},
    )


@complaints_bp.post("/<complaint_id>/comments")
@require_auth
def post_comment(complaint_id: str):
    complaint = _get_authorized_complaint(complaint_id)
    data = CommentSchema.model_validate(request.get_json(silent=True) or {})
    created = add_comment(complaint, g.current_user, data.comment, data.visibility)
    return success_response(message="Comment added.", data={"comment": created.to_dict()}, status_code=201)


@complaints_bp.get("/<complaint_id>/authority")
@require_auth
def get_recommended_authority(complaint_id: str):
    complaint = _get_authorized_complaint(complaint_id)
    routing = recommend_verified_authority(
        complaint.category, complaint.district_id, complaint.locality
    )
    return success_response(message="Authority recommendation computed.", data=routing)


@complaints_bp.get("/<complaint_id>/assignment")
@require_auth
def get_complaint_assignment(complaint_id: str):
    complaint = _get_authorized_complaint(complaint_id)
    history = (
        ComplaintAssignment.query.filter_by(complaint_id=complaint.id)
        .order_by(ComplaintAssignment.assigned_at.desc())
        .all()
    )
    active = history[0].to_dict() if history else None
    return success_response(
        message="Complaint assignment retrieved.",
        data={
            "assignment_status": complaint.assignment_status,
            "active_assignment": active,
            "history": [a.to_dict() for a in history],
        },
    )
