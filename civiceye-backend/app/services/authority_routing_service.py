from app.models.authority import Authority
from app.models.district import District


def recommend_verified_authority(
    category: str,
    district_id: str,
    locality: str | None = None,
) -> dict:
    """
    Determines the responsible authority strictly from verified database records.
    Never fabricates an authority or returns unverified contact details as official.
    """
    district = District.query.filter_by(id=district_id).first()
    district_name = district.district_name if district else "Selected District"

    # 1. Verified authority specifically in this district
    district_authorities = Authority.query.filter_by(
        district_id=district_id,
        verification_status="verified",
    ).all()

    for auth in district_authorities:
        categories = auth.handled_categories or []
        if not categories or category in categories:
            return {
                "authority_found": True,
                "authority": auth.to_dict(),
                "reason": (
                    f"Matched verified {auth.authority_type} authority in {district_name} "
                    f"for category '{category}'."
                ),
            }

    # 2. Verified statewide / specialised authority handling this category
    state_authorities = Authority.query.filter(
        Authority.district_id.is_(None),
        Authority.verification_status == "verified",
    ).all()

    for auth in state_authorities:
        categories = auth.handled_categories or []
        if category in categories:
            return {
                "authority_found": True,
                "authority": auth.to_dict(),
                "reason": (
                    f"No district-level verified authority found in {district_name}; "
                    f"matched verified statewide Punjab authority for '{category}'."
                ),
            }

    # 3. Explicit unresolved result — never fabricate an authority
    return {
        "authority_found": False,
        "authority": None,
        "reason": (
            f"No verified authority record exists in the directory for '{category}' "
            f"in {district_name}. Flagged for administrative review."
        ),
    }
