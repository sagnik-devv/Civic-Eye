from app.models.authority import Authority
from app.models.district import District

CATEGORY_KEYWORDS = {
    "road damage": ["road", "roads", "pothole", "highway"],
    "garbage accumulation": ["garbage", "waste", "sanitation"],
    "sanitation": ["sanitation", "garbage", "waste"],
    "waterlogging": ["drain", "drains", "waterlogging", "flood"],
    "sewerage": ["sewerage", "drain", "drains", "water pollution"],
    "broken streetlights": ["streetlight", "streetlights", "lighting"],
    "public infrastructure": ["public infrastructure", "infrastructure", "general civic"],
    "water supply": ["water", "water supply"],
    "electricity": ["electricity", "power", "streetlight"],
    "air pollution": ["air pollution", "pollution", "environmental"],
    "other": ["general civic", "escalation"],
}


def _category_matches(complaint_category: str, handled_categories: list[str]) -> bool:
    if not handled_categories:
        return True
    cat_lower = (complaint_category or "").strip().lower()
    keywords = CATEGORY_KEYWORDS.get(cat_lower, [cat_lower])
    for item in handled_categories:
        item_lower = item.lower()
        if cat_lower == item_lower or cat_lower in item_lower:
            return True
        if any(kw in item_lower for kw in keywords):
            return True
    return False


def recommend_verified_authority(
    category: str,
    district_id: str,
    locality: str | None = None,
) -> dict:
    """
    Determines the responsible authority strictly from active, verified database records.
    Never fabricates an authority or routes to unverified / unclear jurisdictions.
    Flags unverified or missing-contact candidates for administrator review.
    """
    district = District.query.filter_by(id=district_id).first()
    district_name = district.district_name if district else "Selected District"

    # 1. Active, verified authority specifically in this district
    district_authorities = Authority.query.filter_by(
        district_id=district_id,
        verification_status="verified",
        is_active=True,
    ).all()

    for auth in district_authorities:
        if _category_matches(category, auth.handled_categories or []):
            return {
                "authority_found": True,
                "needs_admin_review": False,
                "authority": auth.to_dict(),
                "reason": (
                    f"Matched verified {auth.authority_type} authority in {district_name} "
                    f"for category '{category}'."
                ),
            }

    # 2. Active, verified statewide / specialised authority handling this category
    state_authorities = Authority.query.filter(
        Authority.district_id.is_(None),
        Authority.verification_status == "verified",
        Authority.is_active.is_(True),
    ).all()

    for auth in state_authorities:
        if _category_matches(category, auth.handled_categories or []):
            return {
                "authority_found": True,
                "needs_admin_review": False,
                "authority": auth.to_dict(),
                "reason": (
                    f"No district-level verified authority found in {district_name}; "
                    f"matched verified statewide Punjab authority for '{category}'."
                ),
            }

    # 3. Check if unverified/re-verify candidates exist in this district to flag for admin review
    unverified_candidates = Authority.query.filter(
        Authority.district_id == district_id,
        Authority.is_active.is_(True),
        Authority.verification_status != "verified",
    ).all()
    matching_unverified = [
        a.authority_name
        for a in unverified_candidates
        if _category_matches(category, a.handled_categories or [])
    ]

    if matching_unverified:
        reason = (
            f"Found {len(matching_unverified)} unverified authority record(s) in {district_name} "
            f"({', '.join(matching_unverified[:2])}) for '{category}', but auto-routing is blocked "
            "until an administrator verifies jurisdiction and contact details."
        )
    else:
        reason = (
            f"No verified authority record exists in the directory for '{category}' "
            f"in {district_name}. Flagged for administrative review."
        )

    return {
        "authority_found": False,
        "needs_admin_review": True,
        "unverified_candidates_count": len(matching_unverified),
        "authority": None,
        "reason": reason,
    }
