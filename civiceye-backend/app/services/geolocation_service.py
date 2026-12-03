from app.models.district import District
from app.utils.validators import validate_punjab_coordinates


def validate_and_get_district(district_id: str, latitude: float | None, longitude: float | None) -> District:
    district = District.query.filter_by(id=district_id, state="Punjab").first()
    if not district:
        raise ValueError("Selected district is not a valid Punjab district.")
    if latitude is not None and longitude is not None:
        if not validate_punjab_coordinates(latitude, longitude):
            raise ValueError("Coordinates fall outside Punjab, India.")
    return district
