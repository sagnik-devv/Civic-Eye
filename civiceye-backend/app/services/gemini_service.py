import io
import json
import time
from typing import Type, TypeVar
from flask import current_app
from google import genai
from google.genai import types
from PIL import Image
from pydantic import BaseModel, ValidationError

from app.middleware.error_handler import AppError
from app.schemas.ai_schema import (
    GeminiAnalysisOutput,
    GeminiAssistantOutput,
    GeminiDuplicateAssessmentOutput,
    GeminiOperationalSummaryOutput,
    GeminiPeriodReportOutput,
    GeminiVoiceTranscriptOutput,
)

T = TypeVar("T", bound=BaseModel)

LANGUAGE_NAMES = {
    "en": "English",
    "pa": "Punjabi (Gurmukhi script)",
    "hi": "Hindi (Devanagari script)",
}


FALLBACK_GEMINI_MODELS = [
    "gemini-flash-lite-latest",
    "gemini-3.1-flash-lite-preview",
    "gemini-3-flash-preview",
    "gemma-4-26b-a4b-it",
]


def _get_gemini_config() -> tuple[str, str]:
    api_key = (current_app.config.get("GEMINI_API_KEY") or "").strip()
    model_name = (current_app.config.get("GEMINI_MODEL") or "gemini-flash-lite-latest").strip()
    if not api_key:
        raise AppError(
            message="Gemini AI is not configured on the backend (set GEMINI_API_KEY in civiceye-backend/.env).",
            code="AI_SERVICE_UNCONFIGURED",
            status_code=503,
        )
    return api_key, model_name


def _strip_schema_defaults(node):
    """Gemini API rejects 'default' keys in response_schema JSON schemas."""
    if isinstance(node, dict):
        return {
            k: _strip_schema_defaults(v)
            for k, v in node.items()
            if k != "default"
        }
    if isinstance(node, list):
        return [_strip_schema_defaults(item) for item in node]
    return node


def _optimize_image_for_gemini(image_bytes: bytes, image_mime: str) -> tuple[bytes, str]:
    """Shrinks large smartphone photos to <=1024px JPEG so Gemini responds in 2-4s."""
    try:
        with Image.open(io.BytesIO(image_bytes)) as img:
            img.thumbnail((1024, 1024))
            if img.mode in ("RGBA", "P"):
                img = img.convert("RGB")
            buf = io.BytesIO()
            img.save(buf, format="JPEG", quality=82, optimize=True)
            return buf.getvalue(), "image/jpeg"
    except Exception:
        return image_bytes, image_mime


def _call_gemini_structured(
    contents: list,
    schema: Type[T],
    temperature: float = 0.2,
) -> tuple[T, str]:
    """Centralized helper to invoke Gemini via google-genai SDK with structured JSON validation."""
    api_key, primary_model = _get_gemini_config()
    client = genai.Client(
        api_key=api_key,
        http_options=types.HttpOptions(timeout=12_000),
    )
    clean_schema = _strip_schema_defaults(schema.model_json_schema())

    candidate_models = [primary_model] + [
        m for m in FALLBACK_GEMINI_MODELS if m != primary_model
    ]

    last_error = None
    for model_name in candidate_models:
        for _attempt in range(2):
            try:
                response = client.models.generate_content(
                    model=model_name,
                    contents=contents,
                    config=types.GenerateContentConfig(
                        response_mime_type="application/json",
                        response_schema=clean_schema,
                        temperature=temperature,
                    ),
                )
                raw_text = response.text or ""
                parsed = schema.model_validate(json.loads(raw_text))
                return parsed, model_name
            except (ValidationError, json.JSONDecodeError) as exc:
                last_error = exc
            except Exception as exc:
                last_error = exc
                err_text = str(exc)[:300]
                current_app.logger.warning(
                    "Gemini model %s failed (%s): %s",
                    model_name,
                    type(exc).__name__,
                    err_text,
                )
                if "503" in err_text or "UNAVAILABLE" in err_text:
                    time.sleep(0.8)
                    continue
                # Move immediately to next candidate model on 404/429
                break

    if isinstance(last_error, (ValidationError, json.JSONDecodeError)):
        raise AppError(
            message="Gemini AI returned an invalid structured response.",
            code="AI_INVALID_RESPONSE",
            details={"reason": str(last_error)},
            status_code=502,
        )

    raise AppError(
        message="AI analysis is temporarily unavailable. You can still submit your complaint manually.",
        code="AI_SERVICE_UNAVAILABLE",
        details={
            "reason": type(last_error).__name__ if last_error else "Unknown",
            "detail": str(last_error)[:240] if last_error else "",
        },
        status_code=503,
    )


def analyse_civic_issue(
    description: str,
    response_language: str = "en",
    image_bytes: bytes | None = None,
    image_mime: str | None = None,
) -> tuple[GeminiAnalysisOutput, str]:
    """
    Calls the official Google Gemini API via google-genai SDK.
    Returns validated GeminiAnalysisOutput and the model name used.
    Never returns fabricated AI responses if Gemini is unconfigured or unavailable.
    """
    target_lang = LANGUAGE_NAMES.get(response_language, "English")

    prompt = (
        "You are CivicEye AI, an urban and rural civic infrastructure analyst for Punjab, India.\n"
        f"Citizen complaint description:\n\"\"\"{description}\"\"\"\n\n"
        f"Write 'description', 'severity_reason', 'safety_concern', 'safety_concerns', "
        f"'recommended_action', 'additional_evidence_required', 'additional_details', and 'citizen_summary' in {target_lang}.\n"
        "Set 'is_civic_issue' to true only if this appears to be a genuine civic/municipal issue; false if unrelated or spam.\n"
        "Keep 'category' as one of: Road Damage, Garbage Accumulation, Waterlogging, "
        "Water Supply, Sewerage, Broken Streetlights, Public Infrastructure, Electricity, Sanitation, Other.\n"
        "Keep 'severity' strictly lowercase as one of: low, medium, high, critical.\n"
        "Keep 'image_quality' strictly lowercase as one of: clear, moderate, blurry, unclear, none.\n"
        "Set both 'confidence' and 'confidence_score' from 0 to 100.\n"
        "Set 'suggested_department' and 'recommended_department' to the most relevant Punjab municipal department "
        "(e.g., Public Works / Roads, Solid Waste & Sanitation, Water Supply & Sewerage, Street Lighting & Electrical, Drainage & Flood Control).\n"
        "Do not fabricate official phone numbers, emails, or person names.\n"
        "Return strict JSON matching the schema."
    )

    contents: list = [prompt]
    if image_bytes and image_mime:
        opt_bytes, opt_mime = _optimize_image_for_gemini(image_bytes, image_mime)
        contents.append(types.Part.from_bytes(data=opt_bytes, mime_type=opt_mime))

    return _call_gemini_structured(contents, GeminiAnalysisOutput, temperature=0.2)


def generate_assistant_reply(
    user_message: str,
    user_role: str,
    response_language: str,
    user_complaints_context: list[dict],
    conversation_history: list[dict],
) -> tuple[GeminiAssistantOutput, str]:
    """
    Generates an AI Civic Assistant reply grounded strictly in the user's real DB complaints.
    """
    target_lang = LANGUAGE_NAMES.get(response_language, "English")

    history_text = "\n".join(
        f"{m.get('role', 'user').upper()}: {m.get('content', '')}"
        for m in conversation_history[-8:]
    )

    prompt = (
        "You are the CivicEye Punjab AI Civic Assistant.\n"
        f"User Role: {user_role}\n"
        f"Respond strictly in {target_lang}.\n"
        "You may ONLY reference complaint IDs, statuses, departments, and dates present in the REAL DATABASE CONTEXT below.\n"
        "CRITICAL: Never invent complaint IDs, staff names, phone numbers, email addresses, resolution timelines, or unverified Punjab authorities.\n"
        "If the user asks about a complaint not in their context, state clearly that you only have access to their visible records.\n\n"
        f"REAL DATABASE CONTEXT (user's complaints):\n{json.dumps(user_complaints_context, ensure_ascii=False)}\n\n"
        f"RECENT CONVERSATION:\n{history_text or 'None'}\n\n"
        f"USER MESSAGE:\n\"\"\"{user_message}\"\"\"\n\n"
        "Return strict JSON matching the schema."
    )
    return _call_gemini_structured([prompt], GeminiAssistantOutput, temperature=0.25)


def generate_operational_summary(
    stats_payload: dict,
    response_language: str = "en",
) -> tuple[GeminiOperationalSummaryOutput, str]:
    """Generates an executive operational summary strictly from SQL-aggregated PostgreSQL metrics."""
    target_lang = LANGUAGE_NAMES.get(response_language, "English")
    prompt = (
        "You are CivicEye Punjab Municipal Intelligence Analyst assisting a state/district administrator.\n"
        f"Respond in {target_lang}.\n"
        "Analyze ONLY the real SQL-aggregated metrics below. Do not invent numbers, districts, or staff names not present in the payload.\n\n"
        f"REAL POSTGRESQL METRICS:\n{json.dumps(stats_payload, ensure_ascii=False)}\n\n"
        "Provide a concise executive_summary, top_hotspots, urgent_risks, department_bottlenecks, and concrete recommended_actions.\n"
        "Return strict JSON matching the schema."
    )
    return _call_gemini_structured([prompt], GeminiOperationalSummaryOutput, temperature=0.2)


def generate_period_report(
    stats_payload: dict,
    start_date: str,
    end_date: str,
    response_language: str = "en",
) -> tuple[GeminiPeriodReportOutput, str]:
    """Generates a structured administrative period report strictly from real PostgreSQL aggregates."""
    target_lang = LANGUAGE_NAMES.get(response_language, "English")
    prompt = (
        "You are CivicEye Punjab Municipal Reporting Analyst.\n"
        f"Generate a formal administrative report for period {start_date} to {end_date} in {target_lang}.\n"
        "Use ONLY the verified PostgreSQL metrics below. Never invent numbers or outcomes.\n\n"
        f"VERIFIED METRICS:\n{json.dumps(stats_payload, ensure_ascii=False)}\n\n"
        "Return strict JSON matching the schema."
    )
    return _call_gemini_structured([prompt], GeminiPeriodReportOutput, temperature=0.2)


def assess_duplicate_similarity(
    new_description: str,
    new_category: str,
    candidates: list[dict],
) -> tuple[GeminiDuplicateAssessmentOutput, str]:
    """Checks semantic similarity between a draft complaint and nearby recent DB complaints."""
    prompt = (
        "Compare the draft Punjab civic complaint against existing nearby complaints from PostgreSQL.\n"
        f"Draft Category: {new_category}\n"
        f"Draft Description: \"\"\"{new_description}\"\"\"\n\n"
        f"Nearby Existing Complaints:\n{json.dumps(candidates, ensure_ascii=False)}\n\n"
        "Determine if the draft likely describes the same physical civic issue (is_likely_duplicate boolean), "
        "a similarity_score from 0 to 100, and a brief factual reason.\n"
        "Return strict JSON matching the schema."
    )
    return _call_gemini_structured([prompt], GeminiDuplicateAssessmentOutput, temperature=0.1)


def transcribe_civic_audio(
    audio_bytes: bytes,
    audio_mime: str,
    response_language: str = "en",
) -> tuple[GeminiVoiceTranscriptOutput, str]:
    """Transcribes citizen voice complaint audio accurately via Gemini multimodal API."""
    target_lang = LANGUAGE_NAMES.get(response_language, "English")
    prompt = (
        "You are transcribing a citizen's spoken civic complaint in Punjab, India.\n"
        f"Transcribe the spoken audio clearly and accurately. If helpful, keep the transcript in {target_lang} "
        "or the exact language spoken (English, Punjabi, or Hindi).\n"
        "Do not invent words not spoken in the audio. Return strict JSON matching the schema."
    )
    contents = [prompt, types.Part.from_bytes(data=audio_bytes, mime_type=audio_mime)]
    return _call_gemini_structured(contents, GeminiVoiceTranscriptOutput, temperature=0.1)
