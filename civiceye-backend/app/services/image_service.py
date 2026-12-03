import io
import uuid
import boto3
from botocore.exceptions import BotoCoreError, ClientError
from flask import current_app
from PIL import Image, UnidentifiedImageError

from app.middleware.error_handler import AppError

MIME_EXTENSION_MAP = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
}


def _get_s3_client():
    key = current_app.config.get("AWS_ACCESS_KEY_ID")
    secret = current_app.config.get("AWS_SECRET_ACCESS_KEY")
    region = current_app.config.get("AWS_REGION")
    bucket = current_app.config.get("AWS_S3_BUCKET")

    if not all([key, secret, region, bucket]):
        raise AppError(
            message="AWS S3 image storage is not configured on the server.",
            code="STORAGE_NOT_CONFIGURED",
            status_code=503,
        )

    client = boto3.client(
        "s3",
        aws_access_key_id=key,
        aws_secret_access_key=secret,
        region_name=region,
    )
    return client, bucket


def validate_image_bytes(raw_bytes: bytes, declared_mime: str | None) -> tuple[str, int]:
    max_bytes = current_app.config.get("MAX_UPLOAD_BYTES", 10 * 1024 * 1024)
    if not raw_bytes:
        raise AppError("Uploaded image file is empty.", "INVALID_IMAGE", 400)
    if len(raw_bytes) > max_bytes:
        raise AppError(
            f"Image exceeds maximum allowed size ({max_bytes // (1024 * 1024)} MB).",
            "FILE_TOO_LARGE",
            413,
        )

    try:
        with Image.open(io.BytesIO(raw_bytes)) as img:
            img.verify()
            fmt = (img.format or "").upper()
    except (UnidentifiedImageError, Exception):
        raise AppError("Uploaded file is not a valid image.", "INVALID_IMAGE", 400)

    fmt_to_mime = {"JPEG": "image/jpeg", "PNG": "image/png", "WEBP": "image/webp"}
    detected_mime = fmt_to_mime.get(fmt)
    if not detected_mime:
        raise AppError(
            "Unsupported image format. Only JPEG, PNG, and WEBP are allowed.",
            "UNSUPPORTED_MEDIA_TYPE",
            415,
        )

    if declared_mime and declared_mime != detected_mime:
        # Trust actual decoded Pillow format over untrusted client header
        pass

    return detected_mime, len(raw_bytes)


def upload_complaint_image(
    complaint_id: str,
    raw_bytes: bytes,
    declared_mime: str | None,
) -> tuple[str, str, int]:
    """Validates image bytes and uploads to private AWS S3 bucket."""
    detected_mime, file_size = validate_image_bytes(raw_bytes, declared_mime)
    client, bucket = _get_s3_client()

    ext = MIME_EXTENSION_MAP[detected_mime]
    storage_key = f"complaints/{complaint_id}/{uuid.uuid4().hex}.{ext}"

    try:
        client.put_object(
            Bucket=bucket,
            Key=storage_key,
            Body=raw_bytes,
            ContentType=detected_mime,
            ServerSideEncryption="AES256",
        )
    except (BotoCoreError, ClientError):
        raise AppError(
            "Failed to upload image to S3 storage.",
            code="S3_UPLOAD_FAILED",
            status_code=503,
        )

    return storage_key, detected_mime, file_size


def fetch_image_bytes(storage_key: str) -> tuple[bytes, str]:
    client, bucket = _get_s3_client()
    try:
        obj = client.get_object(Bucket=bucket, Key=storage_key)
        data = obj["Body"].read()
        mime = obj.get("ContentType", "image/jpeg")
        return data, mime
    except (BotoCoreError, ClientError):
        raise AppError(
            "Unable to retrieve stored image from S3.",
            code="S3_READ_FAILED",
            status_code=503,
        )


def generate_signed_image_url(storage_key: str, expires_in: int = 900) -> str | None:
    try:
        client, bucket = _get_s3_client()
        return client.generate_presigned_url(
            "get_object",
            Params={"Bucket": bucket, "Key": storage_key},
            ExpiresIn=expires_in,
        )
    except AppError:
        return None
    except (BotoCoreError, ClientError):
        return None
