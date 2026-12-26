import os

from django.core.exceptions import ValidationError

ALLOWED_DOCUMENT_EXTENSIONS = {".pdf", ".jpg", ".jpeg", ".png", ".webp"}
MAX_DOCUMENT_SIZE_BYTES = 5 * 1024 * 1024  # 5 MB


def validate_verification_document(file_obj):
    """Ensure uploaded verification documents are safe types and within 5 MB."""
    ext = os.path.splitext(file_obj.name)[1].lower()
    if ext not in ALLOWED_DOCUMENT_EXTENSIONS:
        raise ValidationError(
            "Unsupported file type. Allowed formats: PDF, JPG, JPEG, PNG, WEBP."
        )
    if file_obj.size > MAX_DOCUMENT_SIZE_BYTES:
        raise ValidationError("Document file size must not exceed 5 MB.")
