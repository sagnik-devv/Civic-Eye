import uuid


def is_valid_uuid(value: str) -> bool:
    try:
        uuid.UUID(str(value))
        return True
    except (ValueError, TypeError):
        return False


def validate_punjab_coordinates(lat: float, lng: float) -> bool:
    """Punjab, India approximate bounding box: lat 29.5..32.6, lng 73.8..76.95."""
    return 29.5 <= lat <= 32.6 and 73.8 <= lng <= 76.95
