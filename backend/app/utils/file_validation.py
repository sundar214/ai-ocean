"""Image upload validation and temporary file cleanup utilities."""

from pathlib import Path
import time
import uuid
from fastapi import HTTPException, UploadFile
from PIL import Image, UnidentifiedImageError
from backend.app.config import settings

ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png"}
ALLOWED_MIME_TYPES = {"image/jpeg", "image/jpg", "image/png"}


def cleanup_expired_uploads(uploads_dir: Path | None = None, ttl_seconds: int | None = None) -> int:
    """Delete temporary uploaded/annotated files older than TTL."""
    target_dir = uploads_dir or settings.UPLOADS_DIR
    ttl = ttl_seconds if ttl_seconds is not None else settings.TEMP_FILE_TTL_SECONDS
    if not target_dir.exists():
        return 0
    now = time.time()
    removed = 0
    for p in target_dir.rglob("*"):
        if p.is_file() and p.name != ".gitkeep":
            if now - p.stat().st_mtime > ttl:
                try:
                    p.unlink()
                    removed += 1
                except OSError:
                    pass
    return removed


async def validate_and_save_temp_image(file: UploadFile) -> tuple[Path, dict]:
    """Validate extension, MIME type, size, and actual image bytes; save to temp file."""
    if not file.filename:
        raise HTTPException(status_code=400, detail="Missing filename.")

    ext = Path(file.filename).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file extension '{ext}'. Allowed: JPG, JPEG, PNG.",
        )

    if file.content_type and file.content_type.lower() not in ALLOWED_MIME_TYPES:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported MIME type '{file.content_type}'. Allowed: image/jpeg, image/png.",
        )

    content = await file.read()
    max_bytes = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024
    if not content:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")
    if len(content) > max_bytes:
        raise HTTPException(
            status_code=413,
            detail=f"File exceeds maximum allowed size of {settings.MAX_UPLOAD_SIZE_MB} MB.",
        )

    settings.UPLOADS_DIR.mkdir(parents=True, exist_ok=True)
    cleanup_expired_uploads()

    temp_name = f"{uuid.uuid4().hex}{ext}"
    temp_path = settings.UPLOADS_DIR / temp_name
    temp_path.write_bytes(content)

    try:
        with Image.open(temp_path) as img:
            img.verify()
        with Image.open(temp_path) as img:
            width, height = img.size
            img_format = img.format
    except (UnidentifiedImageError, Exception) as exc:
        temp_path.unlink(missing_ok=True)
        raise HTTPException(status_code=400, detail=f"Invalid image content: {exc}")

    metadata = {
        "filename": Path(file.filename).name,
        "width": width,
        "height": height,
        "format": img_format,
        "size_bytes": len(content),
    }
    return temp_path, metadata
