from datetime import datetime, timezone
from flask import Blueprint, g, request

from app.extensions import db
from app.middleware.authentication import require_auth
from app.middleware.authorization import require_roles
from app.middleware.error_handler import AppError
from app.models.ai_conversation import AIConversation, AIMessage
from app.models.complaint import Complaint
from app.services.analytics_service import (
    get_average_resolution_hours,
    get_category_breakdown,
    get_department_workload,
    get_district_breakdown,
    get_overview_metrics,
    get_severity_breakdown,
)
from app.services.duplicate_service import find_duplicate_complaints
from app.services.gemini_service import (
    analyse_civic_issue,
    generate_assistant_reply,
    generate_operational_summary,
    generate_period_report,
    transcribe_civic_audio,
)
from app.services.image_service import validate_image_bytes
from app.utils.responses import success_response

ai_bp = Blueprint("ai", __name__, url_prefix="/api/v1/ai")


def _extract_analysis_inputs():
    if request.content_type and "multipart/form-data" in request.content_type:
        description = (request.form.get("description") or "").strip()
        language = request.form.get("language", "en")
        file = request.files.get("image")
        img_bytes = None
        img_mime = None
        if file:
            raw = file.read()
            img_mime, _ = validate_image_bytes(raw, file.mimetype)
            img_bytes = raw
    else:
        body = request.get_json(silent=True) or {}
        description = (body.get("description") or "").strip()
        language = body.get("language", "en")
        img_bytes = None
        img_mime = None

    if not description and not img_bytes:
        raise AppError(
            "Provide an image or a complaint description for AI analysis.",
            "VALIDATION_ERROR",
            422,
        )
    return description, language, img_bytes, img_mime


@ai_bp.post("/analyse")
@ai_bp.post("/analyze-complaint")
@require_auth
def analyse_preview():
    """
    Accepts multipart/form-data (image + description + language) or JSON (description + language)
    and runs genuine Google Gemini analysis without persisting a complaint yet.
    """
    description, language, img_bytes, img_mime = _extract_analysis_inputs()
    parsed, model_name = analyse_civic_issue(
        description=description or "Analyse the uploaded civic infrastructure photograph.",
        response_language=language,
        image_bytes=img_bytes,
        image_mime=img_mime,
    )

    return success_response(
        message="Gemini AI analysis completed.",
        data={
            "model_name": model_name,
            "analysis": parsed.model_dump(),
        },
    )


@ai_bp.post("/analyze-safety")
@require_auth
def analyze_safety():
    """Evaluates safety concerns, severity reason, and recommended precautions via Gemini."""
    description, language, img_bytes, img_mime = _extract_analysis_inputs()
    parsed, model_name = analyse_civic_issue(
        description=description or "Evaluate civic safety hazards in the uploaded photograph.",
        response_language=language,
        image_bytes=img_bytes,
        image_mime=img_mime,
    )
    return success_response(
        message="Safety analysis completed.",
        data={
            "model_name": model_name,
            "severity": parsed.severity,
            "severity_reason": parsed.severity_reason,
            "safety_concerns": parsed.safety_concerns,
            "recommended_action": parsed.recommended_action,
        },
    )


@ai_bp.post("/transcribe")
@require_auth
def transcribe_audio():
    """Transcribes uploaded voice recording for a civic complaint via Gemini."""
    audio_file = request.files.get("audio")
    if not audio_file:
        raise AppError("An audio recording file is required.", "VALIDATION_ERROR", 422)

    raw = audio_file.read()
    if not raw:
        raise AppError("Audio recording is empty.", "VALIDATION_ERROR", 422)
    if len(raw) > 10 * 1024 * 1024:
        raise AppError("Audio recording exceeds 10MB limit.", "VALIDATION_ERROR", 422)

    mime = (audio_file.mimetype or "audio/webm").split(";")[0].strip().lower()
    allowed_audio = {
        "audio/webm",
        "audio/ogg",
        "audio/mp4",
        "audio/mpeg",
        "audio/mp3",
        "audio/wav",
        "audio/x-wav",
        "audio/x-m4a",
        "video/webm",
    }
    if mime not in allowed_audio:
        raise AppError(f"Unsupported audio format: {mime}.", "VALIDATION_ERROR", 422)
    if mime == "video/webm":
        mime = "audio/webm"

    language = request.form.get("language", "en")
    parsed, model_name = transcribe_civic_audio(
        audio_bytes=raw,
        audio_mime=mime,
        response_language=language,
    )
    return success_response(
        message="Voice recording transcribed.",
        data={
            "model_name": model_name,
            "transcript": parsed.transcript,
            "language_detected": parsed.language_detected,
        },
    )


@ai_bp.post("/detect-duplicates")
@require_auth
def detect_duplicates():
    """Checks for nearby/similar active Punjab complaints in PostgreSQL."""
    body = request.get_json(silent=True) or {}
    district_id = (body.get("district_id") or "").strip()
    if not district_id:
        raise AppError("district_id is required.", "VALIDATION_ERROR", 422)

    category = (body.get("category") or "").strip()
    description = (body.get("description") or "").strip()
    locality = (body.get("locality") or "").strip() or None
    latitude = body.get("latitude")
    longitude = body.get("longitude")

    result = find_duplicate_complaints(
        district_id=district_id,
        category=category,
        description=description,
        latitude=float(latitude) if latitude is not None else None,
        longitude=float(longitude) if longitude is not None else None,
        locality=locality,
    )
    return success_response(message="Duplicate check completed.", data=result)


@ai_bp.get("/assistant/history")
@require_auth
def assistant_history():
    conv = (
        AIConversation.query.filter_by(user_id=g.current_user.id)
        .order_by(AIConversation.updated_at.desc())
        .first()
    )
    if not conv:
        return success_response(
            message="No assistant history found.",
            data={"conversation": None, "messages": []},
        )
    messages = [
        m.to_dict()
        for m in AIMessage.query.filter_by(conversation_id=conv.id)
        .order_by(AIMessage.created_at.asc())
        .limit(50)
        .all()
    ]
    return success_response(
        message="Assistant history retrieved.",
        data={"conversation": conv.to_dict(), "messages": messages},
    )


@ai_bp.post("/assistant")
@require_auth
def ai_assistant():
    """
    AI Civic Assistant grounded in the authenticated user's real PostgreSQL complaints.
    """
    body = request.get_json(silent=True) or {}
    message = (body.get("message") or "").strip()
    language = body.get("language", g.current_user.preferred_language or "en")
    conversation_id = body.get("conversation_id")

    if not message:
        raise AppError("message is required.", "VALIDATION_ERROR", 422)

    if conversation_id:
        conv = AIConversation.query.filter_by(id=conversation_id, user_id=g.current_user.id).first()
    else:
        conv = (
            AIConversation.query.filter_by(user_id=g.current_user.id)
            .order_by(AIConversation.updated_at.desc())
            .first()
        )

    if not conv:
        conv = AIConversation(
            user_id=g.current_user.id,
            title=message[:80],
            language=language,
        )
        db.session.add(conv)
        db.session.flush()

    # Load real complaints scoped by role
    user = g.current_user
    q = Complaint.query
    if user.role == "citizen":
        q = q.filter(Complaint.citizen_id == user.id)
    elif user.role in ("authority", "field_staff"):
        if user.district_id:
            q = q.filter(Complaint.district_id == user.district_id)

    recent_complaints = q.order_by(Complaint.created_at.desc()).limit(20).all()
    complaints_context = [
        {
            "id": c.id,
            "complaint_number": c.complaint_number,
            "title": c.title,
            "category": c.category,
            "severity": c.severity,
            "status": c.status,
            "assignment_status": c.assignment_status,
            "locality": c.locality,
            "created_at": c.created_at.isoformat() if c.created_at else None,
        }
        for c in recent_complaints
    ]

    history_rows = (
        AIMessage.query.filter_by(conversation_id=conv.id)
        .order_by(AIMessage.created_at.asc())
        .limit(20)
        .all()
    )
    history = [{"role": m.role, "content": m.content} for m in history_rows]

    user_msg = AIMessage(conversation_id=conv.id, role="user", content=message)
    db.session.add(user_msg)

    parsed, model_name = generate_assistant_reply(
        user_message=message,
        user_role=user.role,
        response_language=language,
        user_complaints_context=complaints_context,
        conversation_history=history,
    )

    assistant_msg = AIMessage(
        conversation_id=conv.id,
        role="assistant",
        content=parsed.reply,
        structured_payload=parsed.model_dump(),
        model_name=model_name,
    )
    db.session.add(assistant_msg)
    db.session.commit()

    return success_response(
        message="Assistant response generated.",
        data={
            "conversation_id": conv.id,
            "model_name": model_name,
            "assistant": parsed.model_dump(),
            "user_message": user_msg.to_dict(),
            "assistant_message": assistant_msg.to_dict(),
        },
    )


@ai_bp.post("/generate-summary")
@require_auth
@require_roles("administrator", "super_admin")
def generate_summary():
    """Generates an AI operational summary from real PostgreSQL metrics."""
    body = request.get_json(silent=True) or {}
    district_id = body.get("district_id")
    language = body.get("language", "en")

    stats_payload = {
        "overview": get_overview_metrics(district_id=district_id),
        "by_category": get_category_breakdown(district_id=district_id),
        "by_severity": get_severity_breakdown(district_id=district_id),
        "by_district": get_district_breakdown() if not district_id else [],
        "department_workload": get_department_workload(district_id=district_id),
        "resolution_sla": get_average_resolution_hours(district_id=district_id),
    }

    parsed, model_name = generate_operational_summary(stats_payload, response_language=language)
    return success_response(
        message="Operational summary generated.",
        data={
            "model_name": model_name,
            "metrics_snapshot": stats_payload,
            "summary": parsed.model_dump(),
        },
    )


@ai_bp.post("/generate-report")
@require_auth
@require_roles("administrator", "super_admin")
def generate_report():
    """Generates an administrative period report from real PostgreSQL metrics."""
    body = request.get_json(silent=True) or {}
    district_id = body.get("district_id")
    language = body.get("language", "en")
    start_date = (body.get("start_date") or "").strip() or "All Time"
    end_date = (body.get("end_date") or "").strip() or datetime.now(timezone.utc).strftime("%Y-%m-%d")

    stats_payload = {
        "period": {"start_date": start_date, "end_date": end_date},
        "overview": get_overview_metrics(district_id=district_id),
        "by_category": get_category_breakdown(district_id=district_id),
        "by_severity": get_severity_breakdown(district_id=district_id),
        "by_district": get_district_breakdown(),
        "department_workload": get_department_workload(district_id=district_id),
        "resolution_sla": get_average_resolution_hours(district_id=district_id),
    }

    parsed, model_name = generate_period_report(
        stats_payload=stats_payload,
        start_date=start_date,
        end_date=end_date,
        response_language=language,
    )
    return success_response(
        message="Period report generated.",
        data={
            "model_name": model_name,
            "metrics_snapshot": stats_payload,
            "report": parsed.model_dump(),
        },
    )
