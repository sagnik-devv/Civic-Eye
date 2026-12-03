from flask import Blueprint, jsonify

docs_bp = Blueprint("docs", __name__, url_prefix="/api/v1")

OPENAPI_SPEC = {
    "openapi": "3.0.3",
    "info": {
        "title": "CivicEye Punjab API",
        "version": "1.0.0",
        "description": "Production REST API for CivicEye — AI-powered civic issue reporting and Punjab municipal intelligence.",
    },
    "servers": [{"url": "/api/v1"}],
    "paths": {
        "/health": {"get": {"summary": "Health check", "responses": {"200": {"description": "OK"}}}},
        "/auth/register": {"post": {"summary": "Register a citizen account"}},
        "/auth/login": {"post": {"summary": "Authenticate with email and password"}},
        "/auth/refresh": {"post": {"summary": "Rotate refresh token and issue new access token"}},
        "/auth/logout": {"post": {"summary": "Revoke refresh token"}},
        "/auth/me": {"get": {"summary": "Get current user profile"}, "patch": {"summary": "Update profile"}},
        "/districts": {"get": {"summary": "List all 23 Punjab districts"}},
        "/districts/{id}/statistics": {"get": {"summary": "Get PostgreSQL statistics for a district"}},
        "/authorities": {"get": {"summary": "List authorities"}, "post": {"summary": "Create authority (Admin)"}},
        "/admin/authorities/{id}/verify": {"post": {"summary": "Verify an authority record (Admin)"}},
        "/complaints": {"get": {"summary": "List role-scoped complaints"}, "post": {"summary": "Create complaint"}},
        "/complaints/{id}/images": {"post": {"summary": "Upload validated image to AWS S3"}},
        "/complaints/{id}/analyse": {"post": {"summary": "Analyse complaint with Google Gemini API"}},
        "/complaints/{id}/submit": {"post": {"summary": "Submit a DRAFT complaint"}},
        "/complaints/{id}/status": {"post": {"summary": "Transition complaint status"}},
        "/complaints/{id}/authority": {"get": {"summary": "Get verified authority recommendation"}},
        "/ai/analyse": {"post": {"summary": "Pre-submit multilingual Gemini analysis"}},
        "/dashboard/overview": {"get": {"summary": "Real PostgreSQL dashboard metrics"}},
        "/analytics/categories": {"get": {"summary": "Complaints grouped by category"}},
        "/analytics/districts": {"get": {"summary": "Complaints grouped by Punjab district"}},
        "/analytics/heatmap": {"get": {"summary": "Geo-tagged complaint coordinates"}},
        "/notifications": {"get": {"summary": "List user notifications"}},
    },
}


@docs_bp.get("/health")
def health():
    return jsonify({"success": True, "message": "CivicEye Punjab API is healthy.", "data": {"status": "ok"}, "meta": {}})


@docs_bp.get("/openapi.json")
def openapi_json():
    return jsonify(OPENAPI_SPEC)


@docs_bp.get("/docs")
def swagger_ui():
    return (
        """<!doctype html>
<html>
  <head>
    <title>CivicEye Punjab API Docs</title>
    <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css" />
  </head>
  <body>
    <div id="swagger-ui"></div>
    <script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
    <script>
      SwaggerUIBundle({ url: '/api/v1/openapi.json', dom_id: '#swagger-ui' });
    </script>
  </body>
</html>""",
        200,
        {"Content-Type": "text/html"},
    )
