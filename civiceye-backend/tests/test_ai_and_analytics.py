from unittest.mock import patch
from app.schemas.ai_schema import (
    GeminiAnalysisOutput,
    GeminiAssistantOutput,
    GeminiOperationalSummaryOutput,
    GeminiPeriodReportOutput,
)


def test_analytics_returns_zero_when_empty(client, admin_headers):
    overview = client.get("/api/v1/dashboard/overview", headers=admin_headers)
    assert overview.status_code == 200
    data = overview.get_json()["data"]["overview"]
    assert data["total_complaints"] == 0
    assert data["resolved_complaints"] == 0


def test_gemini_failure_returns_503_never_fakes_response(client):
    reg = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "AI Tester",
            "email": "aitest@example.com",
            "password": "Password1234",
        },
    )
    headers = {"Authorization": f"Bearer {reg.get_json()['data']['access_token']}"}

    # Without GEMINI_API_KEY configured, backend must return 503, never a fake AI response
    res = client.post(
        "/api/v1/ai/analyse",
        headers=headers,
        json={"description": "Large pothole on GT Road Ludhiana", "language": "en"},
    )
    assert res.status_code == 503
    assert res.get_json()["success"] is False


def test_gemini_structured_response_isolated_in_test(client):
    reg = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "AI Tester 2",
            "email": "aitest2@example.com",
            "password": "Password1234",
        },
    )
    headers = {"Authorization": f"Bearer {reg.get_json()['data']['access_token']}"}

    mock_output = GeminiAnalysisOutput(
        category="Road Damage",
        subcategory="Pothole",
        description="ਸੜਕ ਵਿੱਚ ਟੋਆ ਪਾਇਆ ਗਿਆ।",
        severity="high",
        confidence_score=92.5,
        recommended_department="Road Maintenance",
        recommended_action="ਨਗਰ ਨਿਗਮ ਨੂੰ ਭੇਜੋ।",
        safety_concern="Two-wheeler hazard",
        additional_details=["Asphalt crack"],
        detected_objects=["pothole"],
        language_detected="pa",
    )

    with patch(
        "app.routes.ai.analyse_civic_issue",
        return_value=(mock_output, "gemini-2.5-flash"),
    ):
        res = client.post(
            "/api/v1/ai/analyse",
            headers=headers,
            json={"description": "ਸੜਕ ਵਿੱਚ ਟੋਆ", "language": "pa"},
        )
        assert res.status_code == 200
        assert res.get_json()["data"]["analysis"]["category"] == "Road Damage"


def test_ai_assistant_and_history_endpoints(client):
    reg = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Assistant Tester",
            "email": "assist@example.com",
            "password": "Password1234",
        },
    )
    headers = {"Authorization": f"Bearer {reg.get_json()['data']['access_token']}"}

    mock_reply = GeminiAssistantOutput(
        reply="You currently have 0 open complaints in your CivicEye account.",
        referenced_complaint_ids=[],
        suggested_next_steps=["Use the Report Issue page to submit a new Punjab civic complaint."],
        escalation_guidance="",
    )

    with patch(
        "app.routes.ai.generate_assistant_reply",
        return_value=(mock_reply, "gemini-2.5-flash"),
    ):
        res = client.post(
            "/api/v1/ai/assistant",
            headers=headers,
            json={"message": "What is my complaint status?", "language": "en"},
        )
        assert res.status_code == 200
        payload = res.get_json()["data"]
        assert payload["assistant"]["reply"] == mock_reply.reply

    hist = client.get("/api/v1/ai/assistant/history", headers=headers)
    assert hist.status_code == 200
    assert len(hist.get_json()["data"]["messages"]) == 2


def test_detect_duplicates_and_admin_ai_reports_and_recommend(client, admin_headers):
    districts = client.get("/api/v1/districts").get_json()["data"]["districts"]
    district_id = districts[0]["id"]
    # Create a real complaint first
    reg = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Dup Citizen",
            "email": "dupcitizen@example.com",
            "password": "Password1234",
        },
    )
    cit_headers = {"Authorization": f"Bearer {reg.get_json()['data']['access_token']}"}

    created = client.post(
        "/api/v1/complaints",
        headers=cit_headers,
        json={
            "title": "Deep pothole near bus stand",
            "original_description": "Large pothole near Ludhiana bus stand gate causing traffic.",
            "category": "Road Damage",
            "severity": "high",
            "priority": "high",
            "district_id": district_id,
            "locality": "Model Town",
            "latitude": 30.9010,
            "longitude": 75.8573,
            "submit_immediately": False,
        },
    )
    assert created.status_code == 201
    complaint_id = created.get_json()["data"]["complaint"]["id"]

    # Duplicate check near same coordinates (without calling live Gemini)
    with patch("app.services.duplicate_service.assess_duplicate_similarity", side_effect=Exception("skip")):
        dup_res = client.post(
            "/api/v1/ai/detect-duplicates",
            headers=cit_headers,
            json={
                "district_id": district_id,
                "category": "Road Damage",
                "description": "Large pothole near bus stand gate",
                "latitude": 30.9012,
                "longitude": 75.8574,
            },
        )
        assert dup_res.status_code == 200
        assert dup_res.get_json()["data"]["has_potential_duplicates"] is True

    # Admin operational summary & period report
    mock_summary = GeminiOperationalSummaryOutput(
        executive_summary="1 active complaint recorded across Punjab.",
        top_hotspots=["Ludhiana: 1"],
        urgent_risks=["High severity Road Damage"],
        department_bottlenecks=[],
        recommended_actions=["Assign field engineer."],
    )
    with patch("app.routes.ai.generate_operational_summary", return_value=(mock_summary, "gemini-2.5-flash")):
        sum_res = client.post("/api/v1/ai/generate-summary", headers=admin_headers, json={"language": "en"})
        assert sum_res.status_code == 200
        assert sum_res.get_json()["data"]["summary"]["executive_summary"] == mock_summary.executive_summary

    mock_report = GeminiPeriodReportOutput(
        title="Punjab CivicEye Period Report",
        executive_summary="1 complaint logged in this period.",
        key_findings=["Road Damage represents 100% of current volume."],
        district_highlights=["Ludhiana active"],
        recommendations=["Prioritize road repair."],
    )
    with patch("app.routes.ai.generate_period_report", return_value=(mock_report, "gemini-2.5-flash")):
        rep_res = client.post("/api/v1/ai/generate-report", headers=admin_headers, json={"language": "en"})
        assert rep_res.status_code == 200
        assert rep_res.get_json()["data"]["report"]["title"] == mock_report.title

    # Assignment recommendation endpoint
    rec_res = client.post(
        "/api/v1/assignments/recommend",
        headers=admin_headers,
        json={"complaint_id": complaint_id},
    )
    assert rec_res.status_code == 200
    assert rec_res.get_json()["data"]["complaint_id"] == complaint_id
