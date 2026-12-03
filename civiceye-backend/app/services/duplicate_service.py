import math
from datetime import datetime, timedelta, timezone
from app.models.complaint import Complaint
from app.services.gemini_service import assess_duplicate_similarity


def _haversine_meters(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 6371000.0
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lon2 - lon1)
    a = math.sin(dphi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2) ** 2
    return 2 * r * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def _token_overlap_score(a: str, b: str) -> float:
    ta = {w for w in a.lower().split() if len(w) > 2}
    tb = {w for w in b.lower().split() if len(w) > 2}
    if not ta or not tb:
        return 0.0
    return (len(ta & tb) / len(ta | tb)) * 100.0


def find_duplicate_complaints(
    district_id: str,
    category: str,
    description: str,
    latitude: float | None = None,
    longitude: float | None = None,
    locality: str | None = None,
    radius_meters: float = 500.0,
    use_ai_check: bool = True,
) -> dict:
    """
    Finds recent open/active complaints in the same Punjab district & category
    within radius_meters (or matching locality/text), optionally refined via Gemini.
    """
    cutoff = datetime.now(timezone.utc) - timedelta(days=45)
    query = Complaint.query.filter(
        Complaint.district_id == district_id,
        ~Complaint.status.in_(["CLOSED", "REJECTED"]),
        Complaint.created_at >= cutoff,
    )
    if category:
        query = query.filter(Complaint.category.ilike(f"%{category.strip()}%"))

    candidates = query.order_by(Complaint.created_at.desc()).limit(25).all()
    matches: list[dict] = []

    for c in candidates:
        dist_m = None
        if latitude is not None and longitude is not None and c.latitude is not None and c.longitude is not None:
            dist_m = _haversine_meters(latitude, longitude, float(c.latitude), float(c.longitude))
            if dist_m > radius_meters:
                continue

        overlap = _token_overlap_score(description or "", c.original_description or "")
        same_locality = bool(
            locality and c.locality and locality.strip().lower() == c.locality.strip().lower()
        )
        if dist_m is None and not same_locality and overlap < 20.0:
            continue

        matches.append(
            {
                "id": c.id,
                "complaint_number": c.complaint_number,
                "title": c.title,
                "category": c.category,
                "severity": c.severity,
                "status": c.status,
                "locality": c.locality,
                "distance_meters": round(dist_m, 1) if dist_m is not None else None,
                "text_similarity": round(overlap, 1),
                "created_at": c.created_at.isoformat() if c.created_at else None,
            }
        )

    matches.sort(
        key=lambda m: (
            m["distance_meters"] if m["distance_meters"] is not None else 999999.0,
            -m["text_similarity"],
        )
    )
    top_matches = matches[:5]

    ai_assessment = None
    if use_ai_check and top_matches and description.strip():
        try:
            parsed, model_name = assess_duplicate_similarity(description, category, top_matches)
            ai_assessment = {
                "model_name": model_name,
                **parsed.model_dump(),
            }
        except Exception:
            ai_assessment = None

    return {
        "has_potential_duplicates": len(top_matches) > 0,
        "matches": top_matches,
        "ai_assessment": ai_assessment,
    }
